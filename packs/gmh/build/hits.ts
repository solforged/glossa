// HiTS tags, the tagset of the Referenzkorpus Mittelhochdeutsch (ReM), as Universal Dependencies morphology
// (src/lib/morph.ts). A tag is a word class and its inflection, "VVFIN|Ind.Pres.Sg.3"; a written form that joins two
// words joins their tags with "+" (zallen: "APPR+DIA|Fem.Dat.Pl.st"; erz: "PPER|Masc.Nom.Sg.3+PPER|Neut.Akk.Sg.3")
// or, for a few classes, "-" (dune: "PPER-PTKNEG|Nom.Sg.2").
//
// The Nibelungenlied edition's tags were chosen by a model from a tagger's candidates, or written by it, and its
// notation is loose: the fields of an inflection vary in number and order (PI|Nom.Sg, PI|*.Nom.Sg.st), "(Ind)" is a
// mood the model was unsure of, and stray marks stand in empty fields. So the inflection is read by its values, not
// by position, and a value this file does not know stops the build.
import { formatMorph } from "../../../src/lib/morph";

type Feats = Record<string, string[]>;

/** Word class → UPOS and the features the class itself gives. Verbs are read by VERB. */
const CLASS: Readonly<Record<string, readonly [string, Feats?]>> = {
  NA: ["NOUN"], NE: ["PROPN"], ADJA: ["ADJ"], ADJD: ["ADJ"], ADJN: ["ADJ"], ADJS: ["ADJ"],
  AVD: ["ADV"], AVW: ["ADV", { PronType: ["Int"] }], AVG: ["ADV", { PronType: ["Rel"] }],
  PAVD: ["ADV", { PronType: ["Dem"] }], PAVAP: ["ADV", { PronType: ["Dem"] }], PAVW: ["ADV", { PronType: ["Int"] }],
  PAVG: ["ADV", { PronType: ["Rel"] }], PAVREL: ["ADV", { PronType: ["Rel"] }],
  APPR: ["ADP"], APPO: ["ADP"], APPRART: ["ADP", { PronType: ["Art"] }],
  DDART: ["DET", { PronType: ["Art"], Definite: ["Def"] }], DIART: ["DET", { PronType: ["Art"], Definite: ["Ind"] }],
  DDA: ["DET", { PronType: ["Dem"] }], DDN: ["DET", { PronType: ["Dem"] }], DDD: ["DET", { PronType: ["Dem"] }],
  DDS: ["PRON", { PronType: ["Dem"] }],
  DIA: ["DET", { PronType: ["Ind"] }], DID: ["DET", { PronType: ["Ind"] }], DIN: ["DET", { PronType: ["Ind"] }],
  DIS: ["PRON", { PronType: ["Ind"] }], PI: ["PRON", { PronType: ["Ind"] }],
  DPOSA: ["DET", { PronType: ["Prs"], Poss: ["Yes"] }], DPOSS: ["DET", { PronType: ["Prs"], Poss: ["Yes"] }],
  DPOSN: ["DET", { PronType: ["Prs"], Poss: ["Yes"] }], DPOSD: ["DET", { PronType: ["Prs"], Poss: ["Yes"] }],
  DRELS: ["PRON", { PronType: ["Rel"] }], DWA: ["DET", { PronType: ["Int"] }], PW: ["PRON", { PronType: ["Int"] }],
  // swer, swaz "whoever, whatever": HiTS's generalizing pronouns, relatives in UD.
  PG: ["PRON", { PronType: ["Rel"] }], DGA: ["DET", { PronType: ["Rel"] }],
  PPER: ["PRON", { PronType: ["Prs"] }], PRF: ["PRON", { PronType: ["Prs"], Reflex: ["Yes"] }],
  CARDA: ["NUM", { NumType: ["Card"] }], CARDS: ["NUM", { NumType: ["Card"] }], CARDN: ["NUM", { NumType: ["Card"] }],
  CARDD: ["NUM", { NumType: ["Card"] }],
  // KO*: a conjunction HiTS leaves unclassed.
  KON: ["CCONJ"], "KO*": ["CCONJ"], KOUS: ["SCONJ"], KOKOM: ["SCONJ"],
  PTKNEG: ["PART", { Polarity: ["Neg"] }], PTKVZ: ["PART", { PartType: ["Vbp"] }], PTKA: ["ADV"], PTKANT: ["INTJ"],
  PTKZU: ["PART", { PartType: ["Inf"] }], PTKINF: ["PART", { PartType: ["Inf"] }], PTK: ["PART"], ITJ: ["INTJ"],
};

