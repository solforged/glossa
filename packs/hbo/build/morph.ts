// OSHB morphology codes (https://hb.openscriptures.org/parsing/HebrewMorphologyCodes.html) to this reader's Universal
// Dependencies morphology (src/lib/morph.ts). A written word is several morphemes ("וַ/יֹּאמֶר": conjunction + verb),
// each coded on its own; the language letter (H, Hebrew; A, Aramaic) precedes the first code. packs/hbo/morph.ts labels
// the result. Aramaic morphemes carry Lang=arc; their stems have their own codes, and the determined state's ending -א
// is a morpheme of its own ("מַלְכָּ/א": Ncmsd/Td) without a lemma.
import { formatMorph } from "../../../src/lib/morph";
import type { OshbWord } from "./oshb";

export interface Morpheme {
  /** The morpheme's text: the written word's letters between two "/" (accents not removed). */
  text: string;
  /**
   * Lexicon key: the OSHB lemma number ("1254a"), a prefix letter ("c", "b" …; "arc:b" in Aramaic) or a suffix
   * morpheme's key ("S:he").
   */
  lemma: string;
  /** Universal Dependencies morphology. */
  morph: string;
}

/** Pronominal suffixes and the like that stand in the text without a lemma of their own. */
export interface Exceptions {
  /**
   * Person, gender and number of a pronominal suffix ("3ms"; "arc:3ms" in Aramaic) → the lemma key of the independent
   * pronoun.
   */
  suffixLemmas: Readonly<Record<string, string>>;
  /** Lemma keys of stand-alone conjunctions that introduce a clause (SCONJ); the others coordinate (CCONJ). */
  subordinators: readonly string[];
}

/** Suffix codes that are not pronouns (directional he, paragogic he, paragogic nun), by lexicon key. */
export const SUFFIX_MORPHEMES: Readonly<Record<string, { lemma: string; gloss: string; note: string }>> = {
  "S:he": {
    lemma: "־ָה", gloss: "directional or paragogic he",
    note: "A he added at the end of a word. On a noun or adverb of place it marks motion toward it (“to Sodom”): the " +
      "directional he. On a verb, most often an imperative, it is an emphatic or urging ending: the paragogic he.",
  },
  "S:nun": {
    lemma: "־ן", gloss: "paragogic nun",
    note: "A nun added to a 2nd or 3rd person masculine plural imperfect after its ending (“you shall die”, Gen 3:3).",
  },
  "S:det": {
    lemma: "־א", gloss: "Aramaic determined ending",
    note: "The ending -ā (-א, in the plural -ayyā) of an Aramaic noun or adjective in the determined (emphatic) state, " +
      "which serves as the definite article: מַלְכָּא “the king”.",
  },
};
const SUFFIX_KEYS: Readonly<Record<string, string>> = { d: "S:he", h: "S:he", n: "S:nun" };

const STEMS: Readonly<Record<string, string>> = {
  q: "PAAL", N: "NIFAL", p: "PIEL", P: "PUAL", h: "HIFIL", H: "HUFAL", t: "HITPAEL", o: "POLEL", O: "POLAL",
  r: "HITPOLEL", m: "POEL", M: "POAL", k: "PALEL", K: "PULAL", Q: "PAALPASS", l: "PILPEL", L: "POLPAL",
  f: "HITPALPEL", D: "NITPAEL", j: "PEALAL", i: "PILEL", u: "HOTPAAL", c: "TIFIL", v: "HISHTAFEL", w: "NITPALEL",
  y: "NITPOEL", z: "HITPOEL",
};

