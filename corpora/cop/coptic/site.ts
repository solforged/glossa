// Coptic: the Gospel of Thomas in Sahidic (with Lycopolitan forms) and the Gospel of Mark in Bohairic, with Coptic
// Scriptorium's analysis of every word, beside English.
import type { ReaderSite, WorkInfo } from "../../../src/sites/types";

const EDITIONS = {
  thomas: {
    cop: "Paul C. Dilley’s edition of Nag Hammadi Codex II, as annotated by Coptic Scriptorium (CC BY 4.0)",
    en: "English translation",
  },
  mark: {
    cop: "The Marcion project’s Bohairic text after Horner, as annotated by Coptic Scriptorium (CC BY 4.0)",
    en: "G. W. Horner, The Coptic Version of the New Testament in the Northern Dialect (1898)",
  },
} as const;

const work = (
  slug: keyof typeof EDITIONS, abbr: string, title: string, english: string, summary: string,
  levels: WorkInfo["levels"],
): WorkInfo => ({ slug, abbr, title, english, summary, collection: "coptic", group: "Gospels", levels, sources: EDITIONS[slug] });

export const site: ReaderSite = {
  id: "coptic",
  name: "Gospels of Thomas and Mark",
  shortName: "Coptic",
  eyebrow: "ⲙⲛ̄ⲧⲣⲙ̄ⲛ̄ⲕⲏⲙⲉ · Coptic",
  lede: "The last stage of Egyptian, written in Greek letters with a few of its own. Read the Gospel of Thomas in " +
    "Sahidic and the Gospel of Mark in Bohairic beside English. Click any word for its parts, their grammar and their " +
    "dictionary entries; the toggle shows the text in Latin letters.",
  credits: "Coptic text and annotation: <a href=\"https://copticscriptorium.org/\">Coptic Scriptorium</a>: the Gospel " +
    "of Thomas, Paul C. Dilley’s edition with Caroline T. Schroeder, Lydia Bremer-McCollum and Amir Zeldes, " +
    '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>; the Gospel of Mark in Bohairic, the Marcion ' +
    "project’s text (Hany Takla) after G. W. Horner’s edition, annotation CC BY 4.0. English of Mark: Horner’s " +
    "translation (1898), public domain. Dictionaries: the Comprehensive Coptic Lexicon " +
    "(<a href=\"https://coptic-dictionary.org/\">Coptic Dictionary Online</a>, KELLIA, BBAW and Freie Universität " +
    'Berlin), <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>; Wiktionary’s Coptic ' +
    "entries, CC BY-SA 4.0.",
  corpus: "the Coptic Gospels",
  searchHint: "Type Coptic or Latin letters: strokes and other marks are optional, and <i>rome</i> finds <i>ⲣⲱⲙⲉ</i>. " +
    "<i>sh</i> stands for ϣ, <i>f</i> for ϥ, <i>x</i> for ϧ, <i>h</i> for ϩ, <i>j</i> for ϫ, <i>c</i> for ϭ.",
  searchPlaceholder: "e.g. rome, noute, mntero, kingdom",
  countNote: "Counts use Coptic Scriptorium’s lemmas. A written group counts once for each of its words. Glosses come " +
    "from this reader’s glossary of the commonest words or from the Coptic Dictionary Online and Wiktionary " +
    "(CC BY-SA 4.0).",
  sides: [{ id: "cop", role: "source", label: "Coptic" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: [{ id: "coptic", title: "Gospels of Thomas and Mark" }],
  groups: ["Gospels"],
  works: [
    work("thomas", "Thom.", "ⲡⲉⲩⲁⲅⲅⲉⲗⲓⲟⲛ ⲡⲕⲁⲧⲁ ⲑⲱⲙⲁⲥ", "The Gospel of Thomas",
      "114 sayings of Jesus, in Sahidic with some Lycopolitan forms.", [{ name: "Saying" }]),
    work("mark", "Cop. Mk", "ⲉⲩⲁⲅⲅⲉⲗⲓⲟⲛ ⲕⲁⲧⲁ ⲙⲁⲣⲕⲟⲛ", "The Gospel of Mark",
      "The whole Gospel in Bohairic, the Coptic of the Nile Delta.",
      [{ name: "Chapter", list: true, opening: true }, { name: "Verse" }]),
  ],
  sourceNotes: {},
  notes: { credit: "Parallel passages", introLabel: "About this text" },
};
