// Herodotus: the Histories, all nine books, in Greek (Godley's Loeb text as Perseus gives it, with GLAUx's annotation
// of the same words) and Godley's English, one section per row. A collection of the Ancient Greek reader
// (corpora/grc/greek/site.ts).
import type { Collection, WorkInfo } from "../../../../src/sites/types";

/** Each book: the Muse it is named for, and a summary. */
const BOOKS: readonly (readonly [string, string])[] = [
  ["Clio: Croesus and Cyrus", "Why Greeks and barbarians fought. Gyges takes the throne of Lydia; Solon warns Croesus, who misreads " +
    "Delphi and loses his kingdom to Cyrus. The Medes and the rise of Cyrus; the Persian conquest of Ionia and Babylon; Cyrus " +
    "dies fighting the Massagetae."],
  ["Euterpe: Egypt", "Egypt: the Nile and its floods, the country’s customs and gods, and its kings from Min to Amasis, among them " +
    "the builders of the pyramids, and the story that Helen spent the Trojan War in Egypt."],
  ["Thalia: Cambyses and Darius", "Cambyses conquers Egypt and goes mad. Polycrates of Samos and his ring. The false Smerdis, the " +
    "conspiracy of the seven Persians, their debate on the best constitution, and Darius made king; the tribute of his provinces."],
  ["Melpomene: Scythia and Libya", "The Scythians, their origins, lands and customs, and Darius’s failed campaign against them; " +
    "Libya and its peoples, the founding of Cyrene, and the Persian expedition to Barca."],
  ["Terpsichore: the Ionian Revolt", "The Persians in Thrace and Macedonia. Aristagoras of Miletus raises the Ionian revolt and " +
    "seeks help in Sparta and Athens; the histories of both cities, Cleomenes and Cleisthenes; the burning of Sardis."],
  ["Erato: Marathon", "The revolt ends at Lade and Miletus falls. Cleomenes deposes Demaratus at Sparta. Darius sends Datis and " +
    "Artaphrenes against Eretria and Athens, and the Athenians win at Marathon."],
  ["Polymnia: Xerxes and Thermopylae", "Darius dies, and Xerxes resolves on war against Greece. The Hellespont bridged, the canal " +
    "at Athos, the march and the muster at Doriscus; the Greeks’ preparations and the oracle of the wooden wall; Leonidas at " +
    "Thermopylae."],
  ["Urania: Salamis", "The sea fights at Artemisium; the Persians take Athens; Themistocles brings on the battle of Salamis, and " +
    "Xerxes withdraws to Asia, leaving Mardonius in Greece."],
  ["Calliope: Plataea and Mycale", "Mardonius is defeated at Plataea and the Persian fleet at Mycale; the Athenians take Sestos. A " +
    "saying of Cyrus closes the work."],
];

export const herodotus: Collection = {
  info: {
    id: "herodotus",
    title: "Herodotus",
    subtitle: "Ἡρόδοτος · Ἱστορίαι · the Histories",
    notes: { credit: "A. D. Godley’s note to his translation (Loeb Classical Library, 1920–1925), via the Perseus Digital Library.", introLabel: "About this book" },
    group: "History & Biography",
  },
  groups: ["Histories"],
  credits: "Herodotus: A. D. Godley’s Loeb text and translation (1920–1925), public domain, via the Perseus Digital Library; " +
    'annotation from GLAUx 2.1, partly by hand, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: BOOKS.map(([english, summary], i): WorkInfo => ({
    slug: `herodotus-${i + 1}`,
    abbr: `Hdt. ${i + 1}`,
    title: `Histories ${i + 1}`,
    english,
    summary,
    collection: "herodotus",
    group: "Histories",
    levels: [{ name: "Book" }, { name: "Chapter", list: true, opening: true }, { name: "Section" }],
    paragraphMarks: true,
    sources: {
      grc: "A. D. Godley, Loeb Classical Library (1920–1925); annotation: GLAUx 2.1, partly by hand (CC BY-SA 4.0)",
      en: "A. D. Godley, Loeb Classical Library (1920–1925)",
    },
  })),
};
