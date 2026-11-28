// Robinson's morphological tags of the Greek New Testament ("N-NSF", "V-2AAI-3S", "S-1SNSM"), as Maurice A. Robinson
// parsed the Westcott–Hort text and Ulrik Sandborg-Petersen carried the parsing over to Tischendorf's (the edition's
// parsing.txt describes them), converted to Universal Dependencies (src/lib/morph.ts) in the conventions of the AGDT
// conversion (agdt.ts): the aorist is Tense=Past with no aspect, the imperfect Aspect=Imp, the perfect Aspect=Perf with
// Tense=Past, a form middle or passive alike Voice=Mid,Pass; εἰμί is the auxiliary, and a noun whose lemma is
// capitalized a name.
//
// What the conversion leaves out:
//  - the second aorist, future and perfect (2A, 2F, 2R, 2L): each is its tense;
//  - deponency (voices D, O, N: middle, passive, middle or passive deponent): the form's voice;
//  - the imperatival participle (mood R): a participle;
//  - a possessive pronoun's possessor (S-1S…), which its lemma names: the possessive is an adjective, as in AGDT;
//  - a noun's degree (συμπρεσβύτερος, N-NSM-C) and the marks of an Attic form (-ATT), an abbreviation (-ABB) and a
//    crasis (-K): a crasis (κἀγώ) is one word with one lemma.
// The Hebrew and Aramaic words (HEB, ARAM: ἀμήν, ῥακά) are X with Foreign=Yes. The conversion throws on any tag or
// value it has no rule for.
import { formatMorph } from "../../../src/lib/morph";

const CASE: Readonly<Record<string, string>> = { N: "Nom", V: "Voc", G: "Gen", D: "Dat", A: "Acc" };
const NUMBER: Readonly<Record<string, string>> = { S: "Sing", P: "Plur" };
const GENDER: Readonly<Record<string, string>> = { M: "Masc", F: "Fem", N: "Neut" };
const PERSON: Readonly<Record<string, string>> = { "1": "1", "2": "2", "3": "3" };
/** Tense letter → [Tense, Aspect] ("" for none); X is "no tense stated". */
const TENSE: Readonly<Record<string, readonly [string, string]>> = {
  P: ["Pres", ""], I: ["Past", "Imp"], F: ["Fut", ""], A: ["Past", ""], R: ["Past", "Perf"], L: ["Pqp", ""], X: ["", ""],
};
const VOICE: Readonly<Record<string, readonly string[]>> = {
  A: ["Act"], M: ["Mid"], P: ["Pass"], E: ["Mid", "Pass"], D: ["Mid"], O: ["Pass"], N: ["Mid", "Pass"], Q: ["Act"], X: [],
};
const MOOD: Readonly<Record<string, string>> = { I: "Ind", S: "Sub", O: "Opt", M: "Imp" };
/** Pronoun letters → PronType: the correlatives (K: ὅσος, οἷος) are relatives, the correlative-interrogatives (Q: πόσος) interrogatives. */
const PRONOUN: Readonly<Record<string, string>> = {
  P: "Prs", F: "Prs", R: "Rel", C: "Rcp", D: "Dem", K: "Rel", I: "Int", Q: "Int", X: "Ind",
};
/** Conjunctions (CONJ) that subordinate; the others coordinate. Conditionals (COND: εἰ, ἐάν) all subordinate. */
const SUBORDINATORS: Readonly<Record<string, true>> = Object.fromEntries([
  "ὅτι", "ἵνα", "ὅταν", "ὥστε", "ἐπεί", "ἐπειδή", "ἐπειδήπερ", "διότι", "καθότι", "μήπως", "καίπερ", "ἐπάν", "ὅπως", "ὡς",
  "ὅτε", "ἕως", "πρίν",
].map((lemma) => [lemma, true]));

