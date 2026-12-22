// Polybius: the Histories, what survives of them, in Greek (as Perseus gives it, with GLAUx's annotation of the same
// words) and Paton's English, with the reader's own where he prints none. A collection of the Ancient Greek reader
// (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUP = "Histories";

const BOOKS: readonly (readonly [book: string, english: string, summary: string])[] = [
  ["1", "The First Punic War", "Why the history begins where it does, the First Punic War for Sicily (264–241 BC), and the war of the mercenaries against Carthage."],
  ["2", "Gaul, Illyria and Achaea", "Carthage in Spain, the Romans’ first war in Illyria, the Gauls in Italy, the rise of the Achaean League and the war with Cleomenes of Sparta."],
  ["3", "Hannibal", "The causes of the Second Punic War, Saguntum, Hannibal’s march over the Alps, the Trebia, Lake Trasimene and Cannae."],
  ["4", "The Social War", "The war of Philip V and the Achaeans against the Aetolians, and Byzantium’s war with Rhodes over the toll of the Bosphorus."],
  ["5", "Philip and Antiochus", "The end of the Social War and the Peace of Naupactus, and the war of Antiochus III and Ptolemy IV to the battle of Raphia."],
  ["6", "The Roman constitution", "The forms of constitution and their cycle, Rome’s mixed constitution, its army and camp, and the Roman state compared with others."],
  ["7", "Capua, Syracuse and Macedon", "Capua and Petelia, Hieronymus of Syracuse, Hannibal’s treaty with Philip, and Antiochus’s war with Achaeus."],
  ["8", "Syracuse and Tarentum", "The siege of Syracuse and the engines of Archimedes, Philip in Messenia and Illyria, the capture of Achaeus, and Hannibal’s taking of Tarentum."],
  ["9", "Hannibal before Rome", "The siege of Capua and Hannibal’s march on Rome, the art of a commander, and the speeches at Sparta for and against Macedon."],
  ["10", "Scipio in Spain", "Scipio’s character and his capture of New Carthage, Philopoemen, fire signals, and Antiochus’s campaign in the East."],
  ["11", "Metaurus and Ilipa", "Hasdrubal’s defeat in Italy, Philopoemen’s victory at Mantinea, Scipio’s victory in Spain and the mutiny in his army."],
  ["12", "Against Timaeus", "The errors of the historian Timaeus, of Callisthenes and others, and what the writing of history demands."],
  ["13", "Aetolia and Nabis", "Debt and reform in Aetolia, Philip’s treachery, Nabis of Sparta, and Antiochus in Arabia."],
  ["14", "Scipio in Africa", "Scipio’s burning of the enemy camps, the battle of the Great Plains, and Egypt under Ptolemy Philopator."],
  ["15", "Zama", "Zama and the peace with Carthage, the designs of Philip and Antiochus on Egypt, and the fall of Agathocles at Alexandria."],
  ["16", "Chios and Abydos", "Philip’s war by sea against Attalus and Rhodes, the historians Zeno and Antisthenes, Scipio’s triumph, and the siege of Abydos."],
  ["18", "Cynoscephalae", "Flamininus and Philip, the battle of Cynoscephalae, the phalanx against the legion, and the proclamation of Greek freedom."],
  ["20", "Antiochus in Greece", "Boeotia’s decline, Antiochus’s arrival in Greece, his defeat at Thermopylae, and the Aetolians’ suit for peace."],
  ["21", "Magnesia", "The war with the Aetolians and with Antiochus, the terms after Magnesia, the settlement of Asia and Manlius’s war on the Gauls."],
  ["22", "Embassies", "Disputes of Sparta and the Achaean League, the embassies of the kings, and complaints at Rome against Philip."],
  ["23", "Philopoemen’s death", "Greek embassies at Rome, Philip and his sons, the death of Philopoemen at Messene, and the last years of Hannibal and Scipio."],
  ["24", "Achaean politics", "Lycortas, Callicrates and the Achaeans’ dealings with Rome, and the war of Eumenes and Pharnaces."],
  ["25", "Perseus", "Peace in Asia and the opening of the reign of Perseus."],
  ["26", "Callicrates and Antiochus", "The Achaean debate on obeying Rome, and the strange ways of Antiochus Epiphanes."],
  ["27", "War with Perseus", "The outbreak of the Third Macedonian War, and the states of Greece choosing sides."],
  ["28", "Perseus and Genthius", "The war in Greece and Macedonia, Polybius’s embassy to the consul, and Antiochus Epiphanes’ war on Egypt."],
  ["29", "Pydna", "The fall of Perseus, the reflections of Aemilius Paullus, and the Roman order to Antiochus to leave Egypt."],
  ["30", "After Pydna", "Rome’s treatment of Greece, Rhodes and the kings, and the festival of Antiochus at Daphne."],
  ["31", "Demetrius’s escape", "Embassies from the kings, the death of Antiochus Epiphanes, Demetrius’s flight from Rome, and Polybius’s friendship with the young Scipio."],
  ["32", "Dalmatia and Pergamum", "Charops in Epirus, the Dalmatian war, and Prusias’s war on Attalus."],
  ["33", "Rhodes and Crete", "Prusias and Attalus, the Achaean exiles, the war of Rhodes and Crete, and affairs in Syria."],
  ["34", "Geography", "Fragments on geography: Homer’s Odysseus, Spain, Gaul, Italy, Greece, Asia and Alexandria."],
  ["35", "The war in Spain", "The Celtiberian war, the young Scipio’s service in Spain, and the freeing of the Achaean exiles."],
  ["36", "The last Punic War", "The outbreak of the Third Punic War, affairs of Greece and Bithynia, and the rising of the false Philip in Macedonia."],
  ["38", "Corinth and Carthage", "The Achaean War and its causes, and the fall of Carthage."],
  ["39", "Epilogue", "The capture of Corinth, Polybius’s part in settling Greece, and his farewell to his work."],
];

export const polybius: Collection = {
  info: {
    id: "polybius",
    title: "Polybius",
    subtitle: "Πολύβιος · Ἱστορίαι · Histories",
    notes: { credit: "The translator’s note (Loeb Classical Library), via LacusCurtius.", introLabel: "About this book" },
    sourceNotes: {
      e: `<span class="badge" title="Tagged automatically by GLAUx 2.1 and not checked word by word">machine-tagged</span>`,
    },
    group: "History & Biography",
  },
  groups: [GROUP],
  credits: "Polybius: the text of Theodor Büttner-Wobst, public domain, via the Perseus Digital Library, and W. R. " +
    "Paton’s translation (Loeb Classical Library, 1922–1927), public domain, via Bill Thayer’s LacusCurtius, with the " +
    "reader’s own English where he prints none; annotation from GLAUx 2.1, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  works: BOOKS.map(([book, english, summary]) => ({
    slug: `polybius-${book}`,
    abbr: `Polyb. ${book}`,
    title: `Histories ${book}`,
    english,
    summary,
    collection: "polybius",
    group: GROUP,
    levels: [{ name: "Book" }, { name: "Chapter", list: true, opening: true }, { name: "Section" }],
    sources: {
      grc: "Theodor Büttner-Wobst, Polybii Historiae (1889–1905); annotation: GLAUx 2.1, automatic (CC BY-SA 4.0)",
      en: "W. R. Paton (Loeb Classical Library, 1922–1927); the reader’s own English where he prints none",
    },
  })),
};
