// The Hebrew Bible text, for its build and for the Vulgate's alignment with the Hebrew
// (corpora/lat/vulgate/tools/hebrew.ts): OSHB's books with the fixes alignment.ts lists, each written word divided into
// its morphemes and their lexicon keys (packs/hbo/build/morph.ts), and each key's lemma as shown, with its gloss.
import type { Element } from "@xmldom/xmldom";
import { bdbGloss, parseBdb } from "../../../packs/hbo/build/bdb";
import { parseAugIndex, parseLexicalIndex, type LexicalEntry } from "../../../packs/hbo/build/lexicon";
import { oshbMorphemes, SUFFIX_MORPHEMES, type Morpheme } from "../../../packs/hbo/build/morph";
import { parseOshb, type OshbVerse } from "../../../packs/hbo/build/oshb";
import { fold } from "../../../packs/hbo/spelling";
import { ARAMAIC_PREFIXES, EXCEPTION_KEYS, EXCEPTIONS, LEMMA_FIXES, WORD_FIXES } from "./alignment";
import { BOOKS, type Book } from "./books";

export interface HebrewBook {
  book: Book;
  verses: OshbVerse[];
  /** The morphemes of each item of each verse; a segment has none. */
  morphemes: Morpheme[][][];
}

export interface HebrewBible {
  books: HebrewBook[];
  /** Words read as their qere, written and not read, read and not written. */
  counts: { ketiv: number; notRead: number; notWritten: number };
  /** Every lexicon key of the text. */
  keys: string[];
  /** A key's entry in the lexical index; throws for a suffix morpheme's key. */
  entryOf: (key: string) => LexicalEntry;
  /** Each key's lemma as shown: its headword, numbered when other entries share it ("אֵת¹"). */
  shown: ReadonlyMap<string, string>;
  /** Brown–Driver–Briggs's entries by id. */
  bdb: ReadonlyMap<string, Element>;
  /** A key's short gloss: its BDB entry's, or else the lexical index's; "" without either. */
  gloss: (key: string) => string;
}

/** Reads OSHB and the lexicon from the Hebrew Bible edition's cache; `read` takes a path in it. */
export async function readHebrewBible(read: (rel: string) => Promise<string>): Promise<HebrewBible> {
  const lexicalIndex = parseLexicalIndex(await read("lexicon/LexicalIndex.xml"));
  const augIndex = parseAugIndex(await read("lexicon/AugIndex.xml"));
  const bdb = parseBdb(await read("lexicon/BrownDriverBriggs.xml"));

  const fixed = new Set<string>();
  const used = new Set<string>();
  const counts = { ketiv: 0, notRead: 0, notWritten: 0 };
  const books = await Promise.all(BOOKS.map(async (book): Promise<HebrewBook> => {
    const verses = parseOshb(await read(`oshb/${book.osis}.xml`), book.osis);
    const morphemes = verses.map((verse) => verse.items.map((item) => {
      if (item.kind !== "word") return [];
      const key = `${book.osis}.${verse.chapter}.${verse.verse} ${item.word.lemma} ${item.word.morph}`;
      const fix = WORD_FIXES[key];
      if (fix) {
        item.word = { ...item.word, ...fix };
        fixed.add(key);
      }
      const lemma = item.word.lemma.split("/").map((part) => {
        const fixedLemma = LEMMA_FIXES[part];
        if (fixedLemma) fixed.add(`lemma ${part}`);
        return fixedLemma ?? part;
      }).join("/");
      if (lemma !== item.word.lemma) item.word = { ...item.word, lemma };
      if (item.word.ketiv) counts.ketiv++;
      if (item.word.read === false) counts.notRead++;
      if (item.word.written === false) counts.notWritten++;
      return oshbMorphemes(item.word, EXCEPTIONS, used);
    }));
    return { book, verses, morphemes };
  }));
  const unusedFixes = [...Object.keys(WORD_FIXES), ...Object.keys(LEMMA_FIXES).map((key) => `lemma ${key}`)].filter((key) => !fixed.has(key));
  if (unusedFixes.length) throw new Error(`Unused word fixes: ${unusedFixes.join(", ")}`);
  const keys = [...new Set(books.flatMap((b) => b.morphemes.flat(2).map((m) => m.lemma)))];
  const unusedExceptions = [...EXCEPTION_KEYS, ...Object.keys(ARAMAIC_PREFIXES)].filter((key) => !used.has(key) && !keys.includes(key));
  if (unusedExceptions.length) throw new Error(`Unused alignment exceptions: ${unusedExceptions.join(", ")}`);

  // A lexicon key is an OSHB lemma number ("1254a"), a prefix letter ("b", "arc:b") or a suffix morpheme ("S:he"); it
  // shows as the headword of its lexical-index entry. Entries that share a headword (אֵת "mark of the accusative" and
  // "with") get a superscript number in the order of their Strong's numbers.
  const entryOf = (key: string) => {
    const id = ARAMAIC_PREFIXES[key] ?? augIndex.get(key);
    const entry = id ? lexicalIndex.get(id) : undefined;
    if (!entry) throw new Error(`Lemma ${key} is not in the Open Scriptures lexicon`);
    return entry;
  };
  // Aramaic prefixes ("arc:b") after the Hebrew lemmas, so that the Hebrew בְּ is בְּ¹.
  const strongOrder = (a: string, b: string) => {
    const aramaic = Number(a.startsWith("arc:")) - Number(b.startsWith("arc:"));
    if (aramaic) return aramaic;
    const [, an = "", al = ""] = /^(\d*)(.*)$/u.exec(a)!;
    const [, bn = "", bl = ""] = /^(\d*)(.*)$/u.exec(b)!;
    return Number(an) - Number(bn) || al.localeCompare(bl);
  };
  const headOf = (key: string) => SUFFIX_MORPHEMES[key]?.lemma ?? entryOf(key).head;
  const entriesByHead = new Map<string, string[]>();
  for (const key of [...keys].sort(strongOrder)) {
    const head = fold(headOf(key));
    const sharing = entriesByHead.get(head) ?? [];
    // Two keys for the same lexical-index entry are one lemma.
    if (!sharing.some((other) => !SUFFIX_MORPHEMES[key] && !SUFFIX_MORPHEMES[other] && entryOf(other).id === entryOf(key).id)) sharing.push(key);
    entriesByHead.set(head, sharing);
  }
  const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  const shown = new Map<string, string>();
  for (const key of keys) {
    const head = fold(headOf(key));
    const sharing = entriesByHead.get(head)!;
    const own = sharing.find((other) => other === key || (!SUFFIX_MORPHEMES[key] && !SUFFIX_MORPHEMES[other] && entryOf(other).id === entryOf(key).id))!;
    const number = sharing.length > 1 ? [...String(sharing.indexOf(own) + 1)].map((digit) => SUPERSCRIPT[Number(digit)]).join("") : "";
    shown.set(key, `${head}${number}`);
  }
  if (new Set(shown.values()).size !== new Set(keys.map((key) => SUFFIX_MORPHEMES[key] ? key : entryOf(key).id)).size) {
    throw new Error("Two lemmas share one displayed form");
  }

  const gloss = (key: string): string => {
    const pseudo = SUFFIX_MORPHEMES[key];
    if (pseudo) return pseudo.gloss;
    const entry = entryOf(key);
    const element = entry.bdb ? bdb.get(entry.bdb) : undefined;
    return (element && bdbGloss(element)) || entry.gloss || "";
  };
  return { books, counts, keys, entryOf, shown, bdb, gloss };
}
