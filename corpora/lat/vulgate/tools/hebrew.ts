// Aligns the Clementine Old Testament (data/clementine/) with the Hebrew Bible word by word (align.ts), for the word
// panel: the Hebrew word of the parallel verse that each Latin word translates, with its gloss. Writes
// data/hebrew.json.gz, which sources.ts pins (HEBREW_SHA) and build.ts reads. Run `READER=tanakh bun run fetch` first:
// the Hebrew is the Westminster Leningrad Codex as the Open Scriptures Hebrew Bible analyses it, read as in the Hebrew Bible
// edition (corpora/hbo/tanakh/hebrew.ts), which also supplies the glosses from Brown–Driver–Briggs or else
// the Open Scriptures lexicon.
// Usage: bun corpora/lat/vulgate/tools/hebrew.ts
//
// Jerome translated the books of the Hebrew Bible from the Hebrew, but for the Psalms, which the Vulgate keeps in his
// revision of the Old Latin against the Greek: there the Hebrew is the text the Greek translates. The Vulgate numbers
// the Psalms as the Greek does, and divides a few chapters otherwise (3 Kings 4–5, Joel, Malachias); the passages of
// Esther and Daniel only the Greek has take no part (GREEK_ONLY). Each written word takes part as its morphemes (וְ
// "and", בְּ "in", the noun, the pronoun of a suffix), but for the article and the object marker אֵת, which the Latin
// lacks, the endings that are no word (packs/hbo/build/morph.ts, SUFFIX_MORPHEMES) and the words written but not read.
import { join } from "node:path";
import { SUFFIX_MORPHEMES } from "../../../../packs/hbo/build/morph";
import { CACHE as TANAKH_CACHE } from "../../../hbo/tanakh/fetch";
import { readHebrewBible } from "../../../hbo/tanakh/hebrew";
import { BOOKS, OLD_TESTAMENT } from "../books";
import { HEBREW } from "../fetch";
import { align, latinVerses, writeAlignment, type ParallelVerse } from "./align";

/** Lexicon keys that take no part: the article and the object marker. */
const LEFT_OUT: ReadonlySet<string> = new Set(["d", "853"]);

/**
 * The passages of the Vulgate that translate the Greek's additions, which no Hebrew verse has, by book, first and last
 * verse: the end of Esther (10:4–16:24), the prayer of Azarias and the song of the three young men (Daniel 3:24–90),
 * Susanna and Bel (Daniel 13–14).
 */
const GREEK_ONLY: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  EST: [["10.4", "16.24"]],
  DAN: [["3.24", "3.90"], ["13.1", "14.42"]],
};

const hebrewBible = await readHebrewBible((rel) => Bun.file(join(TANAKH_CACHE, rel)).text());
// The two readers name the books alike.
const bySlug = new Map(hebrewBible.books.map((book) => [book.book.slug, book]));
const books = BOOKS.filter((book) => (OLD_TESTAMENT as readonly string[]).includes(book.group) && bySlug.has(book.slug));
if (books.length !== bySlug.size) throw new Error(`The Vulgate has ${books.length} of the Hebrew Bible's ${bySlug.size} books`);

const used = new Set<string>();
const hebrew = new Map<string, ParallelVerse[]>(books.map((book) => {
  const { book: { osis }, verses, morphemes } = bySlug.get(book.slug)!;
  return [book.code, verses.map((verse, v): ParallelVerse => ({
    ref: `${osis} ${verse.chapter}:${verse.verse}`,
    number: `${verse.chapter}.${verse.verse}`,
    lemmas: verse.items.flatMap((item, i) => item.kind !== "word" || item.word.read === false ? [] :
      morphemes[v]![i]!.flatMap(({ lemma }) => {
        if (LEFT_OUT.has(lemma) || SUFFIX_MORPHEMES[lemma]) return [];
        used.add(lemma);
        return [hebrewBible.shown.get(lemma)!];
      })),
  }))];
}));

const latin = await latinVerses(books.map((book) => book.code));
const order = (number: string) => {
  const [chapter, verse] = number.split(".").map(Number) as [number, number];
  return chapter * 1000 + verse;
};
for (const [code, passages] of Object.entries(GREEK_ONLY)) {
  const verses = latin.get(code)!;
  for (const [first, last] of passages) {
    if (!verses.some((v) => v.number === first) || !verses.some((v) => v.number === last)) {
      throw new Error(`The Vulgate's ${code} has no ${first} or ${last}`);
    }
  }
  latin.set(code, verses.filter((v) => !passages.some(([first, last]) => order(first) <= order(v.number) && order(v.number) <= order(last))));
}
const { verses, lemmaTokens } = align(latin, hebrew);
const glosses = new Map<string, string>();
for (const key of used) {
  const lemma = hebrewBible.shown.get(key)!;
  const gloss = hebrewBible.gloss(key);
  if (lemmaTokens.has(lemma) && gloss) glosses.set(lemma, gloss);
}
const glossed = [...glosses].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
await writeAlignment(HEBREW, { verses, glosses: Object.fromEntries(glossed) }, "HEBREW_SHA");
