// Ancient Greek inflection tables: table kinds and the cells an AGDT analysis (packs/grc/build/agdt.ts) occupies. The
// build (build/paradigms.ts) fills the same cells from Wiktionary; tables.ts draws them.
//
// Cell keys are `${mode}|${code}`; the Epic table's cells are the same keys prefixed "epic:" ("epic:|gs"), the Attic
// table's are bare.
//   noun  mode "", code `${case}${number}`: case n g d a v, number s d p (dual): "|gs". Personal pronouns (ἐγώ, σύ, ἕ)
//         use it.
//   adj   mode pos cmp sup (degree), code `${case}${number}${gender}` with gender m f n: "pos|dpm". Adjectives,
//         determiners, the article, declined numerals and gendered pronouns use it.
//   verb  mode act, mp (middle-passive, one form for both), mid or pass; code `${tense}_${mood}_${person}${number}`
//         with tense pres impf fut aor perf plup futp, mood ind sub opt imp, number sg du pl ("act|aor_ind_3sg");
//         `${tense}_inf`; `${tense}_part_${gender}` for a participle's nominative singular. A participle's declension,
//         from its own entry, is in mode `p_${voice}_${tense}` with the adj code ("p_act_aor|asm").

import { parseMorph } from "../../src/lib/morph";
import type { Paradigm } from "../../src/lib/paradigm";
import { fold, unaccent } from "./spelling";

export type ParadigmKind = "noun" | "adj" | "verb";

export interface GreekParadigm extends Paradigm {
  kind: ParadigmKind;
  /** "wiktionary": table from Wiktionary; "edition": only forms AGDT attests. */
  source: "wiktionary" | "edition";
}

export const EPIC = "epic:";
export const CASES = [["n", "nominative"], ["g", "genitive"], ["d", "dative"], ["a", "accusative"], ["v", "vocative"]] as const;
export const GENDERS = [["m", "masculine"], ["f", "feminine"], ["n", "neuter"]] as const;
export const TENSES = [
  ["pres", "present"], ["impf", "imperfect"], ["fut", "future"], ["aor", "aorist"], ["perf", "perfect"],
  ["plup", "pluperfect"], ["futp", "future perfect"],
] as const;
/** Pronouns that decline without gender. */
const PERSONAL = new Set(["ἐγώ", "σύ", "ἕ", "οὗ", "ἡμεῖς", "ὑμεῖς", "σφεῖς", "νώ", "σφώ"].map(fold));

const CASE: Record<string, string> = { Nom: "n", Gen: "g", Dat: "d", Acc: "a", Voc: "v" };
const NUMBER: Record<string, string> = { Sing: "s", Dual: "d", Plur: "p" };
const GENDER: Record<string, string> = { Masc: "m", Fem: "f", Neut: "n" };
const DEGREE: Record<string, string> = { Cmp: "cmp", Sup: "sup" };
/** The table voices a form of each AGDT voice can stand in: Wiktionary merges the middle and passive where they agree. */
const VOICES: Record<string, string[]> = { Act: ["act"], Mid: ["mid", "mp"], Pass: ["pass", "mp"] };

