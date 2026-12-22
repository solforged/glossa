// Builds the Old French edition into generated/oldfrench/. Run `READER=oldfrench bun run fetch` first.
// The Chanson de Roland is a work with a row per laisse, cited by laisse and line ("Rol. 133.1761"): Moignet's verses
// beside Scott-Moncrieff's laisse. Aucassin et Nicolette is a work with a row per sung section and per paragraph of
// prose: Roques's text beside Lang's. Both take the treebank's lemmas and word classes, the lemma shown as its Old
// French headword (data/words.tsv, data/names.tsv). A word the treebank leaves out takes data/untagged.tsv's reading or
// the form's usual one elsewhere. Every word's dictionary record holds the glossary's line and, but for names,
// Wiktionary's Old French entry or else its French one.
import { join } from "node:path";
import { pack } from "../../../packs/fro";
import { paradigm, type FormEntry } from "../../../packs/fro/build/paradigms";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import { Wiktionary } from "../../../scripts/core/wiktionary";
import type { Article, ArticleSection, DictHit } from "../../../src/lib/dict";
import { esc } from "../../../scripts/core/html";
import { parseMorph } from "../../../src/lib/morph";
import type { Paradigm } from "../../../src/lib/paradigm";
import { AUCASSIN, CACHE, DATA, MOIGNET, WIKTIONARY, WIKTIONARY_FR } from "./fetch";
import { modernLemma, oldKeys } from "./lib/dictionary";
import { readGlossary, type Entry } from "./lib/glossary";
import { paragraphRows, parseLang } from "./lib/lang";
import { parseSections, parseText, type Laisse } from "./lib/text";
import { englishNumber, parseTranslation } from "./lib/translation";
import { align, readTreebank, WORD, type Part, type TreeWord } from "./lib/treebank";
import { TREEBANK_FILES } from "./sources";
import { site } from "./site";

/** A text's parts: the laisse or section each begins at, and its title. */
type Parts = readonly (readonly [at: number, title: string])[];
const ROLAND_PARTS: Parts = [
  [1, "Ganelon’s treason"], [53, "The rearguard"], [93, "The battle of Roncevaux"],
  [128, "The horn and Roland’s death"], [177, "Charles avenges the rearguard"], [189, "Baligant"],
  [268, "Alde and the trial of Ganelon"],
];
const AUCASSIN_PARTS: Parts = [
  [1, "Aucassin loves Nicolete"], [4, "Both are shut up"], [8, "War and a broken promise"],
  [12, "Nicolete escapes"], [18, "The shepherds"], [24, "In the forest"], [28, "Torelore"],
  [34, "Parted, and Cartage"], [40, "Beaucaire again"],
];

const read = (path: string) => Bun.file(path).text();
const glossary = await readGlossary(DATA);
const laisses = parseText(await read(MOIGNET));
const english = parseTranslation(await read(join(CACHE, "scott-moncrieff.txt")));
if (laisses.length !== 291 || english.length !== 291) throw new Error(`${laisses.length} laisses, ${english.length} in English`);
const { title, sections } = parseSections(await read(AUCASSIN));
const lang = parseLang(await read(join(CACHE, "lang.txt")));
if (sections.length !== 41 || lang.length !== 41 || sections.some((section, i) => section.verse !== lang[i]!.verse)) {
  throw new Error(`Aucassin: ${sections.length} sections, ${lang.length} in English, or verse and prose out of step`);
}
const files = await Promise.all(TREEBANK_FILES.map((file) => read(join(CACHE, file))));
const roland = readTreebank(files, "Roland_1100_verse");
const aucassin = readTreebank(files, "Aucassin_early13_verse-prose");

/** A form's commonest reading in the treebank, for the words it leaves out. */
const usual = new Map<string, Map<string, { parts: Part[]; count: number }>>();
for (const word of [...roland, ...aucassin]) {
  const key = word.surface.match(WORD)?.join("").toLowerCase() ?? "";
  const readings = usual.get(key) ?? new Map<string, { parts: Part[]; count: number }>();
  usual.set(key, readings);
  const reading = word.parts.map((part) => `${part.lemma} ${part.morph}`).join(" + ");
  const held = readings.get(reading);
  if (held) held.count++;
  else readings.set(reading, { parts: word.parts, count: 1 });
}
/** data/untagged.tsv: verse, word, then "lemma morphology" for each of its parts. */
const untagged = new Map((await read(join(DATA, "untagged.tsv"))).split("\n").filter(Boolean).map((line) => {
  const [verse, word, ...fields] = line.split("\t");
  const parts: Part[] = fields.map((field) => {
    const space = field.indexOf(" ");
    return { lemma: field.slice(0, space), morph: field.slice(space + 1) };
  });
  return [`${verse}\t${word!.toLowerCase()}`, parts];
}));
const usedUntagged = new Set<string>();

