// Builds the Septuagint for the Greek Bible reader (corpora/grc/greek-bible/build.ts).
//
// The Greek is Rahlfs's Septuagint as Greek Wikisource prints it, with its punctuation and capitals, each word joined
// to its lemma and grammar in lxx-morph (lib/align.ts; packs/grc/build/lxxmorph.ts), one row for each verse as
// lxx-morph numbers it, in Rahlfs's order (alignment.ts). The English is Brenton's, verse by verse (lib/brenton.ts):
// by number, and by the words where his numbers part from Rahlfs's. Each lemma's dictionary record holds its entries
// in the Middle Liddell and the LSJ (packs/grc/build/lookup.ts). Rahlfs prints the Hebrew names without accents: a
// name the New Testament or Dodson's lexicon has is listed under their spelling, with Dodson's entry, and any other that
// the reader's names.ts does not describe is glossed with Brenton's form of it (lib/names.ts).
import { join } from "node:path";
import type { Article } from "../../../../src/lib/dict";
import { pack as greek } from "../../../../packs/grc";
import { lookUpLemmas } from "../../../../packs/grc/build/lookup";
import { lxxHeadwords, lxxMorph } from "../../../../packs/grc/build/lxxmorph";
import { GRC_CACHE, LSJ_PARTS, lsjFile } from "../../../../packs/grc/build/sources";
import { lemmaSpelling, letters } from "../../../../packs/grc/build/spellings";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { esc } from "../../../../scripts/core/html";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { type BibleState, cached, type CollectionBuild, type Names } from "../common";
import { NAMES } from "../names";
import { CHAPTERS, DIFFERENCES, ENGLISH_ORDER, ENGLISH_ZONES, MOVES, ODES_ORDER, PLACED, REPAIRS, UNPRINTED } from "./alignment";
import { FIXES, fixWord, LEMMAS, NO_ENTRY } from "./annotation";
import { BOOKS, type Book } from "./books";
import { alignBook, type Item } from "./lib/align";
import {
  Associations, type BrentonVerse, englishWords, greekLemmas, joinVerses, parseBrenton, placeEnglish, type Split,
  splitBook,
} from "./lib/brenton";
import { type LxxWord, readLxxMorph } from "./lib/lxxmorph";
import { brentonNames, type NamedVerse } from "./lib/names";
import { readRahlfs, repairPage } from "./lib/rahlfs";
import { redivide } from "./lib/redivide";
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
    "verses; where Brenton divides a passage otherwise, his clauses stand beside the Greek they translate.",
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

/** The reader's own English for a row: a line "id⇥text" of english/<slug>.tsv, its heading a line "id⇥# heading". */
interface OwnEnglish {
  head?: string;
  text?: string;
}

