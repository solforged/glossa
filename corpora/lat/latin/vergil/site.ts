// Vergil: the Eclogues and Georgics 4, in Latin (Greenough's text with LASLA's annotation) beside the reader's own
// English, and the Aeneid, all twelve books, in Latin (Greenough's text with LASLA's annotation) and Theodore C.
// Williams's English, one work per book and one paragraph of Greenough's per row.
import type { Collection, WorkInfo } from "../../../../src/sites/types";

const GROUPS = ["Eclogues", "Georgics", "Aeneid"] as const;

/** Each book's subject and summary, in order. */
const BOOKS: readonly (readonly [english: string, summary: string])[] = [
  ["Storm and arrival at Carthage", "Juno’s anger drives the Trojan fleet onto the coast of Libya. Venus guides Aeneas to " +
    "Carthage, where Dido receives the Trojans and, through Cupid, begins to love Aeneas."],
  ["The fall of Troy", "At Dido’s banquet Aeneas tells of the wooden horse, Sinon’s lies, Laocoön’s death and the night " +
    "Troy fell. He escapes with his father and his son, and loses his wife Creusa in the burning city."],
  ["The wanderings", "Aeneas tells of the Trojans’ voyages: Thrace, Delos, Crete, the Harpies’ islands, Buthrotum, where " +
    "Helenus foretells their course, the Cyclops’ shore, and his father Anchises’ death in Sicily."],
  ["Dido", "Dido’s love for Aeneas grows, and Juno and Venus bring them together in a cave. Mercury orders Aeneas to " +
    "sail; the deserted queen curses the Trojans and kills herself on a pyre."],
  ["The funeral games", "Back in Sicily a year after Anchises’ death, Aeneas holds games in his honour. The Trojan women " +
    "set fire to the ships; Aeneas leaves the weary behind in a new city, and his helmsman Palinurus falls overboard."],
  ["The underworld", "At Cumae the Sibyl leads Aeneas, bearing the golden bough, among the dead. He meets Palinurus, Dido " +
    "and Deiphobus, and in Elysium Anchises shows him the souls of the Romans to come."],
  ["Latium and the call to war", "The Trojans reach the Tiber, and King Latinus offers Aeneas his daughter Lavinia. Juno " +
    "sends the Fury Allecto to madden Queen Amata and Turnus; a stag shot by Ascanius starts the fighting, and Italy’s " +
    "peoples muster for war."],
  ["Evander and the shield", "Guided by the river god, Aeneas sails up the Tiber to Evander’s town on the site of Rome " +
    "and wins his alliance and his son Pallas. Vulcan forges arms for Aeneas, whose shield shows Rome’s history down " +
    "to Actium."],
  ["Nisus and Euryalus", "With Aeneas away, Turnus attacks the Trojan camp and its ships become sea nymphs. Nisus and " +
    "Euryalus die on a night raid; Ascanius kills his first enemy, and Turnus breaks into the camp and escapes by the " +
    "river."],
  ["Pallas and Mezentius", "Jupiter leaves the war to the fates. Aeneas returns with Etruscan allies; Turnus kills Pallas " +
    "and takes his sword belt, and Aeneas, raging through the field, kills Lausus and his father Mezentius."],
  ["Camilla", "Aeneas sends Pallas’s body home to Evander. The Latins debate peace, and Drances quarrels with Turnus; in " +
    "the cavalry battle that follows the warrior maiden Camilla is killed."],
  ["Aeneas and Turnus", "Turnus resolves to meet Aeneas alone. His sister Juturna breaks the truce, Aeneas is wounded, and " +
    "Queen Amata hangs herself as the city is stormed. Juno yields to Jupiter, and Aeneas kills Turnus."],
];

export const vergil: Collection = {
  info: {
    id: "vergil",
    title: "Vergil",
    subtitle: "P. Vergilius Maro · Eclogues · Georgics · Aeneid",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Poetry",
  },
  credits: "Vergil: J. B. Greenough’s Latin (1881) and Theodore C. Williams’s English of the Aeneid (1910); the English " +
    "of the Eclogues and Georgics is the reader’s own AI-assisted draft, awaiting review.",
  groups: GROUPS,
  works: [{
    slug: "eclogues",
    abbr: "Ecl.",
    title: "Eclogues",
    english: "The shepherds’ songs",
    summary: "Vergil’s ten pastoral poems: Meliboeus driven from his farm while Tityrus sings at ease, Corydon’s " +
      "hopeless love for Alexis, singing matches, the child of the golden age, the lament for Daphnis, Silenus’ song " +
      "of the world’s beginning, the sorceress’s spells, and Gallus dying of love in Arcadia.",
    collection: "vergil",
    group: GROUPS[0],
    levels: [{ name: "Eclogue", list: true }, { name: "Line" }],
    sources: {
      la: "Greenough (1881); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }, {
    slug: "georgics-4",
    abbr: "G.",
    title: "Georgics, book 4",
    english: "The bees, Aristaeus and Orpheus",
    summary: "The last book of Vergil’s poem on farming: the hive and its site, the bees’ battles, their commonwealth " +
      "and the old gardener of Corycus, the rebirth of a lost hive from a slain bullock; then Aristaeus, who lost his " +
      "bees, binds the sea-god Proteus and hears how Orpheus won Eurydice back from the dead and lost her again.",
    collection: "vergil",
    group: GROUPS[1],
    levels: [{ name: "Book" }, { name: "Line" }],
    sources: {
      la: "Greenough (1881); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }, ...BOOKS.map(([english, summary], i): WorkInfo => ({
    slug: `aeneid-${i + 1}`,
    abbr: `Aen. ${i + 1}`,
    title: `Aeneid, book ${i + 1}`,
    english,
    summary,
    collection: "vergil",
    group: GROUPS[2],
    levels: [{ name: "Book" }, { name: "Line" }],
    sources: {
      la: "Greenough (1881); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "Theodore C. Williams (1910)",
    },
  }))],
};