/** Elision marks, which texts write as U+02BC, U+2019, U+1FBD, U+1FBF or '. */
const ELISION = /[\u02bc\u2019\u1fbd\u1fbf']/u;
const loose = (form: string): string => unaccent(fold(form)).replace(new RegExp(ELISION, "gu"), "");

/** A form with its movable nu, which only a final ε or ι takes (ἔλυσε and ἔλυσεν, πᾶσι and πᾶσιν). */
const withNu = (form: string, other: string): boolean => /[ει]$/u.test(form) && other === `${form}ν`;

/**
 * Whether a table's form is the text's: accents aside (a word's accent shifts before an enclitic, ἐστί and ἐστιν),
 * with or without a movable nu, and the elided form of a word ending in a vowel (δʼ for δέ). A nu after any other
 * vowel is an ending: the relative pronoun's ὅ is not ὅν, the neuter of the possessive ὅς.
 */
export function sameForm(table: string, text: string): boolean {
  const a = loose(table);
  const b = loose(text);
  if (a === b) return true;
  if (ELISION.test(text)) return a.length === b.length + 1 && a.startsWith(b);
  return withNu(a, b) || withNu(b, a);
}

/** Table kind for an analysis, or undefined for uninflected classes. */
export function paradigmKind(morph: string, lemma = ""): ParadigmKind | undefined {
  const { upos, feats } = parseMorph(morph);
  if (upos === "VERB" || upos === "AUX") return feats.VerbForm ? "verb" : undefined;
  if (!feats.Case) return undefined;
  if (upos === "NOUN" || upos === "PROPN") return "noun";
  if (upos === "PRON" && PERSONAL.has(fold(lemma))) return "noun";
  if (upos === "ADJ" || upos === "DET" || upos === "NUM" || upos === "PRON") return "adj";
  return undefined;
}

/** Every combination of one value from each list, joined. */
const combine = (...lists: readonly string[][]): string[] =>
  lists.reduce<string[]>((acc, list) => acc.flatMap((prefix) => list.map((value) => prefix + value)), [""]);

/** Greek tense from AGDT's Tense and Aspect: Tense=Past is the aorist, with Aspect=Imp the imperfect, Perf the perfect. */
function tenseOf(tense: string, aspect: string): string | undefined {
  if (tense === "Pres") return "pres";
  if (tense === "Pqp") return "plup";
  if (tense === "Fut") return aspect === "Perf" ? "futp" : "fut";
  if (tense === "Past") return aspect === "Imp" ? "impf" : aspect === "Perf" ? "perf" : "aor";
  return undefined;
}

/**
 * Table cells (Attic keys) for an analysis, e.g. "NOUN Case=Gen|Gender=Masc|Number=Sing" → ["|gs"]. A value AGDT
 * leaves open (Voice=Mid,Pass, a missing gender) gives a cell for each reading. A participle gives its declension's
 * cells and its nominative's, which stands for it where Wiktionary does not decline it.
 */
export function morphCells(morph: string, lemma = ""): string[] {
  const { feats } = parseMorph(morph);
  const kind = paradigmKind(morph, lemma);
  const codes = (name: string, table: Record<string, string>) =>
    (feats[name] ?? []).map((value) => table[value]).filter((code): code is string => code !== undefined);
  const cases = codes("Case", CASE);
  const numbers = codes("Number", NUMBER);
  const genders = codes("Gender", GENDER);
  const nominal = combine(cases, numbers, genders.length ? genders : ["m", "f", "n"]);
  if (kind === "noun") return combine(["|"], cases, numbers);
  if (kind === "adj") return combine([`${codes("Degree", DEGREE)[0] ?? "pos"}|`], nominal);
  if (kind !== "verb") return [];
  const tense = tenseOf(feats.Tense?.[0] ?? "", feats.Aspect?.[0] ?? "");
  if (!tense) return [];
  const voices = [...new Set((feats.Voice ?? ["Act", "Mid", "Pass"]).flatMap((voice) => VOICES[voice] ?? []))];
  const verbForm = feats.VerbForm?.[0];
  if (verbForm === "Inf") return voices.map((voice) => `${voice}|${tense}_inf`);
  if (verbForm === "Part") {
    return voices.flatMap((voice) => [
      ...combine([`p_${voice}_${tense}|`], nominal),
      ...(genders.length ? genders : ["m"]).map((gender) => `${voice}|${tense}_part_${gender}`),
    ]);
  }
  const mood = { Ind: "ind", Sub: "sub", Opt: "opt", Imp: "imp" }[feats.Mood?.[0] ?? ""];
  if (!mood) return [];
  const persons = feats.Person ?? [];
  const ns = numbers.map((n) => ({ s: "sg", d: "du", p: "pl" })[n]!);
  return voices.flatMap((voice) => combine([`${voice}|${tense}_${mood}_`], persons, ns));
}
