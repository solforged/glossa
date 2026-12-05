// Diodorus: the Library of History, Book I, chapters 10–98 (Egypt), in Greek (Vogel's text as Perseus gives it, with
// GLAUx's annotation of the same words) and Oldfather's English, one section per row. A collection of the Ancient Greek
// reader (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUP = "Library of History";

export const diodorus: Collection = {
  info: {
    id: "diodorus",
    title: "Diodorus",
    subtitle: "Διόδωρος · Βιβλιοθήκη ἱστορική · Library of History",
    notes: { credit: "C. H. Oldfather’s note to his translation (Loeb Classical Library, 1933), via LacusCurtius.", introLabel: "About this book" },
    sourceNotes: {
      e: `<span class="badge" title="Tagged automatically by GLAUx 2.1 and not checked word by word">machine-tagged</span>`,
    },
    group: "History & Biography",
  },
  groups: [GROUP],
  credits: "Diodorus: Friedrich Vogel’s text (1888), public domain, via the Perseus Digital Library, and C. H. Oldfather’s " +
    "translation (Loeb Classical Library, 1933), public domain, via Bill Thayer’s LacusCurtius; annotation from GLAUx 2.1, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: [{
    slug: "library-1",
    abbr: "Diod. 1",
    title: "Library of History 1",
    english: "Egypt",
    summary: "Diodorus’s account of Egypt, as the Egyptians’ priests and the Greek writers told it. The first men and the " +
      "gods of Egypt: Osiris and Isis, Osiris’s journey through the world, his murder by Typhon and Isis’s search, and the " +
      "colonies Egypt sent abroad (1.10–29). The land and the Nile, and the causes of its flooding (1.30–41). The kings from " +
      "Menes to Amasis: Busiris’s Thebes, the tomb of Osymandyas, Sesoösis’s conquests, the pyramids (1.42–68). The customs " +
      "of Egypt: its kings, laws and courts, the sacred animals, the burial of the dead, and the Greeks who came to Egypt " +
      "to learn, from Orpheus and Homer to Plato (1.69–98). The chapters before (1.1–9) are Diodorus’s preface to the " +
      "whole history.",
    collection: "diodorus",
    group: GROUP,
    levels: [{ name: "Book" }, { name: "Chapter", list: true, opening: true }, { name: "Section" }],
    sources: {
      grc: "Friedrich Vogel, Diodori Bibliotheca historica, vol. 1 (1888); annotation: GLAUx 2.1, automatic (CC BY-SA 4.0)",
      en: "C. H. Oldfather (Loeb Classical Library, 1933)",
    },
  }],
};
