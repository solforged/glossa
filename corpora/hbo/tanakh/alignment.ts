// What the build has to be told about the sources. Each table is checked against the text: the build throws when an
// entry is not used, and when the text needs one that is missing.
import type { Exceptions } from "../../../packs/hbo/build/morph";
import type { OshbWord } from "../../../packs/hbo/build/oshb";
import type { JpsFixes } from "./lib/jps";

/**
 * OSHB gives a pronominal suffix no lemma of its own. It takes the independent pronoun's lemma for its person,
 * gender and number, in the form that serves as the pronoun's entry: אֲנִי (589), אֲנַחְנוּ (587), אַתָּה (859a),
 * אַתְּ (859c), אַתֶּם (859d), אַתֵּן (859e), הוּא and הִיא (1931), הֵם (1992), הֵנָּה (2007). An Aramaic suffix ("arc:")
 * takes the Aramaic pronoun: אֲנָא (576a), אֲנַחְנָא (586), אַנְתָּה (607), אַנְתּוּן (608), הוּא (1932), הִמּוֹ (1994),
 * אִנִּין (581b). OSHB codes a few suffixes with a gender the pronoun does not have (2cp in Lev 11:43–44 and 26:1, 2cs
 * in 2 Sam 11:12, 3cs in Ps 147:11 and Dan 5:21, 1ms in Dan 4:27); they take the masculine's pronoun.
 */
export const SUFFIX_LEMMAS: Readonly<Record<string, string>> = {
  "1cs": "589", "1cp": "587", "2ms": "859a", "2fs": "859c", "2mp": "859d", "2fp": "859e",
  "3ms": "1931", "3fs": "1931", "3mp": "1992", "3fp": "2007",
  "2cp": "859d", "2cs": "859a", "3cs": "1931",
  "arc:1cs": "576a", "arc:1cp": "586", "arc:2ms": "607", "arc:2mp": "608",
  "arc:3ms": "1932", "arc:3fs": "1932", "arc:3mp": "1994", "arc:3fp": "581b",
  "arc:1ms": "576a", "arc:3cs": "1932",
};

/**
 * The Open Scriptures lexicon's Aramaic entries for the prefixes of an Aramaic word, by LexicalIndex id: בְּ (oco),
 * וְ (ohd), הֲ (ogl), כְּ (oly), לְ (one), מִן (opc). OSHB's prefix letters name the Hebrew entries. Three Aramaic words
 * give the interrogative הֲ the article's letter "d" (Dan 2:26, 3:14, 6:21); it is read as the interrogative.
 */
export const ARAMAIC_PREFIXES: Readonly<Record<string, string>> = {
  "arc:b": "oco", "arc:c": "ohd", "arc:i": "ogl", "arc:d": "ogl", "arc:k": "oly", "arc:l": "one", "arc:m": "opc",
};

/**
 * Stand-alone words coded as conjunctions that introduce a clause: כִּי (3588a), אִם (518a), פֶּן (6435), בִּלְתִּי (1115).
 * The conjunction וְ prefixed to a word coordinates.
 */
export const SUBORDINATORS: readonly string[] = ["3588a", "518a", "6435", "1115"];

export const EXCEPTIONS: Exceptions = { suffixLemmas: SUFFIX_LEMMAS, subordinators: SUBORDINATORS };

/** The keys EXCEPTIONS must use, as `oshbMorphemes` records them. */
export const EXCEPTION_KEYS: readonly string[] = [
  ...Object.keys(SUFFIX_LEMMAS).map((key) => `suffix:${key}`),
  ...SUBORDINATORS.map((lemma) => `sconj:${lemma}`),
];

/**
 * Strong's numbers OSHB gives without the letter that tells its entries apart, at a few places, with the entry that
 * fits every one of them: הָרָע the evil (adjective, Deut 17:12 and twelve more in Deuteronomy), עַיִן eye, לֵב heart,
 * עָשָׂה do, פָּקַד, הָרָה pregnant, רְעָדָה trembling, צַר in distress (Lam 1:20), כֵּן so (Ezra 3:5), אַרְיֵה lion,
 * יְמִינִי Benjamite.
 */
export const LEMMA_FIXES: Readonly<Record<string, string>> = {
  "7451": "7451a", "5869": "5869a", "3820": "3820a", "6213": "6213a", "6485": "6485a", "2030": "2030a",
  "7461": "7461b", "6887": "6887c", "3651": "3651c", "738": "738b", "3227": "3227a",
};

/**
 * OSHB words whose coding does not add up, by book, verse, lemma and morphology, with the corrected fields: a suffix
 * coded as an independent pronoun (Judg 13:14, צִוִּיתִיהָ) or as the object marker (Dan 4:22, לָךְ), and a word whose
 * prefix ל has a lemma but no morpheme of its own (Amos 6:14, מִלְּבוֹא as in Lebo-hamath). The text keeps the
 * manuscript's order of dagesh and vowel, hence the escapes.
 */
export const WORD_FIXES: Readonly<Record<string, Partial<OshbWord>>> = {
  "Judg.13.14 6680 HVpp1cs/Pp3fs": { morph: "HVpp1cs/Sp3fs" },
  "Dan.4.22 l AR/To": { morph: "AR/Sp2ms" },
  "Amos.6.14 m/l/935 HR/Np": { text: "\u05de\u05b4/\u05dc\u05bc\u05b0/\u05d1\u05a5\u05d5\u05b9\u05d0", morph: "HR/R/Vqc" },
};

/**
 * Where eBible's marks of the Hebrew verses (lib/jps.ts) do not give the Westminster Leningrad Codex's verses, by book.
 * In the Ten Commandments eBible marks the verses of the upper accentuation, which makes one verse of “Thou shalt not
 * murder” to “… false witness”; the codex, like the King James numbering, counts four (Exod 20:13–16, Deut 5:17–20).
 * Psalm 70 has no marks, though the codex counts its heading as verse 1. The codex lacks the horses and mules of
 * Neh 7:68 (KJV); JPS's verse joins the next, which is the codex's 7:68.
 */
export const JPS_FIXES: Readonly<Record<string, JpsFixes>> = {
  Exod: { unmarked: [["20.14", "20.26"]] },
  Deut: { unmarked: [["5.18", "5.33"]] },
  Ps: {
    marks: {
      "70.1": [["70.2", "O God, to deliver"]], "70.2": [["70.3", ""]], "70.3": [["70.4", ""]], "70.4": [["70.5", ""]],
      "70.5": [["70.6", ""]],
    },
    misprints: { "78.31": ["the lustieth among", "the lustiest among"] },
  },
  "2Kgs": { misprints: { "2.11": ["both assunder", "both asunder"] } },
  Neh: {
    marks: {
      "7.68": [["7.68", ""]], "7.69": [["7.68", ""]], "7.70": [["7.69", ""]], "7.71": [["7.70", ""]],
      "7.72": [["7.71", ""]], "7.73": [["7.72", ""]],
    },
  },
};
