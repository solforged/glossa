// Passages of two texts set beside each other by hand: each pair was read in both texts. The pack marks both places
// (cited-by.ts), and each mark peeks at the other.

type Place = readonly [readerId: string, slug: string, cite: string];

export interface Pair {
  a: Place;
  b: Place;
  /** What a's mark says before b's citation, and b's before a's. */
  aSays: string;
  bSays: string;
}

/** Stanzas of Völuspá that Gylfaginning quotes, by its chapter; ch. 4 and ch. 51 both quote stanza 52. */
const GYLFAGINNING_VOLUSPA: Readonly<Record<string, readonly number[]>> = {
  4: [3, 52], 8: [5], 12: [40, 41], 14: [9, 10, 11, 12, 13, 15], 15: [28], 16: [19], 17: [64], 42: [25, 26],
  51: [45, 46, 48, 50, 51, 52, 53, 55, 56, 57], 52: [38, 39],
};

/** The sayings of the Emerald Tablet that Hortulanus quotes and explains, by his chapter and passage. */
const HORTULANUS: Readonly<Record<string, number>> = { "2.1": 2, "2.3": 2, "2.4": 2, "11.1": 15, "11.4": 16, "11.5": 16 };

const quoting = (a: Place, b: Place): Pair => ({ a, b, aSays: "Quotes", bSays: "Quoted by" });

/** The Bible's editions of 2 Kings and of Ezra, by reader: the Hebrew, the Greek and the Latin. */
const BIBLES = [
  { reader: "tanakh", kings: "2-kings", ezra: "ezra" },
  { reader: "greek-bible", kings: "4-kingdoms", ezra: "2-esdras" },
  { reader: "vulgate", kings: "2-kings", ezra: "ezra" },
] as const;

/**
 * Akkadian inscriptions beside the Bible's account of the same events: Sennacherib against Hezekiah and the tribute,
 * the flight of the sons who fought Esarhaddon, and Cyrus sending exiles home.
 */
const INSCRIPTIONS: readonly (readonly [slug: string, cite: string, book: "kings" | "ezra", verse: string])[] = [
  ["sennacherib-prism", "3.18", "kings", "18.13"],
  ["sennacherib-prism", "3.37", "kings", "18.14"],
  ["esarhaddon-accession", "1.82", "kings", "19.37"],
  ["cyrus-cylinder", "32", "ezra", "1.1"],
];

export const PAIRS: readonly Pair[] = [
  ...INSCRIPTIONS.flatMap(([slug, cite, book, verse]) => BIBLES.map((bible): Pair => ({
    a: ["akkadian", slug, cite], b: [bible.reader, bible[book], verse], aSays: "Compare", bSays: "Compare",
  }))),
  ...Object.entries(GYLFAGINNING_VOLUSPA).flatMap(([chapter, stanzas]) =>
    stanzas.map((stanza) => quoting(["edda", "gylfaginning", chapter], ["edda", "voluspa", String(stanza)]))),
  // Gylfaginning 2 opens Gylfi's questions with Hávamál's first stanza, unnamed.
  quoting(["edda", "gylfaginning", "2"], ["edda", "havamal", "1"]),
  ...Object.entries(HORTULANUS).map(([passage, saying]): Pair => ({
    a: ["latin", "hortulanus-ii", passage], b: ["latin", "emerald-tablet", String(saying)],
    aSays: "Explains", bSays: "Explained in",
  })),
  // The Tafhīm's questions in al-Bīrūnī's two versions.
  ...[1, 2, 3, 4, 5, 6, 7].map((question): Pair => ({
    a: ["arabic", "tafhim", String(question)], b: ["persian", "tafhim", String(question)],
    aSays: "In Persian:", bSays: "In Arabic:",
  })),
];
