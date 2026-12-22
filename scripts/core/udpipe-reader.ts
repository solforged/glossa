// Builds a reader of prose that UDPipe 2 tagged, vendored as CoNLL-U (scripts/core/conllu.ts): the Russian readers
// (Russian Radical Thought, Klyuchevsky) and the German ones (Conservative Revolution, scholarship, Faust). Each
// reader's build gives it the rows of its works (from its own source format, matched against the CoNLL-U) and the
// places where UDPipe's lemmas or its own spelling need repair. This builder shows each word through the language's
// pack, collects the lemmas, looks them up in the language's Wiktionary extract and the reader's glossary, checks that
// enough of the common words have an entry, and writes generated/<id>/ (works, dictionary shards, lexicon).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { LanguagePack } from "../../src/lang/types";
import type { Article, DictHit } from "../../src/lib/dict";
import { parseMorph } from "../../src/lib/morph";
import type { ReaderSite } from "../../src/sites/types";
import { AnalysisTable } from "./analyses";
import { parseConlluUnit, type Paragraph, type Sentence, type Surface, type Token, type UdpipeModel } from "./conllu";
import { buildGlossary, glossFor, type GlossaryItem } from "./glossary";
import { esc } from "./html";
import { Concordance, Outputs, statsLine } from "./outputs";
import { readPinned, readText } from "./pins";
import { identification, nameArticles } from "./names";
import { parseSourceTsv, parseTsvMap } from "./source-tsv";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "./types";
import { Wiktionary } from "./wiktionary";

export type { GlossaryItem } from "./glossary";

/** What the readers of one language share (packs/<lang>/build/reader.ts). */
export interface UdpipeLanguage {
  pack: LanguagePack;
  model: UdpipeModel;
  /** A lemma with none of these letters is foreign (Latin, a formula) and needs no dictionary entry. */
  letters: RegExp;
  /** The language's shared Wiktionary extract, checked against its pin (packs/<lang>/build/wiktionary.ts). */
  wiktionary: () => Promise<string>;
  /** What a reader's fetch.ts calls to check the extract or, with `rewrite`, to rewrite it. */
  keepExtract: (rewrite: boolean, force: boolean) => Promise<void>;
  /**
   * Repairs what the model does to any text of the language, before a reader's own repair and in the keys of the
   * extract; returns the word itself when there is nothing to repair.
   */
  repair?: (word: Token) => Token;
  /** A lemma that is no word to click (digits, a list mark): a token of such lemmas alone stays plain text. */
  plain?: (lemma: string) => boolean;
}

/** A word as the reader shows it: UDPipe's lemma and morphology, repaired. */
export type Repaired = Pick<Token, "lemma" | "morph">;

export interface UdpipeReader {
  site: ReaderSite;
  language: UdpipeLanguage;
  /** The reader's own terms, which Wiktionary lacks or glosses too narrowly. */
  glossary: readonly GlossaryItem[];
  /** Who and what the reader's names are (its names.ts): a name listed gets its line in the panel and as its gloss. */
  names?: Readonly<Record<string, string>>;
  /** Minimum share of common words (not names or foreign words) with a dictionary entry. */
  minCoverage: number;
  /** Repairs UDPipe's lemma and morphology of a word; the lemma is shown as given. `Words.repairing` gives a collection its own. */
  repair?: (word: Token) => Repaired;
  /**
   * The folded keys to look a lemma up under in Wiktionary, in order: the lemma's own, then its older or poetic
   * spellings' modern forms. `native` is false for a name or a foreign word.
   */
  lookupKeys?: (key: string, native: boolean) => readonly string[];
  /** The reader's works, their words made with `words`. */
  works: (words: Words) => Promise<Work[]>;
}

/** Turns CoNLL-U surfaces into the pieces of a row, noting each word's lemma for the dictionary. */
export interface Words {
  /** A token's piece: its text alone for punctuation, else the text and the analyses of its words. */
  surface(surface: Surface, table: AnalysisTable): Piece;
  /** A paragraph's pieces: its sentences, a space between them and between tokens that are not joined. */
  pieces(sentences: readonly Sentence[], table: AnalysisTable): Piece[];
  /**
   * Words that repair with `repair` instead of the reader's, for the works of one collection of a reader whose
   * collections need different repairs. They note their lemmas in the same table as these.
   */
  repairing(repair: (word: Token) => Repaired): Words;
}

/** The text pieces of a row with neighbouring plain strings joined. */
export function mergeStrings(pieces: readonly Piece[]): Piece[] {
  return pieces.reduce<Piece[]>((out, piece) => {
    if (typeof piece === "string" && typeof out.at(-1) === "string") out[out.length - 1] += piece;
    else out.push(piece);
    return out;
  }, []);
}