/** A stretch of a text as it is written: where it stands, and whether the reader shows it. */
interface Passage {
  ref: string;
  text: string;
  shown: boolean;
}
let words = 0;
let supplied = 0;
/** The readings of the shown words of a text's passages, in order. */
function readPassages(passages: readonly Passage[], tree: readonly TreeWord[]): Part[][] {
  const written = passages.flatMap(({ ref, text, shown }) => (text.match(WORD) ?? []).map((word) => ({ ref, word, shown })));
  const aligned = align(written.map((w) => w.word), tree);
  return written.flatMap(({ ref, word, shown }, i): Part[][] => {
    if (!shown) return [];
    words++;
    const own = aligned[i]!;
    if (own.length) return [own.flatMap((treeWord) => treeWord.parts)];
    supplied++;
    const key = `${ref}\t${word.toLowerCase()}`;
    const hand = untagged.get(key);
    if (hand) {
      usedUntagged.add(key);
      return [hand];
    }
    const known = [...usual.get(word.toLowerCase())?.values() ?? []].sort((a, b) => b.count - a.count)[0];
    if (!known) throw new Error(`${ref}: no reading for "${word}" (add it to data/untagged.tsv)`);
    return [known.parts];
  });
}
const rolandReadings = readPassages(laisses.flatMap((laisse) => laisse.verses.map((verse): Passage =>
  ({ ref: verse.label, text: verse.text, shown: true }))), roland);
// The treebank has the title and the headings too.
const aucassinReadings = readPassages([{ ref: "A", text: title, shown: false }, ...sections.flatMap((section) => [
  { ref: `A${section.n}`, text: section.heading, shown: false },
  ...section.lines.map((text, i): Passage => ({ ref: `A${section.n}.${i + 1}`, text, shown: true })),
])], aucassin);
const unusedUntagged = [...untagged.keys()].filter((key) => !usedUntagged.has(key));
if (unusedUntagged.length) throw new Error(`untagged.tsv lines no word used: ${unusedUntagged.join(", ")}`);

/** A treebank lemma as the reader shows it: its glossary entry, a name's where the word is tagged as one. */
const usedEntries = new Set<Entry>();
function entryOf({ lemma, morph }: Part): Entry {
  const proper = parseMorph(morph).upos === "PROPN";
  const entry = (proper ? glossary.names.get(lemma) : undefined) ?? glossary.words.get(lemma) ?? glossary.names.get(lemma);
  if (!entry) throw new Error(`no glossary line for the lemma ${lemma} (${morph})`);
  usedEntries.add(entry);
  return entry;
}

interface Headword {
  head: string;
  /** Treebank lemmas shown under it, with their word classes and occurrences. */
  lemmas: Map<string, { entry: Entry; classes: Map<string, number>; count: number }>;
}
const headwords = new Map<string, Headword>();
function note(part: Part, entry: Entry): void {
  const upos = parseMorph(part.morph).upos;
  const headword = headwords.get(entry.head) ?? { head: entry.head, lemmas: new Map() };
  headwords.set(entry.head, headword);
  const held = headword.lemmas.get(part.lemma) ?? { entry, classes: new Map<string, number>(), count: 0 };
  headword.lemmas.set(part.lemma, held);
  held.classes.set(upos, (held.classes.get(upos) ?? 0) + 1);
  held.count++;
}

const described = new Set<string>();
let table = new AnalysisTable();
let readings: readonly Part[][] = [];
let at = 0;
/** A verse's or paragraph's pieces: its words with their analyses, and the text between them. */
function pieces(text: string): Piece[] {
  const out: Piece[] = [];
  let end = 0;
  for (const match of text.matchAll(WORD)) {
    if (match.index > end) out.push(text.slice(end, match.index));
    const ids = readings[at++]!.map((part) => {
      const entry = entryOf(part);
      if (!described.has(part.morph)) {
        pack.describeMorph(part.morph); // Throws on any word class, feature or value without an English label.
        described.add(part.morph);
      }
      note(part, entry);
      return table.add([entry.head, part.morph, "e"]);
    });
    out.push([match[0], ids]);
    end = match.index + match[0].length;
  }
  if (end < text.length) out.push(text.slice(end));
  return out;
}

