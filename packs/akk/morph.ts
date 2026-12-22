// English labels for Akkadian morphology: UD's word classes and features with the reader's own for what Akkadian adds
// (the stems, the verb forms, the construct state, the ventive, the suffix pronouns), as
// corpora/akk/akkadian/lib/morph.ts writes them. The features Writing and Signs, the word as the tablet or prism spells
// it, are shown by the reading aid; the panel repeats the spelling and names its logograms.
import type { FormExplanation, MorphLabel } from "../../src/lang/types";
import { parseMorph } from "../../src/lib/morph";

const POS: Record<string, string> = {
  NOUN: "noun", PROPN: "name", ADJ: "adjective", ADV: "adverb", PRON: "pronoun", DET: "determiner", NUM: "numeral",
  VERB: "verb", ADP: "preposition", CCONJ: "conjunction", SCONJ: "conjunction", PART: "particle", INTJ: "interjection",
};
const PRONOUN: Record<string, string> = {
  Rel: "relative pronoun", Prs: "personal pronoun", Int: "interrogative pronoun", Dem: "demonstrative pronoun",
  Ind: "indefinite pronoun", Rcp: "reciprocal pronoun",
};
const NAME: Record<string, string> = {
  King: "king", Person: "person", God: "god", Place: "place", Temple: "temple", Water: "river or sea",
  Quarter: "city quarter", People: "people", Month: "month", Object: "object",
};

const STEM: Record<string, string> = {
  G: "G stem", D: "D stem", "Š": "Š stem", N: "N stem", Gt: "Gt stem", Gtn: "Gtn stem", Dt: "Dt stem",
  Dtn: "Dtn stem", "Št": "Št stem", Ntn: "Ntn stem",
};
const FORM: Record<string, string> = {
  Prt: "preterite", Prs: "present-future", Prf: "perfect", Stv: "stative", Imp: "imperative", Prc: "precative",
  Vet: "vetitive", Inf: "infinitive", Part: "participle",
};
const CASE: Record<string, string> = { Nom: "nominative", Acc: "accusative", Gen: "genitive" };
const NUMBER: Record<string, string> = { Sing: "singular", Plur: "plural", Dual: "dual" };
const PERSON: Record<string, string> = { "1": "1st person", "2": "2nd person", "3": "3rd person" };
const GENDER: Record<string, string> = { Masc: "masculine", Fem: "feminine" };

/** What a suffix pronoun says, by the code "3ms": the object of a verb and its indirect object. */
const OBJECT: Record<string, string> = {
  "1s": "me", "2ms": "you", "2fs": "you", "3ms": "him", "3fs": "her", "1p": "us", "2mp": "you", "3mp": "them",
  "3fp": "them",
};
const POSSESSOR: Record<string, string> = {
  "1s": "my", "2ms": "your", "2fs": "your", "3ms": "his", "3fs": "her", "1p": "our", "2mp": "your", "3mp": "their",
  "3fp": "their",
};

function label<T>(table: Record<string, T>, value: string, name: string): T {
  const said = table[value];
  if (said === undefined) throw new Error(`Unlabelled Akkadian ${name}: ${value}`);
  return said;
}

/** Determinatives, which class a word and are not read, set raised as editions print them. */
const RAISED: Record<string, string> = {
  a: "ᵃ", b: "ᵇ", d: "ᵈ", e: "ᵉ", f: "ᶠ", g: "ᵍ", h: "ʰ", i: "ⁱ", k: "ᵏ", l: "ˡ", m: "ᵐ", n: "ⁿ", r: "ʳ", s: "ˢ",
  u: "ᵘ", z: "ᶻ", "š": "ˢ̌", "₂": "²", "₄": "⁴",
};
export const printed = (writing: string): string =>
  writing.replace(/\{([^{}]*)\}/gu, (_, det: string) => [...det.toLowerCase()].map((c) => RAISED[c] ?? c).join(""));