/** A pinned CoNLL-U unit read from `path` (or `${path}.zst`), parsed for the language (unchecked if `sha` is not given). */
export async function readConllu(language: UdpipeLanguage, unit: string, path: string, sha?: string): Promise<Paragraph[]> {
  const text = sha ? await readPinned(path, sha, path) : await readText(path);
  return parseConlluUnit(text, unit, language.model);
}

/** The folded keys of the words of CoNLL-U units, for the Wiktionary extract: what a reader's `keysOf` makes of each word. */
export async function conlluKeys(
  language: UdpipeLanguage,
  units: Iterable<readonly [unit: string, path: string, sha?: string]>,
  keysOf: (word: Token) => Iterable<string>,
): Promise<Set<string>> {
  const keys = new Set<string>();
  for (const [unit, path, sha] of units) {
    for (const par of await readConllu(language, unit, path, sha)) {
      for (const sent of par.sentences) {
        for (const surf of sent.surfaces) {
          for (const word of surf.words) for (const key of keysOf(language.repair?.(word) ?? word)) keys.add(key);
        }
      }
    }
  }
  return keys;
}

export interface LemmaRecord {
  lemma: string;
  name: boolean;
  foreign: boolean;
  tokens: number;
}

const HAS_LETTER = /\p{L}/u;

/** True for an alphabetic token with no letters of the reader's script (e.g. embedded Greek in German/French, Latin in Russian). */
export const isForeignScript = (text: string, letters: RegExp): boolean =>
  HAS_LETTER.test(text) && !letters.test(text);

const isForeign = (lemma: string, upos: string, feats: ReturnType<typeof parseMorph>["feats"], letters: RegExp): boolean =>
  upos === "X" || Boolean(feats.Foreign?.includes("Yes")) || !letters.test(lemma);

/** Builds a `Words` converter that populates `lemmas` and leaves foreign-script tokens as plain unannotated text. */
export function udpipeWords(
  language: Pick<UdpipeLanguage, "pack" | "letters" | "repair" | "plain">,
  repair?: UdpipeReader["repair"],
  lemmas: Map<string, LemmaRecord> = new Map(),
  labelled: Set<string> = new Set(),
): Words {
  const { pack, letters } = language;
  const wordsRepairedBy = (activeRepair: UdpipeReader["repair"]): Words => {
    const surface = (surf: Surface, table: AnalysisTable): Piece => {
      if (!surf.words.length) return surf.form;
      const repaired = surf.words.map((w) => {
        const token = language.repair?.(w) ?? w;
        return { w, ...(activeRepair?.(token) ?? token) };
      });
      // UDPipe splits and mis-tags embedded non-target-script words (e.g. Greek in German/French): emit plain text
      // so mergeStrings rejoins adjacent fragments without clickable analyses or bogus lemmas.
      if (repaired.every(({ lemma }) => isForeignScript(lemma, letters) || language.plain?.(lemma))) return surf.form;
      const isMulti = repaired.length > 1;
      const ids = repaired.map(({ w, lemma, morph }) => {
        if (!labelled.has(morph)) {
          pack.describeMorph(morph); // Fails fast on any unlabelled UD feature or value.
          labelled.add(morph);
        }
        const key = pack.fold(lemma);
        const { upos, feats } = parseMorph(morph);
        const name = upos === "PROPN";
        const foreign = isForeign(lemma, upos, feats, letters);
        const cur = lemmas.get(key);
        if (cur) {
          cur.tokens++;
          cur.name &&= name;
          cur.foreign &&= foreign;
        } else {
          lemmas.set(key, { lemma, name, foreign, tokens: 1 });
        }
        return table.add(isMulti ? [lemma, morph, "e", w.form] : [lemma, morph, "e"]);
      });
      return [surf.form, ids];
    };
    const pieces = (sentences: readonly Sentence[], table: AnalysisTable): Piece[] => {
      const out: Piece[] = [];
      for (let s = 0; s < sentences.length; s++) {
        if (s > 0) out.push(" ");
        const surfaces = sentences[s]!.surfaces;
        for (let i = 0; i < surfaces.length; i++) {
          out.push(surface(surfaces[i]!, table));
          if (i < surfaces.length - 1 && surfaces[i]!.spaceAfter) out.push(" ");
        }
      }
      return mergeStrings(out);
    };
    return { surface, pieces, repairing: wordsRepairedBy };
  };
  return wordsRepairedBy(repair);
}

