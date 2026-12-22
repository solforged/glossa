// English labels for Egyptian morphology: UD's word classes and features, with the reader's own for what Egyptian adds
// (the verb forms, the three sets of pronouns, the state of a noun before its owner), as
// corpora/egy/egyptian/lib/morph.ts derives them from AED's tags. The feature Writing, the word's hieroglyphs where it
// stands, is read by the reading aid and needs no label.
import type { FormExplanation, MorphLabel } from "../../src/lang/types";
import { parseMorph } from "../../src/lib/morph";

const POS: Record<string, string> = {
  NOUN: "noun", PROPN: "proper noun", ADJ: "adjective", ADV: "adverb", PRON: "pronoun", NUM: "numeral", VERB: "verb",
  ADP: "preposition", PART: "particle",
};

const GENDER: Record<string, string> = { Masc: "masculine", Fem: "feminine" };
const NUMBER: Record<string, string> = { Sing: "singular", Plur: "plural", Dual: "dual" };
const PERSON: Record<string, string> = { "1": "1st person", "2": "2nd person", "3": "3rd person" };

const PRONOUN: Record<string, string> = {
  Suffix: "suffix pronoun", Dep: "dependent pronoun", Indep: "independent pronoun", Dem: "demonstrative pronoun",
  Int: "interrogative pronoun", Rel: "relative pronoun",
};

const FORM: Record<string, string> = {
  SDm: "suffix conjugation", SDmn: "suffix conjugation, .n form", SDmjn: "suffix conjugation, .jn form",
  Stat: "stative", Inf: "infinitive", Part: "participle", Rel: "relative form", Imp: "imperative",
};

const CLASS: Record<string, string> = {
  "2lit": "2-consonant verb", "3lit": "3-consonant verb", "4lit": "4-consonant verb", "5lit": "5-consonant verb",
  "3inf": "3rd-weak verb", "4inf": "4th-weak verb", "2gem": "doubling verb", irr: "irregular verb",
  caus2: "causative of a 2-consonant verb", caus3: "causative of a 3-consonant verb",
  caus3inf: "causative of a 3rd-weak verb", caus2gem: "causative of a doubling verb",
};

const PROPS: Record<string, Record<string, string>> = {
  EgyStem: { Gem: "doubled stem", Pref: "prefixed form" },
  EgyEnding: { t: "ending .t", tw: "ending .tw", w: "ending .w", wt: "ending .wt" },
  EgyType: {
    Title: "title", Epithet: "epithet", Encl: "follows the word it stresses", NonEncl: "opens its clause",
    NisbePrep: "made from a preposition", NisbeNoun: "made from a noun",
  },
  EgyName: { God: "god", King: "king", Person: "person", Place: "place", Inst: "institution", Thing: "monument or road" },
  NumType: { Card: "cardinal" },
  Polarity: { Neg: "negative" },
};

const label = (table: Record<string, string>, value: string | undefined, name: string): string => {
  if (value === undefined) return "";
  const said = table[value];
  if (said === undefined) throw new Error(`Unlabelled Egyptian ${name}: ${value}`);
  return said;
};

export function describeMorph(morph: string): MorphLabel {
  const { upos, feats } = parseMorph(morph);
  if (!(upos in POS)) throw new Error(`Unlabelled Egyptian word class: ${upos}`);
  const one = (name: string) => feats[name]?.[0];
  const pronoun = one("EgyPron");
  const state = one("EgyState");
  const agreement = [label(PERSON, one("Person"), "person"), label(GENDER, one("Gender"), "gender"), label(NUMBER, one("Number"), "number")];
  const form = [
    ...agreement,
    label(FORM, one("EgyForm"), "verb form"),
    one("Voice") === "Pass" ? "passive" : "",
    state === "Constr" ? "before its owner" : state === "Pron" ? "with a suffix" : "",
  ];
  const props = [
    label(CLASS, one("EgyClass"), "verb class"),
    ...Object.entries(PROPS).map(([name, values]) => label(values, one(name), name)),
  ];
  return {
    pos: pronoun ? label(PRONOUN, pronoun, "pronoun") : POS[upos]!,
    form: form.filter(Boolean).join(" "),
    props: props.filter(Boolean),
  };
}

const EXPLANATIONS: Record<string, FormExplanation> = {
  SDm: {
    construction: "The verb followed by its subject, a noun or a suffix pronoun: sḏm=f “he hears”.",
    use: "A present, a past or a wish (“he hears”, “he heard”, “may he hear”); word order and context decide.",
  },
  SDmn: {
    construction: "The verb, then .n, then the subject: sḏm.n=f.",
    use: "Usually a completed action, “he heard” or “he has heard”; after another clause, “when he had heard”.",
  },
  SDmjn: {
    construction: "The verb, then .jn, then the subject: sḏm.jn=f.",
    use: "The next step of a story: “then he heard”.",
  },
  Stat: {
    construction: "The verb with an ending that agrees with its subject (.kw, .tj, .w and others).",
    use: "A state, often the result of an action or movement: “I was standing”, “the ship is lost”.",
  },
  Inf: {
    construction: "The verb used as a noun; some verbs end in .t here.",
    use: "“To hear”, “hearing”. After ḥr or m it describes an action going on, after r a purpose.",
  },
  Part: {
    construction: "The verb used as an adjective, agreeing with the word it describes.",
    use: "“Who hears”, “one who is heard”.",
  },
  Rel: {
    construction: "An agreeing form with its own subject: sḏm.n=f “which he heard”.",
    use: "A relative clause whose subject is not the word described: “whom he saw”, “what she said”.",
  },
  Imp: {
    construction: "The bare verb, with no subject.",
    use: "A command or request: “hear!”",
  },
};

/** How a verb form is made and what it expresses. */
export function explainForm(morph: string): FormExplanation | null {
  const { upos, feats } = parseMorph(morph);
  const form = upos === "VERB" ? feats.EgyForm?.[0] : undefined;
  if (!form) return null;
  const wordType = feats.EgyClass?.[0];
  return { ...(wordType ? { wordType: CLASS[wordType]! } : {}), ...EXPLANATIONS[form]! };
}