/** A laisse's verses in runs of consecutive numbers; a row of dots or a doubled verse stands alone. */
function units(laisse: Laisse): SourceUnit[] {
  const out: SourceUnit[] = [];
  let run: SourceUnit | undefined;
  laisse.verses.forEach((verse, i) => {
    const n = /^\d+$/u.test(verse.label) ? Number(verse.label) : undefined;
    if (n !== undefined && run && run.firstLine! + run.lines.length === n) {
      run.lines.push(pieces(verse.text));
      return;
    }
    const unit: SourceUnit = {
      key: `v${laisse.n}-${i}`, kind: "stanza",
      ...n === undefined ? verse.label ? { label: verse.label.replace("-", "–") } : {} : { firstLine: n },
      lines: [pieces(verse.text)],
    };
    out.push(unit);
    run = n === undefined ? undefined : unit;
  });
  return out;
}

/** A text as a work: its words' readings taken in order by `rows`, its parts as the outline. */
function work(slug: string, own: readonly Part[][], build: () => Row[], parts: Parts, last: number,
  cite: (rows: readonly Row[], at: number) => string): Work {
  table = new AnalysisTable();
  readings = own;
  at = 0;
  const rows = build();
  if (at !== own.length) throw new Error(`${slug}: ${own.length} readings, ${at} words in the rows`);
  const outline = parts.map(([start, title], p) => ({
    cite: cite(rows, start),
    // A word joiner keeps the contents from breaking the range at its dash.
    num: `${start}–\u2060${(parts[p + 1]?.[0] ?? last + 1) - 1}`,
    text: title,
  }));
  return { slug, rows, analyses: table.list, notes: {}, outline };
}

const works: Work[] = [
  work("roland", rolandReadings, () => laisses.map((laisse): Row => {
    const first = laisse.verses.find((verse) => /^\d+$/u.test(verse.label))!.label;
    const { lines } = english[englishNumber(laisse.n) - 1]!;
    // No label or heading of its own, so that his lines stand level with the verses.
    const en: TextUnit[] = [{ key: `en${laisse.n}`, kind: "stanza", stichic: true, lines }];
    return { id: `${laisse.n}.${first}`, sides: { fro: units(laisse), en } };
  }), ROLAND_PARTS, laisses.length, (rows, start) => rows[start - 1]!.id),
  work("aucassin", aucassinReadings, () => sections.flatMap((section, i): Row[] => {
    const { blocks } = lang[i]!;
    const n = section.n;
    if (section.verse) {
      const fro: SourceUnit[] = [{ key: `s${n}`, kind: "stanza", firstLine: 1, lines: section.lines.map(pieces) }];
      const en = blocks.map((lines, b): TextUnit => ({ key: `en${n}-${b}`, kind: "stanza", stichic: true, lines }));
      return [{ id: `${n}.1`, sides: { fro, en } }];
    }
    return paragraphRows(n, section.lines.length, blocks.length).map(({ from, fr, en }): Row => ({
      id: `${n}.${from + 1}`,
      sides: {
        fro: section.lines.slice(from, from + fr).map((text, p): SourceUnit =>
          ({ key: `p${n}-${from + p}`, kind: "prose", lines: [pieces(text)] })),
        en: blocks.slice(...en).map((lines, p): TextUnit => ({ key: `en${n}-${en[0] + p}`, kind: "prose", lines })),
      },
    }));
  }), AUCASSIN_PARTS, sections.length, (rows, start) => rows.find((row) => row.id === `${start}.1`)!.id),
];

const unused = [...glossary.words, ...glossary.names].filter(([, entry]) => !usedEntries.has(entry)).map(([lemma]) => lemma);
if (unused.length) throw new Error(`glossary lines no word used: ${unused.join(", ")}`);

