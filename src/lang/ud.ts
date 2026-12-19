// English labels for Universal Dependencies morphology, for the language packs whose builds convert their sources to
// it: Gothic and Old Church Slavonic from PROIEL's tags (scripts/core/proiel-morph.ts), Middle High German from HiTS
// tags (packs/gmh/build/hits.ts). A pack passes the labels that differ for its language: Old Church Slavonic's long
// and short adjectives are the tags' weak and strong, its subjunctive is the conditional. A feature with several
// values (Case=Acc,Dat) is one the source leaves undecided.
import { parseMorph } from "../lib/morph";
import type { MorphLabel } from "./types";

type Labels = Record<string, Record<string, string>>;

const VALUE: Labels = {
  Case: {
    Nom: "nominative", Gen: "genitive", Dat: "dative", Acc: "accusative", Ins: "instrumental", Abl: "ablative",
    Voc: "vocative", Loc: "locative", Par: "partitive",
  },
  Gender: { Masc: "masculine", Fem: "feminine", Neut: "neuter" },
  Number: { Sing: "singular", Plur: "plural", Dual: "dual" },
  Person: { "1": "1st person", "2": "2nd person", "3": "3rd person" },
  Animacy: { Anim: "animate", Inan: "inanimate" },
  Aspect: { Imp: "imperfective", Perf: "perfective" },
  Degree: { Pos: "", Cmp: "comparative", Sup: "superlative" },
  Strength: { Strong: "strong", Weak: "weak" },
  Variant: { Short: "short" },
  Mood: { Ind: "indicative", Sub: "subjunctive", Imp: "imperative", Opt: "optative", Cnd: "conditional" },
  VerbForm: { Fin: "", Inf: "infinitive", Part: "participle", Sup: "supine", Conv: "adverbial participle" },
  Tense: {
    Pres: "present", Past: "past", Imp: "imperfect", Aor: "aorist", Perf: "perfect", Res: "resultative", Fut: "future",
  },
  // Every finite verb is active unless marked otherwise; saying so would only add a word.
  Voice: { Act: "", Mid: "middle", Pass: "passive" },
  NumType: { Card: "cardinal", Ord: "ordinal", Sets: "collective", Frac: "fractional" },
  NumForm: { Digit: "written in digits", Roman: "Roman numeral", Word: "" },
  PronType: {
    Prs: "personal", Dem: "demonstrative", Int: "interrogative", Ind: "indefinite", Tot: "universal", Neg: "negative",
    Rel: "relative", Rcp: "reciprocal", Art: "article", Emp: "intensive", Exc: "exclamative",
  },
  // Shown in an article's word class: "definite article".
  Definite: { Def: "definite", Ind: "indefinite" },
  Poss: { Yes: "possessive" },
  Reflex: { Yes: "reflexive" },
  Polite: { Form: "formal", Infm: "informal" },
  Polarity: { Neg: "negative" },
  PartType: { Inf: "infinitive marker", Vbp: "separable verb particle" },
  VerbType: { Mod: "modal" },
  InflClass: { Ind: "indeclinable" },
  Abbr: { Yes: "abbreviation" },
  Foreign: { Yes: "foreign word" },
  NameType: { Giv: "given name", Sur: "surname", Geo: "place name", Pat: "patronymic", Pro: "title of a work", Oth: "" },
  "Person[psor]": { "1": "1st person", "2": "2nd person", "3": "3rd person" },
  "Number[psor]": { Sing: "singular", Plur: "plural", Dual: "dual" },
};

const POS: Record<string, string> = {
  NOUN: "noun", PROPN: "proper noun", ADJ: "adjective", ADV: "adverb", PRON: "pronoun", DET: "determiner",
  NUM: "numeral", VERB: "verb", AUX: "auxiliary verb", ADP: "preposition", CCONJ: "coordinating conjunction",
  SCONJ: "subordinating conjunction", PART: "particle", INTJ: "interjection", SYM: "symbol", X: "foreign word",
};

/** describeMorph for a language, with its own labels for some values (`{ Strength: { Weak: "long" } }`). */
export function udDescriber(language: string, own: Labels = {}): (morph: string) => MorphLabel {
  const labels: Labels = Object.fromEntries(Object.entries(VALUE).map(([name, values]) => [name, { ...values, ...own[name] }]));
  return (morph) => {
    const { upos, feats } = parseMorph(morph);
    if (!(upos in POS)) throw new Error(`Unlabelled ${language} word class: ${upos}`);
    for (const [name, values] of Object.entries(feats)) {
      const known = labels[name];
      if (!known) throw new Error(`Unlabelled ${language} feature: ${name}`);
      for (const value of values) if (!(value in known)) throw new Error(`Unlabelled ${language} feature value: ${name}=${value}`);
    }
    /** A feature's labels in plain English: "accusative or dative" for an undecided case. */
    const v = (name: string) => {
      const said = [...new Set((feats[name] ?? []).map((value) => labels[name]![value]!))].filter(Boolean);
      return said.length > 1 ? `${said.slice(0, -1).join(", ")} or ${said.at(-1)}` : (said[0] ?? "");
    };
    const verb = upos === "VERB" || upos === "AUX";
    const verbForm = feats.VerbForm?.[0];
    let form: string[];
    if (verb && verbForm === "Fin") form = [v("Person"), v("Gender"), v("Number"), v("Tense"), v("Mood"), v("Voice")];
    else if (verb && verbForm === "Part") {
      form = [`${[v("Tense"), v("Voice"), "participle"].filter(Boolean).join(" ")}${feats.Case || feats.Gender || feats.Number || feats.Variant ? "," : ""}`,
        v("Variant"), v("Strength"), v("Gender"), v("Case"), v("Number")];
    } else if (verb && verbForm === "Conv") form = [v("Tense"), v("Voice"), v("VerbForm")];
    else if (verb) form = [feats.Tense?.join() === "Pres" ? "" : v("Tense"), v("Voice"), v("VerbForm")];
    else form = [v("Degree"), v("Variant"), v("Strength"), v("Gender"), v("Case"), v("Number")];
    if (!verb && feats.Person && !feats["Person[psor]"]) form.unshift(v("Person"));

    // An article is a determiner (der, ein) or a preposition joined with one (zem = ze dem).
    const article = feats.PronType?.includes("Art");
    const kind = feats.Poss ? [v("Reflex"), "possessive"] : feats.Reflex ? ["reflexive"] : [v("PronType")];
    const pos = article && upos === "DET" ? [v("Definite"), "article"].filter(Boolean).join(" ")
      : article && upos === "ADP" ? "preposition with article"
      : upos === "PRON" || upos === "DET" ? [...kind, POS[upos]!].filter(Boolean).join(" ") : POS[upos]!;
    const possessor = feats["Person[psor]"] ? `${v("Person[psor]")} ${v("Number[psor]")} possessor`.replace(/\s+/gu, " ") : "";
    const props = [
      v("Aspect"), v("Animacy"),
      upos === "PRON" || upos === "DET" || article ? "" : v("PronType"),
      v("Polite"), v("NumType"), v("NumForm"), v("NameType"), v("Polarity"), v("PartType"), v("VerbType"), v("InflClass"), v("Abbr"),
      upos === "X" ? "" : v("Foreign"),
      possessor,
    ];
    return { pos, form: form.filter(Boolean).join(" "), props: props.filter(Boolean) };
  };
}
