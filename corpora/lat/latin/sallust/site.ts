// Sallust: the Catiline, in Latin (Ahlberg's text with LASLA's annotation) beside the reader's own English, a chapter
// or a few per row.
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Monographs"] as const;

export const sallust: Collection = {
  info: {
    id: "sallust",
    title: "Sallust",
    subtitle: "C. Sallustius Crispus · Bellum Catilinae",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Prose",
  },
  credits: "Sallust: Axel W. Ahlberg’s Latin (1919), public domain, via the Perseus Digital Library; " +
    "the English is the reader’s own AI-assisted draft, awaiting review.",
  groups: GROUPS,
  works: [{
    slug: "catiline",
    abbr: "Sall. Cat.",
    title: "Bellum Catilinae",
    english: "The War with Catiline",
    summary: "Sallust’s monograph (about 42 BC) on the conspiracy of 63 BC: the corruption of Rome after Carthage, the " +
      "portrait of Catiline and his followers, Cicero’s consulship and the arrest of the conspirators, the Senate debate " +
      "in which Caesar and Cato speak, and Catiline’s last battle at Pistoria.",
    collection: "sallust",
    group: GROUPS[0],
    levels: [{ name: "Chapter", list: true }, { name: "Section" }],
    sources: {
      la: "Ahlberg (1919); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }],
};
