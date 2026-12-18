// Hebrew Bible: the Hebrew Bible in Hebrew and Aramaic (the Westminster Leningrad Codex with the Open Scriptures
// Hebrew Bible's annotation) and the Jewish Publication Society's 1917 English, one verse per row. Each book is a work;
// the Torah, the Prophets and the Writings are the collections. A work's `english` line gives the book's Hebrew name.
import type { ReaderSite, WorkInfo } from "../../../src/sites/types";
import { BOOKS, COLLECTIONS, GROUPS } from "./books";

const hebrew = (text: string) => `<span lang="hbo" dir="rtl">${text}</span>`;

const works: WorkInfo[] = BOOKS.map((book) => ({
  slug: book.slug,
  abbr: book.abbr,
  title: book.title,
  english: book.hebrew,
  summary: book.summary,
  collection: book.collection,
  group: book.group,
  levels: [{ name: book.slug === "psalms" ? "Psalm" : "Chapter", list: true, opening: true }, { name: "Verse" }],
  sources: {
    hbo: "Westminster Leningrad Codex; annotation Open Scriptures Hebrew Bible (CC BY 4.0)",
    en: "Jewish Publication Society (1917)",
  },
}));

export const site: ReaderSite = {
  id: "tanakh",
  name: "Hebrew Bible",
  shortName: "Hebrew Bible",
  eyebrow: "Torah · Nevi’im · Ketuvim",
  lede: "The 39 books of the Hebrew Bible in Hebrew, and in Aramaic where Daniel and Ezra turn to it, with a facing " +
    "English translation, verse by verse. Click any word for its parts (prefixes, stem and suffixes), each with its " +
    "lemma, grammar and Brown–Driver–Briggs entry.",
  credits: "Hebrew text: the Westminster Leningrad Codex, public domain. Lemmas and morphology: the Open Scriptures " +
    "Hebrew Bible (OSHB) Parsing Project, " +
    '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>: original work of the Open Scriptures Hebrew ' +
    'Bible available at <a href="https://github.com/openscriptures/morphhb">github.com/openscriptures/morphhb</a>. ' +
    "Dictionary: Brown–Driver–Briggs (1906) and Strong’s (1894), public domain, as encoded and indexed by the Open " +
    'Scriptures Hebrew Lexicon, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. English: the ' +
    "Jewish Publication Society’s TaNaKH (1917), public domain, from eBible.org.",
  corpus: "the Tanakh",
  searchHint: `Vowel points and accents are optional, and final letters fold: ${hebrew("בראשית")} finds ` +
    `${hebrew("בְּרֵאשִׁית")}, ${hebrew("ארץ")} finds ${hebrew("אֶרֶץ")}. Words joined by a maqqef are separate words.`,
  searchPlaceholder: "e.g. בראשית, shepherd, שלום",
  countNote: "Counts use the OSHB annotation. A written word with a prefix or a suffix (" + hebrew("וַיֹּאמֶר") +
    ") counts once for each of its parts, so the conjunction " + hebrew("וְ") + " and the article " + hebrew("הַ") +
    " are among the most frequent. Glosses come from Brown–Driver–Briggs, or from the Open Scriptures lexical index " +
    "for an entry BDB gives no definition (most names). Aramaic words have the Aramaic entries, so a word of both " +
    "languages (" + hebrew("מֶלֶךְ") + ", king) is counted under each.",
  sides: [
    { id: "hbo", role: "source", label: "Hebrew" },
    { id: "en", role: "translation", label: "English", lang: "en" },
  ],
  collections: COLLECTIONS,
  groups: GROUPS,
  works,
  sourceNotes: {},
};
