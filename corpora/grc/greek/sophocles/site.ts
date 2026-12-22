// Sophocles: the seven plays (Women of Trachis, Ajax, Electra, Antigone, Oedipus the King, Philoctetes and Oedipus at Colonus), in Greek (the Perseus text as GLAUx gives it, with
// GLAUx's annotation, checked by hand but for the Philoctetes and the Oedipus at Colonus, and its speakers) beside the
// reader's own English. A collection of the Ancient Greek reader (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Tragedies"] as const;

export const sophocles: Collection = {
  info: {
    id: "sophocles",
    title: "Sophocles",
    subtitle: "Σοφοκλῆς · Τραχίνιαι · Αἴας · Ἠλέκτρα · Ἀντιγόνη · Οἰδίπους Τύραννος · Φιλοκτήτης · Οἰδίπους ἐπὶ Κολωνῷ",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Drama",
  },
  groups: GROUPS,
  credits: "Sophocles: the Greek texts of the Women of Trachis, the Ajax, the Electra, the Antigone, the Philoctetes and the two Oedipus plays as the Perseus Digital Library gives it (Francis Storr’s Loeb, 1912, " +
    "public domain), tokenized and annotated by GLAUx 2.1 " +
    '(<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>); the English is the reader’s own ' +
    "AI-assisted draft, awaiting review.",
  works: [
    {
      slug: "trachiniae",
      abbr: "Soph. Trach.",
      title: "Women of Trachis",
      english: "Trachiniae",
      summary: "Deianira waits at Trachis for Heracles. Word comes that he has sacked Oechalia, and among the captives " +
        "he sends home is Iole, whom he loves. To win him back Deianira sends him a robe smeared with the blood the " +
        "centaur Nessus gave her as a love charm. It is poison: Heracles is eaten alive by it, Deianira kills herself, " +
        "and the dying hero orders his son Hyllus to burn him on Mount Oeta and marry Iole.",
      collection: "sophocles",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Storr, 1912); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "ajax",
      abbr: "Soph. Aj.",
      title: "Ajax",
      english: "Ajax",
      summary: "Denied the arms of Achilles, Ajax sets out by night to kill the Greek commanders, but Athena maddens him and " +
        "he slaughters the army’s herds instead. Waking to his shame, he takes leave of his concubine Tecmessa and their " +
        "son and falls on Hector’s sword. Menelaus and Agamemnon forbid his burial, until Odysseus persuades them to relent.",
      collection: "sophocles",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Storr, 1912); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "electra",
      abbr: "Soph. El.",
      title: "Electra",
      english: "Electra",
      summary: "Years after Clytemnestra and Aegisthus murdered Agamemnon, his daughter Electra still mourns him in the " +
        "palace at Mycenae, humiliated and waiting for her brother Orestes to return. Orestes comes in secret and has " +
        "his old tutor report that he was killed in a chariot race. Electra grieves over the urn that is said to hold his " +
        "ashes until he reveals himself. Then he kills his mother inside the house and leads Aegisthus in to die.",
      collection: "sophocles",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Storr, 1912); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "antigone",
      abbr: "Soph. Ant.",
      title: "Antigone",
      english: "Antigone",
      summary: "Creon, the new king of Thebes, forbids the burial of Polynices, who died attacking the city. His sister " +
        "Antigone buries him and is condemned to be walled up alive. Too late Creon yields to the prophet Tiresias: " +
        "Antigone, his son Haemon and his wife Eurydice are dead by their own hands.",
      collection: "sophocles",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Storr, 1912); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "oedipus-tyrannus",
      abbr: "Soph. OT",
      title: "Oedipus the King",
      english: "Oedipus Tyrannus",
      summary: "Thebes is dying of plague, and Apollo’s oracle demands that the killer of the old king Laius be driven " +
        "out. Oedipus, who saved the city from the Sphinx and married Laius’ widow Jocasta, swears to find him. The " +
        "prophet Tiresias, a messenger from Corinth and Laius’ old herdsman bring him the truth: he killed his father " +
        "and married his mother. Jocasta hangs herself, and Oedipus blinds himself.",
      collection: "sophocles",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Storr, 1912); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "philoctetes",
      abbr: "Soph. Phil.",
      title: "Philoctetes",
      english: "Philoctetes",
      summary: "The Greeks abandoned Philoctetes on Lemnos with a festering snake-bite, but Troy cannot fall without " +
        "him and the bow of Heracles. Odysseus brings the young Neoptolemus to win the bow by a lie. Neoptolemus gains " +
        "the sick man’s trust and the bow, then turns against the deception and gives it back. Philoctetes refuses to " +
        "go to Troy, until Heracles appears from the sky and sends him.",
      collection: "sophocles",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Storr, 1912); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "oedipus-at-colonus",
      abbr: "Soph. OC",
      title: "Oedipus at Colonus",
      english: "Oedipus at Colonus",
      summary: "Old, blind and exiled, Oedipus comes with Antigone to the grove of the Furies at Colonus, where an oracle " +
        "promised he would die. Theseus takes him under the protection of Athens; Creon tries to seize him by force, " +
        "and his son Polynices, begging his help against Thebes, is cursed. At the thunder’s call Oedipus goes to his " +
        "mysterious end, which only Theseus sees.",
      collection: "sophocles",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Storr, 1912); annotation: GLAUx 2.1, by its tagger (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
  ],
};
