// Middle Egyptian: the Tale of Sinuhe (the opening from one papyrus, the rest from another) and the Tale of the
// Shipwrecked Sailor, a row for each sentence with its transliteration and hieroglyphs beside English.
import type { ReaderSite, WorkInfo } from "../../../src/sites/types";

const LEVELS = [{ name: "Line" }] as const;

const work = (slug: string, abbr: string, title: string, english: string, papyrus: string, summary: string): WorkInfo => ({
  slug, abbr, title, english, summary, collection: "tales", group: "Tales", levels: LEVELS,
  sources: { egy: `AED-TEI (CC BY-SA 4.0), papyrus ${papyrus}`, en: "English translation" },
});

export const site: ReaderSite = {
  id: "egyptian",
  name: "Sinuhe and the Shipwrecked Sailor",
  shortName: "Middle Egyptian",
  eyebrow: "r-n-Km.t · Egyptian",
  lede: "The Tale of Sinuhe and the Tale of the Shipwrecked Sailor, sentence by sentence beside English. The text is the " +
    "transliteration, with each word’s hieroglyphs above it where the papyrus has them. Click any word for its meaning " +
    "and grammar. [ ] marks what is restored where the papyrus is damaged, ⸢ ⸣ what is partly preserved, ⟨ ⟩ what the " +
    "scribe left out, { } what was written by mistake and ( ) what the writing does not show; the small raised numbers " +
    "are the lines of the papyrus.",
  credits: "Transliteration, grammar and hieroglyphs: AED-TEI, the Corpus of Egyptian Texts for the AED (Simon D. " +
    "Schweitzer), from the data of the Thesaurus Linguae Aegyptiae, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Dictionary: AED, the Ancient Egyptian ' +
    'Dictionary (Simon D. Schweitzer), <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, ' +
    "its glosses in part reworded. This reader’s Egyptian data may be reused under the same license.",
  corpus: "Middle Egyptian",
  searchHint: "The special letters are optional: <i>a</i> may be typed for <i>ꜣ</i> and <i>ꜥ</i>, <i>i</i> for " +
    "<i>j</i> and plain letters for the marked ones, and dots and hyphens may be left out: <i>ntr</i> finds <i>nṯr</i> " +
    "and <i>sanehat</i> finds <i>Zꜣ-nh.t</i>.",
  searchPlaceholder: "e.g. nṯr, pr, “ḏd jn”, ship",
  countNote: "Counts use AED’s lemmas, with a number on lemmas spelled alike; a suffix pronoun counts as a word.",
  sides: [{ id: "egy", role: "source", label: "Egyptian" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: [{ id: "tales", title: "Tales" }],
  groups: ["Tales"],
  works: [
    work("sinuhe-r", "Sin. R", "Sinuhe: The Opening", "The Tale of Sinuhe, its beginning", "Berlin P 10499",
      "Sinuhe’s titles, the death of King Amenemhat, and the news that reaches his son on campaign (lines 1–23)."),
    work("sinuhe-b", "Sin. B", "Sinuhe", "The Tale of Sinuhe", "Berlin P 3022",
      "Sinuhe flees Egypt, prospers in Syria, kills a champion, and is called home in his old age (lines 1–311)."),
    work("shipwrecked-sailor", "ShS", "The Shipwrecked Sailor", "The Tale of the Shipwrecked Sailor", "St. Petersburg 1115",
      "A follower cheers his worried master with the story of a wreck, an island and a giant serpent."),
  ],
  sourceNotes: {},
};
