// "Longinus": On the Sublime, in Greek (W. Rhys Roberts's text as GLAUx gives it, with GLAUx's automatic annotation)
// beside the reader's own English, a chapter or part of one per row. A collection of the Ancient Greek reader
// (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Literary criticism"] as const;

export const longinus: Collection = {
  info: {
    id: "longinus",
    title: "Longinus",
    subtitle: "Λογγῖνος · Περὶ ὕψους · On the Sublime",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Oratory, Criticism & Satire",
  },
  groups: GROUPS,
  credits: "Longinus: W. Rhys Roberts’s text (Cambridge, 1907), public domain, as tokenized and annotated by GLAUx 2.1 " +
    '(<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>); the English is the reader’s own ' +
    "AI-assisted draft, awaiting review.",
  works: [
    {
      slug: "on-the-sublime",
      abbr: "[Longin.] Subl.",
      title: "On the Sublime",
      english: "On the Sublime",
      summary: "A treatise of the first century AD, addressed to Postumius Terentianus, on what makes writing great: " +
        "the five sources of sublimity (grand thoughts, strong emotion, figures, noble diction, dignified composition), " +
        "illustrated from Homer, Sappho, Demosthenes, Plato and Genesis, and ending on the decline of eloquence.",
      collection: "longinus",
      group: GROUPS[0],
      levels: [{ name: "Chapter", list: true }, { name: "Section" }],
      sources: {
        grc: "W. Rhys Roberts, Cambridge (1907); annotation: GLAUx 2.1, automatic (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
  ],
};
