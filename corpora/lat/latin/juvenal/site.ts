// Juvenal: the tenth Satire, in Latin (Ramsay's text with LASLA's annotation) beside the reader's own English, a
// paragraph of the poem per row.
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Satires"] as const;

export const juvenal: Collection = {
  info: {
    id: "juvenal",
    title: "Juvenal",
    subtitle: "D. Iunius Iuvenalis · Satire 10",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Poetry",
  },
  credits: "Juvenal: G. G. Ramsay’s Latin (Loeb, 1918), public domain, via the Perseus Digital Library; " +
    "the English is the reader’s own AI-assisted draft, awaiting review.",
  groups: GROUPS,
  works: [{
    slug: "satire-10",
    abbr: "Juv. 10",
    title: "Satire 10",
    english: "The vanity of human wishes",
    summary: "What men pray for destroys them: power (the fall of Sejanus), eloquence (Demosthenes and Cicero), " +
      "military glory (Hannibal, Alexander, Xerxes), long life and beauty. Leave the choice to the gods, and pray for a " +
      "sound mind in a sound body.",
    collection: "juvenal",
    group: GROUPS[0],
    levels: [{ name: "Satire" }, { name: "Line" }],
    sources: {
      la: "Ramsay (1918); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }],
};