/** Full verbs, auxiliaries (wesen, haben, werden) and modals; finite, infinitive, imperative, past or present participle. */
const VERB = /^V([VAM])(FIN|INF|IMP|PP|PS)$/u;
const VERB_FORM: Readonly<Record<string, Feats>> = {
  FIN: { VerbForm: ["Fin"] }, INF: { VerbForm: ["Inf"] }, IMP: { VerbForm: ["Fin"], Mood: ["Imp"] },
  PP: { VerbForm: ["Part"], Tense: ["Past"] }, PS: { VerbForm: ["Part"], Tense: ["Pres"] },
};

/** Inflection values → [feature, UD value]. S and P only occur together, as "S,P": singular or plural. */
const VALUE: Readonly<Record<string, readonly [string, string]>> = {
  Nom: ["Case", "Nom"], Gen: ["Case", "Gen"], Dat: ["Case", "Dat"], Akk: ["Case", "Acc"], Instr: ["Case", "Ins"],
  Sg: ["Number", "Sing"], Pl: ["Number", "Plur"], S: ["Number", "Sing"], P: ["Number", "Plur"],
  Masc: ["Gender", "Masc"], Fem: ["Gender", "Fem"], Neut: ["Gender", "Neut"],
  1: ["Person", "1"], 2: ["Person", "2"], 3: ["Person", "3"],
  Pos: ["Degree", "Pos"], Comp: ["Degree", "Cmp"], Sup: ["Degree", "Sup"],
  st: ["Strength", "Strong"], wk: ["Strength", "Weak"],
  Ind: ["Mood", "Ind"], Subj: ["Mood", "Sub"], Imp: ["Mood", "Imp"],
  Pres: ["Tense", "Pres"], Past: ["Tense", "Past"],
};

/** Values that say nothing: unspecified (*), uninflected (0), empty fields and the stray marks in them. */
const BLANK: ReadonlySet<string> = new Set(["", "*", "0", "_", "-", "%", "~", "=", "+"]);

/**
 * Values of a class that UD has no feature for: the case a preposition governs (APPR|c.D), an interjection's GS, and
 * the m and n the model wrote after a few indefinite pronouns' inflection (iemannes, niht).
 */
const IGNORED: Readonly<Record<string, ReadonlySet<string>>> = {
  APPR: new Set(["c", "D", "A"]), ITJ: new Set(["GS"]), PI: new Set(["m", "n"]),
};

/** Classes that never inflect; a joined form's one inflection belongs to its other part (zallen: APPR+DIA). */
const UNINFLECTED: ReadonlySet<string> = new Set([
  "APPR", "APPO", "AVD", "AVW", "AVG", "PAVD", "PAVAP", "PAVW", "PAVG", "PAVREL", "KON", "KO*", "KOUS", "KOKOM",
  "PTKNEG", "PTKVZ", "PTKA", "PTKANT", "PTKZU", "PTKINF", "PTK", "ITJ",
]);

/**
 * The person and number of a possessive's possessor, by its lemma. MHDBDB lemmatizes a possessive under its personal
 * pronoun: mîn under ich, sîn under er, iuwer under ir "you", ir "her, their" under sie, and zir (ze ir, "to her") as
 * itself. A possessive whose lemma is not here stops the build.
 */
const POSSESSORS: Readonly<Record<string, readonly string[]>> = {
  ich: ["1", "Sing"], "dû": ["2", "Sing"], er: ["3", "Sing"], wir: ["1", "Plur"], ir: ["2", "Plur"], sie: ["3"],
  zir: ["3"],
};

