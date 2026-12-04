// Epictetus: Arrian's Discourses, his preface and all four books, and the Enchiridion, in Greek (Heinrich Schenkl's
// Teubner text as Perseus gives it, with GLAUx's annotation of the same words) and George Long's English, one section
// per row. A collection of the Ancient Greek reader (corpora/grc/greek/site.ts).
import type { Collection, WorkInfo } from "../../../../src/sites/types";

const GROUPS = ["Discourses", "Enchiridion"] as const;

const SOURCES = {
  grc: "H. Schenkl, Teubner (1916); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
  en: "George Long (1877)",
} as const;

/** Each book of the Discourses: a title for what it treats, and a summary. */
const BOOKS: readonly (readonly [string, string])[] = [
  ["What is in our power", "What is ours and what is not: only the use of impressions is in our power. On kinship " +
    "with God, progress, providence and natural affection, against the Academics and Epicurus, how to face tyrants, " +
    "and what to have ready in hard times."],
  ["Confidence and caution", "Confidence with caution, tranquillity, indifference and the nature of the good; how to " +
    "begin in philosophy, how to use preconceptions and fight impressions; on friendship, the power of speaking, and " +
    "why logic is needed."],
  ["The Cynic’s calling", "On dress, on the training of one who makes progress, on sickness, solitude and exercise; " +
    "to an Epicurean governor and a rhetorician bound for Rome; the long discourse on the Cynic’s calling, and on " +
    "those who fear want."],
  ["About freedom", "The long discourse on freedom: only he is free who wants nothing outside his power. On " +
    "intimacy, tranquillity, freedom from fear, the philosopher’s dress, cleanliness and attention."],
];

const discourses = (book: number, english: string, summary: string): WorkInfo => ({
  slug: `discourses-${book}`,
  abbr: `Epict. Diss. ${book}`,
  title: `Discourses ${book}`,
  english,
  summary,
  collection: "epictetus",
  group: GROUPS[0],
  levels: [{ name: "Book" }, { name: "Chapter", list: true, opening: true }, { name: "Section" }],
  paragraphMarks: true,
  sources: SOURCES,
});

export const epictetus: Collection = {
  info: {
    id: "epictetus",
    title: "Epictetus",
    subtitle: "Ἐπίκτητος · Ἀρριανοῦ τῶν Ἐπικτήτου Διατριβῶν · Ἐγχειρίδιον · the Discourses and the Enchiridion",
    notes: { credit: "George Long’s note to his translation (1877), via the Perseus Digital Library.", introLabel: "About this book" },
    sourceNotes: {
      e: `<span class="badge" title="Tagged automatically by GLAUx 2.1 and not checked word by word">machine-tagged</span>`,
    },
    group: "Philosophy",
  },
  groups: GROUPS,
  credits: "Epictetus: Heinrich Schenkl’s Teubner text (1916) and George Long’s translation (1877), public domain, via " +
    'the Perseus Digital Library; annotation from GLAUx 2.1, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: [
    {
      slug: "discourses-preface",
      abbr: "Epict. Diss. pr.",
      title: "Discourses, preface",
      english: "Arrian to Lucius Gellius",
      summary: "Arrian explains that he did not compose the Discourses but wrote down, as nearly as he could, what " +
        "Epictetus said, and that they were published without his knowledge.",
      collection: "epictetus",
      group: GROUPS[0],
      levels: [{ name: "Section" }],
      paragraphMarks: true,
      sources: SOURCES,
    },
    ...BOOKS.map(([english, summary], i) => discourses(i + 1, english, summary)),
    {
      slug: "enchiridion",
      abbr: "Epict. Ench.",
      title: "Enchiridion",
      english: "The Handbook",
      summary: "Arrian’s handbook of the Discourses, in 53 chapters: what is in our power and what is not, " +
        "desire and aversion, roles in life, and how to make progress as a philosopher without seeming to.",
      collection: "epictetus",
      group: GROUPS[1],
      levels: [{ name: "Chapter", list: true, opening: true }, { name: "Section" }],
      paragraphMarks: true,
      sources: SOURCES,
    },
  ],
};
