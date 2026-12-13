// Builds the Septuagint for the Greek Bible reader (corpora/grc/greek-bible/build.ts).
//
// The Greek is Rahlfs's Septuagint as Greek Wikisource prints it, with its punctuation and capitals, each word joined
// to its lemma and grammar in lxx-morph (lib/align.ts; packs/grc/build/lxxmorph.ts), one row for each verse as
// lxx-morph numbers it, in Rahlfs's order (alignment.ts). The English is Brenton's, verse by verse (lib/brenton.ts):
// by number, and by the words where his numbers part from Rahlfs's. Each lemma's dictionary record holds its entries
// in the Middle Liddell and the LSJ (packs/grc/build/lookup.ts).
import { join } from "node:path";
import { pack as greek } from "../../../../packs/grc";
import { lookUpLemmas } from "../../../../packs/grc/build/lookup";
import { lxxHeadwords, lxxMorph } from "../../../../packs/grc/build/lxxmorph";
import { GRC_CACHE, LSJ_PARTS, lsjFile } from "../../../../packs/grc/build/sources";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { type BibleState, cached, type CollectionBuild } from "../common";
import { CHAPTERS, DIFFERENCES, ENGLISH_ORDER, ENGLISH_ZONES, MOVES, ODES_ORDER, REPAIRS, UNPRINTED } from "./alignment";
import { FIXES, fixWord, LEMMAS, NO_ENTRY } from "./annotation";
import { BOOKS, type Book } from "./books";
import { alignBook, type Item } from "./lib/align";
import {
  Associations, type BrentonVerse, englishWords, greekLemmas, joinVerses, parseBrenton, placeEnglish, type Split,
  splitBook,
} from "./lib/brenton";
import { type LxxWord, readLxxMorph } from "./lib/lxxmorph";
import { readRahlfs, repairPage } from "./lib/rahlfs";
import { BRENTON_FILE, lxxMorphFile, PSALMS, psalmFile, wikisourceFile } from "./sources";

/** Share of tokens other than names whose lemma must have a dictionary entry. */
const MIN_COVERAGE = 0.995;

const read = cached("septuagint");

const INTRO = [
  "Alfred Rahlfs’s <i>Septuaginta</i> (Stuttgart, 1935) gives the Greek Old Testament mainly from the three great " +
    "codices, Vaticanus, Sinaiticus and Alexandrinus. The Greek here is his text as Greek Wikisource transcribes it, " +
    "each word with its lemma and its grammar from Seth Kushniryk’s analysis, lxx-morph.",
  "The English is Sir Lancelot Brenton’s translation (1844), made from the Sixtine edition (Rome, 1587), whose text " +
    "differs from Rahlfs’s now and then; for the books outside the Hebrew Bible, the edition used here mostly has the " +
    "King James Version’s Apocrypha. Words in square brackets are words the translators supplied. Rows are Rahlfs’s " +
    "verses.",
];

/** A book's verses of Brenton in the order of Rahlfs's (alignment.ts ENGLISH_ORDER). */
function reorder(file: string, verses: readonly BrentonVerse[]): readonly BrentonVerse[] {
  const blocks = ENGLISH_ORDER[file];
  if (!blocks) return verses;
  const at = (ref: string) => {
    const i = verses.findIndex((verse) => verse.ref === ref);
    if (i < 0) throw new Error(`${file}: Brenton has no ${ref} to order by`);
    return i;
  };
  const out = blocks.flatMap(([from, to]) => verses.slice(at(from), to ? at(to) + 1 : verses.length));
  if (out.length !== verses.length || new Set(out).size !== out.length) throw new Error(`${file}: ENGLISH_ORDER does not take each verse once`);
  return out;
}

/** The words of the book's page, in Rahlfs's order. */
async function printedWords(book: Book) {
  const wikitext = book.file === "psalms-lxx"
    ? (await Promise.all(Array.from({ length: PSALMS }, (_, i) => read(psalmFile(i + 1))))).join("\n")
    : await read(wikisourceFile(book.file));
  const words = readRahlfs(repairPage(wikitext, REPAIRS[book.file] ?? [], book.page));
  if (book.file !== "odes") return words;
  const chapters = [...new Set(words.map((word) => word.chapter))];
  if (chapters.toSorted().join() !== ODES_ORDER.toSorted().join()) throw new Error(`Odes: the page has chapters ${chapters.join(", ")}`);
  return ODES_ORDER.flatMap((chapter) => words.filter((word) => word.chapter === chapter));
}

