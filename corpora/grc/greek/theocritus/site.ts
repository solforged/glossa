// Theocritus: the first Idyll, in Greek (R. J. Cholmeley's text as GLAUx gives it, with GLAUx's annotation and its
// speakers) beside the reader's own English, a speech or a stanza of the song per row. A collection of the Ancient
// Greek reader (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Idylls"] as const;

export const theocritus: Collection = {
  info: {
    id: "theocritus",
    title: "Theocritus",
    subtitle: "Θεόκριτος · Εἰδύλλια · Idylls",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Epic & Lyric",
  },
  groups: GROUPS,
  credits: "Theocritus: R. J. Cholmeley’s text of the Idylls (1901), public domain, as the Perseus Digital Library gives it, " +
    'tokenized and annotated by GLAUx 2.1 (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>); ' +
    "the English is the reader’s own AI-assisted draft, awaiting review.",
  works: [{
    slug: "idyll-1",
    abbr: "Theoc. 1",
    title: "Idyll 1: Thyrsis",
    english: "Thyrsis, or the Song",
    summary: "A goatherd and the shepherd Thyrsis meet at noon. The goatherd promises Thyrsis a carved ivy-wood cup, " +
      "described scene by scene, if he will sing his song of the death of Daphnis, the herdsman who would not yield to " +
      "love; Thyrsis sings it, with its refrain, and wins the cup.",
    collection: "theocritus",
    group: GROUPS[0],
    levels: [{ name: "Idyll" }, { name: "Line" }],
    sources: {
      grc: "Perseus (Cholmeley, 1901); annotation: GLAUx 2.1 (CC BY-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }],
};
