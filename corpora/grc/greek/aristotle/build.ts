// Builds Aristotle for the Ancient Greek reader (corpora/grc/greek/build.ts): the Politics, Constitution of the Athenians,
// Nicomachean Ethics and Eudemian Ethics. Each treatise's Greek is parsed into Bekker pages (or chapters, for the
// Constitution of the Athenians) and aligned across the whole treatise in document order against its GLAUx 2.1 file.
import type { AgdtWord } from "../../../../packs/grc/build/agdt";
import { readGlaux, type GlauxWord } from "../../../../packs/grc/build/glaux";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { formatCite } from "../../../../src/lib/cite";
import type { WorkInfo } from "../../../../src/sites/types";
import { analysis, cached, countLemma, type CollectionBuild } from "../common";
import { align, crasis, segments } from "../lib/glaux";
import { NOTE_MARK, parseEnglish, parseEnglishBekker, parseGreek, parseGreekBekker, parseGreekChapters, type Block, type Section } from "../lib/prose";
import { cut, fixText, textOf, type Part, type Span, type Word } from "../lib/text";
import { outlined } from "../lib/outline";
import { ANNOTATION } from "./annotation";
import { HEADINGS } from "./headings";
import { parseKenyon } from "./kenyon";
import { aristotle } from "./site";
import { ATH_POL_FILES, perseusFiles } from "./sources";

