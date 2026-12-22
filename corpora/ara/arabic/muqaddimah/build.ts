// Builds the Arabic shelf (reader `muqaddimah`) into generated/muqaddimah/. Run `READER=muqaddimah bun run fetch` first.
//
// Each text of sources.ts TEXTS gives works, and a work one row per row of its parser (lib/texts.ts). The Muqaddimah's
// nine works (the author's preface, the Introduction, the Book One preface and the six prefatory discussions) have one
// row per row of lib/openiti.ts: a paragraph of the edition (a long one cut at sentence ends into rows of at most about
// 250 words), a verse passage (a stanza, one line per verse line) or a heading. A row cut from the paragraph before it is
// marked `continues`, which the page shows by opening only the other rows with ¶ (WorkInfo.paragraphMarks). The Ifāda's
// (lib/lal.ts) are the edition's numbered sections: prose, a list (a stanza of lines without hemistichs) or prose that
// ends in verse (a prose unit, then a stanza). The Arabic is derived from the pinned OpenITI download and must equal,
// character for character, the text the CoNLL-U tags (paragraph by paragraph, verse line by verse line); the CoNLL-U,
// units.json and the Wiktionary extract are vendored and pinned by hash, so a reviewed replacement is a copy into data/
// and an update of the pins. A text's units.json may list only some of its works, in order (a text lands chapter by
// chapter); the site lists exactly the works of every units.json.
//
// The words. A written word is one piece with one analysis per syntactic word of its clitic cluster, as the Hebrew Bible
// edition gives a Hebrew word one analysis per morpheme; every analysis shows the word's own vocalized form (the edition
// has no vowels) as its segmented form. A lemma's root shows beside it in the word panel (DictHit.reading). Every
// lemma is looked up in Lane's Lexicon (by root) and Wiktionary (packs/ara/build/lexicon.ts); the build fails if too few
// words have an entry, and if an exception table of the Arabic pack went unused.
//
// The English is data/<text>/en/<unit>.tsv, one line per row of the unit, which the build requires: a missing, extra,
// repeated or misplaced row stops it. A row with verse lines separates them in its English with " / " and must have as
// many as the Arabic (after the prose, for a prose row that ends in verse). Verse lines that hold two hemistichs are
// marked `hemistichs`, which the page sets apart. Translator's notes are the optional data/<text>/notes.tsv (lib/units.ts
// readNotes): each line is a note on a row's English, shown as an `n` marker; a row it names must exist.
import { join } from "node:path";
import { LANE_ROOT_NOTE, loadAraLexicon } from "../../../../packs/ara/build/lexicon";
import { fold } from "../../../../packs/ara/spelling";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import type { Article, DictHit } from "../../../../src/lib/dict";
import { parseMorph } from "../../../../src/lib/morph";
import { Annotator, type Occurrence } from "./lib/annotate";
import { parseUnit } from "./lib/conllu";
import { countWords, type OitiRow, type OitiWork } from "./lib/openiti";
import { readPinned } from "../../../../scripts/core/pins";
import { CACHE, DATA, readText, textData } from "./lib/texts";
import { loadUnits, noteHtml, readEnglish, readNotes, type UnitInfo, type UnitsFile } from "./lib/units";
import { site } from "./site";
import { CONLLU_SHA, DERIVED, TEXT_IDS, WIKTIONARY_SHA, type TextId } from "./sources";

/**
 * Share of each work's words, names, foreign words and numerals in digits apart, whose lemma must have an entry in Lane
 * or Wiktionary. A floor under the figure the pack's author measured on CAMeL's unpatched lemmas for the whole text (97.4%
 * of tokens): it fails a build whose Wiktionary extract or Lane directory was made for other lemmas (a stale cache or a
 * replaced CoNLL-U), and the figures printed below show where the real value stands.
 */
const MIN_COVERAGE = 0.9;

interface TextData {
  id: TextId;
  units: UnitsFile;
  notes: Map<string, string[]>;
  works: OitiWork[];
}

/** The shelf's annotator, over Lane and the Wiktionary extract: one for every work of the Arabic reader. */
export async function loadAnnotator(): Promise<Annotator> {
  const wiktionary = join(DATA, "wiktionary.json");
  await readPinned(wiktionary, WIKTIONARY_SHA, "data/wiktionary.json");
  return new Annotator(await loadAraLexicon({ laneDir: join(CACHE, DERIVED.lane), wiktionary }));
}