/** Aramaic verb stems, which OSHB codes with letters of their own. */
const ARAMAIC_STEMS: Readonly<Record<string, string>> = {
  q: "PEAL", Q: "PEIL", u: "HITPEEL", p: "PAEL", P: "ITPAAL", M: "HITPAAL", a: "AFEL", h: "HAFEL", s: "SAFEL",
  e: "SHAFEL", H: "HUFAL", i: "ITPEEL", t: "HISHTAFEL", v: "ISHTAFAL", w: "HITAFAL", o: "POLEL", z: "ITPOEL",
  r: "HITPOLEL", f: "HITPALPEL", b: "HEFAL", c: "TIFEL", m: "POEL", l: "PILPEL", L: "ITPALPAL", O: "ITPOLEL",
  G: "ITTAFAL",
};

const CONJUGATIONS: Readonly<Record<string, Record<string, string>>> = {
  p: { Aspect: "Perf", VerbForm: "Fin" },
  q: { Aspect: "Perf", HebConj: "Weqatal", VerbForm: "Fin" },
  i: { Aspect: "Imp", VerbForm: "Fin" },
  w: { Aspect: "Imp", HebConj: "Wayyiqtol", VerbForm: "Fin" },
  h: { Mood: "Des", VerbForm: "Fin" },
  j: { Mood: "Jus", VerbForm: "Fin" },
  v: { Mood: "Imp", VerbForm: "Fin" },
  r: { VerbForm: "Part", Voice: "Act" },
  s: { VerbForm: "Part", Voice: "Pass" },
  a: { VerbForm: "Inf" },
  c: { VerbForm: "Inf", Definite: "Cons" },
};

const GENDER: Readonly<Record<string, string | undefined>> = { m: "Masc", f: "Fem", b: undefined, c: undefined, x: undefined };
const NUMBER: Readonly<Record<string, string | undefined>> = { s: "Sing", p: "Plur", d: "Dual", x: undefined };
const STATE: Readonly<Record<string, string | undefined>> = { a: undefined, c: "Cons", d: "Def" };
const PERSON: Readonly<Record<string, string | undefined>> = { "1": "1", "2": "2", "3": "3", x: undefined };

type Feats = Record<string, string>;

/** Gender, number and state letters (in that order) as features. */
function nominal(code: string, letters: string): Feats {
  if (letters.length !== 3 || !(letters[0]! in GENDER) || !(letters[1]! in NUMBER) || !(letters[2]! in STATE)) {
    throw new Error(`Unreadable OSHB code ${code}`);
  }
  const feats: Feats = {};
  if (NUMBER[letters[1]!]) feats.Number = NUMBER[letters[1]!]!;
  if (GENDER[letters[0]!]) feats.Gender = GENDER[letters[0]!]!;
  if (STATE[letters[2]!]) feats.Definite = STATE[letters[2]!]!;
  return feats;
}

/** Person, gender and number letters as features; a pronoun may have none (פְּלֹנִי “such a one”). */
function personal(code: string, letters: string, optional = false): Feats {
  if (optional && !letters) return {};
  if (letters.length !== 3 || !(letters[0]! in PERSON) || !(letters[1]! in GENDER) || !(letters[2]! in NUMBER)) {
    throw new Error(`Unreadable OSHB code ${code}`);
  }
  const feats: Feats = {};
  if (NUMBER[letters[2]!]) feats.Number = NUMBER[letters[2]!]!;
  if (PERSON[letters[0]!]) feats.Person = PERSON[letters[0]!]!;
  if (GENDER[letters[1]!]) feats.Gender = GENDER[letters[1]!]!;
  return feats;
}

const PRONOUNS: Readonly<Record<string, string>> = { d: "Dem", f: "Ind", i: "Int", p: "Prs", r: "Rel" };
const PARTICLES: Readonly<Record<string, [string, Feats]>> = {
  a: ["PART", { PartType: "Aff" }], d: ["DET", { Definite: "Def", PronType: "Art" }], e: ["PART", { PartType: "Exh" }],
  i: ["PART", { PartType: "Int" }], j: ["INTJ", {}], m: ["PART", { PartType: "Dem" }], n: ["PART", { Polarity: "Neg" }],
  o: ["ADP", { Case: "Acc" }], r: ["SCONJ", { PronType: "Rel" }],
};
const SUFFIXES: Readonly<Record<string, Feats>> = {
  d: { PartType: "Dir", Clitic: "Yes" }, h: { PartType: "ParH", Clitic: "Yes" }, n: { PartType: "ParN", Clitic: "Yes" },
};

