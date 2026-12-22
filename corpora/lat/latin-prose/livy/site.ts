// Livy's books 1–10, 21 and 22, Conway and Walters's Latin beside Roberts's English, one work per book. A collection
// of Latin Prose (corpora/lat/latin-prose/site.ts).
import type { Collection, WorkInfo } from "../../../../src/sites/types";
import { LIVY_BOOKS } from "./books";

const EARLY = "From the founding of the city";
const HANNIBAL = "The war with Hannibal";

const BOOKS: Readonly<Record<(typeof LIVY_BOOKS)[number], readonly [english: string, summary: string]>> = {
  1: ["The kings", "Aeneas, Romulus and Remus, the rape of the Sabines, Numa’s rites, the Horatii and Curiatii, the Tarquins and Servius Tullius, and the rape of Lucretia, which ends the monarchy."],
  2: ["The first years of liberty", "Brutus and the first consuls, Horatius at the bridge, Scaevola and Cloelia, the dictator and Lake Regillus, the secession of the plebs, the tribunes, Coriolanus, and the Fabii at the Cremera."],
  3: ["The decemvirs", "Wars with Volscians and Aequians, Cincinnatus called from the plow, the ten lawgivers, the Twelve Tables, and the death of Verginia, which brings them down."],
  4: ["Plebs and patricians", "Intermarriage and the consulship are fought over, military tribunes with consular power and censors are created, Cossus wins the spoils of honor, and Fidenae falls."],
  5: ["Veii and the Gauls", "The long siege of Veii, the rising of the Alban lake, the taking of the city, and then the Gauls: the Allia, the sack of Rome, the geese on the Capitol and Camillus’s speech against moving to Veii."],
  6: ["After the sack", "Rome is rebuilt, Camillus leads again, Manlius Capitolinus is condemned, and Licinius and Sextius carry their laws."],
  7: ["The first Samnite war", "Plague and stage plays, Curtius in the gulf, Manlius Torquatus and Valerius Corvus in single combat, and war with the Samnites."],
  8: ["The Latin war", "The Latins claim equality; Manlius executes his son, Decius devotes himself, Latium is settled, and Papirius quarrels with his master of the horse."],
  9: ["The Caudine Forks", "The army passes under the yoke, the peace is repudiated, Alexander is weighed against Rome, and Appius Claudius builds his road."],
  10: ["Sentinum", "The Samnite and Etruscan wars, the plebs enter the priesthoods, and at Sentinum the younger Decius devotes himself as his father did."],
  21: ["Hannibal crosses the Alps", "Hannibal’s oath and character, the siege of Saguntum, the march over the Pyrenees, the Rhone and the Alps, and the battles of the Ticinus and the Trebia."],
  22: ["Trasimene and Cannae", "Flaminius is destroyed at Lake Trasimene, Fabius delays, Minucius is rescued, and at Cannae the army of Paulus and Varro is annihilated."],
};

const book = (n: (typeof LIVY_BOOKS)[number]): WorkInfo => ({
  slug: `livy-${n}`,
  abbr: `Liv. ${n}`,
  title: `Livy, book ${n}`,
  english: BOOKS[n][0],
  summary: BOOKS[n][1],
  collection: "livy",
  group: n < 21 ? EARLY : HANNIBAL,
  levels: [{ name: "Book" }, { name: "Chapter", example: "pr" }, { name: "Section" }],
  paragraphMarks: true,
  sources: { la: "R. S. Conway and C. F. Walters (Oxford)", en: "William Masfen Roberts" },
});

export const livy: Collection = {
  info: { id: "livy", title: "Livy", subtitle: "Titus Livius · Ab urbe condita", group: "History" },
  groups: [EARLY, HANNIBAL],
  works: LIVY_BOOKS.map(book),
  credits: "Livy: the Latin of R. S. Conway and C. F. Walters’s Oxford edition and Canon Roberts’s English, public domain, " +
    "as encoded by the <a href=\"https://github.com/PerseusDL/canonical-latinLit\">Perseus Digital Library</a>, " +
    "<a href=\"https://creativecommons.org/licenses/by-sa/4.0/\">CC BY-SA 4.0</a>.",
};
