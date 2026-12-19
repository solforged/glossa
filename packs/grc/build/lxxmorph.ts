// OpenScriptorium's lxx-morph analyses of Rahlfs's Septuagint (corpora/grc/greek-bible/septuagint): a part of speech ("noun",
// "participle", "proper noun") and a parsing of space-separated values, a value set of one category joined with
// slashes where the analysis leaves the form open ("masc/neut gen sg", "aor ind act 3rd sg", "neut nom/voc/acc pl").
// Converted to Universal Dependencies (src/lib/morph.ts) in the conventions of the AGDT conversion (agdt.ts): the
// aorist is Tense=Past with no aspect, the imperfect Aspect=Imp, the perfect Aspect=Perf with Tense=Past, εἰμί the
// auxiliary, a value set an ambiguous feature ("Gender=Masc,Neut"). The possessives (ἐμός, σός, ἡμέτερος, ὑμέτερος),
// which lxx-morph counts among the pronouns, are adjectives, as in AGDT; a pronoun's type comes from its lemma, and
// the anaphoric αὐτός, which lxx-morph gives no gender, has none. The conversion throws on any part of speech, value
// or pronoun it has no rule for.
import { formatMorph } from "../../../src/lib/morph";

/** A parsing value → its UD feature and value. */
const VALUES: Readonly<Record<string, readonly [feature: string, value: string]>> = {
  masc: ["Gender", "Masc"], fem: ["Gender", "Fem"], neut: ["Gender", "Neut"],
  nom: ["Case", "Nom"], gen: ["Case", "Gen"], dat: ["Case", "Dat"], acc: ["Case", "Acc"], voc: ["Case", "Voc"],
  sg: ["Number", "Sing"], pl: ["Number", "Plur"],
  "1st": ["Person", "1"], "2nd": ["Person", "2"], "3rd": ["Person", "3"],
  ind: ["Mood", "Ind"], subj: ["Mood", "Sub"], opt: ["Mood", "Opt"], imperat: ["Mood", "Imp"],
  inf: ["VerbForm", "Inf"], ptc: ["VerbForm", "Part"],
  act: ["Voice", "Act"], mid: ["Voice", "Mid"], pass: ["Voice", "Pass"],
  comp: ["Degree", "Cmp"], superl: ["Degree", "Sup"],
};
/** A tense → [Tense, Aspect] ("" for none). */
const TENSES: Readonly<Record<string, readonly [string, string]>> = {
  pres: ["Pres", ""], imperf: ["Past", "Imp"], fut: ["Fut", ""], aor: ["Past", ""], perf: ["Past", "Perf"],
  plup: ["Pqp", ""], futperf: ["Fut", "Perf"],
};
const POSSESSIVES: ReadonlySet<string> = new Set(["ἐμός", "σός", "ἡμέτερος", "ὑμέτερος"]);
const PRONOUN_TYPE: Readonly<Record<string, string>> = {
  "ἐγώ": "Prs", "σύ": "Prs", "ἡμεῖς": "Prs", "ὑμεῖς": "Prs", "αὐτός": "Prs", "ἑαυτοῦ": "Prs", "σεαυτοῦ": "Prs",
  "ἐμαυτοῦ": "Prs",
  "οὗτος": "Dem", "ἐκεῖνος": "Dem", "ὅδε": "Dem", "τοιοῦτος": "Dem", "τοσοῦτος": "Dem", "τηλικοῦτος": "Dem",
  "τοιόσδε": "Dem",
  "ὅς": "Rel", "ὅστις": "Rel", "ὅσος": "Rel", "οἷος": "Rel", "ὅσπερ": "Rel", "ὁποῖος": "Rel",
  "τίς": "Int", "πηλίκος": "Int",
  "τις": "Ind", "οὐδείς": "Ind", "οὐθείς": "Ind", "μηδείς": "Ind", "μηθείς": "Ind", "ἄλλος": "Ind", "ἕκαστος": "Ind",
  "ἕτερος": "Ind", "ὁστισοῦν": "Ind", "μηθέτερος": "Ind",
  "ἀλλήλων": "Rcp",
};
/** Conjunctions that subordinate; the others coordinate. */
const SUBORDINATORS: ReadonlySet<string> = new Set([
  "ὅτι", "ὡς", "ἐάν", "εἰ", "ἵνα", "ἕως", "διότι", "καθώς", "ὅπως", "ὅταν", "ὥστε", "ὅτε", "καθάπερ", "καθότι", "ἐπεί",
  "ἐπειδή", "εἴπερ", "ἐάνπερ", "ἐπάν", "πρίν",
]);
const NEGATIVES: ReadonlySet<string> = new Set(["οὐ", "μή", "οὐδέ", "μηδέ", "οὔτε", "μήτε", "οὐχί", "μήτι"]);
/** Parts of speech that take no parsing → UPOS. */
const UNINFLECTED: Readonly<Record<string, string>> = {
  preposition: "ADP", adverb: "ADV", particle: "PART", interjection: "INTJ",
};