const udMorph = (upos: string, feats: Feats): string =>
  formatMorph({ upos, feats: Object.fromEntries(Object.entries(feats).map(([name, value]) => [name, [value]])) });

/**
 * One morpheme's UD morphology; `lemma` is its OSHB lemma key (the prefix letter or the Strong's number) and `host`
 * the UD word class and form of the morpheme before it, which tells what a pronominal suffix is (possessive on a noun,
 * object on a finite verb). A preposition with the article fused into its vowels (Rd) gives two: the preposition and
 * the article.
 */
function morphemeUd(code: string, lemma: string, aramaic: boolean, host: { upos: string; verbForm?: string } | undefined, ex: Exceptions, used: Set<string>): { upos: string; feats: Feats }[] {
  const [pos, type = "", ...rest] = code;
  const letters = rest.join("");
  switch (pos) {
    case "A": {
      const feats = nominal(code, letters);
      if (type === "a") return [{ upos: "ADJ", feats }];
      if (type === "c") return [{ upos: "NUM", feats: { ...feats, NumType: "Card" } }];
      if (type === "g") return [{ upos: "ADJ", feats: { ...feats, NameType: "Nat" } }];
      if (type === "o") return [{ upos: "ADJ", feats: { ...feats, NumType: "Ord" } }];
      break;
    }
    case "C":
      if (code !== "C") break;
      if (lemma.length > 1 && ex.subordinators.includes(lemma)) {
        used.add(`sconj:${lemma}`);
        return [{ upos: "SCONJ", feats: {} }];
      }
      return [{ upos: "CCONJ", feats: {} }];
    case "D":
      if (code === "D") return [{ upos: "ADV", feats: {} }];
      break;
    case "N":
      if (type === "p" && !letters) return [{ upos: "PROPN", feats: {} }];
      // Type x: a noun OSHB leaves unclassified (מְנֵא מְנֵא תְּקֵל וּפַרְסִין, Dan 5:25).
      if (type === "c" || type === "x") return [{ upos: "NOUN", feats: nominal(code, letters) }];
      if (type === "g") return [{ upos: "NOUN", feats: { ...nominal(code, letters), NameType: "Nat" } }];
      break;
    case "P":
      if (type in PRONOUNS) return [{ upos: "PRON", feats: { ...personal(code, letters, true), PronType: PRONOUNS[type]! } }];
      break;
    case "R":
      if (code === "R") return [{ upos: "ADP", feats: {} }];
      if (code === "Rd") return [{ upos: "ADP", feats: {} }, { upos: "DET", feats: { Definite: "Def", PronType: "Art" } }];
      break;
    case "S":
      if (type === "p") {
        const feats: Feats = { ...personal(code, letters), PronType: "Prs", Clitic: "Yes" };
        if (host && ["NOUN", "PROPN", "ADJ", "NUM"].includes(host.upos)) feats.Poss = "Yes";
        if (host?.upos === "VERB" && host.verbForm === "Fin") feats.Case = "Acc";
        return [{ upos: "PRON", feats }];
      }
      if (type in SUFFIXES && !letters) return [{ upos: "PART", feats: SUFFIXES[type]! }];
      break;
    case "T":
      // The Aramaic determined ending, after a noun, adjective, numeral or participle.
      if (aramaic && code === "Td" && host) {
        return [{ upos: "PART", feats: { PartType: "Det", Clitic: "Yes" } }];
      }
      if (code === "T") return [{ upos: "PART", feats: {} }];
      if (type in PARTICLES && !letters) {
        const [upos, feats] = PARTICLES[type]!;
        return [{ upos, feats }];
      }
      break;
    case "V": {
      const stem = (aramaic ? ARAMAIC_STEMS : STEMS)[type];
      const conj = letters[0] ?? "";
      const forms = CONJUGATIONS[conj];
      if (!stem || !forms) break;
      const tail = letters.slice(1);
      // Participles have gender, number and state; infinitives nothing; the finite forms person, gender and number.
      const agreement = conj === "r" || conj === "s" ? nominal(code, tail) : conj === "a" || conj === "c" ? (tail ? undefined : {}) : personal(code, tail);
      if (!agreement) break;
      return [{ upos: "VERB", feats: { ...agreement, ...forms, HebBinyan: stem } }];
    }
  }
  throw new Error(`Unmapped OSHB morphology code ${code}`);
}

