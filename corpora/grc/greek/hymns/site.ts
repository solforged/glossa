// The Homeric Hymns: the Hymns to Demeter, Hermes and Aphrodite, in Greek (Evelyn-White's text as GLAUx gives it, with
// the Perseus treebank's hand annotation of Demeter and GLAUx's automatic annotation of the others) beside the reader's
// own English, an episode or speech per row. A collection of the Ancient Greek reader (corpora/grc/greek/site.ts).
import type { Collection } from "../../../../src/sites/types";

const GROUPS = ["Homeric Hymns"] as const;

export const hymns: Collection = {
  info: {
    id: "hymns",
    title: "Homeric Hymns",
    subtitle: "Ὁμηρικοὶ ὕμνοι · Εἰς Δημήτραν · Εἰς Ἑρμῆν · Εἰς Ἀφροδίτην",
    notes: { credit: "Translator’s note to the reader’s own draft translation (AI-assisted, not yet reviewed).", introLabel: "About this translation" },
    group: "Epic & Lyric",
  },
  groups: GROUPS,
  credits: "Homeric Hymns: Hugh G. Evelyn-White’s text (Loeb, 1914), public domain, as the Perseus Digital Library gives " +
    "it, tokenized by GLAUx 2.1 with the Perseus treebank’s annotation of the Hymn to Demeter and GLAUx’s own of the Hymns to Hermes and Aphrodite " +
    '(<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>); the English is the reader’s own ' +
    "AI-assisted draft, awaiting review.",
  works: [
    {
      slug: "hymn-to-demeter",
      abbr: "h.Cer.",
      title: "Hymn to Demeter",
      english: "The Hymn to Demeter",
      summary: "Hades carries off Persephone with Zeus’s consent. Demeter searches the earth, learns the truth from " +
        "Helios, and in disguise nurses the infant Demophoön at Eleusis. Revealed, she has a temple built, withholds " +
        "the harvest until Zeus yields, and wins her daughter back for two-thirds of the year; then she teaches the " +
        "Mysteries.",
      collection: "hymns",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Evelyn-White, 1914); annotation: Perseus treebank in GLAUx 2.1, by hand (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "hymn-to-hermes",
      abbr: "h.Merc.",
      title: "Hymn to Hermes",
      english: "The Hymn to Hermes",
      summary: "Born at dawn in a cave on Cyllene, Hermes invents the lyre from a tortoise by noon and by evening steals " +
        "fifty of Apollo’s cattle, driving them backwards to the Alpheus. Tracked down, he lies to Apollo and to Zeus, who " +
        "laughs; at last he wins Apollo over with the lyre, and the two brothers are reconciled.",
      collection: "hymns",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Evelyn-White, 1914); annotation: GLAUx 2.1 (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
    {
      slug: "hymn-to-aphrodite",
      abbr: "h.Ven.",
      title: "Hymn to Aphrodite",
      english: "The Hymn to Aphrodite",
      summary: "Aphrodite subdues gods and mortals alike, all but Athena, Artemis and Hestia, until Zeus makes her love a " +
        "mortal. Disguised as a Phrygian princess, she comes to Anchises on Mount Ida and lies with him. Revealed, she " +
        "tells him of Ganymede and Tithonus, foretells the birth of Aeneas, and warns him never to boast of her.",
      collection: "hymns",
      group: GROUPS[0],
      levels: [{ name: "Line" }],
      sources: {
        grc: "Perseus (Evelyn-White, 1914); annotation: GLAUx 2.1 (CC BY-SA 4.0)",
        en: "The reader’s own draft (AI-assisted, 2026)",
      },
    },
  ],
};
