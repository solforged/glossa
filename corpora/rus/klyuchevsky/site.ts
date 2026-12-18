// Klyuchevsky: V. O. Klyuchevsky's «Курс русской истории» (A Course of Russian History), lecture by lecture, in Russian
// beside a new English translation, starting with Lectures I and II.
//
// Structure. One collection, "course", for the Course. Each lecture is one work ("Klyuch. 1" for Lecture I), cited by
// row; the lecture's synopsis is its first row and its marginal headings are heading rows. Paragraphs over 140
// words are cut at sentence ends into rows, and `paragraphMarks` opens each of the edition's paragraphs with ¶.
import type { ReaderSite, WorkInfo } from "../../../src/sites/types";

const BY_SA = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
const BY_NC_SA = '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>';

const PART_ONE = "Part I (1904)";

const RUSSIAN_EDITION = "V. O. Klyuchevsky, Курс русской истории, text of Сочинения в девяти томах (Moscow: Mysl, " +
  "1987–1990) via Russian Wikisource (public domain). Morphology: UDPipe 2 (russian-syntagrus-ud-2.17-251125), " +
  "machine-tagged.";
const ENGLISH_EDITION = "A new English translation, AI-assisted and drafted for this reader from the Russian, with brief " +
  "translator’s notes. Long paragraphs are cut at sentence ends into rows (¶ marks the edition’s paragraphs). It is not " +
  "a published translation.";

const WORKS: readonly Pick<WorkInfo, "slug" | "abbr" | "title" | "english" | "summary" | "group">[] = [
  {
    slug: "lecture-1",
    abbr: "Klyuch. 1",
    title: "Лекция I",
    english: "Lecture I. The Study of Local History",
    group: PART_ONE,
    summary: "Klyuchevsky’s opening lecture on method. History studies two things: the growth of culture, which " +
      "belongs to general history, and the workings of human society, which a national history can isolate. Personality, " +
      "society and the land combine differently in each place and time, and Russia, settled late on an open plain by " +
      "simple communities, shows those combinations unusually clearly.",
  },
  {
    slug: "lecture-2",
    abbr: "Klyuch. 2",
    title: "Лекция II",
    english: "Lecture II. The Plan of the Course",
    group: PART_ONE,
    summary: "The plan of the whole Course. Russian history is the history of a country being colonized, and its " +
      "periods are the halts of a people moving across the plain: Dnieper Rus of towns and trade, Upper Volga Rus of " +
      "appanage princes, Muscovite Great Russia, and the all-Russian empire of the nobility. Klyuchevsky starts from " +
      "political and economic facts because ideas enter history only when institutions take them up, and ends on what " +
      "the study of the past is for.",
  },
];

export const site: ReaderSite = {
  id: "klyuchevsky",
  name: "Klyuchevsky, Course of Russian History",
  shortName: "Klyuchevsky",
  eyebrow: "В. О. Ключевский · Курс русской истории",
  lede: "Vasily Klyuchevsky’s <i>Course of Russian History</i>, the lectures he gave at Moscow University and published " +
    "from 1904, became the classic account of how Russian society and the Russian state grew out of colonization of " +
    "the plain. In English it has only C. J. Hogarth’s free early-twentieth-century version. Read it here lecture by " +
    "lecture in Russian beside a new English translation, beginning with the two opening lectures, on method and on " +
    "the plan of the course. Click any Russian word for its stressed headword, lemma, grammar and Wiktionary entry.",
  credits: "Russian text: V. O. Klyuchevsky, <i>Курс русской истории</i>, in the text of his <i>Сочинения в девяти " +
    "томах</i> (Moscow: Mysl, 1987–1990) via Russian Wikisource (public domain). Lemmas and morphology: " +
    `<a href="https://lindat.mff.cuni.cz/services/udpipe/">UDPipe 2</a> (<code>russian-syntagrus-ud-2.17-251125</code>, ${BY_NC_SA}). ` +
    `Dictionary: Wiktionary’s Russian entries via <a href="https://kaikki.org/">kaikki.org</a> (${BY_SA} and GFDL), ` +
    "with a short glossary of Klyuchevsky’s terms. English: a new translation drafted for this reader from the Russian; " +
    "not a published translation.",
  corpus: "Klyuchevsky’s Course",
  searchHint: "Stress marks, capitals, and <i>ё</i>/<i>е</i> are optional, and Latin transliteration works too: " +
    "<i>istoriya</i> finds <i>история</i>, <i>obshchestvo</i> finds <i>общество</i>, <i>narod</i> finds <i>народ</i>.",
  searchPlaceholder: "e.g. история, общежитие, narod, личность",
  countNote: "Counts use UDPipe 2’s Russian SynTagRus lemmas. Glosses come from Wiktionary’s Russian entries and the " +
    "glossary of Klyuchevsky’s terms.",
  sides: [
    { id: "ru", role: "source", label: "Russian" },
    { id: "en", role: "translation", label: "English", lang: "en" },
  ],
  collections: [{
    id: "course",
    title: "A Course of Russian History",
    subtitle: "Курс русской истории (1904–1910)",
    intro: "Klyuchevsky (1841–1911) lectured on Russian history at Moscow University for three decades. The first four " +
      "parts of his <i>Course</i> appeared in 1904–1910, from the settlement of the eastern Slavs to the reign of " +
      "Peter the Great; a fifth was put together from his lecture notes after his death. Each lecture opens with a " +
      "synopsis, and its marginal headings appear here as headings.",
  }],
  groups: [PART_ONE],
  works: WORKS.map((spec) => ({
    ...spec,
    collection: "course",
    levels: [{ name: "Paragraph", list: true, opening: true }],
    sources: { ru: RUSSIAN_EDITION, en: ENGLISH_EDITION },
    paragraphMarks: true as const,
  })),
  sourceNotes: {},
  notes: {
    credit: "Translator’s note.",
    introLabel: "About this lecture",
  },
};
