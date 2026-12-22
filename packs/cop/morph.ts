// English labels for Coptic morphology: UD's features as Coptic Scriptorium's treebank gives them, and in the feature
// Tag its own word class where UD's is too coarse to say what a word does (the auxiliaries and converters).
import { udDescriber } from "../../src/lang/ud";
import { formatMorph, parseMorph } from "../../src/lib/morph";
import type { MorphLabel } from "../../src/lang/types";

/** Coptic Scriptorium's word classes that UD folds together, by their tags. */
export const TAGS: Readonly<Record<string, string>> = {
  AAOR: "habitual (aorist) auxiliary", ACAUS: "causative infinitive", ACOND: "conditional auxiliary",
  ACONJ: "conjunctive auxiliary", AJUS: "jussive auxiliary (let …)", ALIM: "auxiliary “until”",
  ANEGAOR: "negative habitual auxiliary", ANEGJUS: "negative jussive auxiliary (let … not)",
  ANEGOPT: "negative optative auxiliary", ANEGPST: "negative past auxiliary (did not)", AOPT: "optative auxiliary",
  APREC: "auxiliary “after”", APST: "past auxiliary", ANY: "auxiliary “not yet”",
  ACOND_PPERS: "conditional auxiliary with its subject", ACONJ_PPERS: "conjunctive auxiliary with its subject",
  AOPT_PPERS: "optative auxiliary with its subject",
  CCIRC: "circumstantial converter (while, as)", CFOC: "focalizing converter", CPRET: "preterite converter (was, had)",
  CREL: "relative converter (who, which)",
  COP: "copula", EXIST: "existential (there is)", FUT: "future marker", IMOD: "inflected modifier",
  IMOD_PPERO: "inflected modifier with its pronoun", NEG: "negation", PDEM: "demonstrative pronoun",
  PINT: "interrogative", PPERI: "independent pronoun", PPERO: "suffix pronoun", PPERS: "subject pronoun",
  PPOS: "possessive article", PREP_PPERO: "preposition with its pronoun", PTC: "particle", VBD: "verboid",
  VIMP: "imperative", VSTAT: "stative verb",
};

const describe = udDescriber("Coptic", { Mood: { Pot: "potential", Jus: "jussive" } });
/** Features a label would only repeat or has no room for: every pronoun is "definite", loanwords name their language. */
const UNSAID = ["Tag", "ExtPos", "Gender[psor]", "Definite", "Foreign", "Mood", "VerbForm"];

export function describeMorph(morph: string): MorphLabel {
  const { upos, feats } = parseMorph(morph);
  const tag = feats.Tag?.[0];
  if (tag && !Object.hasOwn(TAGS, tag)) throw new Error(`Unlabelled Coptic tag: ${tag}`);
  const kept = { ...feats };
  // An article's definiteness is what tells the two articles apart.
  const article = kept.PronType?.includes("Art") && kept.Definite;
  for (const name of UNSAID) delete kept[name];
  if (article) kept.Definite = article;
  const label = describe(formatMorph({ upos: upos === "X" || upos in PART_OF_SPEECH ? upos : "X", feats: kept }));
  const mood = feats.Mood?.[0] === "Imp" ? "imperative" : "";
  return {
    pos: tag ? TAGS[tag]! : label.pos,
    form: [label.form, mood].filter(Boolean).join(" "),
    props: label.props,
  };
}

const PART_OF_SPEECH: Readonly<Record<string, true>> = {
  NOUN: true, PROPN: true, ADJ: true, ADV: true, PRON: true, DET: true, NUM: true, VERB: true, AUX: true, ADP: true,
  CCONJ: true, SCONJ: true, PART: true, INTJ: true,
};
