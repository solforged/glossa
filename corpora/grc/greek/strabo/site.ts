// Strabo: the Geography, Book XVII, chapter 1 (Egypt), in Greek (Meineke's text as Perseus gives it, with GLAUx's
// annotation of the same words) and Hamilton and Falconer's English, one section per row. A collection of the Ancient
// Greek reader (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUP = "Geography";

export const strabo: Collection = {
  info: {
    id: "strabo",
    title: "Strabo",
    subtitle: "Στράβων · Γεωγραφικά · Geography",
    notes: { credit: "H. C. Hamilton and W. Falconer’s note to their translation (1854–1857), via the Perseus Digital Library.", introLabel: "About this book" },
    sourceNotes: {
      e: `<span class="badge" title="Tagged automatically by GLAUx 2.1 and not checked word by word">machine-tagged</span>`,
    },
    group: "History & Biography",
  },
  groups: [GROUP],
  credits: "Strabo: August Meineke’s text (1877) and H. C. Hamilton and W. Falconer’s translation (1854–1857), public " +
    "domain, via the Perseus Digital Library; annotation from GLAUx 2.1, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: [{
    slug: "geography-17-1",
    abbr: "Strab. 17.1",
    title: "Geography 17.1",
    english: "Egypt",
    summary: "Strabo’s Egypt, much of it seen on his journey up the Nile with the prefect Aelius Gallus. Eratosthenes on " +
      "the course of the Nile, the Delta, and the rains that flood it (17.1.1–5). Alexandria: Pharos and the harbours, the " +
      "palaces, the Museum and Alexander’s tomb, the Ptolemies, and Egypt under Rome (17.1.6–13). The coast from the " +
      "Catabathmus, Canobus and the Delta’s nomes and canals (17.1.14–26). Up the Nile: Heliopolis, Memphis and its Apis, " +
      "the pyramids, Lake Moeris, the Labyrinth, the sacred crocodile of Arsinoë and the animals the nomes above it worship " +
      "(17.1.27–40). The Thebaid: Abydos, the oracle of Ammon, Thebes and the singing colossus of Memnon, Syene, the " +
      "cataract and Philae (17.1.41–50). Last, the land’s plants and wealth, Herodotus’s tall tales, and the Roman " +
      "garrison and its war with the Ethiopians (17.1.51–54).",
    collection: "strabo",
    group: GROUP,
    levels: [{ name: "Book" }, { name: "Chapter", list: true, opening: true }, { name: "Section" }],
    sources: {
      grc: "August Meineke, Strabonis Geographica, vol. 3 (1877); annotation: GLAUx 2.1, automatic (CC BY-SA 4.0)",
      en: "H. C. Hamilton and W. Falconer (1854–1857)",
    },
  }],
};
