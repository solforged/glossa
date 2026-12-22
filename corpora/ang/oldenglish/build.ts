// Builds the Old English edition into generated/oldenglish/. Run `READER=oldenglish bun run fetch` first.
// The Old English is ISWOC's text and annotation: Apollonius of Tyre by chapter (translated by Thorpe, cut at the
// chapters: alignment.ts) and the Gospel of Mark by verse (the King James Version). Every reading is explained by
// Bosworth–Toller, Wiktionary, the names dictionary, or the work's own glossary.
// Beowulf uses Slade's facing edition and a contextual annotation based on the Electronic Beowulf glossary.
import { join } from "node:path";
import type { Article, DictHit } from "../../../src/lib/dict";
import { parseMorph } from "../../../src/lib/morph";
import { pack as ang } from "../../../packs/ang";
import { BtDictionary, readBtCsv } from "../../../packs/ang/build/bt";
import { Lexicon } from "../../../packs/ang/build/lexicon";
import { iswocMorph } from "../../../packs/ang/build/morph";
import { ParadigmBuilder } from "../../../packs/ang/build/paradigms";
import { Wiktionary } from "../../../packs/ang/build/wiktionary";
import type { OldEnglishParadigm } from "../../../packs/ang/paradigm";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { parseKjvBook } from "../../../scripts/core/kjv";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import { mergeDictRecords } from "../../../scripts/core/pack";
import { parseProiel, proielPieces, type ProielDivision, type ProielToken } from "../../../scripts/core/proiel";
import type { Analysis, Piece, Row, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import { JOINED_VERSES, splitThorpe, type Paragraph } from "./alignment";
import { CACHE } from "./fetch";
import { buildBeowulf } from "./lib/beowulf";
import { readGlossary } from "./lib/beowulf-glossary";
import { createBeowulfWords } from "./lib/beowulf-words";
import { addWorkDictionary, dictionaryConcordance } from "./lib/dictionary";
import { parseSlade } from "./lib/slade";
import { parseThorpe } from "./lib/thorpe";
import { NAMES } from "./names";
import { site } from "./site";
import { esc } from "../../../scripts/core/html";
import { nameSense } from "../../../scripts/core/names";

const read = (rel: string) => Bun.file(join(CACHE, rel)).text();

const wiktionary = await read("wiktionary.jsonl");
const bt = new BtDictionary(readBtCsv(await read("bosworth-toller.csv")));
const wikt = new Wiktionary(wiktionary);
const lexicon = new Lexicon(bt, wikt);
const apt = parseProiel(await read("iswoc/apt.xml"));
const wscp = parseProiel(await read("iswoc/wscp.xml"));
const thorpe = parseThorpe(await read("thorpe.json"));
/** The number of verses in each chapter of the King James Mark: 678 verses. */
const MARK_CHAPTER_VERSES: readonly number[] = [45, 28, 35, 41, 43, 56, 37, 38, 50, 52, 33, 44, 37, 72, 47, 20];
const kjv = parseKjvBook(await read("kjv.txt"), "The Gospel According to Saint Mark", "The Gospel According to Saint Luke", MARK_CHAPTER_VERSES);

// ---- Analyses and pieces ----------------------------------------------------------------------------------------
const labelled = new Set<string>();
/** Tokens by where their lemma's entry comes from; the build checks that words that are not names nearly all have Bosworth–Toller's. */
const coverage = { bt: 0, wikt: 0, none: 0, names: 0, foreign: 0, joined: 0 };
/** Each name as shown (keyed by its fold) and the works that use it, for the names dictionary. */
const names = new Map<string, { lemma: string; works: Set<string> }>();
let slug = "";

function analysis(token: ProielToken, segment?: string): Analysis {
  const morph = iswocMorph(token);
  const upos = parseMorph(morph).upos;
  if (!labelled.has(morph)) {
    ang.describeMorph(morph); // Throws on any word class, feature or value without an English label.
    labelled.add(morph);
  }
  const resolved = lexicon.resolve(token.lemma, token.pos, upos);
  if (upos === "PROPN") {
    coverage.names++;
    const key = ang.fold(resolved.lemma);
    const name = names.get(key) ?? { lemma: resolved.lemma, works: new Set() };
    name.works.add(slug);
    names.set(key, name);
  } else if (token.pos === "F-") coverage.foreign++;
  else coverage[resolved.source]++;
  return segment === undefined ? [resolved.lemma, morph, "e"] : [resolved.lemma, morph, "e", segment];
}

/** A line's pieces: each written word (ne + wæs written næs is one, with both analyses), then what ISWOC prints after it. */
const pieces = (tokens: readonly ProielToken[], analyses: AnalysisTable): Piece[] =>
  proielPieces(tokens, (token, segment) => analyses.add(analysis(token, segment)), coverage);

// ---- Apollonius of Tyre -----------------------------------------------------------------------------------------
const CHAPTERS = 22;

/** Thorpe's paragraphs as units; each footnote gets a key in `notes`. */
function translation(key: string, paragraphs: readonly Paragraph[], notes: Record<string, string>, kind: TextUnit["kind"]): TextUnit[] {
  return paragraphs.map((paragraph, i): TextUnit => {
    const keys = paragraph.notes.map((note) => {
      const noteKey = `thorpe-note-${Object.keys(notes).length + 1}`;
      notes[noteKey] = `<p>${esc(note.text)}</p>`;
      return noteKey;
    });
    return { key: `${key}-${i + 1}`, kind, lines: [paragraph.text], ...(keys.length ? { notes: keys } : {}) };
  });
}

function buildApollonius(): Work {
  slug = "apollonius-of-tyre";
  const analyses = new AnalysisTable();
  const [title, ...chapters] = apt.divisions as [ProielDivision, ...ProielDivision[]];
  if (chapters.length !== CHAPTERS || title.sentences.length !== 1) {
    throw new Error(`Apollonius has ${apt.divisions.length} divisions; expected a title and ${CHAPTERS} chapters`);
  }
  const english = splitThorpe(thorpe);
  const notes: Record<string, string> = {};
  const lines = (division: ProielDivision, n: number): Piece[][] => {
    if (division.title !== `Chapter ${n}`) throw new Error(`Division ${n} is "${division.title}"`);
    for (const token of division.sentences.flatMap((sentence) => sentence.tokens)) {
      if (token.citation !== String(n)) throw new Error(`ISWOC token ${token.id} cites ${token.citation} in chapter ${n}`);
    }
    return division.sentences.map((sentence) => pieces(sentence.tokens, analyses));
  };

  const rows = chapters.map((division, i): Row => {
    const n = i + 1;
    const source: SourceUnit[] = [];
    const target: TextUnit[] = [];
    // The title sentence is chapter 0 in the treebank; it heads chapter 1.
    if (n === 1) {
      source.push({ key: "apt-title", kind: "head", lines: lines(title, 0) });
      target.push(...translation("thorpe-title", english.title, notes, "head"));
    }
    source.push({ key: `apt-${n}`, kind: "prose", lines: lines(division, n) });
    target.push(...translation(`thorpe-${n}`, english.chapters[i]!, notes, "prose"));
    return { id: String(n), sides: { ang: source, en: target } };
  });
  return { slug, rows, analyses: analyses.list, notes, intro: APOLLONIUS_INTRO };
}

// ---- The Gospel of Mark -----------------------------------------------------------------------------------------
function buildMark(): Work {
  slug = "mark";
  const analyses = new AnalysisTable();

  // Each verse's tokens, a line for each of ISWOC's sentences that has some (a sentence may run across verses).
  const verses = new Map<string, ProielToken[][]>();
  let last: [number, number] = [0, 0];
  for (const division of wscp.divisions.filter((d) => d.title.startsWith("Mark "))) {
    for (const sentence of division.sentences) {
      for (let start = 0; start < sentence.tokens.length;) {
        const cite = sentence.tokens[start]!.citation;
        let end = start;
        while (sentence.tokens[end]?.citation === cite) end++;
        const [chapter, verse] = (/^MARK (\d+)\.(\d+)$/u.exec(cite) ?? []).slice(1).map(Number) as [number, number];
        if (!chapter || !verse) throw new Error(`Unexpected citation ${cite}`);
        if (chapter < last[0] || (chapter === last[0] && verse < last[1])) throw new Error(`${cite} is out of order`);
        last = [chapter, verse];
        const id = `${chapter}.${verse}`;
        verses.set(id, [...verses.get(id) ?? [], sentence.tokens.slice(start, end)]);
        start = end;
      }
    }
  }
  const ids = kjv.map((verse) => `${verse.chapter}.${verse.verse}`);
  const missing = ids.filter((id) => !verses.has(id));
  if (missing.join() !== JOINED_VERSES.join()) throw new Error(`ISWOC lacks verses ${missing.join(", ")}; expected ${JOINED_VERSES.join(", ")}`);
  const strays = [...verses.keys()].filter((id) => !ids.includes(id));
  if (strays.length) throw new Error(`ISWOC verses without a King James verse: ${strays.join(", ")}`);

  const rows: Row[] = [];
  for (const { chapter, verse, text } of kjv) {
    const id = `${chapter}.${verse}`;
    const english: TextUnit = { key: `kjv-${chapter}-${verse}`, kind: "prose", lines: [text] };
    const tokens = verses.get(id);
    if (!tokens) {
      (rows.at(-1)!.sides.en as TextUnit[]).push(english);
      continue;
    }
    rows.push({
      id,
      sides: {
        ang: [{ key: `wscp-${chapter}-${verse}`, kind: "prose", lines: tokens.map((line) => pieces(line, analyses)) }],
        en: [english],
      },
    });
  }
  return { slug, rows, analyses: analyses.list, notes: {}, intro: MARK_INTRO };
}

const APOLLONIUS_INTRO = [
  "<i>Apollonius of Tyre</i> is the Old English version of the Latin <i>Historia Apollonii regis Tyri</i>, a romance " +
    "of riddles, shipwrecks and recognitions. It survives in one eleventh-century manuscript, Cambridge, Corpus Christi " +
    "College 201, which has lost part of the story. The Old English here is Peter Goolden’s edition (1958) as annotated " +
    "in the ISWOC treebank, and it ends where the first part of the Old English breaks off, in the king’s speech to " +
    "Apollonius; the Old English that resumes later is not in the treebank.",
  "The treebank divides the text into a title sentence and 22 chapters. They are this reader’s rows, and the title " +
    "stands above chapter 1. Thorpe’s translation (1834) is not divided that way, so each row’s English is his text " +
    "cut at the clause that translates the chapter’s first words. A sentence can therefore run across a row boundary, " +
    "and a row can end with a comma.",
  "Thorpe numbered the pages of the Old English in brackets; the numbers are removed. Where the Old English breaks off " +
    "he goes on with a translation of the Latin; this reader stops where the Old English stops. His footnotes are kept " +
    "(the <i>n</i> buttons). The Wikisource transcription misreads the scan in a few places (<i>hut</i> for <i>but</i>, " +
    "<i>und</i> for <i>and</i>); seven such misreadings are corrected.",
];

const MARK_INTRO = [
  "The West-Saxon Gospels are the Gospels in English of about the year 1000, translated from the Latin Vulgate. The " +
    "Old English here is Walter W. Skeat’s edition of Corpus Christi College 140 as annotated in the ISWOC treebank.",
  "The English is the King James Version, which translates the Greek, not this Old English: the two differ in wording " +
    "and sometimes in what a verse contains. Rows are verses, cited as ISWOC cites them; they have the same chapters and " +
    `verse counts as the King James Version. Verses ${JOINED_VERSES.slice(0, -1).join(", ")} and ` +
    `${JOINED_VERSES.at(-1)} run on in the verse before, whose row holds the English of both.`,
];

const prose = [buildApollonius(), buildMark()];
const unused = lexicon.unused();
if (unused.length) throw new Error(`Exception tables that no token used: ${unused.join(", ")}`);

// Every name has a line in the names glossary, and every line a name.
const described = new Map(Object.entries(NAMES).map(([lemma, gloss]) => [ang.fold(lemma), gloss]));
const undescribed = [...names].filter(([key]) => !described.has(key)).map(([, name]) => name.lemma);
if (undescribed.length) throw new Error(`Names without a line in names.ts: ${undescribed.join(", ")}`);
const unnamed = [...described.keys()].filter((key) => !names.has(key));
if (unnamed.length) throw new Error(`names.ts describes names that no token has: ${unnamed.join(", ")}`);

const native = coverage.bt + coverage.wikt + coverage.none;
if (coverage.bt <= 0.99 * native) throw new Error(`Primary lookup found only ${coverage.bt} of ${native} native prose readings in Bosworth–Toller`);

const glossaryXml = new TextDecoder("iso-8859-1").decode(await Bun.file(join(CACHE, "beowulf-gloss.xml")).arrayBuffer());
const overrideFiles = await Promise.all(["1", "1062", "2123"].map(async (start) => {
  const path = `data/beowulf/${start}.tsv`;
  return { path, text: await Bun.file(join(import.meta.dir, path)).text() };
}));
const beowulfWords = createBeowulfWords(readGlossary(glossaryXml), overrideFiles, bt, wikt);
const beowulf = buildBeowulf(parseSlade(await read("beowulf.html")), beowulfWords);
const glossaryFiles = await Promise.all(["nouns-a-g", "nouns-h-r", "nouns-s-th", "modifiers", "verbs-function", "names"].map(async (name) => {
  const path = `data/beowulf/lexicon/${name}.tsv`;
  return { path, text: await Bun.file(join(import.meta.dir, path)).text() };
}));
const proseFiles = await Promise.all(["content", "function", "foreign"].map(async (name) => {
  const path = `data/prose/lexicon/${name}.tsv`;
  return { path, text: await Bun.file(join(import.meta.dir, path)).text(), ...(name === "foreign" ? { foreign: true as const } : {}) };
}));
const works = [...prose, beowulf];
if (works.map((work) => work.slug).join() !== site.works.map((work) => work.slug).join()) {
  throw new Error("The Old English build and site list different works");
}

// Keep the primary prose lookup separate until its senses have been checked: poem records may use other spellings.
const proseRecords = lexicon.records();
for (const [key, name] of names) {
  const hit: DictHit = proseRecords.get(key) ?? { entries: {} };
  const article: Article = { head: name.lemma, works: [...name.works], sections: [{ senses: [{ gloss: nameSense(described.get(key)!) }] }] };
  proseRecords.set(key, { ...hit, entries: { ...hit.entries, names: [article] } });
}
const records = new Map<string, DictHit>();
mergeDictRecords(records, proseRecords);
mergeDictRecords(records, beowulfWords.records);
const poemDictionary = addWorkDictionary("beowulf", [beowulf], glossaryFiles, records, bt, wikt);
const proseDictionary = addWorkDictionary("prose", prose, proseFiles, proseRecords, bt, wikt);
mergeDictRecords(records, proseRecords);
const { glossFor, classFor } = dictionaryConcordance(proseDictionary, poemDictionary);

// Only contextual readings attest forms: the ISWOC and Beowulf annotations.
const paradigms = new ParadigmBuilder();
for (const work of works) {
  for (const analysis of work.analyses) paradigms.use(analysis);
  for (const row of work.rows) for (const units of Object.values(row.sides)) for (const unit of units) {
    if (!("lines" in unit)) continue;
    for (const line of unit.lines) for (const piece of line) {
      if (typeof piece !== "string" && Array.isArray(piece)) paradigms.attest(piece[0], piece[1].map((id) => work.analyses[id]!));
    }
  }
}
const tables = new Map<string, OldEnglishParadigm[]>();
for (const paradigm of paradigms.build(wiktionary)) {
  const key = ang.fold(paradigm.lemma);
  tables.set(key, [...tables.get(key) ?? [], paradigm]);
}
const tableCount = (source: OldEnglishParadigm["source"]) => [...tables.values()].flat().filter((p) => p.source === source).length;

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const work of works) await outputs.writeWork(work);
for (const work of prose) console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
const proseConcordanceSize = concordance.size;
const poemCounts = concordance.addWork(beowulf.slug, beowulf.rows, beowulf.analyses);
console.log(`beowulf: ${beowulf.rows.length} lines, ${poemCounts.words} words; ` +
  `annotated ${poemCounts.annotated}, dictionary hits ${poemCounts.parsed} (${beowulf.analyses.length} analyses checked)`);
await outputs.writeShards("lex", records);
await outputs.writeShards("para", tables);
await concordance.write(outputs, glossFor, classFor);

const percent = (n: number, of: number) => `${((100 * n) / of).toFixed(2)}%`;
console.log(`prose: ${native + coverage.names + coverage.foreign} readings with substantive senses ` +
  `(${native} native, ${coverage.names} names, ${coverage.foreign} foreign); ${coverage.joined} joined written forms`);
console.log(`prose primary lookup: Bosworth–Toller ${coverage.bt} of ${native} native readings (${percent(coverage.bt, native)})`);
console.log(`prose: labelled morphologies ${labelled.size}; dictionary keys ${proseRecords.size}; concordance lemmas ${proseConcordanceSize}`);
console.log(`lemmas found only with or without the prefix ge-: ${lexicon.prefixed.length}`);
console.log(`inflection tables: ${tableCount("wiktionary")} from Wiktionary, ${tableCount("edition")} of attested forms only`);