/** A book's rows of the reader's own English, by row id; a book may have none. */
async function ownEnglish(slug: string): Promise<Map<string, OwnEnglish>> {
  const file = Bun.file(join(import.meta.dir, "english", `${slug}.tsv`));
  const rows = new Map<string, OwnEnglish>();
  if (!(await file.exists())) return rows;
  for (const line of (await file.text()).split("\n")) {
    if (!line) continue;
    const [id, value] = line.split("\t") as [string, string | undefined];
    if (!value) throw new Error(`english/${slug}.tsv: no text on "${line}"`);
    const row = rows.get(id) ?? {};
    const part = value.startsWith("# ") ? "head" : "text";
    if (row[part] !== undefined) throw new Error(`english/${slug}.tsv: two lines for ${id}`);
    row[part] = part === "head" ? value.slice(2) : value;
    rows.set(id, row);
  }
  return rows;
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

/** A capitalized lemma short of its marks, without accent (Αζαριας) or a first vowel's breathing (Ιεροσόλυμα). */
const bareName = (lemma: string): boolean => {
  const marked = lemma.normalize("NFD");
  return /^\p{Lu}/u.test(marked)
    && (!/[\u0300\u0301\u0342]/u.test(marked) || (/^[ΑΕΗΙΟΥΩ]/u.test(marked) && !/[\u0313\u0314]/u.test(marked)));
};

export async function build(state: BibleState, names: Names): Promise<CollectionBuild> {
  /** By a name's bare letters, how often lxx-morph writes each of its spellings with all their marks. */
  const fullSpellings = new Map<string, Map<string, number>>();
  /**
   * A lemma as the reader lists it: a name short of its marks takes the spelling the New Testament or Dodson gives it,
   * or else the one lxx-morph most often writes in full (Ραγουηλ and Ραγουήλ are one).
   */
  const listed = (lemma: string): string => {
    const spelled = lemmaSpelling(lemma);
    if (!bareName(spelled)) return spelled;
    const key = letters(spelled);
    const full = [...fullSpellings.get(key) ?? []].sort((a, b) => b[1] - a[1])[0]?.[0];
    return names.get(key)?.lemma ?? full ?? spelled;
  };
  const namedVerses: NamedVerse[] = [];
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
    for (const { words } of verses) {
      for (const { lemma } of words) {
        const spelled = lemmaSpelling(lemma);
        if (!/^\p{Lu}/u.test(spelled) || bareName(spelled)) continue;
        const key = letters(spelled);
        const spellings = fullSpellings.get(key) ?? new Map<string, number>();
        fullSpellings.set(key, spellings.set(spelled, (spellings.get(spelled) ?? 0) + 1));
      }
    }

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
  let redivided = 0;

  // Each book's verses joined, by number and by words; then what every joined row teaches goes into dividing them again.
  const joinedRows = texts.map(({ book, ids, lemmas, english, split }) => {
    if (!split) return ids.map((id, greek) => ({ greek, id, english: [] }));
    const placed = placeEnglish(split, ids, english, (stretch) => {
      stretched += stretch.english.length;
      return joinVerses(
        stretch.greek.map((g) => ({ ref: ids[g]!.replace(".", ":"), lemmas: lemmas[g]! })),
        stretch.english.map((e) => ({ ref: english[e]!.ref, words: englishWords(english[e]!.text) })),
        associations,
      );
    });
    for (const [ref, id] of Object.entries(PLACED[book.file] ?? {})) {
      const alone = placed.findIndex((row) => row.greek === undefined && row.english.some((e) => english[e]!.ref === ref));
      const to = placed.find((row) => row.greek !== undefined && row.id === id);
      if (alone < 0 || !to) throw new Error(`${book.file}: Brenton's ${ref} does not stand alone to be placed at ${id}`);
      to.english = [...placed[alone]!.english, ...to.english].toSorted((a, b) => a - b);
      placed.splice(alone, 1);
    }
    return placed;
  });
  const learnt = new Associations();
  texts.forEach(({ lemmas, english }, b) => {
    for (const { greek, english: verses } of joinedRows[b]!) {
      if (greek !== undefined && verses.length) {
        learnt.learn(lemmas[greek]!, new Set(verses.flatMap((e) => [...englishWords(english[e]!.text)])));
      }
    }
  });

  for (const [b, { book, items, lemmas, english }] of texts.entries()) {
    const analyses = new AnalysisTable();
    const analyze = (word: LxxWord, form: string): number => {
      const morph = lxxMorph(word.pos, word.parsing, word.lemma);
      if (!state.labelled.has(morph)) {
        greek.describeMorph(morph); // Throws on any word class, feature or value without an English label.
        state.labelled.add(morph);
      }
      const lemma = listed(word.lemma);
      lemmaTokens.set(lemma, (lemmaTokens.get(lemma) ?? 0) + 1);
      const analysis: [string, string, "e"] = [lemma, morph, "e"];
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

    const portions = redivide(
      joinedRows[b]!,
      (g) => ({ lemmas: lemmas[g]!, length: items[g]!.reduce((total, item) => total + item.text.length + 1, 0) }),
      english.map((verse) => verse.text),
      learnt,
    );
    const mine = await ownEnglish(book.slug);
    /** How many rows each verse of Brenton has been set in so far: the second and later portions take a number. */
    const set = new Map<number, number>();
    const rows: Row[] = joinedRows[b]!.map(({ greek: g, id, english: verses }, r) => {
      const own = portions[r]!;
      const written = mine.get(id);
      mine.delete(id);
      if (g === undefined) englishAlone++;
      else if (book.brenton && !own.length && !written) greekAlone++;
      if (own.map(({ english: e }) => e).join() !== verses.join() || own.some(({ english: e, text }) => text !== english[e]!.text)) {
        redivided++;
      }
      if (g !== undefined && own.length) {
        const named = items[g]!.flatMap((item) => (item.kind === "word" ? [listed(item.word.lemma)] : []))
          .filter((lemma) => /^\p{Lu}/u.test(lemma));
        namedVerses.push({ names: new Set(named), english: own.map(({ text }) => text).join(" ") });
      }
      // A verse whose words the dealing out gave wholly to another says where they stand.
      const gone = !own.length && verses.length
        ? joinedRows[b]!.find((_, other) => portions[other]!.some(({ english: e }) => e === verses[0]))!.id
        : undefined;
      let en: TextUnit[];
      if (written) {
        if (!written.text) throw new Error(`english/${book.slug}.tsv: ${id} has a heading alone`);
        en = [{ key: `en-${id}`, kind: "prose", lines: [written.text] }];
        if (written.head) en.unshift({ key: `en-${id}-head`, kind: "head", lines: [written.head] });
      } else if (gone) {
        en = [{ key: `en-${id}-at`, kind: "head", lines: [`Brenton’s words for this verse stand in ${gone}.`] }];
      } else {
        en = own.map(({ english: e, text }): TextUnit => {
          const before = set.get(e) ?? 0;
          set.set(e, before + 1);
          return { key: `en-${english[e]!.ref}${before ? `-${before}` : ""}`, kind: "prose", lines: [text] };
        });
      }
      const grc = g === undefined ? [] : greekUnits(items[g]!, id);
      if (grc.length && !en.length) throw new Error(`${book.file} ${id} has no English`);
      return { id, sides: { grc, en } };
    });
    if (mine.size) throw new Error(`english/${book.slug}.tsv: no row ${[...mine.keys()].join(", ")}`);

    const zones = ENGLISH_ZONES[book.file];
    const notes = [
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
      intro: !book.brenton
        ? [INTRO[0]!, `Brenton does not translate ${book.title}; the English is the reader’s own. Words in square ` +
          "brackets are words supplied. Rows are Rahlfs’s verses."]
        : notes.length ? [INTRO[0]!, `${INTRO[1]} ${notes.join(" ")}`] : INTRO,
    });
  }

  // Names may have no entry, and so may the Hebrew words the Septuagint transliterates, which Rahlfs prints without
  // accents (χερουβιν, αλληλουια).
  const isName = (lemma: string) => /^\p{Lu}/u.test(lemma) || !/[\u0300\u0301\u0342]/u.test(lemma.normalize("NFD"));
  // Dodson's entries for the names the New Testament does not have, and Brenton's forms of the names that neither Dodson
  // nor names.ts has.
  const own = new Map<string, { entries: Record<string, Article[]>; gloss: string }>();
  for (const lemma of lemmaTokens.keys()) {
    const name = names.get(letters(lemma));
    if (name?.lemma === lemma && name.own) own.set(lemma, name.own);
  }
  let fromBrenton = 0;
  for (const [lemma, english] of brentonNames(namedVerses)) {
    if (names.has(letters(lemma)) || Object.hasOwn(NO_ENTRY, lemma) || Object.hasOwn(NAMES, lemma)) continue;
    const gloss = `<i>${esc(english)}</i>, as Brenton’s English writes the name`;
    own.set(lemma, { entries: { editorial: [{ head: lemma, sections: [{ senses: [{ gloss }] }] }] }, gloss: english });
    fromBrenton++;
  }
  const lookups = await lookUpLemmas({
    lemmaTokens, read: (rel) => Bun.file(join(GRC_CACHE, rel)).text(), homeric: new Map(), noEntry: NO_ENTRY,
    minCoverage: MIN_COVERAGE, names: isName, related: lxxHeadwords, own,
    files: { liddell: "middle-liddell.xml", lsj: lsjFile, lsjParts: LSJ_PARTS },
  });

  return {
    works,
    lookups,
    summary: [
      `words the page breaks in two: ${joined}; Brenton's verses joined by their words: ${stretched}, rows divided ` +
        `again by their clauses: ${redivided}, of Brenton alone: ${englishAlone}, verses of Rahlfs without his: ${greekAlone}`,
      `names glossed from Dodson: ${own.size - fromBrenton}, from Brenton's English: ${fromBrenton}`,
    ],
  };
}
