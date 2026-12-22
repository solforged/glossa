// Propertius: the first book of the Elegies, in Latin (Mueller's text with LASLA's annotation) beside the reader's own
// English, a poem or a part of a long poem per row.
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Elegies"] as const;

export const propertius: Collection = {
  info: {
    id: "propertius",
    title: "Propertius",
    subtitle: "Sex. Propertius · Elegiae · Book 1",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Poetry",
  },
  credits: "Propertius: Lucian Mueller’s Latin (Teubner, 1898), public domain, via the Perseus Digital Library; " +
    "the English is the reader’s own AI-assisted draft, awaiting review.",
  groups: GROUPS,
  works: [{
    slug: "elegies-1",
    abbr: "Prop. 1",
    title: "Elegies, book 1",
    english: "The Monobiblos",
    summary: "Propertius’ first book of love elegies, most of them to or about Cynthia: her eyes that first captured him, " +
      "Cynthia asleep, her threatened voyage and her staying, the door’s complaint, the lament in the lonely woods, love " +
      "beyond death, Hylas and the nymphs, and the dead of the Perusine war.",
    collection: "propertius",
    group: GROUPS[0],
    levels: [{ name: "Book" }, { name: "Poem", list: true, opening: true }, { name: "Line" }],
    sources: {
      la: "Mueller (1898); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }],
};