const PUNCTUATION = /[ ,.;·:!?—–'’‘“”«»()…〈〉†-]/gu;

/** Books that open mid-Bekker-page (carried over from the end of the previous book). */
const OPENING_PAGE: Readonly<Record<string, string>> = {
  "nicomachean-ethics-2": "1103a",
  "nicomachean-ethics-7": "1145a",
  "metaphysics-14": "1087a",
  "rhetoric-2": "1377b",
  "rhetoric-3": "1403b",
};

const garbled = (token: AgdtWord): boolean =>
  /^\p{Lu}/u.test(token.form) && !/[\u0300\u0301\u0313\u0314\u0342]/u.test(token.lemma.normalize("NFD"));

const untagged = (token: AgdtWord): boolean => !token.lemma || token.postag[0] === "-" || token.postag[0] === "x";

function unmark(text: string): string {
  if (!text.includes(NOTE_MARK)) return text;
  return text.replace(new RegExp(`([“‘])?\\s*${NOTE_MARK}\\s*([”’,.;:!?])?`, "gu"), (_, open?: string, close?: string) =>
    (open || close ? `${open ?? ""}${close ?? ""}` : " ")).replace(/\s+/gu, " ").trim();
}

interface TreatiseSpec {
  id: string;
  files: { greek: string; english: string; glaux: string };
  noteKey: string;
  works: WorkInfo[];
  mode: "bekker" | "chapters" | "sections";
}

function treatises(): TreatiseSpec[] {
  const byGroup = (group: string) => aristotle.works.filter((w) => w.group === group);
  return [
    { id: "politics", files: perseusFiles("politics", "rackham.xml"), noteKey: "rk", works: byGroup("Politics"), mode: "bekker" },
    { id: "athenian-constitution", files: ATH_POL_FILES, noteKey: "kn", works: byGroup("Constitution of the Athenians"), mode: "chapters" },
    { id: "nicomachean-ethics", files: perseusFiles("nicomachean-ethics", "rackham.xml"), noteKey: "rk", works: byGroup("Nicomachean Ethics"), mode: "bekker" },
    { id: "eudemian-ethics", files: perseusFiles("eudemian-ethics", "rackham.xml"), noteKey: "rk", works: byGroup("Eudemian Ethics"), mode: "bekker" },
    { id: "metaphysics", files: perseusFiles("metaphysics"), noteKey: "tr", works: byGroup("Metaphysics"), mode: "bekker" },
    { id: "rhetoric", files: perseusFiles("rhetoric"), noteKey: "fr", works: byGroup("Rhetoric"), mode: "bekker" },
    { id: "poetics", files: perseusFiles("poetics"), noteKey: "fy", works: byGroup("Poetics"), mode: "sections" },
    { id: "economics", files: perseusFiles("economics"), noteKey: "ar", works: byGroup("Economics"), mode: "bekker" },
  ];
}

const read = cached("aristotle");

/** GLAUx's lemmas across all four treatises, with annotation.ts repairs; feeds the Wiktionary extract. */
export async function lemmas(): Promise<Set<string>> {
  const { LEMMA_FIXES, TAG_PATCHES, MISSING } = ANNOTATION;
  const out = new Set<string>([
    ...Object.values(LEMMA_FIXES),
    ...Object.values(MISSING).map((m) => m.lemma),
    ...Object.values(TAG_PATCHES).flat().flatMap((patch) => (patch?.lemma ? [patch.lemma] : [])),
  ]);
  for (const t of treatises()) {
    for (const token of readGlaux(await read(t.files.glaux))) {
      if (t.id === "athenian-constitution" && token.line.startsWith("fragments")) continue;
      if (token.lemma) out.add(LEMMA_FIXES[token.lemma] ?? token.lemma);
    }
  }
  return out;
}

type Cut = Block<Part[]>;

export async function build(only?: readonly string[]): Promise<CollectionBuild> {
  const { TEXT_FIXES, VARIANTS, TAG_PATCHES, LEMMA_FIXES, NO_ENTRY, MISSING, EXTRA } = ANNOTATION;
  const used = {
    text: new Set<string>(), variants: new Set<string>(), patches: new Set<string>(),
    fixes: new Set<string>(), missing: new Set<string>(), extra: new Set<string>(),
  };
  const counts = { tokens: 0, words: 0, divided: 0, crasis: 0, broken: 0, patched: 0, garbled: 0, notes: 0, verse: 0, deleted: 0 };
  const lemmaTokens = new Map<string, number>();
  const works: Work[] = [];

  for (const treatise of treatises()) {
    if (only && !only.includes(treatise.id)) continue;
    const [greekXml, englishRaw, glauxXml] = await Promise.all([
      read(treatise.files.greek),
      read(treatise.files.english),
      read(treatise.files.glaux),
    ]);
    const glauxTokens: GlauxWord[] = readGlaux(glauxXml).filter(
      (token) => !(treatise.id === "athenian-constitution" && token.line.startsWith("fragments")),
    );

    // Parse all works (books) of this treatise first, collecting all Greek words in document order so one align() covers
    // cross-book Bekker page boundaries (Politics 1260b, 1274b, ...).
    const words: Word[] = [];
    const parsedBooks: {
      info: WorkInfo;
      greek: Section<Span[]>[];
      english: Section<string>[];
      cuts: Cut[][];
      rowId: (s: { chapter: string; section: string }) => string;
    }[] = [];

    for (const info of treatise.works) {
      const book = treatise.mode === "bekker" ? info.slug.slice(info.slug.lastIndexOf("-") + 1) : undefined;
      const openingPage = OPENING_PAGE[info.slug] ?? "";
      const greek = treatise.mode === "bekker"
        ? parseGreekBekker(greekXml, book, `${info.abbr} (Greek)`, openingPage)
        : treatise.mode === "sections"
          ? parseGreek(greekXml, undefined, `${info.abbr} (Greek)`)
          : parseGreekChapters(greekXml, `${info.abbr} (Greek)`);
      const english = treatise.mode === "bekker"
        ? parseEnglishBekker(englishRaw, book, `${info.abbr} (English)`, openingPage)
        : treatise.mode === "sections"
          ? parseEnglish(englishRaw, undefined, `${info.abbr} (English)`)
          : parseKenyon(englishRaw, `${info.abbr} (English)`);
      const rowId = (s: { chapter: string; section: string }): string =>
        (treatise.mode === "bekker" ? `${book}.${s.section}` : treatise.mode === "sections" ? `${s.chapter}.${s.section}` : s.chapter);

      if (greek.length !== english.length) {
        throw new Error(`${info.abbr}: Greek has ${greek.length} rows, English has ${english.length}`);
      }
      for (let i = 0; i < greek.length; i++) {
        const gId = rowId(greek[i]!);
        const eId = rowId(english[i]!);
        if (gId !== eId) throw new Error(`${info.abbr}: row ${i} Greek is ${gId}, English is ${eId}`);
      }

      const cuts = greek.map((section): Cut[] => {
        const at = formatCite(info, rowId(section));
        const fixes = [...TEXT_FIXES[at] ?? []];
        const piece = (spans: Span[]): Part[] => {
          const text = textOf(spans);
          for (let f = fixes.length - 1; f >= 0; f--) {
            if (!text.chars.join("").includes(fixes[f]![0])) continue;
            fixText(text, fixes[f]![0], fixes[f]![1], at);
            fixes.splice(f, 1);
            used.text.add(at);
          }
          return cut(text, at, words, PUNCTUATION);
        };
        const out = section.blocks.map((block): Cut => (block.kind === "prose"
          ? { kind: "prose", text: piece(block.text) }
          : { kind: "verse", lines: block.lines.map(piece) }));
        if (fixes.length) throw new Error(`${at}: TEXT_FIXES not found: ${fixes.map(([from]) => from).join(", ")}`);
        return out;
      });
      parsedBooks.push({ info, greek, english, cuts, rowId });
    }

    const aligned = align(words, glauxTokens, {
      variant: (at, surface, token) => {
        const key = `${at} ${surface}`;
        if (VARIANTS[key] !== token.form) return false;
        used.variants.add(key);
        return true;
      },
      missing: (at, surface) => {
        const key = `${at} ${surface}`;
        const given = MISSING[key];
        if (!given) return undefined;
        used.missing.add(key);
        return { at: "given", form: surface, lemma: given.lemma, postag: given.postag, relation: "", line: at };
      },
      extra: (token) => {
        const key = `${treatise.id} ${token.at} ${token.form}`;
        if (!(key in EXTRA) || used.extra.has(key)) return false;
        used.extra.add(key);
        return true;
      },
    });

    const repaired = aligned.map(({ surface, tokens: given }, w): AgdtWord[] => {
      if (words[w]!.deleted) counts.deleted++;
      if (!given.length) return [];
      const key = `${words[w]!.at} ${surface}`;
      const patchKey = given.length === 1 && given[0]!.at in TAG_PATCHES ? given[0]!.at : key;
      const patches = TAG_PATCHES[patchKey];
      // Mutilated papyrus fragments bordering lacunae in Ath. Pol. 67–68 (GLAUx marks them postag="z" or lemma="G").
      const papyrusFragment = treatise.id === "athenian-constitution" && given.length === 1 && !patches
        && (given[0]!.postag[0] === "z" || (!given[0]!.lemma && given[0]!.postag === "---------"));
      if (patches?.length === 0 || papyrusFragment) {
        if (patches?.length === 0) used.patches.add(patchKey);
        return [];
      }
      const divided = given.slice(1).every((token) => token.form.startsWith("-")) || given.some(crasis);
      const broken = given.length > 1 && !divided;
      if (broken && patches?.length !== 1) throw new Error(`${key}: GLAUx breaks the word (${given.map((t) => t.form).join(" ")}) and no patch joins it`);
      const tokens = broken ? [{ ...given[0]!, form: surface }] : given;
      if (patches) {
        if (patches.length !== tokens.length) throw new Error(`${key}: ${patches.length} patches for ${tokens.length} tokens`);
        used.patches.add(patchKey);
      }
      counts.words++;
      if (broken) counts.broken++;
      if (tokens.length > 1) counts.divided++;
      if (tokens.some(crasis)) counts.crasis++;
      return tokens.map((token, k): AgdtWord => {
        const patch = patches?.[k];
        if (patch) counts.patched++;
        const patched = { ...token, ...patch };
        if (untagged(patched)) throw new Error(`${key}: ${token.form} (GLAUx ${token.at}) has no lemma or tag and no patch`);
        if (garbled(patched)) {
          counts.garbled++;
          patched.lemma = surface;
        }
        const lemma = LEMMA_FIXES[patched.lemma] ?? patched.lemma;
        if (patched.lemma in LEMMA_FIXES) used.fixes.add(patched.lemma);
        counts.tokens++;
        countLemma(lemmaTokens, lemma);
        return { at: patched.at, form: patched.form, lemma, postag: patched.postag, relation: patched.relation };
      });
    });

    for (const { info, greek, english, cuts, rowId } of parsedBooks) {
      const table = new AnalysisTable();
      const piece = (part: Part): Piece => {
        if (typeof part === "string") return part;
        const tokens = repaired[part]!;
        if (!tokens.length) return words[part]!.surface;
        const parts = tokens.length > 1 ? segments(words[part]!.surface, aligned[part]!.tokens) : [undefined];
        const ids = tokens.map((token, k) => table.add(analysis(token, parts[k])));
        return words[part]!.supplied ? [words[part]!.surface, ids, 1] : [words[part]!.surface, ids];
      };
      const notes: Record<string, string> = {};
      const rows = greek.map((section, s): Row => {
        const id = rowId(section);
        const source = cuts[s]!.map((block, b): SourceUnit => {
          const unit: SourceUnit = block.kind === "prose"
            ? { key: `g-${id}-${b}`, kind: "prose", lines: [block.text.map(piece)] }
            : { key: `g-${id}-${b}`, kind: "stanza", lines: block.lines.map((line) => line.map(piece)) };
          if (block.kind === "verse") counts.verse++;
          return unit;
        });
        const other = english[s]!;
        const keys = other.notes.map((note, k) => {
          const key = `${treatise.noteKey}-${id}-${k + 1}`;
          notes[key] = note;
          return key;
        });
        counts.notes += keys.length;
        const translation = other.blocks.map((block, b): TextUnit => {
          const unit: TextUnit = block.kind === "prose"
            ? { key: `${treatise.noteKey}-${id}-${b}`, kind: "prose", lines: [unmark(block.text)] }
            : { key: `${treatise.noteKey}-${id}-${b}`, kind: "stanza", lines: block.lines.map(unmark) };
          return {
            ...unit,
            ...(b === other.blocks.length - 1 && keys.length ? { notes: keys } : {}),
          };
        });
        if (other.heading) translation.unshift({ key: `${treatise.noteKey}-${id}-h`, kind: "head", lines: [other.heading] });
        const continues = info.paragraphMarks && !section.paragraph;
        return { id, sides: { grc: source, en: translation }, ...(continues ? { continues: true } : {}) };
      });
      works.push({ slug: info.slug, rows, analyses: table.list, notes });
    }
  }

  if (!only) {
    const unused = (what: string, keys: readonly string[], seen: ReadonlySet<string>) => {
      const missing = keys.filter((key) => !seen.has(key));
      if (missing.length) throw new Error(`aristotle: ${what} not used: ${missing.join(", ")}`);
    };
    unused("TEXT_FIXES", Object.keys(TEXT_FIXES), used.text);
    unused("VARIANTS", Object.keys(VARIANTS), used.variants);
    unused("TAG_PATCHES", Object.keys(TAG_PATCHES), used.patches);
    unused("LEMMA_FIXES", Object.keys(LEMMA_FIXES), used.fixes);
    unused("MISSING", Object.keys(MISSING), used.missing);
    unused("EXTRA", Object.keys(EXTRA), used.extra);
  }
  // A treatise is numbered by Bekker page, the Poetics and the Constitution by chapter.
  const numbering = (work: Work, cite: string) => (work.slug === "poetics" ? cite.split(".")[0]! : cite.split(".").at(-1)!);
  return {
    works: only ? works : outlined(works, HEADINGS, numbering), lemmaTokens, noEntry: NO_ENTRY,
    summary: [`  ${works.length} works, ${works.reduce((n, w) => n + w.rows.length, 0)} rows, ${counts.verse} passages of verse/tables; ` +
      `tokens: ${counts.tokens} in ${counts.words} printed words (${counts.divided} divided by GLAUx, ${counts.crasis} of them crases; ` +
      `${counts.broken} broken by GLAUx and joined), ` +
      `${counts.patched} patched, ${counts.garbled} names lemmatized by their printed form, ${counts.deleted} deleted by the editor; ` +
      `translator notes: ${counts.notes}`],
  };
}