/** The UD analysis of a word lxx-morph tags `pos` and parses `parsing` ("" for none), with lemma `lemma`. */
export function lxxMorph(pos: string, parsing: string, lemma: string): string {
  const fail = (what: string): never => {
    throw new Error(`lxx-morph ${pos} "${parsing}" (${lemma}): ${what}`);
  };
  const feats: Record<string, string[]> = {};
  for (const group of parsing.split(" ").filter(Boolean)) {
    const values = group.split("/");
    if (values.every((value) => Object.hasOwn(TENSES, value))) {
      const tenses = values.map((value) => TENSES[value]!);
      feats.Tense = tenses.map(([tense]) => tense);
      const aspects = tenses.map(([, aspect]) => aspect).filter(Boolean);
      if (aspects.length) feats.Aspect = aspects;
      continue;
    }
    const pairs = values.map((value) => VALUES[value] ?? fail(`value "${value}"`));
    const [feature] = pairs[0]!;
    if (pairs.some(([other]) => other !== feature)) fail(`values of two features in "${group}"`);
    if (feats[feature]) fail(`${feature} twice`);
    feats[feature] = pairs.map(([, value]) => value);
  }
  const verbal = "Tense" in feats || "Mood" in feats || "VerbForm" in feats || "Voice" in feats;
  const nominalOnly = () => {
    if (verbal) fail("a tense, mood or voice");
  };

  let upos: string;
  if (pos === "verb" || pos === "participle") {
    upos = lemma === "εἰμί" ? "AUX" : "VERB";
    if (pos === "participle") {
      if (feats.VerbForm && feats.VerbForm.join() !== "Part") fail("a participle's mood");
      feats.VerbForm = ["Part"];
    } else if (!feats.VerbForm) {
      if (!feats.Mood) fail("no mood");
      feats.VerbForm = ["Fin"];
    }
  } else if (pos === "noun" || pos === "proper noun") {
    nominalOnly();
    upos = pos === "proper noun" || /^\p{Lu}/u.test(lemma) ? "PROPN" : "NOUN";
  } else if (pos === "adjective" || pos === "numeral") {
    nominalOnly();
    upos = pos === "adjective" ? "ADJ" : "NUM";
  } else if (pos === "article") {
    nominalOnly();
    upos = "DET";
    feats.PronType = ["Art"];
  } else if (pos === "pronoun") {
    nominalOnly();
    if (POSSESSIVES.has(lemma)) {
      upos = "ADJ";
    } else {
      upos = "PRON";
      feats.PronType = [PRONOUN_TYPE[lemma] ?? fail("no pronoun type for the lemma")];
    }
  } else if (pos === "conjunction") {
    if (parsing) fail("a parsing");
    upos = SUBORDINATORS.has(lemma) ? "SCONJ" : "CCONJ";
  } else if (Object.hasOwn(UNINFLECTED, pos)) {
    if (parsing) fail("a parsing");
    upos = UNINFLECTED[pos]!;
  } else {
    return fail("part of speech");
  }
  if (NEGATIVES.has(lemma) && ["ADV", "PART", "CCONJ"].includes(upos)) feats.Polarity = ["Neg"];
  return formatMorph({ upos, feats });
}

/**
 * Headwords the dictionaries may list a lemma of lxx-morph under when they lack the lemma itself (lookup.ts `related`),
 * most likely first: lxx-morph spells γιγνώσκω, γίγνομαι and the stem of λῆψις as the Koine does (ἐπιγινώσκω,
 * σύλλημψις), names a deponent by its middle (πορεύομαι, under πορεύω) and a verb the dictionaries give as a deponent
 * by its active (βδελύσσω, under βδελύσσομαι), an adverb by itself (ὀρθῶς, ἀφρόνως, βαρέως, κύκλῳ under ὀρθός, ἄφρων,
 * βαρύς, κύκλος), a substantive by its neuter, feminine or plural (σωτήριον, δούλη, ἀμφότεροι), a comparative by
 * itself (πρεσβύτερος, under πρέσβυς), and an Attic form by itself (ἵλεως, under ἵλαος).
 */
export function lxxHeadwords(lemma: string): string[] {
  const out: string[] = [];
  const attic = lemma.replace(/γ([ιί])ν(?=[ωώ]σκ|ομαι)/u, "γ$1γν").replace(/λ([ηή])μ(?=ψ|πτ)/u, "λ$1");
  if (attic !== lemma) out.push(attic);
  for (const [ending, ...headwords] of ENDINGS) {
    if (lemma.endsWith(ending)) out.push(...headwords.map((headword) => lemma.slice(0, -ending.length) + headword));
  }
  return out;
}

/** An ending of a lemma, and the endings of the headwords it may stand under. */
const ENDINGS: readonly (readonly [ending: string, ...headwords: string[]])[] = [
  ["ομαι", "ω"], ["ω", "ομαι"],
  ["ῶς", "ός", "ής"], ["όνως", "ων"], ["έως", "ύς"], ["εως", "αος"], ["ως", "ος", "ης"], ["ῳ", "ος"],
  ["όν", "ός"], ["ον", "ος"], ["ιον", "ια"], ["ύ", "ύς"], ["άν", "ά"], ["οι", "ος"], ["ή", "ός"], ["η", "ος"],
  ["ύτερος", "υς"], ["ότερος", "ός"],
  ["χί", ""],
];
