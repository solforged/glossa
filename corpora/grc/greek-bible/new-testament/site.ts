// The Greek New Testament: the 27 books in Tischendorf's eighth edition, with the lemmas and morphology of
// Ulrik Sandborg-Petersen's public-domain digital text, a row for each verse beside the King James Version. A
// collection of the Greek Bible reader (corpora/grc/greek-bible/site.ts).
import type { Collection, WorkInfo } from "../../../../src/sites/types";
import { BOOKS, GROUPS } from "./books";

const LEVELS = [{ name: "Chapter", list: true, opening: true }, { name: "Verse" }] as const;
const SOURCES = {
  grc: "Tischendorf, Novum Testamentum Graece, ed. octava critica maior (1869–72); morphology after Robinson " +
    "(public domain)",
  en: "King James Version (1611), verse by verse",
};

const works: WorkInfo[] = BOOKS.map((book) => ({
  slug: book.slug, abbr: book.abbr, title: book.title, english: book.greek, summary: book.summary,
  collection: "new-testament", group: book.group, levels: LEVELS, sources: SOURCES, paragraphMarks: true,
}));

export const newTestament: Collection = {
  info: {
    id: "new-testament",
    title: "The New Testament",
    subtitle: "Ἡ Καινὴ Διαθήκη",
    intro: "The 27 books of the New Testament in Koine Greek, in Constantin von Tischendorf’s eighth critical edition " +
      "(1869–72), verse by verse beside the King James Version. Where the King James Version translates a verse that " +
      "Tischendorf left out of his text, the English stands alone.",
  },
  groups: GROUPS,
  works,
  credits: "New Testament, Greek text, lemmas and morphology: Tischendorf’s <i>Novum Testamentum Graece</i>, eighth " +
    "edition (1869–72), as Ulrik Sandborg-Petersen edited it digitally after G. Clint Yale’s text and Maurice A. " +
    'Robinson’s analysis (version 2.8, 2019, <a href="https://github.com/morphgnt/tischendorf-data">MorphGNT</a>), ' +
    "public domain. Definitions of its words: Jeffrey Dodson’s <i>Greek Lexicon of the New Testament</i>, public " +
    "domain. English: the King James Version (1611), public domain, via Project Gutenberg.",
};