export function describeMorph(morph: string): MorphLabel {
  const { upos, feats } = parseMorph(morph);
  const one = (name: string) => feats[name]?.[0];
  const kind = one("PronType");
  const name = one("AkkName");
  const stem = one("VerbStem");
  const verbForm = one("AkkForm");
  const state = one("State");
  const form = [
    stem ? label(STEM, stem, "stem") : "",
    verbForm ? label(FORM, verbForm, "verb form") : "",
    one("Person") ? label(PERSON, one("Person")!, "person") : "",
    one("Gender") ? label(GENDER, one("Gender")!, "gender") : "",
    feats.Case ? feats.Case.map((c) => label(CASE, c, "case")).join(" or ") : "",
    one("Number") ? label(NUMBER, one("Number")!, "number") : "",
    state === "Constr" ? "construct" : state === "Abs" ? "absolute" : "",
  ];
  const suffix = (value: string | undefined, table: Record<string, string>, said: (word: string) => string) =>
    value ? said(label(table, value, "suffix")) : "";
  const writing = one("Writing");
  const logo = one("Logo");
  const props = [
    one("Ventive") ? "with the ventive (motion or action toward the speaker)" : "",
    one("Mood") === "Sub" ? "in a subordinate clause" : "",
    suffix(one("Dat"), OBJECT, (word) => `with “to/for ${word}”`),
    suffix(one("Obj"), OBJECT, (word) => `with “${word}”`),
    suffix(one("Poss"), POSSESSOR, (word) => `with “${word}”`),
    one("Terminative") ? "with -iš, “to” or “like”" : "",
    one("Ma") ? "with -ma “and then”" : "",
    name ? label(NAME, name, "name") : "",
    writing ? `written ${printed(writing)}` : "",
    logo ? `${logo} is a Sumerian logogram` : "",
  ];
  return {
    pos: kind ? label(PRONOUN, kind, "pronoun") : label(POS, upos, "word class"),
    form: form.filter(Boolean).join(" "),
    props: props.filter(Boolean),
  };
}

/** What a stem makes of the root's basic meaning. */
const STEM_SENSE: Record<string, string> = {
  G: "G stem: the basic meaning of the verb",
  D: "D stem (middle consonant doubled): makes someone or something be so, or does it thoroughly or to many",
  "Š": "Š stem (prefix š): causes the action, “to make someone do it”",
  N: "N stem (prefix n): the passive of the basic verb, “to be done”",
  Gt: "Gt stem (infix t): the basic action done back on oneself or to one another",
  Gtn: "Gtn stem (infix tan): the basic action done again and again",
  Dt: "Dt stem: the passive or reflexive of the D stem",
  Dtn: "Dtn stem: the D stem’s action done again and again",
  "Št": "Št stem: the reflexive or passive of the causative",
  Ntn: "Ntn stem: the passive action done again and again",
};

const EXPLANATIONS: Record<string, FormExplanation> = {
  Prt: {
    construction: "Personal prefix on the short stem: iprus “he cut”.",
    use: "A completed event in the past, the ordinary tense of a story.",
  },
  Prs: {
    construction: "Personal prefix, with the middle consonant doubled: iparras.",
    use: "An action not yet done or going on: “he cuts”, “he will cut”, or in a story “he was cutting”.",
  },
  Prf: {
    construction: "Personal prefix, with -ta- inside the stem: iptaras.",
    use: "An action just done, whose result still matters; often the last step of a sequence (“and now he has”).",
  },
  Stv: {
    construction: "A verbal adjective with endings for the subject: paris “it is cut”.",
    use: "A state rather than an event: “he is”, “it was” — with a noun object, the state of holding it.",
  },
  Imp: {
    construction: "The stem without a personal prefix: purus “cut!”.",
    use: "A command or request.",
  },
  Prc: {
    construction: "The preterite with l- before it: liprus.",
    use: "A wish: “may he cut”, “let him cut”, “let us”.",
  },
  Vet: {
    construction: "The preterite with ay or ē before it: ē taprus.",
    use: "A negative wish or plea: “may you not cut”.",
  },
  Inf: {
    construction: "The verbal noun, declined like a noun: parāsu.",
    use: "“To cut”, “cutting”; after ana it gives the purpose.",
  },
  Part: {
    construction: "The doer of the action, declined like a noun: pārisu, muparrisu.",
    use: "“One who cuts”; common in royal titles (“who loves justice”).",
  },
};

/** How a verb form or a construct noun is made and what it expresses. */
export function explainForm(morph: string): FormExplanation | null {
  const { upos, feats } = parseMorph(morph);
  const form = feats.AkkForm?.[0];
  if (form) {
    const stem = feats.VerbStem?.[0];
    return { ...(stem ? { wordType: label(STEM_SENSE, stem, "stem") } : {}), ...label(EXPLANATIONS, form, "verb form") };
  }
  if (upos === "NOUN" && feats.State?.[0] === "Constr") {
    return {
      construction: "Construct state: the noun in its short form, usually without a case ending, before its owner.",
      use: "“King of Assyria” is šar māt Aššur: each word before the next is “… of”.",
    };
  }
  return null;
}
