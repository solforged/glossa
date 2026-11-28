// English labels for Persian morphology: the Universal Dependencies UPOS and the FEATS of the Shahnameh's CoNLL-U
// (corpora/shahnameh/data/conllu, conventions in corpora/shahnameh/data/ANNOTATION.md). The inventory is closed: any
// other feature or value is a build error, so an annotation that starts writing a new one is noticed.
//
// Persian verbs inflect for person and number, and a finite verb is past (from the past stem: گفت) or present (from the
// present stem: گوید); in Ferdowsi's language the present stem without می also serves as the future and the
// subjunctive. Mood=Sub marks a present form in a subjunctive use (purpose, condition, wish), Mood=Opt the old optative
// (باد, مباد, کناد), Aspect=Imp the continuous forms with می or همی. The perfect participle (گفته) is VerbForm=Part,
// the infinitive (گفتن, and the short infinitive after خواستن) VerbForm=Inf.
import { parseMorph } from "../../src/lib/morph";
import type { MorphLabel } from "../../src/lang/types";

const VALUE: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  Number: { Sing: "singular", Plur: "plural" },
  Person: { "1": "1st person", "2": "2nd person", "3": "3rd person" },
  Tense: { Past: "past", Pres: "present" },
  Mood: { Ind: "indicative", Sub: "subjunctive", Imp: "imperative", Opt: "optative" },
  Aspect: { Imp: "continuous" },
  VerbForm: { Fin: "finite", Inf: "infinitive", Part: "participle" },
  Polarity: { Neg: "negative" },
  PronType: { Prs: "personal", Dem: "demonstrative", Int: "interrogative", Rel: "relative", Ind: "indefinite", Tot: "total", Neg: "negative" },
  Reflex: { Yes: "reflexive" },
  Definite: { Ind: "indefinite" },
  Degree: { Cmp: "comparative", Sup: "superlative" },
  NumType: { Card: "cardinal", Ord: "ordinal" },
};

const POS: Readonly<Record<string, string>> = {
  ADJ: "adjective", ADP: "preposition", ADV: "adverb", AUX: "auxiliary verb", CCONJ: "conjunction", DET: "determiner",
  INTJ: "interjection", NOUN: "noun", NUM: "number", PART: "particle", PRON: "pronoun", PROPN: "proper noun",
  PUNCT: "punctuation mark", SCONJ: "subordinating conjunction", SYM: "symbol", VERB: "verb", X: "other word",
};

export function describeMorph(morph: string): MorphLabel {
  const { upos, feats } = parseMorph(morph);
  if (!(upos in POS)) throw new Error(`Unlabelled Persian word class: ${upos}`);
  for (const [name, values] of Object.entries(feats)) {
    const labels = VALUE[name];
    if (!labels) throw new Error(`Unlabelled Persian feature: ${name}`);
    for (const value of values) if (!(value in labels)) throw new Error(`Unlabelled Persian feature value: ${name}=${value}`);
  }
  const v = (name: string): string => {
    const labels = [...new Set((feats[name] ?? []).map((value) => VALUE[name]![value]!))];
    return labels.length > 1 ? `${labels.slice(0, -1).join(", ")} or ${labels.at(-1)}` : (labels[0] ?? "");
  };

  let pos = POS[upos]!;
  if (feats.PronType) pos = `${v("PronType")} ${upos === "DET" ? "determiner" : upos === "ADV" ? "adverb" : "pronoun"}`;
  if (feats.Reflex) pos = `reflexive ${upos === "DET" ? "determiner" : "pronoun"}`;
  if (feats.NumType) pos = `${v("NumType")} number`;
  // A negative verb (نگفت, مکن) is a "negative verb", as a negative particle is a "negative particle".
  if (feats.Polarity) pos = `${v("Polarity")} ${pos}`;

  const verbal = upos === "VERB" || upos === "AUX";
  let form: string[];
  if (verbal) {
    const nonFinite = feats.VerbForm?.join() === "Inf" ? "infinitive" : feats.VerbForm?.join() === "Part" ? `${v("Tense")} participle` : "";
    const mood = feats.Mood?.join() === "Imp" ? "imperative" : feats.Mood?.join() === "Opt" ? "optative" : "";
    const tense = nonFinite ? nonFinite : mood || [v("Tense"), v("Aspect"), v("Mood")].filter(Boolean).join(" ");
    form = nonFinite ? [tense] : [v("Person"), v("Number"), tense];
  } else {
    form = [v("Person"), v("Number"), v("Degree"), v("Definite")];
  }
  return { pos, form: form.filter(Boolean).join(" "), props: [] };
}