/** The lexicon key of an OSHB lemma part: "1254 a" → "1254a", "1008+" → "1008". */
export const lemmaKey = (part: string): string => part.replace(/\+$/u, "").replace(/ /gu, "");

/**
 * A written word's morphemes with their lexicon keys and UD morphology. OSHB gives a lemma to every morpheme but
 * the suffixes: a pronominal suffix takes the independent pronoun's lemma for its person, gender and number (`ex`),
 * the directional he and the paragogic he and nun their own entries (SUFFIX_MORPHEMES).
 */
export function oshbMorphemes(word: OshbWord, ex: Exceptions, used: Set<string>): Morpheme[] {
  const language = word.morph[0];
  if (language !== "H" && language !== "A") throw new Error(`Unknown OSHB language ${word.morph} (${word.text})`);
  const aramaic = language === "A";
  const texts = word.text.split("/");
  const codes = word.morph.slice(1).split("/");
  const parts = word.lemma.split("/");
  // Suffixes, and the Aramaic determined ending after the stem, have no lemma part.
  const bare = (code: string, i: number) => code.startsWith("S") || (aramaic && code === "Td" && i > 0);
  const suffixes = codes.filter(bare).length;
  // OSHB gives some suffixes a lemma part of their own (מִ/כֶּם, m/4480a), often a stray one; it is passed over.
  const suffixLemmas = suffixes > 0 && parts.length === codes.length;
  if (!suffixLemmas && parts.length !== codes.length - suffixes) throw new Error(`OSHB ${word.text}: ${parts.length} lemma parts for ${codes.join("/")}`);
  const out: Morpheme[] = [];
  let next = 0;
  let host: { upos: string; verbForm?: string } | undefined;
  codes.forEach((code, i) => {
    let lemma: string;
    if (suffixLemmas && bare(code, i)) next++;
    if (aramaic && code === "Td" && i > 0) lemma = "S:det";
    else if (code.startsWith("S")) {
      if (code.startsWith("Sp")) {
        const key = `${aramaic ? "arc:" : ""}${code.slice(2)}`;
        lemma = ex.suffixLemmas[key] ?? "";
        if (!lemma) throw new Error(`OSHB ${word.text}: no pronoun lemma for the suffix ${code}`);
        used.add(`suffix:${key}`);
      } else lemma = SUFFIX_KEYS[code.slice(1)] ?? "";
    } else {
      const part = lemmaKey(parts[next++]!);
      // A prefix letter names the Hebrew prefix; an Aramaic word's prefixes have Aramaic entries.
      lemma = aramaic && /^[a-z]$/u.test(part) ? `arc:${part}` : part;
    }
    const readings = morphemeUd(code, lemma, aramaic, host, ex, used);
    for (const [r, reading] of readings.entries()) {
      // An article fused into a preposition is the lexicon's article.
      const key = code === "Rd" && r === 1 ? "d" : lemma;
      out.push({ text: texts[i]!, lemma: key, morph: udMorph(reading.upos, aramaic ? { ...reading.feats, Lang: "arc" } : reading.feats) });
    }
    const last = readings.at(-1)!;
    host = { upos: last.upos, verbForm: last.feats.VerbForm };
  });
  return out;
}
