// Thucydides: the History of the Peloponnesian War, all eight books, in Greek (Henry Stuart Jones's Oxford text as
// Perseus gives it, with GLAUx's annotation of the same words) and Crawley's English, one section per row. A collection
// of the Ancient Greek reader (corpora/grc/greek/site.ts).
import type { Collection, WorkInfo } from "../../../../src/sites/types";

/** Each book: a title for what it tells, and a summary. */
const BOOKS: readonly (readonly [string, string])[] = [
  ["The causes of the war", "Why this war was the greatest. The early history of Greece; the quarrels over Epidamnus, Corcyra " +
    "and Potidaea; the debates at Sparta; the fifty years of Athens’ rise; Pericles advises war."],
  ["Pericles: the funeral oration and the plague", "Thebes attacks Plataea and the Peloponnesians invade Attica. Pericles’ funeral " +
    "oration for the first dead; the plague at Athens; his last speech and his death; the siege of Plataea and Phormio’s sea " +
    "victories."],
  ["Mytilene and Corcyra", "Mytilene revolts, and the Athenians debate its punishment, Cleon against Diodotus. Plataea falls. " +
    "Civil war at Corcyra, and what war does to words; Demosthenes in Aetolia and Amphilochia; the first Athenians in Sicily."],
  ["Pylos and Brasidas", "The Athenians fortify Pylos and take the Spartans on Sphacteria. Delium. Brasidas marches to Thrace and " +
    "takes Amphipolis, for which Thucydides is exiled; a year’s truce."],
  ["The Peace of Nicias and Melos", "Cleon and Brasidas fall at Amphipolis; the Peace of Nicias; Alcibiades and the alliance with " +
    "Argos; the battle of Mantinea; the Athenians and the Melians debate, and Melos is destroyed."],
  ["The Sicilian expedition", "Sicily and its peoples. Nicias and Alcibiades debate the expedition; the Herms are mutilated; the " +
    "fleet sails. Alcibiades is recalled and flees to Sparta, and the siege of Syracuse begins."],
  ["Disaster in Sicily", "Gylippus comes to Syracuse; Demosthenes brings a second fleet; the night attack on Epipolae fails; the " +
    "Athenians are beaten in the Great Harbour and destroyed in the retreat."],
  ["The Four Hundred", "After Sicily: Athens’ allies revolt, Persia pays Sparta’s fleet, and Alcibiades plays both sides. The " +
    "oligarchy of the Four Hundred, the Five Thousand, and the victory at Cynossema. The history breaks off in 411 BC."],
];

export const thucydides: Collection = {
  info: {
    id: "thucydides",
    title: "Thucydides",
    subtitle: "Θουκυδίδης · Ἱστορίαι · the Peloponnesian War",
    notes: { credit: "Richard Crawley’s note to his translation (1874), via the Perseus Digital Library.", introLabel: "About this book" },
    group: "History & Biography",
  },
  groups: ["The Peloponnesian War"],
  credits: "Thucydides: Henry Stuart Jones’s Oxford text (1910) and Richard Crawley’s translation (1874), public domain, via the " +
    'Perseus Digital Library; annotation from GLAUx 2.1, partly by hand, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: BOOKS.map(([english, summary], i): WorkInfo => ({
    slug: `thucydides-${i + 1}`,
    abbr: `Thuc. ${i + 1}`,
    title: `History ${i + 1}`,
    english,
    summary,
    collection: "thucydides",
    group: "The Peloponnesian War",
    levels: [{ name: "Book" }, { name: "Chapter", list: true, opening: true }, { name: "Section" }],
    paragraphMarks: true,
    sources: {
      grc: "H. S. Jones, Oxford Classical Texts (1910, reprinted 1942); annotation: GLAUx 2.1, partly by hand (CC BY-SA 4.0)",
      en: "Richard Crawley (1874)",
    },
  })),
};
