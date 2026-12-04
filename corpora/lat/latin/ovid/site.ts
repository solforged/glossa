// Ovid: books 6, 7, 9, 10, 11 and 14 of the Metamorphoses, in Latin (Magnus's text with LASLA's annotation) beside the reader's
// own English, an episode or speech per row.
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Metamorphoses"] as const;

export const ovid: Collection = {
  info: {
    id: "ovid",
    title: "Ovid",
    subtitle: "P. Ovidius Naso · Metamorphoses",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Poetry",
  },
  credits: "Ovid: Hugo Magnus’s Latin (1892), public domain, via the Perseus Digital Library; " +
    "the English is the reader’s own AI-assisted draft, awaiting review.",
  groups: GROUPS,
  works: [{
    slug: "metamorphoses-6",
    abbr: "Ov. Met. 6",
    title: "Metamorphoses, book 6",
    english: "Arachne, Niobe, Philomela",
    summary: "Arachne challenges Minerva at the loom and becomes a spider; Niobe boasts against Latona and loses her " +
      "children to Apollo and Diana; the Lycian peasants become frogs; Marsyas is flayed; Tereus rapes Philomela, and " +
      "Procne’s revenge ends in three birds; Boreas carries off Orithyia.",
    collection: "ovid",
    group: GROUPS[0],
    levels: [{ name: "Book" }, { name: "Line" }],
    sources: {
      la: "Magnus (1892); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }, {
    slug: "metamorphoses-7",
    abbr: "Ov. Met. 7",
    title: "Metamorphoses, book 7",
    english: "Medea, Aeacus’ plague, Cephalus and Procris",
    summary: "Medea, torn between duty and love, helps Jason win the golden fleece, restores his father Aeson’s youth " +
      "with her herbs and tricks Pelias’ daughters into killing him; she flees to Athens and tries to poison Theseus. " +
      "Aeacus tells of the plague on Aegina and the ants that became the Myrmidons, and Cephalus of how his javelin " +
      "killed his wife Procris.",
    collection: "ovid",
    group: GROUPS[0],
    levels: [{ name: "Book" }, { name: "Line" }],
    sources: {
      la: "Magnus (1892); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }, {
    slug: "metamorphoses-9",
    abbr: "Ov. Met. 9",
    title: "Metamorphoses, book 9",
    english: "Hercules, Byblis, Iphis",
    summary: "The river Achelous tells how he wrestled Hercules for Deianira and lost a horn. The centaur Nessus’ poisoned " +
      "shirt kills Hercules on Mount Oeta, and he becomes a god. Alcmena tells of his birth and her maid Galanthis, and " +
      "Iole of her sister Dryope, who became a tree. Byblis falls in love with her brother Caunus and dissolves into a " +
      "spring. In Crete, Isis turns Iphis, a girl raised as a boy, into a man on the eve of her wedding to Ianthe.",
    collection: "ovid",
    group: GROUPS[0],
    levels: [{ name: "Book" }, { name: "Line" }],
    sources: {
      la: "Magnus (1892); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }, {
    slug: "metamorphoses-10",
    abbr: "Ov. Met. 10",
    title: "Metamorphoses, book 10",
    english: "The songs of Orpheus",
    summary: "Orpheus loses Eurydice twice, then sings to the trees and beasts of Thrace: Cyparissus and Hyacinthus, the " +
      "Cerastae and the Propoetides, Pygmalion and his statue, Myrrha’s love for her father, and Venus’ love for Adonis, " +
      "with her tale of Atalanta and Hippomenes.",
    collection: "ovid",
    group: GROUPS[0],
    levels: [{ name: "Book" }, { name: "Line" }],
    sources: {
      la: "Magnus (1892); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }, {
    slug: "metamorphoses-11",
    abbr: "Ov. Met. 11",
    title: "Metamorphoses, book 11",
    english: "Orpheus’ death, Midas, Ceyx and Alcyone",
    summary: "The Thracian women tear Orpheus apart and his head sings down the Hebrus; Bacchus grants Midas the golden " +
      "touch and Apollo gives him ass’s ears; Peleus wins Thetis; Ceyx drowns at sea, and Alcyone, warned in a dream, " +
      "finds his body and both become kingfishers; Aesacus becomes a diving bird.",
    collection: "ovid",
    group: GROUPS[0],
    levels: [{ name: "Book" }, { name: "Line" }],
    sources: {
      la: "Magnus (1892); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }, {
    slug: "metamorphoses-14",
    abbr: "Ov. Met. 14",
    title: "Metamorphoses, book 14",
    english: "Scylla, Circe, Aeneas, Pomona and Vertumnus",
    summary: "Glaucus asks Circe for help with Scylla, and Circe turns her into a monster. Aeneas sails on past Carthage " +
      "and Cumae, where the Sibyl tells her story; Macareus tells of Circe and of Picus and Canens. Aeneas wins his war " +
      "in Latium and becomes a god; Vertumnus woos Pomona; Romulus is taken up to heaven.",
    collection: "ovid",
    group: GROUPS[0],
    levels: [{ name: "Book" }, { name: "Line" }],
    sources: {
      la: "Magnus (1892); annotation LASLA (CC BY-NC-SA 4.0)",
      en: "The reader’s own draft (AI-assisted, 2026)",
    },
  }],
};