/** Writes generated/<id>/ for the reader. Run its fetch first. */
export async function buildUdpipeReader(reader: UdpipeReader): Promise<void> {
  const { pack, letters } = reader.language;
  const wiktText = await reader.language.wiktionary();
  // Prefer non-form-of senses first, falling back to full entries for verbal nouns, comparatives and adverbs.
  const wikt = new Wiktionary(wiktText, { fold: pack.fold, lemmasOnly: true });
  const wiktFallback = new Wiktionary(wiktText, { fold: pack.fold });
  const glossary = buildGlossary(reader.glossary, pack.fold, `${reader.site.id} glossary`);
  const lookupKeys = reader.lookupKeys ?? ((key: string) => [key]);

  const lemmas = new Map<string, LemmaRecord>();
  const labelled = new Set<string>();
  const works = await reader.works(udpipeWords(reader.language, reader.repair, lemmas, labelled));

  const records = new Map<string, DictHit>();
  const coverage = { wikt: 0, glossary: 0, none: 0 };
  const missing = new Map<string, number>();
  for (const [key, { lemma, name, foreign, tokens }] of lemmas) {
    const wiktHit = lookupKeys(key, !name && !foreign).map((k) => wikt.article(k, name) ?? wiktFallback.article(k, name)).find(Boolean);
    const glossHit = glossary.get(key);
    const entries: Record<string, Article[]> = {};
    if (wiktHit) entries.wikt = wiktHit;
    if (glossHit) entries.glossary = [glossHit.article];
    if (Object.keys(entries).length) records.set(key, { entries });

    if (name || foreign) continue;
    if (wiktHit) coverage.wikt += tokens;
    else if (glossHit) coverage.glossary += tokens;
    else {
      coverage.none += tokens;
      missing.set(lemma, tokens);
    }
  }
  const names = reader.names ?? {};
  for (const [key, articles] of nameArticles(names, works, pack.code, pack.fold, Number.POSITIVE_INFINITY)) {
    const record = records.get(key);
    if (record) record.entries.names = articles;
    else records.set(key, { entries: { names: articles } });
  }
  const counted = coverage.wikt + coverage.glossary + coverage.none;
  const topMissing = [...missing].sort((a, b) => b[1] - a[1]).map(([l, n]) => `${l} (${n})`);
  if (coverage.none > (1 - reader.minCoverage) * counted) {
    throw new Error(`${coverage.none} of ${counted} common words have no dictionary entry: ${topMissing.slice(0, 40).join(", ")}`);
  }

  const outputs = new Outputs(reader.site.id);
  await outputs.reset();
  const concordance = new Concordance(reader.site.sides);
  for (const work of works) await outputs.writeWork(work);
  for (const work of works) console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
  await outputs.writeShards("lex", records);
  await concordance.write(outputs, (lemma, morph) => {
    const key = pack.fold(lemma);
    const { upos, feats } = parseMorph(morph);
    const name = upos === "PROPN";
    const native = !name && !isForeign(lemma, upos, feats, letters);
    const glossHit = glossary.get(key);
    const identified = Object.hasOwn(names, lemma) ? identification(names[lemma]!) : "";
    return (name && identified)
      || (glossHit && glossFor(glossHit, upos))
      || lookupKeys(key, native).map((k) => wikt.gloss(k, name, upos) || wiktFallback.gloss(k, name, upos)).find(Boolean)
      || identified;
  });

  const pct = (n: number) => `${((100 * n) / counted).toFixed(2)}%`;
  console.log(
    `common words ${counted}: Wiktionary ${coverage.wikt} (${pct(coverage.wikt)}), `
    + `glossary only ${coverage.glossary} (${pct(coverage.glossary)}), `
    + `missing ${coverage.none} (${pct(coverage.none)})${topMissing.length ? `: ${topMissing.slice(0, 20).join(", ")}` : ""}`,
  );
  console.log(`lemmas ${lemmas.size}, dictionary records ${records.size}, labelled morphologies ${labelled.size}`);
}

const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const superscript = (label: string): string => [...label].map((d) => SUPERSCRIPT[Number(d)] ?? d).join("");

export interface TsvConlluWorksOptions {
  language: UdpipeLanguage;
  dataDir: string;
  slugs: readonly string[];
  /** Matches a footnote id; capture group 1 is its printed label (e.g. number or asterisks). */
  noteId: RegExp;
  /** Matches `{<id>}` markers in the English TSV; capture group 1 is the id. */
  noteMark: RegExp;
  /** Formats the printed note label before the source-language footnote text (default `1)`). */
  formatNoteLabel?: (label: string, slug: string) => string;
  /** Optional SHA-256 pins for `data/<code>/<slug>.tsv` and `data/conllu/<slug>.conllu`. */
  sourceSha?: Readonly<Record<string, string>>;
  conlluSha?: Readonly<Record<string, string>>;
}

