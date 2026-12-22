// Akkadian: Sennacherib's annals, Esarhaddon's rise to the throne and the Cyrus Cylinder, a row for each sentence with
// its normalized Akkadian, the spelling and cuneiform of each word, and English.
import type { ReaderSite, WorkInfo } from "../../../src/sites/types";

const COLUMNS = [{ name: "Column" }, { name: "Line" }] as const;
const LINES = [{ name: "Line" }] as const;

const work = (
  slug: string, abbr: string, title: string, english: string, levels: WorkInfo["levels"], text: string, summary: string,
): WorkInfo => ({
  slug, abbr, title, english, summary, collection: "inscriptions", group: "Royal inscriptions", levels,
  sources: { akk: `ORACC (CC0), ${text}`, en: "Translation of the same edition (CC BY-SA 3.0)" },
});

export const site: ReaderSite = {
  id: "akkadian",
  name: "Royal Inscriptions",
  shortName: "Akkadian",
  eyebrow: "lišān Akkadî · Akkadian",
  lede: "Three royal inscriptions from Assyria and Babylon, sentence by sentence beside English: Sennacherib’s eight " +
    "campaigns, with his siege of Jerusalem; Esarhaddon’s war for his father’s throne; and Cyrus’s taking of Babylon. " +
    "The text is normalized Akkadian, the words as the language had them; Aa shows above each word its spelling sign by " +
    "sign or its cuneiform. Click any word for its meaning and grammar. [ ] marks words the clay has lost, restored " +
    "from other copies or by sense; the small raised numbers are the lines of the inscription.",
  credits: "Transliteration, normalization and lemmas: the Open Richly Annotated Cuneiform Corpus (ORACC), RINAP 3 " +
    "(A. Kirk Grayson and Jamie Novotny), RINAP 4 (Erle Leichty) and RIBo Babylon 8 (Alexa Bartelmus, Bastian Still " +
    'and Jamie Novotny), their data <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>. English: the ' +
    'translations of those editions, <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>, cut ' +
    "into this reader’s rows and lightly adapted. Dictionary: the ORACC glossaries (CC0) and Wiktionary, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Cuneiform in the Cuneiform NA font ' +
    "(SIL Open Font License).",
  corpus: "Akkadian",
  searchHint: "The special letters are optional: <i>sharru</i> and <i>sarru</i> find <i>šarru</i>, and long marks and " +
    "apostrophes may be left out. A few names answer to their English forms too: <i>Hezekiah</i> finds <i>Ḫazaqi-Yau</i>.",
  searchPlaceholder: "e.g. šarru, Yaudayu, “ālu dannūti”, Jerusalem",
  countNote: "Counts use ORACC’s lemmas, with a number on lemmas spelled alike.",
  sides: [{ id: "akk", role: "source", label: "Akkadian" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: [{ id: "inscriptions", title: "Royal inscriptions" }],
  groups: ["Royal inscriptions"],
  works: [
    work("sennacherib-prism", "Senn.", "Sennacherib’s Annals", "The Annals of Sennacherib", COLUMNS, "the Chicago Prism",
      "Eight campaigns of the Assyrian king, among them the siege of Jerusalem and Hezekiah’s tribute, and the " +
      "building of his palace at Nineveh."),
    work("esarhaddon-accession", "Esarh.", "Esarhaddon Takes the Throne", "Esarhaddon’s War for the Throne", COLUMNS,
      "Nineveh Prism A, i 1 – ii 11",
      "Named heir over his brothers, hidden from their plots, and after his father’s murder marching on Nineveh to " +
      "take the kingship."),
    work("cyrus-cylinder", "Cyr. Cyl.", "The Cyrus Cylinder", "The Cyrus Cylinder", LINES, "the Cyrus Cylinder",
      "Marduk turns from Nabonidus and gives Babylon to Cyrus of Persia, who enters without a battle and sends gods " +
      "and peoples back to their homes."),
  ],
  sourceNotes: {},
};
