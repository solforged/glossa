// Xenophon: the Hellenica and the Anabasis, all seven books of each, in Greek (E. C. Marchant's Oxford text as Perseus
// gives it, with GLAUx's annotation of the same words) and Carleton L. Brownson's English, one section per row. A
// collection of the Ancient Greek reader (corpora/grc/greek/site.ts).
import type { Collection, WorkInfo } from "../../../../src/sites/types";

/** A work of the collection, one site work per book. */
interface XenophonWork {
  /** Its slugs' stem ("anabasis-4") and its cache directory. */
  id: string;
  title: string;
  /** Its abbreviation in citations, before the book. */
  abbr: string;
  /** Each book: a title for what it tells, and a summary. */
  books: readonly (readonly [string, string])[];
  sources: WorkInfo["sources"];
}

const WORKS: readonly XenophonWork[] = [
  {
    id: "hellenica",
    title: "Hellenica",
    abbr: "Xen. Hell.",
    books: [
      ["From Cyzicus to Arginusae", "Where Thucydides breaks off: the Athenians win at Abydos and Cyzicus, and " +
        "Alcibiades comes home, to fall when Lysander, Cyrus’s friend, beats his fleet at Notium. Callicratidas is " +
        "beaten and killed at Arginusae, and Athens puts the victorious generals to death."],
      ["Aegospotami and the Thirty", "Lysander destroys the Athenian fleet at Aegospotami and starves Athens into " +
        "surrender; the long walls come down. The Thirty rule by terror and Critias has Theramenes killed, until " +
        "Thrasybulus marches from Phyle, Critias falls at Munichia, and King Pausanias reconciles the city."],
      ["Agesilaus in Asia", "Sparta takes up the cause of the Greek cities of Asia: Thibron, then Dercylidas, who wins " +
        "the cities of Mania. Agesilaus becomes king, Cinadon’s plot is crushed, and Agesilaus campaigns in Asia. " +
        "Persian gold turns Thebes, Athens, Corinth and Argos against Sparta; Lysander falls at Haliartus."],
      ["The Corinthian War", "Agesilaus parleys with Pharnabazus and is called home. Sparta wins at Nemea and Coronea " +
        "but loses its fleet off Cnidos, and Conon rebuilds the long walls of Athens. Iphicrates’ light troops cut " +
        "down a Spartan regiment near Lechaeum; Thrasybulus is killed at Aspendus."],
      ["The King’s Peace", "Antalcidas brings home the peace the King dictates, and Sparta enforces it to its own gain: " +
        "Mantinea is broken into villages, Olynthus besieged, the Cadmea of Thebes seized. Theban exiles free their " +
        "city, and Sphodrias’ raid on the Piraeus drives Athens to their side."],
      ["Leuctra", "Polydamas warns Sparta of Jason of Pherae. Athens and Sparta make peace without Thebes, and at " +
        "Leuctra the Thebans rout the Spartans and kill King Cleombrotus. The Arcadians unite and rebuild Mantinea, " +
        "and the Thebans march into Laconia, the first enemy Sparta’s women had ever seen."],
      ["Mantinea", "Athens and Sparta share the command; Archidamus wins a battle without losing a man, and Pelopidas " +
        "wins the King for Thebes. Euphron rules Sicyon, Phlius stays loyal, the Arcadians fight at Olympia during " +
        "the games. At Mantinea Epaminondas falls, and Greece is left in more confusion than before."],
    ],
    sources: {
      grc: "E. C. Marchant, Oxford Classical Texts (1900); annotation: GLAUx 2.1, partly by hand (CC BY-SA 4.0)",
      en: "Carleton L. Brownson, Loeb Classical Library (1918–1921)",
    },
  },
  {
    id: "anabasis",
    title: "Anabasis",
    abbr: "Xen. Anab.",
    books: [
      ["The march up country", "Cyrus gathers Greek mercenaries on pretexts and leads them inland against his " +
        "brother, King Artaxerxes: through Asia Minor and the Cilician Gates, across the Euphrates, to the battle of " +
        "Cunaxa, where Cyrus falls. Xenophon’s portrait of him."],
      ["The generals betrayed", "The Greeks have won the battle and lost their cause. Ariaeus goes over to the King; " +
        "Tissaphernes leads them north under a truce, seizes Clearchus and the other generals at a parley and has " +
        "them killed. Their portraits."],
      ["Xenophon takes command", "Xenophon’s dream; he rouses the leaderless army and is chosen a general. The retreat " +
        "up the Tigris under Tissaphernes’ attacks: slingers and horsemen are raised, the square is re-formed, and " +
        "the way north lies through the Carduchian mountains."],
      ["The sea! The sea!", "Through the Carduchians and across the Centrites into Armenia; snow, hunger and the " +
        "villages under the ground; the Taochians and the Chalybes. From Mount Theches the army sees the sea, and " +
        "at Trapezus it holds games."],
      ["Along the Black Sea", "From Trapezus by land and sea to Cerasus and Cotyora: Xenophon’s shrine to Artemis " +
        "at Scillus, the Mossynoeci, his plan to found a city, and his defence of his command before the army."],
      ["The army divided", "Cheirisophus is made sole commander; at Heraclea the army splits by its cities, and the " +
        "Arcadians, beset in Thrace, are saved by Xenophon. Reunited at Calpe Harbour, the army waits on the " +
        "sacrifices and meets the Spartan Cleander."],
      ["Byzantium and Seuthes", "The army all but sacks Byzantium, then serves the Thracian prince Seuthes, who keeps " +
        "back its pay, until Sparta hires it for war against Tissaphernes and Xenophon hands it over at Pergamum."],
    ],
    sources: {
      grc: "E. C. Marchant, Oxford Classical Texts (1904); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
      en: "Carleton L. Brownson, Loeb Classical Library (1921–1922)",
    },
  },
];

export const xenophon: Collection = {
  info: {
    id: "xenophon",
    title: "Xenophon",
    subtitle: "Ξενοφῶν · Ἑλληνικά · Κύρου Ἀνάβασις · the Hellenica and the Anabasis",
    notes: { credit: "Carleton L. Brownson’s note to his translation (Loeb Classical Library, 1918–1922), via the Perseus Digital Library.", introLabel: "About this book" },
    group: "History & Biography",
  },
  groups: WORKS.map((work) => work.title),
  credits: "Xenophon: E. C. Marchant’s Oxford text (1900–1904) and Carleton L. Brownson’s Loeb translation (1918–1922), " +
    'public domain, via the Perseus Digital Library; annotation from GLAUx 2.1, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: WORKS.flatMap(({ id, title, abbr, books, sources }) => books.map(([english, summary], i): WorkInfo => ({
    slug: `${id}-${i + 1}`,
    abbr: `${abbr} ${i + 1}`,
    title: `${title} ${i + 1}`,
    english,
    summary,
    collection: "xenophon",
    group: title,
    levels: [{ name: "Book" }, { name: "Chapter", list: true, opening: true }, { name: "Section" }],
    paragraphMarks: true,
    sources,
  }))),
};
