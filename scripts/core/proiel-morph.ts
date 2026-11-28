// PROIEL morphology → Universal Dependencies (src/lib/morph.ts), for the treebanks in PROIEL XML (scripts/core/proiel.ts).
// A PROIEL tag is a part of speech ("Nb") and ten morphology characters: person, number, tense, mood, voice, gender,
// case, degree, strength, inflection. What differs between languages (which verbs are auxiliaries, the possessives'
// possessors, the quantifiers) comes from the language's ProielRules, and a language whose pack writes some features
// otherwise restates them in its `finish`. The conversion throws on any tag or value it has no rule for, so a new text
// cannot slip through unlabelled.
//
// Underspecified values:
//  - A combined value becomes a multi-valued feature: case e (accusative or dative) is Case=Acc,Dat, c is Dat,Gen,
//    o (oblique: any case but the nominative) is Acc,Dat,Gen,Ins; gender p, o, r are Masc,Fem / Masc,Neut / Fem,Neut;
//    mood e, f, h are Ind,Sub / Ind,Imp / Sub,Imp; voice e is Mid,Pass.
//  - An uncertain value (x) and a value that says nothing (z "no case", q "any gender", t "weak or strong", t "finite",
//    PROIEL's "-" for a feature the word class lacks) leave the feature out.
//
// Features beyond UD's set, which the language packs label: Strength (strong or weak adjective declension; the long and
// short adjectives of Old Church Slavonic), Tense=Aor (aorist), Tense=Res (the resultative participle of Old Church
// Slavonic) and Tense=FutPerf (the future perfect of Latin), Person[psor] and Number[psor] (the possessor of a
// possessive), PartType=Inf (the infinitive marker).
import { formatMorph } from "../../src/lib/morph";

export interface ProielForm {
  /** PROIEL part-of-speech tag, e.g. "Nb". */
  pos: string;
  /** PROIEL's ten-character morphology string. */
  morphology: string;
  /** The treebank's own lemma; auxiliaries, possessives and quantifiers are known by it. */
  lemma: string;
  /** The word's dependency relation; a demonstrative or verb is an attribute or auxiliary by it. */
  relation: string;
}

export interface Quantifier {
  upos: "NUM" | "ADJ" | "ADV" | "DET";
  feats?: Record<string, string>;
}

/** What the conversion needs to know of a language, by the treebank's lemmas. */
export interface ProielRules {
  /** The language's name, for errors. */
  name: string;
  /** Is the verb an auxiliary (or copula) here? */
  aux: (lemma: string, relation: string) => boolean;
  /** Possessives (Ps) by lemma: the possessor's person and number. */
  possessors: Readonly<Record<string, readonly [person: string, number: string]>>;
  /** Adverbs that negate. */
  negative: Readonly<Record<string, true>>;
  /** Lemmas the treebank gives the wrong one of its two noun tags. */
  nounClass?: Readonly<Record<string, "NOUN" | "PROPN">>;
  /** Quantifiers (Py) by lemma, for a treebank that tags them. */
  quantifiers?: Readonly<Record<string, Quantifier>>;
  /** Voice letters the treebank uses; ISWOC's Old English marks none. */
  voices: string;
  /** Restates the converted features (`feats`, changed in place) as the language's pack writes them. */
  finish?: (upos: string, feats: Record<string, string[]>, form: ProielForm) => void;
}

