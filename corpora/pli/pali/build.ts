// Builds the Pali reader into generated/pali/. Run `READER=pali bun run fetch` first.
// The Dhammapada is a row per verse of Müller's numbering, two where he renders two as one; the suttas' rows are their
// translators' verses and sections (data/*.tsv). A word of the page is a written word; its analyses are the parts that sandhi and composition join, from the annotation in data/*.ann.
import { join } from "node:path";
import { pack } from "../../../packs/pli";
import { briefGlossFor } from "../../../src/lib/entry-html";
import type { Article, ArticleSection, DictHit } from "../../../src/lib/dict";
import { parseMorph } from "../../../src/lib/morph";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { buildGlossary, type GlossaryItem } from "../../../scripts/core/glossary";
import { esc } from "../../../scripts/core/html";
import { nameArticles } from "../../../scripts/core/names";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import { mergeStrings } from "../../../scripts/core/udpipe-reader";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import { Wiktionary } from "../../../scripts/core/wiktionary";
import { annotations, CACHE, DATA, DPD_EXTRACT, SANSKRIT, WIKTIONARY } from "./fetch";
import type { AnnToken } from "./lib/ann";
import { cognate, POS, type DpdEntry } from "./lib/dpd";
import { muller } from "./lib/muller";
import { dhammapada, prose, verseSutta, WORD } from "./lib/vri";
import { NAMES } from "./names";
import { site } from "./site";

/** Word classes as the glossary heads its sections. */
const CLASS_NAMES: Readonly<Record<string, string>> = {
  NOUN: "noun", PROPN: "name", VERB: "verb", PRON: "pronoun", ADJ: "adjective", NUM: "number", ADV: "adverb",
  CCONJ: "conjunction", PART: "particle", ADP: "postposition", INTJ: "interjection",
};

/** Verse 359 has a second stanza, with craving where the first has desire, which Müller's English lacks. */
const EXTRA: Readonly<Record<number, string>> = {
  359: "[Fields are damaged by weeds, mankind is damaged by craving: therefore a gift bestowed on those who are free " +
    "from craving brings great reward.]",
};

/** How the lemma is used: its classes, and for each the glosses the annotation gives it. */
const lemmas = new Map<string, { lemma: string; name: boolean; upos: Map<string, { count: number; gloss?: string }> }>();

/** The glosses that the written words take in place of their lemma's default, filled in once the defaults are known. */
const inContext: { piece: Extract<Piece, unknown[]>; key: string; upos: string; gloss: string }[] = [];

function use(lemma: string, upos: string, gloss: string | undefined): void {
  const key = pack.fold(lemma);
  let known = lemmas.get(key);
  if (!known) lemmas.set(key, known = { lemma, name: true, upos: new Map() });
  let reading = known.upos.get(upos);
  if (!reading) known.upos.set(upos, reading = { count: 0 });
  reading.count++;
  reading.gloss ??= gloss;
  known.name &&= upos === "PROPN";
}

/** A line of the text as pieces: each word with the analyses of its parts, the rest as written. */
function pieces(line: string, tokens: readonly AnnToken[], table: AnalysisTable): Piece[] {
  const words = [...line.matchAll(WORD)];
  if (words.length !== tokens.length) {
    throw new Error(`${tokens[0]?.at}: ${tokens.length} tokens for the ${words.length} words of "${line}"`);
  }
  const out: Piece[] = [];
  let at = 0;
  words.forEach((match, i) => {
    const surface = match[0];
    if (match.index > at) out.push(line.slice(at, match.index));
    at = match.index + surface.length;
    const { parts } = tokens[i]!;
    const written = pack.searchKey(surface);
    const ids = parts.map(({ lemma, morph, segment: cut, gloss }) => {
      // The quotation mark that sandhi leaves inside a word is no part of its parts.
      const segment = cut?.replace(/[’”]/gu, "");
      pack.describeMorph(morph);
      use(lemma, parseMorph(morph).upos, gloss);
      return table.add(segment && (parts.length > 1 || pack.searchKey(segment) !== written)
        ? [lemma, morph, "e", segment] : [lemma, morph, "e"]);
    });
    const piece: Extract<Piece, unknown[]> = [surface, ids];
    const [part] = parts;
    if (parts.length === 1 && part!.gloss) {
      inContext.push({ piece, key: pack.fold(part!.lemma), upos: parseMorph(part!.morph).upos, gloss: part!.gloss });
    }
    out.push(piece);
  });
  if (at < line.length) out.push(line.slice(at));
  return mergeStrings(out);
}