export async function build(an: Annotator): Promise<{ works: Work[]; summary: string[] }> {
const texts: TextData[] = [];
for (const id of TEXT_IDS) {
  const units = await loadUnits(id);
  const works = await readText(id);
  const slugs = works.map((work) => work.slug);
  const listed = units.works.map((work) => slugs.indexOf(work.slug));
  if (listed.some((at, i) => at < 0 || (i > 0 && at <= listed[i - 1]!))) {
    throw new Error(`data/${id}/units.json lists works that the download does not have, in this order: ${units.works.map((work) => work.slug).join(" ")}`);
  }
  texts.push({ id, units, notes: await readNotes(id, new Set(units.units.flatMap((unit) => unit.pids))), works });
}
const listedWorks = texts.flatMap((text) => text.units.works);
if (site.works.map((work) => work.slug).join() !== listedWorks.map((work) => work.slug).join()) {
  throw new Error("The site lists other works than the texts' units.json");
}
for (const [index, work] of listedWorks.entries()) {
  if (site.works[index]!.english.replaceAll("’", "'") !== work.title_en) {
    throw new Error(`${work.slug}: the site's English title "${site.works[index]!.english}" is not units.json's "${work.title_en}"`);
  }
}

const rowsOf = new Map<string, OitiRow>(texts.flatMap((text) => text.works.flatMap((work) => work.rows.map((row) => [row.pid, row] as const))));

/** Verse lines that are each two hemistichs, " ... " apart (not the lines of a list). */
const hemistichs = (lines: readonly string[]): boolean => lines.every((line) => line.includes(" ... "));

/**
 * The English of a row, split at " / ": one line for prose or a heading, a line per verse line of a verse row, and the
 * prose and then a line per verse line for a prose row that ends in verse.
 */
function englishLines(row: OitiRow, text: string): string[] {
  const lines = text.split(" / ");
  const expected = row.kind === "verse" ? row.lines!.length : 1 + (row.lines?.length ?? 0);
  if (lines.length !== expected) {
    throw new Error(`${row.pid}: the English has ${lines.length} parts apart by " / ", the ${row.kind} row ${expected}`);
  }
  return lines;
}

/**
 * One unit's rows: the Arabic with its analyses, beside the English. Checks the CoNLL-U against the download. The
 * translator's notes of its rows are added to `workNotes`, keyed "<pid>-n<k>" for the row's k-th note.
 */
async function buildUnit(text: TextData, unit: UnitInfo, table: AnalysisTable, workNotes: Record<string, string>): Promise<Row[]> {
  const name = `data/${text.id}/conllu/${unit.id}.conllu`;
  const paragraphs = parseUnit(
    await readPinned(join(textData(text.id), "conllu", `${unit.id}.conllu`), CONLLU_SHA[`${text.id}/${unit.id}`]!, name),
    unit.id,
  );
  let at = 0;
  while (at < Math.max(paragraphs.length, unit.pids.length) && paragraphs[at]?.pid === unit.pids[at]) at++;
  if (at < Math.max(paragraphs.length, unit.pids.length)) {
    throw new Error(`${unit.id}: the CoNLL-U has ${paragraphs.length} paragraphs and units.json ${unit.pids.length}; they differ at ` +
      `${paragraphs[at]?.pid ?? "its end"} (CoNLL-U) and ${unit.pids[at] ?? "its end"} (units.json)`);
  }
  const english = await readEnglish(text.id, unit);
  const continues = new Set(unit.continues);
  let words = 0;
  const rows = paragraphs.map((paragraph): Row => {
    const row = rowsOf.get(paragraph.pid);
    if (!row) throw new Error(`${paragraph.pid}: the download has no such row`);
    if (paragraph.text !== row.text) {
      throw new Error(`${paragraph.pid}: the CoNLL-U text ${JSON.stringify(paragraph.text.slice(0, 80))} is not the download's ${JSON.stringify(row.text.slice(0, 80))}`);
    }
    if ((unit.headings[row.pid] !== undefined) !== (row.kind === "head") || (row.kind === "head" && unit.headings[row.pid] !== row.level)) {
      throw new Error(`${row.pid}: units.json and the download disagree on whether the row is a heading, and its level`);
    }
    if (continues.has(row.pid) !== (row.continues === true)) {
      throw new Error(`${row.pid}: units.json and the download disagree on whether the row carries on the paragraph before it`);
    }
    words += countWords(row.text);
    const key = String(row.n);
    const noteKeys = (text.notes.get(row.pid) ?? []).map((note, index) => {
      const noteKey = `${row.pid}-n${index + 1}`;
      workNotes[noteKey] = `<p>${noteHtml(note)}</p>`;
      return noteKey;
    });
    const noted = noteKeys.length ? { notes: noteKeys } : {};
    const verseLines = (sentences: typeof paragraph.sentences): SourceUnit["lines"] => {
      sentences.forEach((sentence, i) => {
        if (sentence.text !== row.lines![i]) throw new Error(`${sentence.id}: the CoNLL-U verse line is not the download's`);
      });
      return sentences.map((sentence) => an.pieces([sentence], table));
    };
    const parts = englishLines(row, english.get(row.pid)!);
    if (row.kind === "verse") {
      if (paragraph.sentences.length !== row.lines!.length) throw new Error(`${row.pid}: ${paragraph.sentences.length} sentences for ${row.lines!.length} verse lines`);
      const arabic: SourceUnit = {
        key: `ar-${key}`, kind: "stanza", ...(hemistichs(row.lines!) ? { hemistichs: true } : {}), lines: verseLines(paragraph.sentences),
      };
      const translation: TextUnit = { key: `en-${key}`, kind: "stanza", stichic: true, lines: parts, ...noted };
      return { id: key, sides: { ar: [arabic], en: [translation] } };
    }
    const kind = row.kind === "head" ? "head" : "prose";
    const verse = row.lines ?? [];
    const proseSentences = paragraph.sentences.slice(0, paragraph.sentences.length - verse.length);
    if (!proseSentences.length) throw new Error(`${row.pid}: ${paragraph.sentences.length} sentences, ${verse.length} of them verse lines and none prose`);
    const arabic: SourceUnit[] = [{ key: `ar-${key}`, kind, lines: [an.pieces(proseSentences, table)] }];
    const translation: TextUnit[] = [{ key: `en-${key}`, kind, lines: parts.slice(0, 1), ...noted }];
    if (verse.length) {
      arabic.push({ key: `ar-${key}-verse`, kind: "stanza", ...(hemistichs(verse) ? { hemistichs: true } : {}), lines: verseLines(paragraph.sentences.slice(proseSentences.length)) });
      translation.push({ key: `en-${key}-verse`, kind: "stanza", stichic: true, lines: parts.slice(1) });
    }
    return { id: key, ...(row.continues ? { continues: true as const } : {}), sides: { ar: arabic, en: translation } };
  });
  if (words !== unit.words) throw new Error(`${unit.id}: ${words} words in the rows, units.json says ${unit.words}`);
  return rows;
}

const works: Work[] = [];
for (const text of texts) {
  for (const info of text.units.works) {
    const source = text.works.find((work) => work.slug === info.slug)!;
    an.begin(info.slug);
    const table = new AnalysisTable();
    const rows: Row[] = [];
    const workNotes: Record<string, string> = {};
    for (const id of info.units) rows.push(...await buildUnit(text, text.units.units.find((unit) => unit.id === id)!, table, workNotes));
    if (rows.map((row) => row.id).join() !== source.rows.map((row) => String(row.n)).join()) {
      throw new Error(`${info.slug}: the units' rows are not the download's rows of the work`);
    }
    works.push({ slug: info.slug, rows, analyses: table.list, notes: workNotes });
  }
}

const allRows = works.flatMap((work) => work.rows);
return {
  works,
  summary: [`rows: ${allRows.length} (${allRows.filter((row) => row.continues).length} carrying on the paragraph before); ` +
    `translator's notes: ${texts.reduce((sum, text) => sum + [...text.notes.values()].reduce((count, list) => count + list.length, 0), 0)}`],
};
}

