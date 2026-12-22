// Arrian: the Anabasis of Alexander (seven books) and the Indica, in Greek (as Perseus gives it, with GLAUx's annotation
// of the same words) and English. Chinnock and Robson divide no chapter into sections, so a chapter is one row. A
// collection of the Ancient Greek reader (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUP = "Arrian";

const BOOKS = [
  { book: "1", english: "From the accession to the Granicus",
    summary: "Alexander’s accession, the campaign to the Danube and against the Illyrians, the destruction of Thebes, the crossing to Asia, the Granicus, and the sieges of Miletus and Halicarnassus." },
  { book: "2", english: "Issus and Tyre",
    summary: "The Gordian knot, the death of Memnon, the battle of Issus and the capture of Darius’s family, the siege of Tyre, and Gaza." },
  { book: "3", english: "Egypt and Gaugamela",
    summary: "Alexandria and the oracle of Ammon, Gaugamela, Babylon, Susa and Persepolis, the death of Darius, the plot of Philotas, and the march to Bactria." },
  { book: "4", english: "Bactria and Sogdiana",
    summary: "The punishment of Bessus, the war with the Scythians and Spitamenes, the killing of Clitus, the quarrel over obeisance, Callisthenes, the Rock of Sogdiana, Roxana, and the approach to India." },
  { book: "5", english: "To the Hyphasis",
    summary: "Nysa, a description of India, the crossing of the Indus and the Hydaspes, the battle with Porus, and the army’s refusal to go beyond the Hyphasis." },
  { book: "6", english: "Down the Indus",
    summary: "The voyage down the rivers, the war with the Mallians and Alexander’s wound, and the march through the Gedrosian desert." },
  { book: "7", english: "Susa to Babylon",
    summary: "The tomb of Cyrus, the weddings at Susa, the mutiny at Opis, the death of Hephaestion, the last plans, and the death of Alexander." },
];

export const arrian: Collection = {
  info: {
    id: "arrian",
    title: "Arrian",
    subtitle: "Ἀρριανός · Ἀλεξάνδρου ἀνάβασις · Anabasis of Alexander",
    notes: { credit: "The translator’s note (E. J. Chinnock, 1884).", introLabel: "About this book" },
    sourceNotes: {
      e: `<span class="badge" title="Tagged automatically by GLAUx 2.1 and not checked word by word">machine-tagged</span>`,
    },
    group: "History & Biography",
  },
  groups: [GROUP],
  credits: "Arrian: the texts of A. G. Roos and of Rudolf Hercher and Alfred Eberhard, public domain, via the Perseus " +
    "Digital Library; E. J. Chinnock’s translation of the Anabasis (1884), public domain, via Project Gutenberg; " +
    "E. Iliff Robson’s of the Indica (Loeb Classical Library, 1933), public domain in the United States, via the Internet " +
    'Ancient History Sourcebook; annotation from GLAUx 2.1, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: [
    ...BOOKS.map(({ book, english, summary }) => ({
      slug: `alexander-${book}`,
      abbr: `Arr. Anab. ${book}`,
      title: `Anabasis of Alexander ${book}`,
      english,
      summary,
      collection: "arrian",
      group: GROUP,
      levels: [{ name: "Book" }, { name: "Chapter", list: true, opening: true }, { name: "Section" }],
      sources: {
        grc: "A. G. Roos, Flavii Arriani Anabasis Alexandri (1907); annotation: GLAUx 2.1, automatic (CC BY-SA 4.0)",
        en: "E. J. Chinnock (1884)",
      },
    })),
    {
      slug: "indica",
      abbr: "Arr. Ind.",
      title: "Indica",
      english: "India and the voyage of Nearchus",
      summary: "India, its rivers, peoples and customs, and Nearchus’s voyage with the fleet from the mouth of the Indus to the Persian Gulf.",
      collection: "arrian",
      group: GROUP,
      levels: [{ name: "Chapter", list: true, opening: true }, { name: "Section" }],
      sources: {
        grc: "Rudolf Hercher and Alfred Eberhard, Arriani Nicomediensis scripta minora (1885); annotation: GLAUx 2.1, automatic (CC BY-SA 4.0)",
        en: "E. Iliff Robson (Loeb Classical Library, 1933)",
      },
    },
  ],
};
