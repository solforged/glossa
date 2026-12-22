// Diodorus: the Library of History, the books that survive whole (1–5 and 11–20), in Greek (as Perseus gives it, with
// GLAUx's annotation of the same words) and the Loeb Classical Library's English, one section per row. A collection of
// the Ancient Greek reader (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUP = "Library of History";

const EGYPT = "The preface to the whole history (1.1–9), and Egypt as the Egyptians’ priests and the Greek writers told it. The first men and the " +
      "gods of Egypt: Osiris and Isis, Osiris’s journey through the world, his murder by Typhon and Isis’s search, and the " +
      "colonies Egypt sent abroad (1.10–29). The land and the Nile, and the causes of its flooding (1.30–41). The kings from " +
      "Menes to Amasis: Busiris’s Thebes, the tomb of Osymandyas, Sesoösis’s conquests, the pyramids (1.42–68). The customs " +
      "of Egypt: its kings, laws and courts, the sacred animals, the burial of the dead, and the Greeks who came to Egypt " +
      "to learn, from Orpheus and Homer to Plato (1.69–98).";

const BOOKS = [
  { book: "1", english: "Egypt", translator: "C. H. Oldfather", years: "1933", summary: EGYPT },
  { book: "2", english: "Asia", translator: "C. H. Oldfather", years: "1935",
    summary: "Ninus, Semiramis and Sardanapalus and the empires of Assyria and Media; India and its beasts; the Scythians, the Amazons and the Hyperboreans; Arabia; and Iambulus’s voyage to the island of the Sun." },
  { book: "3", english: "Ethiopia and Libya", translator: "C. H. Oldfather", years: "1935 and 1939",
    summary: "The Ethiopians and the gold mines beyond Egypt, the coasts of the Red Sea and their peoples, the Amazons and Atlanteans of Libya, and the several gods called Dionysus." },
  { book: "4", english: "Greek myths", translator: "C. H. Oldfather", years: "1935 and 1939",
    summary: "Dionysus, the Muses, Heracles and his labours, the Argonauts and Medea, Theseus, the Seven against Thebes, Daedalus and Minos." },
  { book: "5", english: "The islands", translator: "C. H. Oldfather", years: "1939",
    summary: "Sicily, Lipara, Malta, Corsica and Sardinia; the Celts, the Iberians, Britain and its tin; the Indian island of Panchaea, Samothrace, Rhodes and Crete." },
  { book: "11", english: "480–451 BC", translator: "C. H. Oldfather", years: "1946",
    summary: "Xerxes’ invasion, Thermopylae, Salamis and Plataea, Gelon’s victory at Himera, and the rise of the Athenian empire." },
  { book: "12", english: "450–416 BC", translator: "C. H. Oldfather", years: "1946 and 1950",
    summary: "The peace with Persia, the founding of Thurii, the revolt of Samos, and the Peloponnesian War to the eve of the Sicilian expedition." },
  { book: "13", english: "415–405 BC", translator: "C. H. Oldfather", years: "1950",
    summary: "The Athenians’ defeat in Sicily, the war in the Aegean to Arginusae and Aegospotami, the Carthaginians’ sack of Selinus and Acragas, and the rise of Dionysius." },
  { book: "14", english: "404–387 BC", translator: "C. H. Oldfather", years: "1954",
    summary: "The Thirty at Athens, Dionysius against Carthage, the march of the Ten Thousand, the Corinthian War and the Gauls’ capture of Rome." },
  { book: "15", english: "386–361 BC", translator: "C. H. Oldfather and C. L. Sherman", years: "1954 and 1952",
    summary: "The King’s Peace, the rise of Thebes, Leuctra, Epaminondas in the Peloponnese and his death at Mantinea." },
  { book: "16", english: "360–336 BC", translator: "C. L. Sherman and C. Bradford Welles", years: "1952 and 1963",
    summary: "Philip of Macedon from his accession to his death, the Sacred War for Delphi, Timoleon in Sicily and Chaeronea." },
  { book: "17", english: "Alexander", translator: "C. Bradford Welles", years: "1963",
    summary: "Alexander from his accession to the eve of his death: the destruction of Thebes, Issus, Tyre, Egypt, Gaugamela, Persepolis, India and the return to Babylon." },
  { book: "18", english: "The Successors, 323–318 BC", translator: "Russel M. Geer", years: "1947",
    summary: "The quarrel over Alexander’s empire, the Lamian War, the fall of Perdiccas, the settlement of Triparadisus, and Polyperchon against Cassander." },
  { book: "19", english: "317–311 BC", translator: "Russel M. Geer", years: "1947 and 1954",
    summary: "Agathocles seizes Syracuse; Eumenes against Antigonus in Iran; the death of Olympias; the war of the coalition against Antigonus." },
  { book: "20", english: "310–302 BC", translator: "Russel M. Geer", years: "1954",
    summary: "Agathocles carries the war to Africa, Demetrius frees Athens, wins at Salamis in Cyprus and besieges Rhodes, and the kings gather against Antigonus." },
];

/** The Greek of each book's edition. */
const edition = (book: string): string =>
  (Number(book) <= 5 ? "Friedrich Vogel, Diodori Bibliotheca historica, vols. 1–2 (1888–1890)"
    : Number(book) <= 17 ? "the Loeb Classical Library’s Greek, vols. 4–8 (1946–1963)"
      : "Curt Theodor Fischer, Diodori Bibliotheca historica, vols. 4–5 (1903–1906)");

export const diodorus: Collection = {
  info: {
    id: "diodorus",
    title: "Diodorus",
    subtitle: "Διόδωρος · Βιβλιοθήκη ἱστορική · Library of History",
    notes: { credit: "The translator’s note (Loeb Classical Library), via LacusCurtius.", introLabel: "About this book" },
    sourceNotes: {
      e: `<span class="badge" title="Tagged automatically by GLAUx 2.1 and not checked word by word">machine-tagged</span>`,
    },
    group: "History & Biography",
  },
  groups: [GROUP],
  credits: "Diodorus: the texts of Friedrich Vogel, Curt Theodor Fischer and the Loeb Classical Library, public domain, " +
    "via the Perseus Digital Library, and the Loeb translations of C. H. Oldfather, C. L. Sherman, C. Bradford Welles and " +
    "Russel M. Geer (1933–1963), public domain, via Bill Thayer’s LacusCurtius; annotation from GLAUx 2.1, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: BOOKS.map(({ book, english, summary, translator, years }) => ({
    slug: `library-${book}`,
    abbr: `Diod. ${book}`,
    title: `Library of History ${book}`,
    english,
    summary,
    collection: "diodorus",
    group: GROUP,
    levels: [{ name: "Book" }, { name: "Chapter", list: true, opening: true }, { name: "Section" }],
    sources: {
      grc: `${edition(book)}; annotation: GLAUx 2.1, automatic (CC BY-SA 4.0)`,
      en: `${translator} (Loeb Classical Library, ${years})`,
    },
  })),
};