/** The dictionary records, concordance glosses and coverage figures of every word `an` has annotated. */
export function dictionary(an: Annotator): {
  records: Map<string, DictHit>;
  glossFor: (lemma: string, morph: string) => string;
  summary: string[];
} {
const lexicon = an.lexicon;
// One record per folded lemma: Lane's and Wiktionary's entries for each (root, class) the lemma occurs with, the most
// frequent first, and the lemma's root as its reading.
const byLemma = new Map<string, Occurrence[]>();
for (const occurrence of an.occurrences.values()) {
  const list = byLemma.get(occurrence.lemma);
  if (list) list.push(occurrence);
  else byLemma.set(occurrence.lemma, [occurrence]);
}
// Lane's articles for a word it has no article of (laneMatch "root") are its root's first articles. They are shown, with a
// note saying so (DictHit.notes), only in a record where no word has articles of its own: else they are left out.
const ownLane = new Set<string>();
for (const { lemma, lookup } of an.occurrences.values()) {
  if (lookup?.laneMatch && lookup.laneMatch !== "root") ownLane.add(fold(lemma));
}
const records = new Map<string, DictHit>();
const glosses = new Map<string, string>();
const lemmaGlosses = new Map<string, string>();
let withRoot = 0;
for (const [lemma, occurrences] of byLemma) {
  occurrences.sort((a, b) => b.count - a.count);
  const key = fold(lemma);
  const hit: DictHit = records.get(key) ?? { entries: {} };
  for (const { upos, lookup } of occurrences) {
    if (!lookup) continue;
    for (const [id, articles] of Object.entries(lookup.entries) as [string, Article[] | undefined][]) {
      if (!articles) continue;
      if (id === "lane" && lookup.laneMatch === "root" && ownLane.has(key)) continue;
      // Lane leaves proper names out: what he has under the letters of a word that is only ever a name is another word.
      if (id === "lane" && occurrences.every((occurrence) => occurrence.upos === "PROPN")) continue;
      const have = new Set((hit.entries[id] ?? []).map((article) => article.head));
      hit.entries[id] = [...hit.entries[id] ?? [], ...articles.filter((article) => !have.has(article.head))];
    }
    if (lookup.via && !hit.via) hit.via = lookup.via;
    if (lookup.laneMatch === "root" && !ownLane.has(key)) hit.notes = { lane: LANE_ROOT_NOTE };
    if (lookup.gloss) {
      if (!glosses.has(`${lemma}\t${upos}`)) glosses.set(`${lemma}\t${upos}`, lookup.gloss);
      if (!lemmaGlosses.has(lemma)) lemmaGlosses.set(lemma, lookup.gloss);
    }
  }
  const root = occurrences.map((occurrence) => lexicon.root(lemma, occurrence.root, occurrence.upos)).find(Boolean);
  if (root && !hit.reading) {
    hit.reading = `root ${root}`;
    withRoot++;
  }
  if (Object.keys(hit.entries).length || hit.reading) records.set(key, hit);
}
// A lemma's gloss in another class stands in for a missing one, except for a name, which is not the common word.
const glossFor = (lemma: string, morph: string): string => {
  const { upos } = parseMorph(morph);
  return glosses.get(`${lemma}\t${upos}`) ?? (upos === "PROPN" ? "" : lemmaGlosses.get(lemma) ?? "");
};

const unusedLexicon = lexicon.unused();
if (unusedLexicon.length) throw new Error(`Exception-table entries of the Arabic pack that nothing used: ${unusedLexicon.join(", ")}`);

const topMissing = (missing: ReadonlyMap<string, number>, count: number): [string, number][] => [...missing].sort((a, b) => b[1] - a[1]).slice(0, count);
for (const [slug, tally] of an.tallies) {
  const coverage = tally.common ? tally.commonWithEntry / tally.common : 1;
  if (coverage < MIN_COVERAGE) {
    const top = topMissing(tally.missing, 40).map(([lemma, n]) => `${lemma} (${n})`).join(", ");
    throw new Error(`${slug}: only ${(100 * coverage).toFixed(2)}% of common words have a Lane or Wiktionary entry; most frequent without: ${top}`);
  }
}

const summary: string[] = [];
for (const [slug, tally] of an.tallies) {
  const missing = topMissing(tally.missing, 15).map(([lemma, n]) => `${lemma} ${n}`).join(", ");
  summary.push(`${slug}: written words ${tally.written} (${tally.multiword} with clitics), syntactic words ${tally.words}, names ${tally.names}, foreign ${tally.foreign}`);
  summary.push(`${slug}: common words with an entry: ${tally.commonWithEntry} of ${tally.common} (${tally.common ? ((100 * tally.commonWithEntry) / tally.common).toFixed(2) : "–"}%); ` +
    `lemmas ${tally.covered.size} of ${tally.lemmas.size}; lemmas without an entry: ${tally.missing.size}, most frequent: ${missing}`);
}
summary.push(`lemmas ${byLemma.size} (${withRoot} with a root); ` +
  `dictionary records: ${records.size} (${[...records.values()].filter((hit) => hit.notes).length} with Lane's root articles only)`);
return { records, glossFor, summary };
}
