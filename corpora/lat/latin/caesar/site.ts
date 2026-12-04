// Caesar: book 1 of the Gallic War, in Latin (Holmes's text with LASLA's annotation) beside the reader's own English, a
// chapter per row.
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Commentarii de bello Gallico"] as const;

export const caesar: Collection = {
  info: {
    id: "caesar",
    title: "Caesar",
    subtitle: "C. Iulius Caesar · De bello Gallico",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Prose",
  },
  credits: "Caesar: T. Rice Holmes’s Latin (1914), public domain, via the Perseus Digital Library; " +
    "the English is the reader’s own AI-assisted draft, awaiting review.",
  groups: GROUPS,
  works: [{
    slug: "gallic-war-1",
    abbr: "Caes. BGall. 1",
    title: "De bello Gallico, book 1",
    english: "The Gallic War, book 1",
    summary: "All Gaul is divided into three parts. Caesar’s first year in Gaul (58 BC): the Helvetii try to migrate " +
      "west through the Province and are turned back and defeated near Bibracte; then, at the Gauls’ appeal, Caesar " +
      "confronts the German king Ariovistus, parleys with him, and drives his army back across the Rhine.",
    collection: "caesar",
    group: GROUPS[0],
    levels: [{ name: "Chapter", list: true }, { name: "Section" }],
    sources: {
      la: "Holmes (1914); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }],
};
