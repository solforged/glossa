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
import { type Passage, recut } from "../../../scripts/core/proiel-bible";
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

/** Passages of the Douay-Rheims to divide anew. */
export const DOUAY_PASSAGES: readonly Passage[] = [
  // The treebank counts the second half of the Clementine's Matthew 16:3 ("faciem ergo caeli…") in 16:4.
  { code: "MATT", chapter: 16, from: 3, openings: ["You know then how to discern"] },
  // The Clementine's Tobias 7:3 has the Douay-Rheims's 7:3–4, and its 7:6–7 are the Douay-Rheims's 7:7.
  {
    code: "TOB", chapter: 7, from: 3,
    openings: ["And Raguel said to them:", "And when he was speaking", "And Raguel went to him", "said: A blessing"],
  },
];

const inVerses = (mark: string, verses: string): [string, string][] => verses.split(", ").map((id) => [id, mark]);
/**
 * Verses of eBible's Douay-Rheims with a full stop before a lower-case word, by what the edition has there: a comma, or
 * nothing.
 */
const STOPS: Readonly<Record<string, string>> = Object.fromEntries([
  ...inVerses(",",
    "LEV 13:48, LEV 21:10, LEV 27:6, NUM 7:35, NUM 14:38, NUM 24:1, DEU 11:2, DEU 12:14, DEU 17:3, DEU 18:2, " +
    "DEU 19:6, DEU 19:14, DEU 31:25, JOS 9:24, JOS 15:13, JOS 15:14, 1SA 8:18, 1SA 26:13, 2SA 21:20, 2SA 23:14, " +
    "1KI 7:36, 1KI 22:51, 2KI 11:12, 2KI 11:19, 2KI 20:7, 1CH 14:7, 2CH 13:13, 2CH 29:7, 2CH 31:1, 2CH 33:20, " +
    "2CH 34:27, EZR 1:4, EZR 6:11, NEH 12:34, EST 10:13, EST 13:2, EST 13:6, JOB 3:8, JOB 28:21, PRO 8:24, " +
    "PRO 12:21, PRO 17:9, PRO 17:27, ISA 20:4, ISA 58:4, JER 3:23, JER 13:13, JER 48:45, JER 51:57, EZE 16:6, " +
    "EZE 40:40, EZE 47:5, DAN 7:19, SIR 16:16, SIR 17:11, SIR 24:20, SIR 24:41, SIR 50:20, 2MA 2:13, 2MA 2:20, " +
    "2MA 10:11"),
  ...inVerses("",
    "LEV 14:12, LEV 14:15, NUM 28:6, 1KI 14:27, 1CH 25:1, 1CH 27:29, EST 15:17, JOB 12:14, JOB 14:13, PRO 14:8, " +
    "ISA 43:5, ISA 60:5, JER 36:25, EZE 26:14, EZE 45:25, DAN 3:42, ZEC 2:13, SIR 19:11, SIR 23:37, SIR 25:11"),
]);
/** Words eBible's transcription doubles, drops or misreads: [as it has them, as the edition prints them]. */
const DOUAY_MISPRINTS: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  "2CH 32:4": [["and And abundance", "and find abundance"]],
  "JER 6:10": [["and and they", "and they"]],
  "JER 26:2": [["to to speak", "to speak"]],
  "JER 32:8": [["son cam to me", "son came to me"], ["word of the to the entry", "word of the Lord to the entry"],
    ["said me", "said to me"], ["my held, which is in in the land", "my field, which is in the land"], ["is thins", "is thine"]],
  "HOS 11:1": [["king of Israel Israel was", "king of Israel passed away. Because Israel was"]],
  "1COR 8:3": [["any any", "any"]],
  "PSA 75:4": [["the battie", "the battle"]],
  "1KI 22:46": [["his batties", "his battles"]],
  "2KI 8:15": [["pouted water", "poured water"]],
  "RUT 4:7": [["neighhour", "neighbour"]],
  "2SA 12:11": [["neighhour", "neighbour"]],
  "ECC 4:4": [["neighhour", "neighbour"]],
  "JDT 16:18": [["the rooks shall melt", "the rocks shall melt"]],
  "LEV 4:9": [["by the hanks", "by the flanks"]],
  "2KI 10:29": [["the sills of Jeroboam", "the sins of Jeroboam"]],
  "JDG 6:2": [["dens and eaves", "dens and caves"]],
  "JER 19:8": [["astonishent", "astonishment"]],
  "2COR 7:1": [["sactification", "sanctification"]],
  "HEB 7:8": [["thithes", "tithes"]],
  "BAR 3:35": [["cheerfu Iness", "cheerfulness"]],
  "ISA 5:2": [["broutht", "brought"]],
  "EXO 16:20": [["an it putrified", "and it putrified"]],
  "ISA 5:5": [["wnat I will", "what I will"]],
  "JDT 7:19": [["commited", "committed"]],
  "JER 13:2": [["accoding", "according"]],
  "JER 22:21": [["properity", "prosperity"]],
  "JER 15:15": [["sufferred", "suffered"]],
  "2MA 6:30": [["grevious", "grievous"]],
  "MARK 2:16": [["disiples", "disciples"]],
  "MARK 2:18": [["disiples", "disciples"]],
  "1THESS 2:14": [["coutrymen", "countrymen"]],
  "TOB 7:4": [["captiveof", "captive of"]],
  "2COR 10:5": [["exhalteth", "exalteth"]],
  "PSA 108:11": [["userer", "usurer"]],
  "JER 7:6": [["opress", "oppress"]],
  "1MA 6:36": [["withersoever", "whithersoever"]],
  "LUKE 9:57": [["withersoever", "whithersoever"]],
};

