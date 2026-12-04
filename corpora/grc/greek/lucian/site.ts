// Lucian: the True Histories, in Greek (A. M. Harmon's text as GLAUx gives it, with GLAUx's partly
// hand-checked annotation) beside the reader's own English, a section or a few per row. A collection of the Ancient
// Greek reader (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Satire"] as const;

export const lucian: Collection = {
  info: {
    id: "lucian",
    title: "Lucian",
    subtitle: "Λουκιανός · Ἀληθῆ διηγήματα · True Histories",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Oratory, Criticism & Satire",
  },
  groups: GROUPS,
  credits: "Lucian: A. M. Harmon’s text (Loeb, 1913), public domain, as tokenized and annotated by GLAUx 2.1 " +
    '(<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>); the English is the reader’s own ' +
    "AI-assisted draft, awaiting review.",
  works: [
    {
      slug: "true-histories-1",
      abbr: "Luc. VH 1",
      title: "True Histories, book 1",
      english: "A True Story",
      summary: "Lucian swears that nothing he will say is true, then sails past the Pillars of Heracles: to an island " +
        "with a river of wine and vine-women, up to the Moon in a whirlwind and into the war of the Moon-folk against " +
        "the Sun over the colonising of the Morning Star, and down again into the belly of a whale fifteen hundred stades long.",
      collection: "lucian",
      group: GROUPS[0],
      levels: [{ name: "Book" }, { name: "Section" }],
      sources: {
        grc: "A. M. Harmon, Loeb (1913); annotation: GLAUx 2.1, partly checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "true-histories-2",
      abbr: "Luc. VH 2",
      title: "True Histories, book 2",
      english: "A True Story, continued",
      summary: "Out of the whale and over seas of ice and milk to the Isle of the Blessed, where the travellers dine with " +
        "heroes and philosophers, Lucian questions Homer and Helen elopes again; then past the Isle of the Wicked and " +
        "the Isle of Dreams to Calypso, through pumpkin-pirates and ass-legged women, to a continent and a promise of " +
        "books to come.",
      collection: "lucian",
      group: GROUPS[0],
      levels: [{ name: "Book" }, { name: "Section" }],
      sources: {
        grc: "A. M. Harmon, Loeb (1913); annotation: GLAUx 2.1, partly checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
  ],
};