/** The UD analysis of a word with Robinson's tag `tag` and lemma `lemma`. */
export function robinsonMorph(tag: string, lemma: string): string {
  const fail = (what: string): never => {
    throw new Error(`Robinson tag ${tag} (${lemma}): ${what}`);
  };
  const feats: Record<string, string[]> = {};
  const set = (name: string, value: string | readonly string[]) => {
    const values = typeof value === "string" ? [value] : [...value];
    if (values.length && values[0] !== "") feats[name] = values;
  };
  const pick = <T,>(table: Readonly<Record<string, T>>, letter: string | undefined, what: string): T =>
    (letter !== undefined && Object.hasOwn(table, letter) ? table[letter] : undefined) ?? fail(`${what} "${letter ?? ""}"`);
  /** Case, number and gender, "NSF"; a pronoun's may lead with its person ("1NS") and lack the gender. */
  const inflection = (code: string | undefined, pronoun = false) => {
    const match = (pronoun ? /^([123]?)([NVGDA])([SP])([MFN]?)$/u : /^()([NVGDA])([SP])([MFN])$/u).exec(code ?? "")
      ?? fail("case, number and gender");
    if (match[1]) set("Person", pick(PERSON, match[1], "person"));
    set("Case", pick(CASE, match[2], "case"));
    set("Number", pick(NUMBER, match[3], "number"));
    if (match[4]) set("Gender", pick(GENDER, match[4], "gender"));
  };
  /** The suffixes after the inflection, each one of `allowed`: degree, negative, interrogative, or a mark left out. */
  const suffixes = (rest: readonly string[], allowed: readonly string[]) => {
    for (const suffix of rest) {
      if (!allowed.includes(suffix)) fail(`suffix -${suffix}`);
      if (suffix === "C") set("Degree", "Cmp");
      else if (suffix === "S") set("Degree", "Sup");
      else if (suffix === "N") set("Polarity", "Neg");
      else if (suffix === "I") set("PronType", "Int");
    }
  };

  const [pos = "", ...rest] = tag.split("-");
  let upos: string;
  if (pos === "V") {
    upos = lemma === "εἰμί" ? "AUX" : "VERB";
    const [, tense, voice, mood] = /^2?([PIFARLX])([AMPEDONQX])([ISOMNPR])$/u.exec(rest[0] ?? "") ?? fail("tense, voice and mood");
    const [t, aspect] = pick(TENSE, tense, "tense");
    set("Tense", t);
    set("Aspect", aspect);
    set("Voice", pick(VOICE, voice, "voice"));
    if (mood === "N") {
      set("VerbForm", "Inf");
      suffixes(rest.slice(1), ["ATT"]);
    } else if (mood === "P" || mood === "R") {
      set("VerbForm", "Part");
      inflection(rest[1]);
      suffixes(rest.slice(2), ["ATT"]);
    } else {
      set("VerbForm", "Fin");
      set("Mood", pick(MOOD, mood, "mood"));
      const [, person, number] = /^([123])([SP])$/u.exec(rest[1] ?? "") ?? fail("person and number");
      set("Person", pick(PERSON, person, "person"));
      set("Number", pick(NUMBER, number, "number"));
      suffixes(rest.slice(2), ["ATT"]);
    }
  } else if (pos === "N" && rest[0] === "PRI") {
    upos = "PROPN";
    suffixes(rest.slice(1), []);
  } else if (pos === "N" && (rest[0] === "LI" || rest[0] === "OI")) { // a letter's name (ἄλφα), an indeclinable (ὄναρ)
    upos = "NOUN";
    suffixes(rest.slice(1), []);
  } else if (pos === "N") {
    upos = /^\p{Lu}/u.test(lemma) ? "PROPN" : "NOUN";
    inflection(rest[0]);
    for (const suffix of rest.slice(1)) if (suffix !== "C" && suffix !== "S") fail(`suffix -${suffix}`);
  } else if (pos === "A" && rest[0] === "NUI") {
    upos = "NUM";
    suffixes(rest.slice(1), ["ABB"]);
  } else if (pos === "A") {
    upos = "ADJ";
    inflection(rest[0]);
    suffixes(rest.slice(1), ["C", "S", "N", "ATT"]);
  } else if (pos === "T") {
    upos = "DET";
    set("PronType", "Art");
    inflection(rest[0]);
    suffixes(rest.slice(1), []);
  } else if (pos === "S") { // possessor's person and number, then the possessed's case, number and gender
    upos = "ADJ";
    const [, , , inflected] = /^([123])([SP])([NVGDA][SP][MFN])$/u.exec(rest[0] ?? "") ?? fail("possessor and inflection");
    inflection(inflected);
    suffixes(rest.slice(1), []);
  } else if (Object.hasOwn(PRONOUN, pos)) {
    upos = "PRON";
    set("PronType", PRONOUN[pos]!);
    inflection(rest[0], true);
    suffixes(rest.slice(1), ["K", "ATT"]);
  } else if (pos === "ADV") {
    upos = "ADV";
    suffixes(rest, ["C", "S", "I", "N", "K"]);
  } else if (pos === "CONJ") {
    upos = Object.hasOwn(SUBORDINATORS, lemma) ? "SCONJ" : "CCONJ";
    suffixes(rest, ["N"]);
  } else if (pos === "COND") {
    upos = "SCONJ";
    suffixes(rest, ["K"]);
  } else if (pos === "PRT") {
    upos = "PART";
    suffixes(rest, ["N", "I"]);
  } else if (pos === "PREP" || pos === "INJ") {
    upos = pos === "PREP" ? "ADP" : "INTJ";
    suffixes(rest, []);
  } else if (pos === "HEB" || pos === "ARAM") {
    upos = "X";
    set("Foreign", "Yes");
    suffixes(rest, []);
  } else {
    return fail("part of speech");
  }
  return formatMorph({ upos, feats });
}