/** A tab-separated data file's rows, without comments. */
const tsv = async (name: string): Promise<string[][]> =>
  (await Bun.file(join(DATA, name)).text()).split("\n").filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split("\t"));

const annotation = await annotations();
const titles = annotation.get("titles")!;
const notes = new Map((await tsv("notes.tsv")).map(([at, note]) => [at!, `<p>${esc(note!)}</p>`]));
const noted = new Set<string>();

/** The notes of a row's numbers, keyed in notes.tsv as `prefix` and the number. */
function noteKeys(prefix: string, numbers: readonly (string | number)[], work: Record<string, string>): string[] {
  const keys = numbers.map((n) => `${prefix}${n}`).filter((key) => notes.has(key));
  for (const key of keys) {
    work[key] = notes.get(key)!;
    noted.add(key);
  }
  return keys;
}

/** A title's heading units on both sides. */
function heading(id: string, pali: string, english: string, table: AnalysisTable): [SourceUnit, TextUnit] {
  const tokens = titles.get(id)?.[0];
  if (!tokens) throw new Error(`No annotation of the title ${pali}`);
  return [
    { key: `pli-t${id}`, kind: "head", lines: [pieces(pali, tokens, table)] },
    { key: `en-t${id}`, kind: "head", lines: [english] },
  ];
}

async function verses(): Promise<Work> {
  const chapters = dhammapada(await Bun.file(join(CACHE, "s0502m.mul.xml")).arrayBuffer());
  const english = muller(await Bun.file(join(CACHE, "muller.txt")).text());
  const text = annotation.get("dhp")!;
  const own: Record<string, string> = {};
  if (chapters.length !== english.length) throw new Error(`${chapters.length} chapters, Müller has ${english.length}`);
  const table = new AnalysisTable();
  const rows: Row[] = [];
  const outline: { cite: string; num: string; text: string }[] = [];
  chapters.forEach((chapter, c) => {
    const { title, verses: translated } = english[c]!;
    const pali = new Map(chapter.verses.map((verse) => [verse.n, verse]));
    const named = title.replace("Twin-Verses", "Twin Verses");
    outline.push({ cite: String(chapter.verses[0]!.n), num: String(chapter.n), text: named });
    translated.forEach(({ verses: numbers, text: rendering }, r) => {
      const paired = numbers.length > 1;
      const source: SourceUnit[] = [];
      const en: TextUnit[] = [];
      if (r === 0) {
        const [head, english] = heading(String(chapter.n), chapter.title, named, table);
        source.push(head);
        en.push(english);
      }
      for (const n of numbers) {
        const verse = pali.get(n);
        if (!verse) throw new Error(`Chapter ${chapter.n} has no verse ${n}`);
        pali.delete(n);
        const lines = text.get(String(n));
        if (!lines) throw new Error(`Dhp. ${n} is not annotated`);
        let line = 0;
        verse.stanzas.forEach((stanza, s) => {
          source.push({
            key: `pli-${n}-${s}`, kind: "stanza", ...(paired && s === 0 && { label: String(n) }),
            lines: stanza.map((written) => pieces(written, lines[line++] ?? [], table)),
          });
        });
        if (line !== lines.length) throw new Error(`Dhp. ${n}: ${lines.length} annotated lines for ${line}`);
      }
      const id = String(numbers[0]);
      const unit: TextUnit = {
        key: `en-${id}`, kind: "prose", ...(paired && { label: numbers.join(", ") }),
        lines: [rendering, ...numbers.flatMap((n) => EXTRA[n] ?? [])],
      };
      const keys = noteKeys("", numbers, own);
      if (keys.length) unit.notes = keys;
      en.push(unit);
      rows.push({ id, sides: { pli: source, en }, ...(paired && { holds: numbers.slice(1).map(String) }) });
    });
    if (pali.size) throw new Error(`Müller lacks verses ${[...pali.keys()].join(", ")} of chapter ${chapter.n}`);
  });
  return { slug: "dhammapada", rows, analyses: table.list, notes: own, outline };
}

