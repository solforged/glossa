// Aeschylus: the Persians, the Oresteia (Agamemnon, Libation Bearers, Eumenides) and the Prometheus Bound, in Greek (the
// Perseus text as GLAUx gives it, with GLAUx's hand-checked annotation and its speakers) beside the reader's own English.
// A collection of the Ancient Greek reader (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Tragedies"] as const;

export const aeschylus: Collection = {
  info: {
    id: "aeschylus",
    title: "Aeschylus",
    subtitle: "Αἰσχύλος · Πέρσαι · Ὀρέστεια · Προμηθεὺς Δεσμώτης",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Drama",
  },
  groups: GROUPS,
  credits: "Aeschylus: the Greek text of the Persians, the Oresteia and the Prometheus Bound as the Perseus Digital Library gives it (Herbert Weir Smyth’s Loeb, " +
    "1926, public domain), tokenized and annotated by GLAUx 2.1 " +
    '(<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>); the English is the reader’s own ' +
    "AI-assisted draft, awaiting review.",
  works: [
    {
      slug: "persians",
      abbr: "Aesch. Pers.",
      title: "Persians",
      english: "The Persians",
      summary: "At Susa the Persian elders and Queen Atossa wait for news of Xerxes’ invasion of Greece. A messenger tells " +
        "of the disaster at Salamis; the ghost of Darius, called up from his tomb, condemns his son’s pride and foretells " +
        "Plataea; Xerxes returns in rags to lament with the chorus. The oldest surviving tragedy, staged in 472 BC.",
      collection: "aeschylus",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Smyth, 1926); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "agamemnon",
      abbr: "Aesch. Ag.",
      title: "Agamemnon",
      english: "Agamemnon",
      summary: "The first play of the Oresteia. A beacon brings word to Argos that Troy has fallen. Agamemnon comes home " +
        "with the captive prophetess Cassandra, and his wife Clytemnestra, who has not forgiven the sacrifice of their " +
        "daughter Iphigenia, lures him across the purple tapestries into the palace and kills him and Cassandra; her " +
        "lover Aegisthus takes the throne.",
      collection: "aeschylus",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Smyth, 1926); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "libation-bearers",
      abbr: "Aesch. Cho.",
      title: "Libation Bearers",
      english: "Libation Bearers (Choephori)",
      summary: "The second play of the Oresteia. Orestes comes home in secret and finds his sister Electra bringing " +
        "libations to their father’s tomb. Brother and sister call on the dead Agamemnon in a great lament; then Orestes, " +
        "disguised as a stranger with news of his own death, kills Aegisthus and, with Apollo’s sanction, his mother " +
        "Clytemnestra. As he stands over the bodies, the Furies begin to close in on him.",
      collection: "aeschylus",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Smyth, 1926); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "eumenides",
      abbr: "Aesch. Eum.",
      title: "Eumenides",
      english: "The Kindly Ones",
      summary: "The last play of the Oresteia. The Furies pursue Orestes from Apollo’s shrine at Delphi to Athens, where " +
        "Athena founds the court of the Areopagus to try him for his mother’s murder. The votes are equal and Orestes " +
        "is acquitted; Athena persuades the raging Furies to accept a home and honour in Athens as the Kindly Ones.",
      collection: "aeschylus",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Smyth, 1926); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "prometheus-bound",
      abbr: "[Aesch.] PV",
      title: "Prometheus Bound",
      english: "Prometheus Bound",
      summary: "Hephaestus nails the Titan Prometheus to a crag at the ends of the earth for giving fire to mortals. " +
        "The daughters of Ocean pity him, Oceanus offers terms, and the wandering Io hears her future; Prometheus keeps " +
        "the secret that could overthrow Zeus and, defying Hermes, sinks into the earth in thunder. Its authorship is disputed.",
      collection: "aeschylus",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Smyth, 1926); annotation: GLAUx 2.1, checked by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
  ],
};
