// Catullus: the Carmina, in Latin (Merrill's text with LASLA's annotation) beside the reader's own English, a poem or
// a paragraph of a long poem per row.
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Poems"] as const;

export const catullus: Collection = {
  info: {
    id: "catullus",
    title: "Catullus",
    subtitle: "C. Valerius Catullus · Carmina",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Poetry",
  },
  credits: "Catullus: Elmer Truesdell Merrill’s Latin (1893), public domain, via the Perseus Digital Library; " +
    "the English is the reader’s own AI-assisted draft, awaiting review.",
  groups: GROUPS,
  works: [{
    slug: "carmina",
    abbr: "Catull.",
    title: "Carmina",
    english: "The poems",
    summary: "All 116 poems as Merrill prints them: the dedication to Nepos, Lesbia’s sparrow and the kisses, the " +
      "invective and the jokes among friends, the farewell to Lesbia, the wedding hymns, Attis, the marriage of Peleus " +
      "and Thetis, the lock of Berenice, the elegy to Allius, the lament for his brother, and the epigrams.",
    collection: "catullus",
    group: GROUPS[0],
    levels: [{ name: "Poem", list: true, opening: true }, { name: "Line" }],
    sources: {
      la: "Merrill (1893); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }],
};
