import type { Collection, WorkInfo } from "../../../../src/sites/types";

const GROUP = "Hesiod";
const sources = {
  grc: "Hugh G. Evelyn-White (1914), Perseus; annotation: Perseus Ancient Greek Dependency Treebank via GLAUx 2.1",
  en: "Hugh G. Evelyn-White, Loeb Classical Library (1914), Perseus Digital Library",
};

export const hesiod: Collection = {
  info: {
    id: "hesiod",
    title: "Hesiod",
    subtitle: "Ἡσίοδος · Works and Days and Theogony",
    notes: {
      credit: "Hugh G. Evelyn-White’s note to his translation (Loeb Classical Library, 1914), via the Perseus Digital Library.",
      introLabel: "About this poem",
    },
    group: "Epic & Lyric",
  },
  groups: [GROUP],
  credits: "Hesiod: Hugh G. Evelyn-White’s Loeb Greek and English (1914), public domain, via the Perseus Digital Library; " +
    "annotation from the Perseus Ancient Greek Dependency Treebank, via GLAUx 2.1 (Alek Keersmaekers, KU Leuven).",
  works: [
    {
      slug: "works-and-days", abbr: "Op.", title: "Works and Days", english: "Work, justice, and the farming year",
      summary: "Hesiod addresses his brother Perses on work and justice, tells how Pandora opened the jar and how the " +
        "ages of humankind passed, then sets out the seasons for farming and sailing.",
    },
    {
      slug: "theogony", abbr: "Theog.", title: "Theogony", english: "The birth of the gods",
      summary: "The Muses teach Hesiod to sing. From Chaos and Earth come the first gods, the generations of Uranus " +
        "and Cronus, and the Olympians who defeat the Titans and make Zeus their king.",
    },
  ].map((work): WorkInfo => ({ ...work, collection: "hesiod", group: GROUP, levels: [{ name: "Line" }], sources })),
};