const vri = async (file: string): Promise<ArrayBuffer> => Bun.file(join(CACHE, `${file}.mul.xml`)).arrayBuffer();

/** The Metta Sutta, a row per verse of Fausbøll's. */
async function metta(): Promise<Work> {
  const text = annotation.get("metta")!;
  const stanzas = verseSutta(await vri("s0505m"), "8. Mettasuttaṃ");
  const english = await tsv("metta.tsv");
  if (english.length !== stanzas.length) throw new Error(`Metta: ${stanzas.length} verses, ${english.length} in English`);
  const table = new AnalysisTable();
  const own: Record<string, string> = {};
  const rows = english.map(([id, rendering], i): Row => {
    const lines = text.get(id!);
    const written = stanzas[i]!;
    if (lines?.length !== written.length) throw new Error(`Metta ${id}: ${lines?.length} annotated lines for ${written.length}`);
    const source: SourceUnit[] = [
      { key: `pli-${id}`, kind: "stanza", lines: written.map((line, l) => pieces(line, lines[l]!, table)) },
    ];
    const unit: TextUnit = { key: `en-${id}`, kind: "prose", lines: [rendering!] };
    const keys = noteKeys("metta-", [id!], own);
    if (keys.length) unit.notes = keys;
    const en: TextUnit[] = [unit];
    if (i === 0) {
      const [head, title] = heading("metta", "Mettasuttaṃ", "Goodwill", table);
      source.unshift(head);
      en.unshift(title);
    }
    return { id: id!, sides: { pli: source, en } };
  });
  return { slug: "metta-sutta", rows, analyses: table.list, notes: own };
}

/** A prose sutta: the rows of data/<name>.tsv, which together must be the sutta's text. */
async function discourse(name: string, slug: string, file: string, subhead: string, title: string): Promise<Work> {
  const text = annotation.get(name)!;
  const written = await tsv(`${name}.tsv`);
  if (written.map(([, pali]) => pali).join(" ") !== prose(await vri(file), subhead)) {
    throw new Error(`${name}.tsv differs from the text of ${subhead}`);
  }
  const table = new AnalysisTable();
  const own: Record<string, string> = {};
  const rows = written.map(([id, pali, rendering], i): Row => {
    const source: SourceUnit[] = [
      { key: `pli-${id}`, kind: "prose", lines: [pieces(pali!, text.get(id!)?.flat() ?? [], table)] },
    ];
    const unit: TextUnit = { key: `en-${id}`, kind: "prose", lines: [rendering!] };
    const keys = noteKeys(`${name}-`, [id!], own);
    if (keys.length) unit.notes = keys;
    const en: TextUnit[] = [unit];
    if (i === 0) {
      const [head, english] = heading(name, subhead.replace(/^\d+\. /u, ""), title, table);
      source.unshift(head);
      en.unshift(english);
    }
    return { id: id!, sides: { pli: source, en } };
  });
  return { slug, rows, analyses: table.list, notes: own };
}

const works = [
  await verses(),
  await metta(),
  await discourse("first-sermon", "first-sermon", "s0305m", "1. Dhammacakkappavattanasuttaṃ", "Setting the Wheel in Motion"),
  await discourse("fire-sermon", "fire-sermon", "s0304m", "6. Ādittasuttaṃ", "On Fire"),
];
const lost = [...notes.keys()].filter((key) => !noted.has(key));
if (lost.length) throw new Error(`notes.tsv notes places that no row has: ${lost.join(", ")}`);

/** The default gloss of each lemma and class: glosses.tsv's, else the annotation's first, else another class's. */
const defaults = new Map<string, string>();
const chosen = new Map((await tsv("glosses.tsv")).map(([lemma, upos, gloss]) => [`${pack.fold(lemma!)} ${upos}`, gloss!]));
const items: GlossaryItem[] = [];
for (const [key, { lemma, upos }] of lemmas) {
  const other = [...upos.values()].find((reading) => reading.gloss)?.gloss;
  for (const [c, { gloss }] of upos) {
    const value = chosen.get(`${key} ${c}`) ?? gloss ?? other;
    chosen.delete(`${key} ${c}`);
    if (!value) continue;
    defaults.set(`${key} ${c}`, value);
    // A name's line in names.ts says more than a gloss would.
    if (c === "PROPN" && Object.hasOwn(NAMES, lemma)) continue;
    items.push({ head: lemma, pos: CLASS_NAMES[c]!, gloss: value, classes: [c] });
  }
}
if (chosen.size) throw new Error(`glosses.tsv glosses readings no word has: ${[...chosen.keys()].join(", ")}`);
for (const { piece, key, upos, gloss } of inContext) {
  if (gloss !== defaults.get(`${key} ${upos}`)) piece.push(0, gloss);
}
const glossary = buildGlossary(items, pack.fold, "pali glossary");