/** A word's text: what stands before the word, the word (with an elision mark), and the punctuation after it. */
function splitWord(text: string): [before: string, word: string, after: string] {
  const match = /^([^\p{L}]*)(.*?[\p{L}\p{M}][\p{M}’ʼ᾿]*)([^\p{L}\p{M}]*)$/u.exec(text);
  if (!match) throw new Error(`Wikisource: no word in "${text}"`);
  return [match[1]!, match[2]!, match[3]!];
}

interface BookText {
  book: Book;
  /** Row ids of the verses: "1.1", "24.22a"; Rahlfs's chapters (alignment.ts CHAPTERS). */
  ids: string[];
  items: Item[][];
  lemmas: Set<string>[];
  english: readonly BrentonVerse[];
  split?: Split;
}

export async function build(state: BibleState): Promise<CollectionBuild> {
  const brenton = parseBrenton(await read(BRENTON_FILE));
  const usedFixes = new Set<string>();
  const usedUnprinted = new Set<string>();
  const problems: string[] = [];
  const associations = new Associations();
  const texts: BookText[] = [];
  let joined = 0;

  for (const book of BOOKS) {
    const verses = readLxxMorph(await read(lxxMorphFile(book.file)), book.file, MOVES[book.file] ?? []).map((verse) => {
      const at = `${book.file} ${verse.ref}`;
      let words = verse.words;
      if (Object.hasOwn(UNPRINTED, at)) {
        const k = words.findIndex((word) => word.surface === UNPRINTED[at]);
        if (k < 0) throw new Error(`${at} has no word ${UNPRINTED[at]}`);
        usedUnprinted.add(at);
        words = words.toSpliced(k, 1);
      }
      return { ref: verse.ref, words: words.map((word) => fixWord(book.file, verse.ref, word, usedFixes)) };
    });
    const aligned = alignBook(book.title, await printedWords(book), verses, DIFFERENCES[book.file] ?? {});
    joined += aligned.joined;
    problems.push(...aligned.unlisted.map((difference) => `${book.file} ${difference}`));
    for (const [ref, listed] of Object.entries(DIFFERENCES[book.file] ?? {})) {
      for (const d of listed) {
        if (!aligned.met.has(`${ref} ${d.printed}|${d.analysed}`)) problems.push(`${book.file} ${ref}: "${d.printed}" | "${d.analysed}" is listed but not met`);
      }
    }
    const ids = verses.map(({ ref }) => {
      const [chapter, verse] = ref.split(":") as [string, string];
      return `${CHAPTERS[book.file]?.[chapter] ?? chapter}.${verse}`;
    });
    if (new Set(ids).size !== ids.length) throw new Error(`${book.file}: two verses have one number`);
    const lemmas = verses.map((verse) => greekLemmas(verse.words.map((word) => word.lemma)));

    let english: readonly BrentonVerse[] = [];
    let split: Split | undefined;
    if (book.brenton) {
      english = reorder(book.file, brenton.get(book.brenton) ?? []);
      if (!english.length) throw new Error(`Brenton has no book ${book.brenton}`);
      split = splitBook(book.title, ids, english, ENGLISH_ZONES[book.file] ?? []);
      for (const [g, matched] of split.matched) {
        associations.learn(lemmas[g]!, new Set(matched.flatMap((e) => [...englishWords(english[e]!.text)])));
      }
    } else if (ENGLISH_ZONES[book.file] || ENGLISH_ORDER[book.file]) {
      throw new Error(`${book.file} has no English to join`);
    }
    texts.push({ book, ids, items: aligned.items, lemmas, english, split });
  }
  if (problems.length) throw new Error(`The page and lxx-morph differ where alignment.ts does not say:\n${problems.join("\n")}`);
  const unused = [
    ...Object.keys(FIXES).filter((key) => !usedFixes.has(key)),
    ...Object.keys(LEMMAS).filter((lemma) => !usedFixes.has(lemma)),
    ...Object.keys(UNPRINTED).filter((at) => !usedUnprinted.has(at)),
  ];
  if (unused.length) throw new Error(`Repairs that no word used: ${unused.join(", ")}`);

  const lemmaTokens = new Map<string, number>();
  const works: Work[] = [];
  let englishAlone = 0;
  let greekAlone = 0;
  let stretched = 0;

  for (const { book, ids, items, lemmas, english, split } of texts) {
    const analyses = new AnalysisTable();
    const analyze = (word: LxxWord, form: string): number => {
      const morph = lxxMorph(word.pos, word.parsing, word.lemma);
      if (!state.labelled.has(morph)) {
        greek.describeMorph(morph); // Throws on any word class, feature or value without an English label.
        state.labelled.add(morph);
      }
      lemmaTokens.set(word.lemma, (lemmaTokens.get(word.lemma) ?? 0) + 1);
      const analysis: [string, string, "e"] = [word.lemma, morph, "e"];
      state.paradigms.use(analysis);
      state.paradigms.attest(form, [analysis]);
      return analyses.add(analysis);
    };
    /** A verse's units: its headings, and its words with what the page prints between them. */
    const greekUnits = (verse: readonly Item[], id: string): SourceUnit[] => {
      const units: SourceUnit[] = [];
      let line: Piece[] = [];
      const text = (s: string) => {
        if (!s) return;
        if (typeof line.at(-1) === "string") line[line.length - 1] += s;
        else line.push(s);
      };
      const flush = () => {
        if (line.length) units.push({ key: `grc-${id}-${units.length}`, kind: "prose", lines: [line] });
        line = [];
      };
      for (const item of verse) {
        if (item.kind === "title") {
          flush();
          units.push({ key: `grc-${id}-${units.length}`, kind: "head", lines: [[item.text]] });
          continue;
        }
        if (line.length) text(" ");
        if (item.kind === "text") {
          text(item.text);
          continue;
        }
        const [before, form, after] = splitWord(item.text);
        text(before);
        line.push([form, [analyze(item.word, form)]]);
        text(after);
      }
      flush();
      return units;
    };

    const join = split && ((stretch: Split["stretches"][number]) => {
      stretched += stretch.english.length;
      return joinVerses(
        stretch.greek.map((g) => ({ ref: ids[g]!.replace(".", ":"), lemmas: lemmas[g]! })),
        stretch.english.map((e) => ({ ref: english[e]!.ref, words: englishWords(english[e]!.text) })),
        associations,
      );
    });
    const placed = split && join ? placeEnglish(split, ids, english, join) : ids.map((id, greek) => ({ greek, id, english: [] }));
    const rows: Row[] = placed.map(({ greek: g, id, english: verses }) => {
      if (g === undefined) englishAlone++;
      else if (book.brenton && !verses.length) greekAlone++;
      return {
        id,
        sides: {
          grc: g === undefined ? [] : greekUnits(items[g]!, id),
          en: verses.map((e): TextUnit => ({ key: `en-${english[e]!.ref}`, kind: "prose", lines: [english[e]!.text] })),
        },
      };
    });

    const zones = ENGLISH_ZONES[book.file];
    const notes = [
      ...book.brenton ? [] : [`Brenton does not translate ${book.title}, so the Greek stands alone.`],
      ...zones === "whole"
        ? ["Brenton orders or numbers the verses of this book otherwise than Rahlfs, so his verses are matched to Rahlfs’s " +
          "by their words."]
        : zones
          ? [`In ${zones.length === 1 ? "chapter" : "chapters"} ${new Intl.ListFormat("en").format(zones.map(String))}, where ` +
            "Brenton orders or numbers the verses otherwise than Rahlfs, his verses are matched to Rahlfs’s by their words."]
          : [],
    ];
    works.push({
      slug: book.slug, rows, analyses: analyses.list, notes: {},
      intro: notes.length ? [INTRO[0]!, `${INTRO[1]} ${notes.join(" ")}`] : INTRO,
    });
  }

  // Names may have no entry, and so may the Hebrew words the Septuagint transliterates, which Rahlfs prints without
  // accents (χερουβιν, αλληλουια).
  const isName = (lemma: string) => /^\p{Lu}/u.test(lemma) || !/[\u0300\u0301\u0342]/u.test(lemma.normalize("NFD"));
  const lookups = await lookUpLemmas({
    lemmaTokens, read: (rel) => Bun.file(join(GRC_CACHE, rel)).text(), homeric: new Set(), noEntry: NO_ENTRY,
    minCoverage: MIN_COVERAGE, names: isName, related: lxxHeadwords,
    files: { liddell: "middle-liddell.xml", lsj: lsjFile, lsjParts: LSJ_PARTS },
  });

  return {
    works,
    lookups,
    summary: [
      `words the page breaks in two: ${joined}; Brenton's verses joined by their words: ${stretched}, rows of Brenton ` +
        `alone: ${englishAlone}, verses of Rahlfs without Brenton's: ${greekAlone}`,
    ],
  };
}
