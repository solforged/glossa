// The Consolation as the reader prints it, from the transcription's sections (lib/gutenberg.ts). The transcription
// gives the Greek in Latin letters ("[Greek: hepou theoi]"); GREEK puts back the Greek the Loeb prints. Rand's
// apparatus is not printed, so its marks go, with the asterisks he set by two readings (I.p4, II.m8); Stewart's notes
// open from the English they are marked in. Double hyphens are dashes. LATIN_FIXES mends the transcription's slips.
import { readConsolation, type Section } from "./lib/gutenberg";

/** Every Greek passage of the text and of Stewart's notes, by its transliteration. */
const GREEK: Readonly<Record<string, string>> = {
  "PI": "Π",
  "THETA": "Θ",
  "onos luras": "ὄνος λύρας",
  "Exauda, mae keuthe nooi.": "ἐξαύδα, μὴ κεῦθε νόῳ.",
  "hepou theoi": "ἕπου θεῷ",
  "heis koiranos estin, heis basileus": "εἷς κοίρανός ἐστιν, εἷς βασιλεύς",
  "doious pithous ton men hena kakon ton d'heteron eaon": "δοιοὺς πίθους τὸν μὲν ἕνα κακῶν τὸν δ᾽ ἕτερον ἑάων",
  "O doxa doxa murioisi dae broton ouden gegosi bioton onkosas megan.": "ὦ δόξα δόξα μυρίοισι δὴ βροτῶν οὐδὲν γεγῶσι βίοτον ὤγκωσας μέγαν.",
  "Pantothen eukuklou sphairaes enalinkion onkoi": "πάντοθεν εὐκύκλου σφαίρης ἐναλίγκιον ὄγκῳ",
  "Andros dae ierou demas aitheres oikodomaesan.": "ἀνδρὸς δὴ ἱεροῦ δέμας αἰθέρες οἰκοδόμησαν.",
  "Argaleon de me tauta theon hos pant agoreuein.": "ἀργαλέον δέ με ταῦτα θεὸν ὣς πάντ᾽ ἀγορεύειν.",
  "Pant' ephoran kai pant' epakouein": "πάντ᾽ ἐφορᾶν καὶ πάντ᾽ ἐπακούειν",
  "theoraetikae": "θεωρητική",
  "praktikae": "πρακτική",
  "philosophos": "φιλόσοφος",
  "philopseudaes.": "φιλοψευδής.",
  "ho bios apas suntetaktai pros to akolouthein toi Theoi": "ὁ βίος ἅπας συντέτακται πρὸς τὸ ἀκολουθεῖν τῷ θεῷ",
  "stoa poikilae": "στοὰ ποικίλη",
};

/**
 * Where the transcription misreads the Loeb (checked against the scan, archive.org theologicaltract00boet): section,
 * the transcription's words, the Loeb's.
 */
const LATIN_FIXES: readonly (readonly [string, string, string])[] = [
  ["4.p6", "num igitur potent intueri", "num igitur poterit intueri"], // p. 346
  ["5.m5", "corpore celsius leuata.", "corpore celsius leuato."], // p. 398
];

/** A line of verse or a sentence of prose of the English, with the notes marked in it. */
export interface EnglishLine {
  text: string;
  notes: string[];
}

/** An English sentence ends at . ? or ! (with any closing quotes and note marks) before a capital or an opening quote. */
const SENTENCE_END = /(?<=[.?!]["']*(?:\[\d+\])*)\s+(?=["'(]*[A-Z])/u;

export interface EditedSection {
  book: number;
  kind: Section["kind"];
  n: number;
  /** The section's id in citations: "1.m1", "4.p6". */
  id: string;
  /** A meter's stanzas, each its lines; a prose's paragraphs, each one line. */
  latin: string[][];
  /** A meter's stanzas, each its lines; a prose's paragraphs, each its sentences (data/rows/ counts them). */
  english: EnglishLine[][];
  /** Stewart's notes on the section, as HTML, by number. */
  notes: Record<string, string>;
}

const dashes = (text: string) => text.replace(/--/gu, "—");
const escape = (text: string) => text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;");

/** The edited sections of the five books, in reading order. */
export function editConsolation(source: string): EditedSection[] {
  const used = new Set<string>();
  const fixed = new Set<string>();
  const greek = (text: string): string => text.replace(/\[Greek:\s*([^\]]+?)\s*\]/gu, (_, latin: string) => {
    const key = latin.replace(/\s+/gu, " ");
    const restored = GREEK[key];
    if (!restored) throw new Error(`No Greek for "[Greek: ${key}]"`);
    used.add(key);
    return restored;
  });
  const sections = readConsolation(source).map((section): EditedSection => {
    const id = `${section.book}.${section.kind}${section.n}`;
    const latin = section.latin.map((group) => group.map((line) => {
      let text = dashes(greek(line)).replace(/ ?\[\d+\]|\*/gu, "").replace(/ {2,}/gu, " ").trim();
      for (const [where, printed, loeb] of LATIN_FIXES) {
        if (where === id && text.includes(printed)) {
          text = text.replace(printed, loeb);
          fixed.add(printed);
        }
      }
      return text;
    }));
    const english = section.english.map((group, i) => group.flatMap((line, j): EnglishLine[] => {
      // A note's mark stays with the line or sentence it closes; a mark on the section's numeral goes to its first.
      const marked = dashes(greek(line)).replace(/_/gu, "");
      const units = section.kind === "p" ? marked.split(SENTENCE_END) : [marked];
      return units.map((unit, k) => {
        const notes = i === 0 && j === 0 && k === 0 && section.sectionNote ? [section.sectionNote] : [];
        const text = unit.replace(/ ?\[(\d+)\]/gu, (_, key: string) => {
          notes.push(key);
          return "";
        }).trim();
        return { text, notes };
      });
    }));
    const marked = english.flat().flatMap((line) => line.notes);
    if (marked.length !== section.notes.size || marked.some((key) => !section.notes.has(key))) {
      throw new Error(`${id}: notes ${[...section.notes.keys()]} marked as ${marked}`);
    }
    const notes = Object.fromEntries([...section.notes].map(([key, text]) =>
      [key, escape(dashes(greek(text))).replace(/_([^_]+)_/gu, "<i>$1</i>")]));
    return { book: section.book, kind: section.kind, n: section.n, id, latin, english, notes };
  });
  const unused = Object.keys(GREEK).filter((key) => !used.has(key));
  const unfixed = LATIN_FIXES.filter(([, printed]) => !fixed.has(printed));
  if (unfixed.length) throw new Error(`LATIN_FIXES not in the text: ${unfixed.map(([where, printed]) => `${where} ${printed}`).join("; ")}`);
  if (unused.length) throw new Error(`Greek passages not in the text: ${unused.join("; ")}`);
  return sections;
}
