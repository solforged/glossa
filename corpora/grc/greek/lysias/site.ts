// Lysias: On the Murder of Eratosthenes, in Greek (W. R. M. Lamb's text as GLAUx gives it, with GLAUx's hand-checked
// annotation) beside the reader's own English, a section per row. A collection of the Ancient Greek reader
// (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Speeches"] as const;

export const lysias: Collection = {
  info: {
    id: "lysias",
    title: "Lysias",
    subtitle: "Λυσίας · Ὑπὲρ τοῦ Ἐρατοσθένους φόνου",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Oratory, Criticism & Satire",
  },
  groups: GROUPS,
  credits: "Lysias: W. R. M. Lamb’s text (Loeb, 1930) as the Perseus Digital Library gives it, tokenized and annotated by " +
    'GLAUx 2.1 (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>); the English is the ' +
    "reader’s own AI-assisted draft, awaiting review.",
  works: [
    {
      slug: "eratosthenes",
      abbr: "Lys. 1",
      title: "On the Murder of Eratosthenes",
      english: "On the Murder of Eratosthenes",
      summary: "Euphiletus, an Athenian farmer, is on trial for killing Eratosthenes, whom he caught in bed with his " +
        "wife. He tells the jurors of his marriage, the maid, the old woman’s warning and the night of the killing, and " +
        "argues that the law, not he, put the adulterer to death.",
      collection: "lysias",
      group: GROUPS[0],
      levels: [{ name: "Section" }],
      sources: {
        grc: "Perseus (Lamb, 1930); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
  ],
};
