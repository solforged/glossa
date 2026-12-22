// Euripides: the Medea, the Hippolytus, the Trojan Women and the Bacchae, in Greek (the Perseus text as GLAUx gives it, with GLAUx's
// annotation, checked by hand in the Medea only, and its speakers) beside the reader's own English. A collection of the Ancient Greek reader (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Tragedies"] as const;

export const euripides: Collection = {
  info: {
    id: "euripides",
    title: "Euripides",
    subtitle: "Εὐριπίδης · Μήδεια · Ἱππόλυτος · Τρῳάδες · Βάκχαι",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Drama",
  },
  groups: GROUPS,
  credits: "Euripides: the Greek texts of the Medea, the Hippolytus, the Trojan Women and the Bacchae as the Perseus Digital Library gives it (Gilbert Murray’s Oxford text, " +
    "1902, public domain), tokenized and annotated by GLAUx 2.1 " +
    '(<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>); the English is the reader’s own ' +
    "AI-assisted draft, awaiting review.",
  works: [
    {
      slug: "medea",
      abbr: "Eur. Med.",
      title: "Medea",
      english: "Medea",
      summary: "In Corinth, Jason abandons Medea, who saved him and left her home for him, to marry the king’s daughter, " +
        "and Creon orders her into exile. Given one day’s grace, she secures a refuge in Athens from Aegeus, kills the " +
        "princess and Creon with poisoned gifts, then kills her own sons, and escapes in the chariot of the Sun.",
      collection: "euripides",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Murray, 1902); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "hippolytus",
      abbr: "Eur. Hipp.",
      title: "Hippolytus",
      english: "Hippolytus",
      summary: "Aphrodite, slighted by the chaste huntsman Hippolytus, makes his stepmother Phaedra fall in love with him. " +
        "The Nurse betrays the secret; Phaedra hangs herself, leaving a tablet that accuses him, and Theseus curses his son. " +
        "A bull from the sea wrecks his chariot, and Artemis reveals the truth to father and dying son.",
      collection: "euripides",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Murray, 1902); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "trojan-women",
      abbr: "Eur. Tro.",
      title: "Trojan Women",
      english: "The Trojan Women",
      summary: "Troy has fallen, and its women wait to be shared out among the Greeks. Hecuba sees her daughter Cassandra " +
        "led off to Agamemnon and Andromache to Achilles’ son; Hector’s little son is thrown from the walls; Helen pleads " +
        "for her life before Menelaus; and the women go down to the ships as the city burns.",
      collection: "euripides",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Murray, 1902); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "bacchae",
      abbr: "Eur. Ba.",
      title: "Bacchae",
      english: "The Bacchae",
      summary: "Dionysus comes to Thebes disguised as a mortal stranger to punish the family that denied his godhead. " +
        "King Pentheus imprisons him and is lured, dressed as a woman, to spy on the maenads on Mount Cithaeron, where " +
        "his mother Agave tears him apart; she returns in triumph with his head, and Dionysus exiles the house of Cadmus.",
      collection: "euripides",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Murray, 1902); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
  ],
};
