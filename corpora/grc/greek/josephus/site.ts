// Josephus: Against Apion, in Greek (Niese's text as Perseus gives it, with GLAUx's annotation of the same words) and
// Whiston's English, one section per row. A collection of the Ancient Greek reader (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUP = "Against Apion";

export const josephus: Collection = {
  info: {
    id: "josephus",
    title: "Josephus",
    subtitle: "Ἰώσηπος · Κατὰ Ἀπίωνος · Against Apion",
    notes: { credit: "William Whiston’s note to his translation (1737), via the Perseus Digital Library.", introLabel: "About this book" },
    sourceNotes: {
      e: `<span class="badge" title="Tagged automatically by GLAUx 2.1 and not checked word by word">machine-tagged</span>`,
    },
    group: "History & Biography",
  },
  groups: [GROUP],
  credits: "Josephus: Benedikt Niese’s text (1889) and William Whiston’s translation (1737), public domain, via the Perseus " +
    'Digital Library; annotation from GLAUx 2.1, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: [{
    slug: "against-apion-1",
    abbr: "Joseph. Ap. 1",
    title: "Against Apion 1",
    english: "The antiquity of the Jews",
    summary: "Josephus answers those who doubt that the Jews are an ancient people because the Greek historians pass " +
      "them over. The Greeks’ records are late and contradictory, the Jews’ ancient and few (1.1–72). The records of Egypt, " +
      "Tyre and Babylon bear him out: Manetho on the shepherd kings, the annals of Tyre, Berossus (1.73–160). Greek writers " +
      "did name the Jews, from Pythagoras and Herodotus to Hecataeus (1.161–218). Last he refutes the Egyptian slanders: " +
      "Manetho’s lepers led by the priest Osarsiph, whom Manetho makes the Jews and Moses, and the tales of Chaeremon and " +
      "Lysimachus (1.219–320).",
    collection: "josephus",
    group: GROUP,
    levels: [{ name: "Book" }, { name: "Section" }],
    sources: {
      grc: "Benedikt Niese, Flavii Iosephi opera, vol. 5 (1889); annotation: GLAUx 2.1, automatic (CC BY-SA 4.0)",
      en: "William Whiston (1737)",
    },
  }],
};