const sanskrit = new Set((await Bun.file(SANSKRIT).text()).split("\n"));
/** A word of the Sanskrit cognate, linked to the Sanskrit reader's glossary where that has it. */
const linked = (word: string): string => sanskrit.has(word)
  ? `<a href="#/sanskrit/glossary?q=${encodeURIComponent(word)}">${esc(word)}</a>` : esc(word);

function cognateHtml(written: string): string {
  const parsed = cognate(written);
  if (!parsed) return esc(written);
  const [word, root] = parsed;
  return root === undefined ? linked(word) : `${linked(word)} [${linked(root)}]`;
}

const dpd = Map.groupBy(
  (await Bun.file(DPD_EXTRACT).text()).split("\n").filter(Boolean).map((line) => JSON.parse(line) as DpdEntry),
  (entry) => pack.fold(entry.head),
);

/** The dictionary's headwords as one article: a section for each part of speech and derivation, verse citers first. */
function dpdArticle(head: string, entries: readonly DpdEntry[]): Article {
  const groups = Map.groupBy(entries, (e) => JSON.stringify([POS[e.pos]![0], e.construction, e.sanskrit]));
  const sections = [...groups.values()]
    .sort((a, b) => Number(b.some((e) => e.dhp)) - Number(a.some((e) => e.dhp)))
    .map((group): ArticleSection => {
      const { pos, construction, sanskrit: written } = group[0]!;
      const [label, classes] = POS[pos]!;
      const grammar = [
        construction && esc(construction),
        written && `Sanskrit ${cognateHtml(written)}`,
      ].filter(Boolean).join("; ");
      return {
        label: `<i>${label}</i> `,
        ...(grammar && { grammar: `(${grammar})` }),
        senses: group.map(({ meaning, literal }, i) => ({
          ...(group.length > 1 && { marker: `${i + 1})` }),
          gloss: literal ? `${esc(meaning)} (literally “${esc(literal)}”)` : esc(meaning),
        })),
        classes: [...classes],
      };
    });
  return { head, sections };
}

const wiktText = await Bun.file(WIKTIONARY).text();
// Entries with their own senses first, then whole entries, forms of other words included.
const wikt = new Wiktionary(wiktText, { fold: pack.fold, lemmasOnly: true });
const wiktForms = new Wiktionary(wiktText, { fold: pack.fold });

const records = new Map<string, DictHit>();
const without: string[] = [];
for (const [key, { lemma, name }] of lemmas) {
  const entries: Record<string, Article[]> = {};
  const glossed = glossary.get(key);
  if (glossed) entries.glossary = [glossed.article];
  const found = dpd.get(key);
  if (found) entries.dpd = [dpdArticle(lemma, found)];
  const article = wikt.article(key, name) ?? wiktForms.article(key, name);
  if (article) entries.wikt = article;
  if (Object.keys(entries).length) records.set(key, { entries });
  if (!name && !found) without.push(lemma);
}
// A written word's analyses are its parts, so a name joined to another word counts.
for (const [key, articles] of nameArticles(NAMES, works, "pli", pack.fold, undefined, undefined, true)) {
  records.set(key, { entries: { names: articles, ...records.get(key)?.entries } });
}

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const work of works) await outputs.writeWork(work);
for (const work of works) console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
await outputs.writeShards("lex", records);
await concordance.write(outputs, (lemma, morph) => briefGlossFor(pack, records.get(pack.fold(lemma)), { lemma, morph }));
console.log(`lemmas ${lemmas.size}, dictionary records ${records.size}, ` +
  `without a Digital Pāḷi Dictionary entry: ${without.join(", ") || "none"}`);
