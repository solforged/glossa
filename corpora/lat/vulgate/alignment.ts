// How the treebank's verses meet the Douay-Rheims's (scripts/core/proiel-bible.ts). PROIEL cites the Vulgate by the
// verses of the Greek New Testament it is aligned with; the Douay-Rheims numbers the verses as the Clementine Vulgate
// does, which divides a few otherwise. In the Old Testament, which the treebank lacks, eBible's Clementine and
// Douay-Rheims number the verses alike in all but ten chapters.
//
// - RENUMBER: the Clementine counts Matthew 17:14–15 as one verse, so the Greek 17:16–27 are its 17:15–26; and so with
//   1 Thessalonians 4:11–12 and 2 Thessalonians 2:10–11. PROIEL cites "dicit Dominus omnipotens", the end of
//   2 Corinthians 6:18, as 7:18, a verse the chapter does not have; its 2 Timothy 4:9 ("festina venire ad me cito") and
//   3 John 1:15 close the Clementine's 4:8 and 1:14.
// - JOINED: where the two divide a verse several words apart, the Douay-Rheims verse that begins inside the treebank's
//   verse shares its row (Mark 6:6 ends "et circumibat castella in circuitu docens" in the Clementine, 6:7 begins with
//   it in the treebank). A shift of a word or three is left as it is: the treebank's Matthew 15:4 opens with the end
//   of the Clementine 15:3.
// - PARTIAL: treebank verses that hold only part of the Vulgate's verse, because PROIEL leaves the rest unannotated
//   (most of the Catholic Epistles) or the Clementine counts it in (Matthew 17:14). Their rows take the Clementine's
//   verse instead, as the verses the treebank lacks do. A Clementine verse that only adds words the treebank's text
//   lacks (Acts 9:5 "durum est tibi contra stimulum calcitrare") does not make the treebank's verse partial.
// - CLEMENTINE_ROWS: where eBible's Clementine runs two verses of the Douay-Rheims into one (Genesis 5:31–32) or the
//   two divide a passage otherwise (Judith 4:5–17, Ecclesiasticus 29:16–35), the Clementine verse listed stands in the
//   row of the Douay-Rheims verse it names, after the verse already there; with JOINED, the Douay-Rheims verses that
//   begin inside a Clementine verse share its row.
// - DOUAY_PASSAGES: where eBible's Douay-Rheims divides a passage otherwise than the Clementine, so that its numbers
//   part from the Latin's (Tobias 7:3–7), its words are cut into the rows where the Clementine's verses begin.
//
// No verse is missing: every Douay-Rheims verse the treebank lacks takes the Clementine's.
import { clementineText, type VplVerse } from "./lib/vpl";

export const RENUMBER: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`MATT 17.${16 + i}`, `17.${15 + i}`])),
  "MATT 21.26": "21.25",
  "MARK 6.7": "6.6",
  "MARK 8.19": "8.18",
  "LUKE 1.33": "1.32",
  "LUKE 22.35": "22.34",
  "LUKE 22.36": "22.34",
  "1COR 3.22": "3.21",
  "1COR 10.21": "10.20",
  "2COR 7.18": "6.18",
  "PHIL 4.22": "4.21",
  "COL 1.3": "1.2",
  "1THESS 1.2": "1.1",
  "1THESS 4.4": "4.3",
  ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`1THESS 4.${12 + i}`, `4.${11 + i}`])),
  ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`2THESS 2.${11 + i}`, `2.${10 + i}`])),
  "2TIM 4.9": "4.8",
  "2TIM 4.10": "4.9",
  "3JOHN 1.15": "1.14",
};

export const JOINED: readonly string[] = [
  "MATT 21.26", "MARK 6.7", "MARK 8.19", "LUKE 1.33", "LUKE 22.35", "LUKE 22.36", "1COR 3.22", "1COR 10.21", "PHIL 4.22",
  "COL 1.3", "1THESS 1.2", "1THESS 4.4", "2TIM 4.10",
  "GEN 5.32", "PSA 15.11", "PSA 42.5", "PSA 42.6", "PSA 125.7", "PSA 135.27", "ISA 45.24",
];

