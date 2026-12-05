// Marcus Aurelius: the twelve books of the Meditations, in Greek (Jan Hendrik Leopold's Teubner text as Perseus gives
// it, with GLAUx's annotation of the same words) and George Long's English, one section per row. A collection of the
// Ancient Greek reader (corpora/grc/greek/site.ts).
import type { Collection, WorkInfo } from "../../../../src/sites/types";

const GROUPS = ["Meditations"] as const;

const SOURCES = {
  grc: "J. H. Leopold, Teubner (1908); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
  en: "George Long (1862)",
} as const;

/** Each book: a title for what it treats, and a summary. */
const BOOKS: readonly (readonly [string, string])[] = [
  ["Debts", "What Marcus owes to his family, his teachers and friends, his adoptive father Antoninus Pius, and the " +
    "gods: a portrait of the virtues he learned from each. Written among the Quadi at the Granua."],
  ["Morning thoughts", "Begin the morning expecting the meddling and the ungrateful: they are kin, and cannot harm " +
    "you. Life is short, only the present is ours to lose, and philosophy alone can guide us. Written at Carnuntum."],
  ["The present moment", "Death may come before understanding fails; even the by-products of nature have their " +
    "grace. Live each act as if it were the last, and keep the guiding self pure, just and unhurried."],
  ["Retreat into yourself", "No retreat is quieter than one’s own soul. The universe is change, life is opinion; " +
    "all things pass quickly, and fame with them. Act by reason, and accept what the whole assigns."],
  ["Rising to work", "Rise to the work of a human being. What hinders action becomes the way; the soul is dyed by " +
    "its thoughts. Do good as a vine bears grapes, and ask no thanks."],
  ["The web of things", "The substance of the whole is obedient, and its reason does no harm. Look into things as " +
    "they are, stripped bare; all men work together toward one end, some knowingly, some not."],
  ["The same old things", "Badness is what you have seen often before. On pain, death and the opinions of others; " +
    "quotations from the poets and philosophers; love men, and follow the god."],
  ["Philosopher, not courtier", "It is too late to have lived as a philosopher from youth; live now by nature. On " +
    "the guiding self, impressions, and how to bear what happens without complaint."],
  ["Injustice is impiety", "Wrongdoing, lying and pursuit of pleasure as impiety toward nature. All things are " +
    "akin; death is a work of nature. Pray not to be spared, but to fear nothing."],
  ["The good and simple soul", "Will you ever be good, simple and whole? Accept what nature brings, be an honest " +
    "man, and see how small a part of time and substance is yours."],
  ["The rational soul", "The rational soul sees itself and makes itself what it chooses. How tragedy and comedy " +
    "teach; nine rules for dealing with those who do wrong; be like the branch that keeps to the tree."],
  ["Last thoughts", "All that you hope to reach by a roundabout way is yours now. Think of the whole of time and " +
    "substance; the mind is your own; depart in peace, for he who releases you is kindly."],
];

const meditations = (book: number, english: string, summary: string): WorkInfo => ({
  slug: `meditations-${book}`,
  abbr: `M. Ant. ${book}`,
  title: `Meditations ${book}`,
  english,
  summary,
  collection: "marcus",
  group: GROUPS[0],
  levels: [{ name: "Book" }, { name: "Chapter", list: true, opening: true }, { name: "Section" }],
  paragraphMarks: true,
  sources: SOURCES,
});

export const marcus: Collection = {
  info: {
    id: "marcus",
    title: "Marcus Aurelius",
    subtitle: "Μάρκος Αὐρήλιος · Τὰ εἰς ἑαυτόν · the Meditations",
    notes: { credit: "George Long’s note to his translation (1862), via English Wikisource.", introLabel: "About this book" },
    sourceNotes: {
      e: `<span class="badge" title="Tagged automatically by GLAUx 2.1 and not checked word by word">machine-tagged</span>`,
    },
    group: "Philosophy",
  },
  groups: GROUPS,
  credits: "Marcus Aurelius: Jan Hendrik Leopold’s Teubner text (1908), public domain, via the Perseus Digital " +
    "Library; George Long’s translation (1862), public domain, via English Wikisource, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>; annotation from GLAUx 2.1, ' +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: BOOKS.map(([english, summary], i) => meditations(i + 1, english, summary)),
};
