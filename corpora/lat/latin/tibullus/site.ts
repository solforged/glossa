// Tibullus: the three books of the Elegies, in Latin (Postgate's text with LASLA's annotation) beside the reader's own
// English, a poem or a part of a long poem per row.
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Elegies"] as const;

export const tibullus: Collection = {
  info: {
    id: "tibullus",
    title: "Tibullus",
    subtitle: "Albius Tibullus · Elegiae · Books 1–3",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Poetry",
  },
  credits: "Tibullus: J. P. Postgate’s Latin (Oxford, 1905), public domain, via the Perseus Digital Library; " +
    "the English is the reader’s own AI-assisted draft, awaiting review.",
  groups: GROUPS,
  works: [{
    slug: "tibullus-1",
    abbr: "Tib. 1",
    title: "Elegies, book 1",
    english: "Delia and Marathus",
    summary: "Tibullus’ first book of elegies: the quiet country life he prefers to wealth and war, his love for Delia " +
      "and her shut door, his illness on Corcyra, the boy Marathus, the triumph of his patron Messalla, and a prayer " +
      "for peace against the makers of the sword.",
    collection: "tibullus",
    group: GROUPS[0],
    levels: [{ name: "Book" }, { name: "Poem", list: true, opening: true }, { name: "Line" }],
    sources: {
      la: "Postgate (1905); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }, {
    slug: "tibullus-2",
    abbr: "Tib. 2",
    title: "Elegies, book 2",
    english: "The Ambarvalia and Nemesis",
    summary: "Tibullus’ second book: the country festival of the Ambarvalia and the gifts of the gods of the fields, a " +
      "birthday poem for Cornutus, the poet enslaved to the greedy Nemesis, who keeps him from the country, Apollo " +
      "welcoming Messalinus into his college of priests with a vision of early Rome, and Hope, which sustains a lover.",
    collection: "tibullus",
    group: GROUPS[0],
    levels: [{ name: "Book" }, { name: "Poem", list: true, opening: true }, { name: "Line" }],
    sources: {
      la: "Postgate (1905); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }, {
    slug: "tibullus-3",
    abbr: "Tib. 3",
    title: "Elegies, book 3",
    english: "Lygdamus, the Panegyric of Messalla and Sulpicia",
    summary: "The poems that came down with Tibullus’ own: the elegies of Lygdamus for his lost Neaera, the hexameter " +
      "Panegyric of Messalla, the poems on Sulpicia’s love for Cerinthus and Sulpicia’s own six short poems, the only " +
      "Latin love poetry by a woman to survive, and two last elegies in Tibullus’ name.",
    collection: "tibullus",
    group: GROUPS[0],
    levels: [{ name: "Book" }, { name: "Poem", list: true, opening: true }, { name: "Line" }],
    sources: {
      la: "Postgate (1905); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }],
};