export const PARTIAL: readonly string[] = [
  "MATT 17.14", "ACTS 21.28", "ACTS 22.18", "ACTS 23.9", "ACTS 25.9", "ACTS 26.10", "ACTS 26.26", "ACTS 26.29",
  "ACTS 27.31", "ROM 13.11", "GAL 2.2", "GAL 2.17", "GAL 2.20", "GAL 3.8", "GAL 6.8", "EPH 5.8", "1TIM 6.7", "2TIM 1.18",
  "2TIM 4.9", "HEB 1.9", "HEB 2.8", "HEB 4.2", "HEB 5.13", "HEB 11.38", "HEB 13.9", "JAS 2.14", "JAS 3.5", "JAS 3.6",
  "JAS 3.10", "JAS 4.16", "JAS 5.3", "1PET 2.10", "1PET 3.1", "1PET 5.5", "2PET 2.1", "2PET 3.4", "1JOHN 2.4",
  "1JOHN 2.22", "1JOHN 4.18", "1JOHN 5.16", "2JOHN 1.10", "3JOHN 1.13", "3JOHN 1.15",
];

/** Clementine verse ("JDT 4.7") → the Douay-Rheims row it stands in ("4.6"). */
export const CLEMENTINE_ROWS: Readonly<Record<string, string>> = {
  "PSA 19.10": "19.9",
  "PSA 42.5": "42.4",
  "ISA 45.24": "45.25",
  "ISA 45.25": "45.26",
  "ISA 46.12": "46.11",
  "ISA 46.13": "46.12",
  "JDT 4.6": "4.5",
  ...Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`JDT 4.${7 + i}`, `4.${6 + i}`])),
  "SIR 29.17": "29.16",
  ...Object.fromEntries(Array.from({ length: 18 }, (_, i) => [`SIR 29.${18 + i}`, `29.${17 + i}`])),
};

/**
 * Passages of the Douay-Rheims to divide anew: from the row of verse `from`, each further row's English begins with the
 * words listed for it, which must follow one another in the passage.
 */
export const DOUAY_PASSAGES: readonly { code: string; chapter: number; from: number; openings: readonly string[] }[] = [
  // The Clementine's Tobias 7:3 has the Douay-Rheims's 7:3–4, and its 7:6–7 are the Douay-Rheims's 7:7.
  {
    code: "TOB", chapter: 7, from: 3,
    openings: ["And Raguel said to them:", "And when he was speaking", "And Raguel went to him", "said: A blessing"],
  },
];

/** A book's Douay-Rheims verses, those of DOUAY_PASSAGES cut into rows. Throws on words the passage does not have. */
export function douayRows(code: string, verses: readonly VplVerse[]): VplVerse[] {
  const out = [...verses];
  for (const { chapter, from, openings } of DOUAY_PASSAGES.filter((passage) => passage.code === code)) {
    const first = out.findIndex((verse) => verse.chapter === chapter && verse.verse === from);
    const passage = out.slice(first, first + openings.length + 1);
    if (first < 0 || passage.at(-1)?.chapter !== chapter) throw new Error(`DOUAY_PASSAGES: ${code} has no ${chapter}:${from} on`);
    const text = passage.map((verse) => verse.text).join(" ");
    const cuts = [0];
    for (const opening of openings) {
      const at = text.indexOf(opening, cuts.at(-1)! + 1);
      if (at < 0) throw new Error(`DOUAY_PASSAGES: ${code} ${chapter}:${from} on has no "${opening}" in its place`);
      cuts.push(at);
    }
    passage.forEach((verse, i) => {
      out[first + i] = { ...verse, text: text.slice(cuts[i], cuts[i + 1]).trim() };
    });
  }
  return out;
}

/** A book's Clementine verses as the reader prints them (lib/vpl.ts), by the Douay-Rheims row they stand in. */
export function clementineRows(code: string, verses: readonly VplVerse[]): Map<string, string> {
  const rows = new Map<string, string>();
  for (const { chapter, verse, text } of verses) {
    const id = CLEMENTINE_ROWS[`${code} ${chapter}.${verse}`] ?? `${chapter}.${verse}`;
    const printed = clementineText(text);
    rows.set(id, rows.has(id) ? `${rows.get(id)} ${printed}` : printed);
  }
  return rows;
}