/** A verse's text with the transcription's misprints put right. Throws on one the verse no longer has. */
function corrected(code: string, { chapter, verse, text }: VplVerse): string {
  const id = `${code} ${chapter}:${verse}`;
  const stop = STOPS[id];
  let out = text;
  if (stop !== undefined) {
    out = out.replace(/\.(?= \p{Ll})/gu, stop);
    if (out === text) throw new Error(`Douay-Rheims ${id}: no stray full stop`);
  }
  for (const [printed, meant] of DOUAY_MISPRINTS[id] ?? []) {
    if (!out.includes(printed)) throw new Error(`Douay-Rheims ${id}: no "${printed}"`);
    out = out.replace(printed, meant);
  }
  return out;
}

/**
 * The Greek translator's prologue to Ecclesiasticus, which the Clementine counts into 1:1 and eBible's Douay-Rheims
 * leaves out: as the same Douay-Rheims prints it (Project Gutenberg #1581).
 */
const PROLOGUE =
  "The knowledge of many and great things hath been shewn us by the law, and the prophets, and others that have " +
  "followed them: for which things Israel is to be commended for doctrine and wisdom, because not only they " +
  "that speak must needs be skilful, but strangers also, both speaking and writing, may by their means become " +
  "most learned. My grandfather Jesus, after he had much given himself to a diligent reading of the law, and " +
  "the prophets, and other books, that were delivered to us from our fathers, had a mind also to write " +
  "something himself, pertaining to doctrine and wisdom; that such as are desirous to learn, and are made " +
  "knowing in these things, may be more and more attentive in mind, and be strengthened to live according to " +
  "the law. I entreat you therefore to come with benevolence, and to read with attention, and to pardon us for " +
  "those things wherein we may seem, while we follow the image of wisdom, to come short in the composition of " +
  "words; for the Hebrew words have not the same force in them when translated into another tongue. And not " +
  "only these, but the law also itself, and the prophets, and the rest of the books, have no small difference, " +
  "when they are spoken in their own language. For in the eight and thirtieth year coming into Egypt, when " +
  "Ptolemy Evergetes was king, and continuing there a long time, I found there books left, of no small nor " +
  "contemptible learning. Therefore I thought it good, and necessary for me to bestow some diligence and labour " +
  "to interpret this book; and with much watching and study in some space of time, I brought the book to an " +
  "end, and set it forth for the service of them that are willing to apply their mind, and to learn how they " +
  "ought to conduct themselves, who purpose to lead their life according to the law of the Lord.";

/**
 * A book's Douay-Rheims verses, their misprints corrected and those of DOUAY_PASSAGES cut into rows. Throws on words the
 * passage does not have.
 */
export function douayRows(code: string, verses: readonly VplVerse[]): VplVerse[] {
  const out = verses.map((verse) => ({ ...verse, text: corrected(code, verse) }));
  if (code === "SIR") out[0] = { ...out[0]!, text: `${PROLOGUE} ${out[0]!.text}` };
  return recut(code, out, DOUAY_PASSAGES);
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
