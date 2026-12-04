// Lucretius: book 1 of De rerum natura, in Latin (Perseus's text with LASLA's annotation) beside the reader's own
// English, one paragraph of the poem per row.
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["On the Nature of Things"] as const;

export const lucretius: Collection = {
  info: {
    id: "lucretius",
    title: "Lucretius",
    subtitle: "T. Lucretius Carus · De rerum natura",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Poetry",
  },
  credits: "Lucretius: the Latin text of book 1 that Perseus catalogues with W. E. Leonard’s translation (1916), public domain; " +
    "the English is the reader’s own AI-assisted draft, awaiting review.",
  groups: GROUPS,
  works: [{
    slug: "de-rerum-natura-1",
    abbr: "Lucr. 1",
    title: "De rerum natura, book 1",
    english: "Nothing comes from nothing",
    summary: "A hymn to Venus and praise of Epicurus, who freed mankind from religion. Nothing is born from nothing or " +
      "dies into nothing; the world is made of invisible first bodies moving in the void, and the universe is infinite. " +
      "Heraclitus, Empedocles and Anaxagoras are refuted along the way.",
    collection: "lucretius",
    group: GROUPS[0],
    levels: [{ name: "Book" }, { name: "Line" }],
    sources: {
      la: "Perseus’s text (cat. Leonard, 1916); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }],
};
