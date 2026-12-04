// Builds books of Ovid's Metamorphoses from Magnus's Latin (Perseus) and LASLA beside the reader's own English
// (lib/translated.ts). LASLA's files of the Metamorphoses cite no lines, so each book is one passage, aligned to all of
// its LASLA tokens at once; the build cites each of LASLA's words by its sentence, which readLasla requires, and numbers
// the words of each sentence in order (LASLA numbers the eighth word of its third sentence 50). Where LASLA's file holds
// more than the book (books 9 and 10; 7, 11 and 14), BOOK_SPANS gives the sentences the book runs from and to.
import { join } from "node:path";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { laslaWords, readLasla, repairLasla, type LaslaWord } from "../../../../packs/lat/build/lasla";
import { cached, type CollectionBuild } from "../common";
import { buildTranslated, fixMisprints, perseusDivisions } from "../lib/translated";
import { ovid } from "./site";
import { LATIN_FILE, laslaFile, type OvidBook } from "./sources";

const read = cached("ovid");

/**
 * In a LASLA file that holds more than the book, the opening words of the book's first sentence and, if another book
 * follows it, of that book's first sentence.
 */
const BOOK_SPANS: Partial<Record<OvidBook, { from: string; to?: string }>> = {
  7: { from: "iamque fretum Minyae Pagasaea puppe secabant", to: "carmine dum tali siluas animosque ferarum" },
  9: { from: "quae gemitus truncaeque deo Neptunius heros", to: "inde per inmensum croceo uelatus amictu" },
  10: { from: "inde per inmensum croceo uelatus amictu" },
  11: { from: "carmine dum tali siluas animosque ferarum", to: "iamque Giganteis iniectam faucibus aetnen" },
  14: { from: "iamque Giganteis iniectam faucibus aetnen" },
};

/** Perseus's misprints of Magnus's text, by "book.line": [as printed, as Magnus has it]. */
const TEXT_FIXES: Readonly<Record<string, readonly [string, string]>> = {
  "7.664": ["redituraqua", "redituraque"],
};

const bookOf = (slug: string): OvidBook => Number(slug.replace("metamorphoses-", "")) as OvidBook;

/** LASLA's source of a book, each word cited by the book and its sentence ("Liber_6,Versus_<sentence>"), numbered in order. */
async function laslaSource(book: OvidBook): Promise<string> {
  let blocks = (await read(laslaFile(book))).split(/\n(?=# sent_id)/u);
  const span = BOOK_SPANS[book];
  if (span) {
    const at = (words: string): number => blocks.findIndex((block) => block.includes(`# text = ${words}`));
    const [from, to] = [at(span.from), span.to ? at(span.to) : blocks.length];
    if (from < 1 || to <= from) throw new Error(`Ovid: LASLA's file of book ${book} does not hold it where BOOK_SPANS says`);
    blocks = [...blocks.slice(0, 1).filter((block) => !block.startsWith("# sent_id")), ...blocks.slice(from, to)];
  }
  let sentence = 0;
  const cited = blocks.map((block) => {
    if (!block.startsWith("# sent_id")) return block;
    sentence++;
    let next = 1;
    return block.split("\n").map((row) => {
      const cols = row.split("\t");
      if (row.startsWith("#") || cols.length < 10 || !/^\d+$/u.test(cols[0]!)) return row;
      cols[0] = String(next++);
      cols[9] = `CitationHierarchy=Liber_${book},Versus_${sentence}${cols[9] === "_" ? "" : `|${cols[9]}`}`;
      return cols.join("\t");
    }).join("\n");
  }).join("\n");
  return repairLasla(cited).source;
}

export async function words(): Promise<LaslaWord[]> {
  return (await Promise.all(ovid.works.map((info) => laslaSource(bookOf(info.slug))))).flatMap(laslaWords);
}

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const books = perseusDivisions(await read(LATIN_FILE), "book");
  const out: CollectionBuild = { works: [], summary: [] };
  const fixed = new Set<string>();
  for (const info of ovid.works) {
    const n = bookOf(info.slug);
    const source = await laslaSource(n);
    const book = books.find((division) => division.n === String(n));
    if (!book) throw new Error(`Ovid: Perseus has no book ${n}`);
    const tokens = readLasla(source).flatMap((line) => line.tokens);
    const { work, summary } = await buildTranslated({
      info, passages: [{ prefix: String(n), lines: fixMisprints(String(n), book.lines, TEXT_FIXES, fixed), tokens }], laslaSource: source,
      english: join(import.meta.dir, `${info.slug}.en.md`), noteKey: "tr",
    }, annotator);
    out.works.push(work);
    out.summary.push(summary);
  }
  const unfixed = Object.keys(TEXT_FIXES).filter((key) => !fixed.has(key));
  if (unfixed.length) throw new Error(`Ovid: TEXT_FIXES not used: ${unfixed.join(", ")}`);
  return out;
}