const CASE: Record<string, string[]> = {
  n: ["Nom"], a: ["Acc"], g: ["Gen"], d: ["Dat"], i: ["Ins"], b: ["Abl"], l: ["Loc"], v: ["Voc"],
  e: ["Acc", "Dat"], c: ["Dat", "Gen"], o: ["Acc", "Dat", "Gen", "Ins"], x: [], z: [], "-": [],
};
const GENDER: Record<string, string[]> = {
  m: ["Masc"], f: ["Fem"], n: ["Neut"], p: ["Masc", "Fem"], o: ["Masc", "Neut"], r: ["Fem", "Neut"], q: [], x: [], "-": [],
};
const NUMBER: Record<string, string[]> = { s: ["Sing"], p: ["Plur"], d: ["Dual"], x: [], "-": [] };
const PERSON: Record<string, string[]> = { "1": ["1"], "2": ["2"], "3": ["3"], x: [], "-": [] };
const DEGREE: Record<string, string[]> = { p: ["Pos"], c: ["Cmp"], s: ["Sup"], x: [], z: [], "-": [] };
const STRENGTH: Record<string, string[]> = { s: ["Strong"], w: ["Weak"], t: [], "-": [] };
const TENSE: Record<string, string[]> = {
  p: ["Pres"], i: ["Imp"], a: ["Aor"], u: ["Past"], r: ["Perf"], s: ["Res"], f: ["Fut"], l: ["Pqp"], t: ["FutPerf"],
  "-": [],
};
const MOOD: Record<string, string[]> = {
  i: ["Ind"], s: ["Sub"], m: ["Imp"], o: ["Opt"], e: ["Ind", "Sub"], f: ["Ind", "Imp"], h: ["Sub", "Imp"], x: [], t: [],
};
/**
 * PROIEL mood → VerbForm: the infinitive, participle, gerund, gerundive and supine are named by their mood letter, every
 * other mood is finite.
 */
const MOOD_FORM: Record<string, string> = {
  i: "Fin", s: "Fin", m: "Fin", o: "Fin", e: "Fin", f: "Fin", h: "Fin", x: "Fin", t: "Fin", n: "Inf", p: "Part", u: "Sup",
  d: "Ger", g: "Gdv",
};
const VOICE: Record<string, string[]> = { a: ["Act"], m: ["Mid"], p: ["Pass"], e: ["Mid", "Pass"], x: [], "-": [] };
/** Every word has its inflection, which says nothing the part of speech does not. */
const INFLECTION: Record<string, true> = { n: true, i: true };

function lookup<T>(table: Record<string, T>, value: string, field: string, pos: string): T {
  const out = Object.hasOwn(table, value) ? table[value] : undefined;
  if (out === undefined) throw new Error(`Unknown PROIEL ${field} value "${value}" on a ${pos} word`);
  return out;
}