/** Loads parallel source TSV (`data/<code>/<slug>.tsv`), UDPipe CoNLL-U, English TSV, and bilingual footnotes. */
export async function tsvConlluWorks(opts: TsvConlluWorksOptions, words: Words): Promise<Work[]> {
  const side = opts.language.pack.code;
  const formatLabel = opts.formatNoteLabel ?? ((label: string) => `${label})`);
  const works: Work[] = [];
  for (const slug of opts.slugs) {
    const label = `data/${side}/${slug}.tsv`;
    const srcPath = join(opts.dataDir, side, `${slug}.tsv`);
    const srcSha = opts.sourceSha?.[slug];
    const srcText = srcSha ? await readPinned(srcPath, srcSha, label) : await Bun.file(srcPath).text();
    const source = parseSourceTsv(srcText, label);
    const conllu = new Map((await readConllu(opts.language, slug, join(opts.dataDir, "conllu", `${slug}.conllu`), opts.conlluSha?.[slug])).map((p) => [p.par, p]));
    if (conllu.size !== source.paragraphs.length) {
      throw new Error(`${slug}: CoNLL-U has ${conllu.size} paragraphs, source has ${source.paragraphs.length}`);
    }
    const english = parseTsvMap(await Bun.file(join(opts.dataDir, "en", `${slug}.tsv`)).text(), `data/en/${slug}.tsv`);
    if (english.size !== source.paragraphs.length) {
      throw new Error(`${slug}: English has ${english.size} paragraphs, source has ${source.paragraphs.length}`);
    }
    const notesPath = join(opts.dataDir, "notes", `${slug}.tsv`);
    const notes = new Map<string, [string, string]>();
    if (existsSync(notesPath)) {
      for (const [key, value] of parseTsvMap(readFileSync(notesPath, "utf8"), `data/notes/${slug}.tsv`)) {
        const [orig, en, ...rest] = value.split("\t");
        if (!opts.noteId.test(key) || !orig || !en || rest.length) throw new Error(`data/notes/${slug}.tsv: malformed note ${key}`);
        notes.set(key, [orig, en]);
      }
    }
    const usedNotes = new Set<string>();
    const table = new AnalysisTable();
    const rows: Row[] = [];
    const rowIds = new Set<string>();
    const workNotes: Record<string, string> = {};
    for (const rec of source.records) {
      const id = rec.kind === "head" ? rec.id : rec.rowId;
      if (rowIds.has(id)) throw new Error(`${slug}: duplicate row ${id}`);
      rowIds.add(id);
      if (rec.kind === "head") {
        rows.push({ id, sides: { [side]: [{ key: `${side}-${id}`, kind: "head", lines: [[rec.de]] }], en: [{ key: `en-${id}`, kind: "head", lines: [rec.en] }] } });
        continue;
      }
      const par = conllu.get(rec.par);
      if (!par) throw new Error(`${slug}: missing CoNLL-U paragraph ${rec.par}`);
      if (par.text !== rec.text) throw new Error(`${slug} ${id}: CoNLL-U text differs from ${label}`);
      const en = english.get(String(rec.par));
      if (!en) throw new Error(`${slug}: missing English for paragraph ${rec.par} (${id})`);

      const marked = [...en.matchAll(opts.noteMark)].map((m) => m[1]!);
      if (marked.join() !== rec.noteIds.join()) {
        throw new Error(`${slug} ${id}: English marks notes [${marked}], source lists [${rec.noteIds}]`);
      }
      for (const nid of rec.noteIds) {
        const note = notes.get(nid);
        if (!note) throw new Error(`${slug} ${id}: missing note ${nid} in data/notes/${slug}.tsv`);
        if (usedNotes.has(nid)) throw new Error(`${slug}: note ${nid} attached twice`);
        usedNotes.add(nid);
        const n = opts.noteId.exec(nid)![1]!;
        workNotes[nid] = `<p lang="${side}">${formatLabel(n, slug)} ${esc(note[0])}</p><p>${superscript(n)} ${esc(note[1])}</p>`;
      }

      const srcUnit: SourceUnit = { key: `${side}-${id}`, kind: "prose", lines: [words.pieces(par.sentences, table)] };
      const textUnit: TextUnit = {
        key: `en-${id}`,
        kind: "prose",
        lines: [en.replace(opts.noteMark, (_, nid: string) => superscript(opts.noteId.exec(nid)![1]!))],
        ...(rec.noteIds.length ? { notes: rec.noteIds } : {}),
      };
      rows.push({ id, sides: { [side]: [srcUnit], en: [textUnit] }, ...(rec.continues ? { continues: true as const } : {}) });
    }
    const unused = [...notes.keys()].filter((k) => !usedNotes.has(k));
    if (unused.length) throw new Error(`${slug}: notes attached to no row: ${unused.join(", ")}`);
    works.push({ slug, rows, analyses: table.list, notes: workNotes });
  }
  return works;
}