function classOf(name: string): readonly [string, Feats?] {
  const verb = VERB.exec(name);
  if (verb) {
    const [, kind, form] = verb;
    const feats = { ...VERB_FORM[form!]!, ...kind === "M" ? { VerbType: ["Mod"] } : {} };
    return [kind === "V" ? "VERB" : "AUX", feats];
  }
  const known = CLASS[name];
  if (!known) throw new Error(`Unknown HiTS word class ${name}`);
  return known;
}

/** An inflection's features, or undefined when it gives a feature two values (NA|Akk..Gen.Pl). */
function inflection(name: string, infl: string): Feats | undefined {
  const feats: Feats = {};
  for (const field of infl.split(".")) {
    const value = field.replace(/^\((.+)\)$/u, "$1");
    if (BLANK.has(value) || IGNORED[name]?.has(value)) continue;
    const values = value.split(",").map((v) => {
      const known = VALUE[v];
      if (!known) throw new Error(`Unknown HiTS value ${v} in ${name}|${infl}`);
      return known;
    });
    const feature = values[0]![0];
    if (values.some(([f]) => f !== feature)) throw new Error(`Mixed HiTS values ${value} in ${name}|${infl}`);
    const ud = values.map(([, v]) => v);
    const before = feats[feature];
    if (before && before.join() !== ud.join()) return undefined;
    feats[feature] = ud;
  }
  return feats;
}

/** A tag's parts, each a class and its inflection; undefined when the tag has no word class ("*.Nom.Pl.3"). */
function parts(tag: string): [string, string][] | undefined {
  const bar = tag.indexOf("|");
  const head = bar < 0 ? tag : tag.slice(0, bar);
  const infl = bar < 0 ? "" : tag.slice(bar + 1);
  if (!/^[A-Z][A-Z*]*(?:[+-][A-Z][A-Z*]*)*$/u.test(head)) return undefined;
  // Each part tagged in full: "PPER|Masc.Nom.Sg.3+PPER|Neut.Akk.Sg.3".
  if (infl.includes("|")) {
    const split = tag.split("+").map((part) => part.split("|"));
    return split.every((p) => p.length === 2 && p[0]) ? split.map(([name, i]) => [name!, i!]) : undefined;
  }
  const names = head.split(/[+-](?=[A-Z])/u);
  // A "+" between dots is a stray mark in a field (Pl..%.~.+.~.wk), not a joint.
  const infls = infl.split(/(?<!\.)\+(?!\.)/u);
  if (infls.length === names.length) return names.map((name, i) => [name, infls[i]!]);
  if (infls.length !== 1) return undefined;
  const owner = Math.max(0, names.findIndex((name) => !UNINFLECTED.has(name)));
  return names.map((name, i) => [name, i === owner ? infl : ""]);
}

/**
 * UD morphology for a HiTS tag and the token's lemma, or undefined when the tag is malformed: no word class, a part
 * without its inflection, a feature given twice. A joined form takes its word class from its first part and its
 * inflection from the first part that has one, and is negative when a part is the negative particle (sine = si ne).
 * Without a lemma, a possessive is given without its possessor (for choosing the lemma of an unlemmatized word).
 */
export function hitsMorph(tag: string, lemma?: string): string | undefined {
  const tagged = parts(tag);
  if (!tagged) return undefined;
  const [first] = tagged;
  const [upos, own = {}] = classOf(first![0]);
  const feats: Feats = { ...own };
  let inflected = false;
  for (const [name, infl] of tagged) {
    const part = inflection(name, infl);
    if (!part) return undefined;
    if (!inflected && Object.keys(part).length) {
      Object.assign(feats, part);
      inflected = true;
    }
    if (name === "PTKNEG") feats.Polarity = ["Neg"];
  }
  if (first![0].startsWith("DPOS") && lemma !== undefined) {
    const possessor = POSSESSORS[lemma];
    if (!possessor) throw new Error(`Possessive ${lemma} (${tag}) has no possessor in POSSESSORS`);
    feats["Person[psor]"] = [possessor[0]!];
    if (possessor[1]) feats["Number[psor]"] = [possessor[1]];
  }
  return formatMorph({ upos, feats });
}
