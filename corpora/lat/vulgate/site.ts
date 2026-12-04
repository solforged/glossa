// Vulgate: the Latin Bible, a row for each verse of the Douay-Rheims. The New Testament is the PROIEL
// treebank's reviewed annotation and, where it lacks a verse, the Clementine Vulgate tagged by UDPipe; the Old
// Testament is the Clementine tagged by UDPipe.
import type { ReaderSite, WorkInfo } from "../../../src/sites/types";
import { BOOKS, COLLECTIONS, collectionOf, GROUPS } from "./books";

const LEVELS = [{ name: "Chapter", list: true, opening: true }, { name: "Verse" }] as const;
const PSALMS = [{ name: "Psalm", list: true, opening: true }, { name: "Verse" }] as const;
const DOUAY = "Douay-Rheims, Challoner’s revision (1749–52), American edition of 1899, verse by verse";
const SOURCES = {
  "old-testament": { la: "The Clementine Vulgate (1592), tagged by UDPipe", en: DOUAY },
  "new-testament": {
    la: "PROIEL (CC BY-NC-SA 4.0), the electronic Vulgate of the Bible Foundation and On-Line Book Initiative; verses " +
      "it lacks: the Clementine Vulgate (1592), tagged by UDPipe",
    en: DOUAY,
  },
};
const CC_BY_NC_SA = '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>';

export const site: ReaderSite = {
  id: "vulgate",
  name: "Vulgate",
  shortName: "Vulgate",
  eyebrow: "Biblia Sacra Vulgata",
  lede: "The Bible as the Latin West read it from the early Middle Ages: Jerome’s translation of the Hebrew Scriptures " +
    "and his revision of the Gospels, with the older Latin of the books he left as he found them, each verse beside " +
    "the Douay-Rheims, the English translation made from the Vulgate itself. Click any word for its lemma and grammar, " +
    "its Wiktionary entry, and in the New Testament the Greek word it translates, in the Old the Hebrew word and the " +
    "Septuagint’s in the same place. The New Testament uses PROIEL’s reviewed treebank annotation; the Old Testament " +
    "(and verses PROIEL lacks) is machine-tagged by UDPipe 2.",
  credits: "Latin text and annotation of the New Testament: the PROIEL treebank’s Vulgate (Dag Haug and others), after " +
    "the electronic text of the Bible Foundation and On-Line Book Initiative as Perseus published it, " +
    `${CC_BY_NC_SA}. The Old Testament and the verses the treebank lacks: the Clementine Vulgate (public domain) via ` +
    `eBible.org, tagged by UDPipe 2 (model trained on PROIEL, output ${CC_BY_NC_SA}). This reader’s Latin data may be ` +
    "reused only non-commercially and under the same licence. The Greek each word translates comes from PROIEL’s " +
    "alignment with its Greek New Testament (same licence), glossed from Jeffrey Dodson’s lexicon (public domain). The " +
    "Septuagint beside the Old Testament: Rahlfs’s text as lxx-morph (Seth Kushniryk, " +
    '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>) analyses it, aligned automatically, glossed ' +
    "from the Middle Liddell and the LSJ (Perseus, CC BY-SA 4.0). The Hebrew: the Westminster Leningrad Codex (public " +
    "domain) with the Open Scriptures Hebrew Bible’s lemmas (CC BY 4.0), aligned automatically, glossed from " +
    "Brown–Driver–Briggs (public domain). English: the Douay-Rheims, American edition of 1899 " +
    "(public domain), via eBible.org. Dictionary: Wiktionary’s " +
    'Latin entries, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  corpus: "the Vulgate",
  searchHint: "Case, macrons and the letters v and j are optional: <i>iesus</i> finds <i>Iesus</i>, <i>uerbum</i> " +
    "finds <i>verbum</i>.",
  searchPlaceholder: "e.g. verbum, “pater noster”, charity",
  countNote: "Counts use the PROIEL treebank’s lemmas, without its homograph numbers, and in the Old Testament and the " +
    "verses the treebank lacks UDPipe’s. A word with an enclitic (<i>dixitque</i>) counts once for each of its words. " +
    "Glosses come from Wiktionary (CC BY-SA 4.0) or, for words it lacks, the Greek word the lemma most often " +
    "translates, glossed from Dodson’s lexicon, or else the Hebrew word, or the Septuagint’s, it most often stands beside.",
  sides: [{ id: "la", role: "source", label: "Latin" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: COLLECTIONS,
  groups: GROUPS,
  works: BOOKS.map((book): WorkInfo => {
    const collection = collectionOf(book.group);
    return {
      slug: book.slug, abbr: `Vulg. ${book.abbr}`, title: book.title, english: book.english, summary: book.summary,
      collection, group: book.group, levels: book.slug === "psalms" ? PSALMS : LEVELS, sources: SOURCES[collection],
    };
  }),
  sourceNotes: {},
};