/** The UD morphology string ("NOUN Case=Nom|Gender=Masc|Number=Sing") of one PROIEL token. */
export function proielMorph(form: ProielForm, rules: ProielRules): string {
  const { pos, morphology, lemma, relation } = form;
  if (morphology.length !== 10) throw new Error(`PROIEL morphology "${morphology}" is not ten characters`);
  const [person, number, tense, mood, voice, gender, kase, degree, strength, inflection] = [...morphology] as [
    string, string, string, string, string, string, string, string, string, string,
  ];
  if (voice !== "-" && !rules.voices.includes(voice)) throw new Error(`Unexpected ${rules.name} voice "${voice}" on ${pos} ${lemma}`);
  if (!Object.hasOwn(INFLECTION, inflection)) throw new Error(`Unexpected PROIEL inflection "${inflection}" on ${pos} ${lemma}`);
  const feats: Record<string, string[]> = {};
  const set = (name: string, values: readonly string[]) => {
    if (values.length) feats[name] = [...values];
  };
  const agreement = () => {
    set("Gender", lookup(GENDER, gender, "gender", pos));
    set("Case", lookup(CASE, kase, "case", pos));
    set("Number", lookup(NUMBER, number, "number", pos));
  };
  const adjectival = () => {
    set("Degree", lookup(DEGREE, degree, "degree", pos));
    set("Strength", lookup(STRENGTH, strength, "strength", pos));
  };
  /** A pronoun that modifies a noun is a determiner. */
  const attributive = relation === "atr" || relation === "aux";
  let upos: string;
  switch (pos) {
    case "V-": {
      upos = rules.aux(lemma, relation) ? "AUX" : "VERB";
      const verbForm = lookup(MOOD_FORM, mood, "mood", pos);
      set("VerbForm", [verbForm]);
      set("Tense", lookup(TENSE, tense, "tense", pos));
      if (verbForm === "Fin") {
        set("Mood", lookup(MOOD, mood, "mood", pos));
        set("Person", lookup(PERSON, person, "person", pos));
        set("Number", lookup(NUMBER, number, "number", pos));
      } else if (verbForm === "Part" || verbForm === "Ger" || verbForm === "Gdv") {
        agreement();
        set("Strength", lookup(STRENGTH, strength, "strength", pos));
      }
      set("Voice", lookup(VOICE, voice, "voice", pos));
      break;
    }
    case "Nb": case "Ne":
      upos = rules.nounClass && Object.hasOwn(rules.nounClass, lemma) ? rules.nounClass[lemma]! : pos === "Nb" ? "NOUN" : "PROPN";
      agreement();
      break;
    case "A-":
      upos = "ADJ";
      agreement();
      adjectival();
      break;
    case "Pp": case "Pk":
      upos = "PRON";
      feats.PronType = ["Prs"];
      if (pos === "Pk") feats.Reflex = ["Yes"];
      set("Person", lookup(PERSON, person, "person", pos));
      agreement();
      break;
    case "Ps": {
      upos = "DET";
      const possessor = lookup(rules.possessors, lemma, "possessive", pos);
      feats.PronType = ["Prs"];
      feats.Poss = ["Yes"];
      feats["Person[psor]"] = [possessor[0]];
      feats["Number[psor]"] = [possessor[1]];
      agreement();
      break;
    }
    case "Pt":
      upos = "DET";
      feats.PronType = ["Prs"];
      feats.Poss = ["Yes"];
      feats.Reflex = ["Yes"];
      agreement();
      break;
    case "Pc":
      upos = "PRON";
      feats.PronType = ["Rcp"];
      agreement();
      break;
    case "Pr":
      upos = "PRON";
      feats.PronType = ["Rel"];
      agreement();
      break;
    case "Pd": case "Pi": case "Px":
      upos = attributive ? "DET" : "PRON";
      feats.PronType = [pos === "Pd" ? "Dem" : pos === "Pi" ? "Int" : "Ind"];
      agreement();
      break;
    case "Py": {
      const kind = lookup(rules.quantifiers ?? {}, lemma, "quantifier", pos);
      upos = kind.upos === "DET" && !attributive ? "PRON" : kind.upos;
      for (const [name, value] of Object.entries(kind.feats ?? {})) feats[name] = [value];
      if (kind.upos !== "ADV") agreement();
      if (kind.upos === "ADJ") adjectival();
      break;
    }
    case "Ma":
      upos = "NUM";
      feats.NumType = ["Card"];
      agreement();
      break;
    case "Mo":
      upos = "ADJ";
      feats.NumType = ["Ord"];
      agreement();
      adjectival();
      break;
    case "Df": case "Du": case "Dq":
      upos = "ADV";
      if (pos === "Du") feats.PronType = ["Int"];
      if (pos === "Dq") feats.PronType = ["Rel"];
      if (Object.hasOwn(rules.negative, lemma)) feats.Polarity = ["Neg"];
      set("Degree", lookup(DEGREE, degree, "degree", pos).filter((value) => value !== "Pos"));
      break;
    case "R-": upos = "ADP"; break;
    case "C-": upos = "CCONJ"; break;
    case "G-": upos = "SCONJ"; break;
    case "N-": upos = "PART"; feats.PartType = ["Inf"]; break;
    case "I-": upos = "INTJ"; break;
    case "F-": upos = "X"; feats.Foreign = ["Yes"]; break;
    default:
      throw new Error(`Unknown PROIEL part of speech "${pos}"`);
  }
  rules.finish?.(upos, feats, form);
  return formatMorph({ upos, feats });
}