// Dictionary records, keyed by the fold of the headword shown.
const old = await read(WIKTIONARY);
const oldLemmas = new Wiktionary(old, { fold: pack.fold, lemmasOnly: true });
const oldAll = new Wiktionary(old, { fold: pack.fold });
const modern = new Wiktionary(await read(WIKTIONARY_FR), { fold: pack.fold });
const formEntries = new Map<string, FormEntry[]>();
for (const line of old.split("\n")) {
  if (!line) continue;
  const entry = JSON.parse(line) as FormEntry;
  const key = pack.fold(entry.word);
  formEntries.set(key, [...formEntries.get(key) ?? [], entry]);
}

const records = new Map<string, DictHit>();
const tables = new Map<string, Paradigm[]>();
const glosses = new Map<string, { classes: Map<string, number>; gloss: string }[]>();
const coverage = { old: 0, modern: 0, glossary: 0, names: 0 };
for (const { head, lemmas } of headwords.values()) {
  const key = pack.fold(head);
  const own = [...lemmas].sort((a, b) => b[1].count - a[1].count);
  const tokens = own.reduce((sum, [, lemma]) => sum + lemma.count, 0);
  const name = own.every(([, lemma]) => lemma.classes.has("PROPN"));
  glosses.set(head, own.map(([, { entry, classes }]) => ({ classes, gloss: entry.gloss })));

  // The glossary's article: a section for each lemma under the headword, its senses the gloss and, for a name, the note.
  const record = records.get(key) ?? { entries: {} };
  records.set(key, record);
  const sections = own.map(([, { entry, classes }]): ArticleSection => ({
    senses: [{ gloss: esc(entry.gloss) }, ...entry.note ? [{ gloss: esc(entry.note) }] : []],
    classes: [...classes.keys()],
  }));
  record.entries.glossary = [...record.entries.glossary ?? [], { head, sections }];
  if (name) {
    coverage.names += tokens;
    continue;
  }

  const spellings = [...new Set(own.flatMap(([lemma]) => oldKeys(glossary, lemma, head)))];
  const articles = (dictionary: Wiktionary, keys: readonly string[]): Article[] =>
    keys.flatMap((k) => dictionary.article(k) ?? []);
  const found = spellings.flatMap((k) => oldLemmas.article(k) ?? oldAll.article(k) ?? []);
  if (found.length) {
    record.entries.wikt = [...record.entries.wikt ?? [], ...found];
    coverage.old += tokens;
  } else {
    const french = articles(modern, [...new Set(own.map(([lemma]) => pack.fold(modernLemma(lemma))))]);
    if (french.length) {
      record.entries["wikt-fr"] = [...record.entries["wikt-fr"] ?? [], ...french];
      coverage.modern += tokens;
    } else coverage.glossary += tokens;
  }

  // The tables of the classes the headword's words have.
  const classes = new Set(own.flatMap(([, lemma]) => [...lemma.classes.keys()]));
  const wanted = [...classes.has("NOUN") ? ["noun"] : [], ...classes.has("VERB") || classes.has("AUX") ? ["verb"] : []];
  for (const pos of wanted) {
    const table = spellings.flatMap((k) => formEntries.get(k) ?? []).filter((entry) => entry.pos === pos)
      .map((entry) => paradigm(entry, head)).find(Boolean);
    if (table) tables.set(key, [...tables.get(key) ?? [], table]);
  }
}

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const w of works) {
  await outputs.writeWork(w);
  console.log(statsLine(w.slug, w.rows.length, concordance.addWork(w.slug, w.rows, w.analyses)));
}
await outputs.writeShards("lex", records);
await outputs.writeShards("para", tables);
await concordance.write(outputs, (lemma, morph) => {
  const upos = parseMorph(morph).upos;
  const own = glosses.get(lemma) ?? [];
  return (own.find((l) => l.classes.has(upos)) ?? own[0])?.gloss ?? "";
});

const total = coverage.old + coverage.modern + coverage.glossary + coverage.names;
const percent = (n: number) => `${((100 * n) / total).toFixed(1)}%`;
console.log(`words ${words}, readings not the treebank's ${supplied}; headwords ${headwords.size}`);
console.log(`dictionary by occurrences: Old French Wiktionary ${percent(coverage.old)}, French only ` +
  `${percent(coverage.modern)}, glossary only ${percent(coverage.glossary)}, names ${percent(coverage.names)}; ` +
  `inflection tables ${[...tables.values()].flat().length}; concordance lemmas ${concordance.size}`);
