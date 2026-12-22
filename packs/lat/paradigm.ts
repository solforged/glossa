// Latin inflection tables: table kinds and the cells a LASLA analysis (packs/lat/build/morph.ts) occupies. The build
// (build/paradigms.ts) fills the same cells from Wiktionary; tables.ts draws them.
//
// Cell keys are `${mode}|${code}`:
//   noun    mode "", code `${case}${number}`: case n g d a b v l (nominative … ablative, vocative, locative), number
//           s p. Nouns, names and the personal pronouns (ego, tū, nōs, vōs, suī) use it: "|as".
//   adj     mode pos cmp sup (degree), code `${case}${number}${gender}` with gender m f n: "pos|nsm". Adjectives,
//           determiners, declined numerals and gendered pronouns (quī, quis) use it; only adjectives have cmp and sup.
//   verb    mode act or pass (voice), code `${tense}_${mood}_${person}${number}` with tense pres impf fut perf plup
//           futp, mood ind sub imp, number sg pl ("act|perf_ind_3sg", "pass|pres_imp_2pl"); infinitives
//           "act|inf_pres", "pass|inf_perf", "act|inf_fut". Deponents use the act cells, as Wiktionary's tables do (LASLA
//           tags them Voice=Pass). The perfect passive (and a deponent's perfect) is written out: "pass|perf_ind_1sg"
//           "ruptus sum".
//           Participles and the gerundive decline in their own modes with the adj code: ppres, pperf, pfut, gdv
//           ("pperf|abp" … "pperf|nsm"); the gerund is "ger|" + case (g d a b) and the supine "sup|a", "sup|b".

import { parseMorph } from "../../src/lib/morph";
import type { Paradigm } from "../../src/lib/paradigm";

export type ParadigmKind = "noun" | "adj" | "verb";

export interface LatinParadigm extends Paradigm {
  kind: ParadigmKind;
  /** "wiktionary": table from Wiktionary; "edition": only forms LASLA attests. */
  source: "wiktionary" | "edition";
}

export const CASES = [
  ["n", "nominative"], ["g", "genitive"], ["d", "dative"], ["a", "accusative"], ["b", "ablative"], ["v", "vocative"],
  ["l", "locative"],
] as const;
export const GENDERS = [["m", "masculine"], ["f", "feminine"], ["n", "neuter"]] as const;
export const TENSES = [
  ["pres", "present"], ["impf", "imperfect"], ["fut", "future"], ["perf", "perfect"], ["plup", "pluperfect"],
  ["futp", "future perfect"],
] as const;
export const PARTICIPLES = [["ppres", "present active"], ["pperf", "perfect passive"], ["pfut", "future active"],
  ["gdv", "gerundive"]] as const;

const CASE: Record<string, string> = { Nom: "n", Gen: "g", Dat: "d", Acc: "a", Abl: "b", Voc: "v", Loc: "l" };
const NUMBER: Record<string, string> = { Sing: "s", Plur: "p" };
const GENDER: Record<string, string> = { Masc: "m", Fem: "f", Neut: "n" };
const DEGREE: Record<string, string> = { Pos: "pos", Cmp: "cmp", Abs: "sup" };

/** Table kind for an analysis, or undefined for uninflected classes (and numerals LASLA gives no case). */
export function paradigmKind(morph: string): ParadigmKind | undefined {
  const { upos, feats } = parseMorph(morph);
  if (upos === "VERB" || upos === "AUX") return "verb";
  if (!feats.Case) return undefined;
  if (upos === "NOUN" || upos === "PROPN") return "noun";
  if (upos === "PRON" && feats.Person) return "noun";
  if (upos === "ADJ" || upos === "DET" || upos === "NUM" || upos === "PRON") return "adj";
  return undefined;
}

/** Every combination of one value from each list, joined. */
const combine = (...lists: readonly string[][]): string[] =>
  lists.reduce<string[]>((acc, list) => acc.flatMap((prefix) => list.map((value) => prefix + value)), [""]);

/** Latin tense of a finite verb: LASLA's Tense with Aspect (Perf|Past is the perfect, Imp|Past the imperfect). */
function finiteTense(tense: string, aspect: string): string | undefined {
  if (aspect === "Perf") return { Past: "perf", Pqp: "plup", Fut: "futp" }[tense];
  return { Pres: "pres", Past: "impf", Fut: "fut" }[tense];
}

/**
 * Table cells for an analysis, e.g. "NOUN Case=Acc|Number=Sing" → ["|as"], "VERB Aspect=Perf|Mood=Ind|Number=Sing|
 * Person=3|Tense=Past|VerbForm=Fin|Voice=Act" → ["act|perf_ind_3sg"]. An ambiguous analysis ("Gender=Fem,Masc,Neut")
 * gives one cell per reading; an incomplete one gives none, but a pronoun without a number has both.
 */
export function morphCells(morph: string): string[] {
  const { upos, feats } = parseMorph(morph);
  const kind = paradigmKind(morph);
  const codes = (name: string, table: Record<string, string>) =>
    (feats[name] ?? []).map((value) => table[value]).filter((code): code is string => code !== undefined);
  const one = (name: string) => feats[name]?.length === 1 ? feats[name]![0]! : "";
  const cases = codes("Case", CASE);
  const numbers = codes("Number", NUMBER);
  const genders = codes("Gender", GENDER);
  const nominal = (mode: string) => combine([`${mode}|`], cases, numbers, genders);
  // The reflexive has one form for both numbers, and the Index Thomisticus gives it none (sē, sibi, suī).
  if (kind === "noun") return combine(["|"], cases, upos === "PRON" && !numbers.length ? ["s", "p"] : numbers);
  if (kind === "adj") {
    const degrees = codes("Degree", DEGREE);
    return combine(degrees.length ? degrees : ["pos"], nominal(""));
  }
  if (kind !== "verb") return [];
  const aspect = one("Aspect");
  const verbForm = one("VerbForm");
  // LASLA files the gerund as VerbForm=Ger (with a passive voice and a number it does not have).
  if (verbForm === "Ger") return combine(["ger|"], cases.filter((c) => c !== "n" && c !== "v"));
  if (verbForm === "Sup") return combine(["sup|"], cases.filter((c) => c === "a" || c === "b"));
  if (verbForm === "Gdv") return nominal("gdv");
  if (verbForm === "Part") {
    // The Index Thomisticus files the gerundive, and the gerund as its neuter singular, as the passive participle of
    // the prospective aspect (dīcendum, loquendī); the active one is the future participle (dictūrus, locūtūrus).
    const prospective = one("Voice") === "Pass" ? "gdv" : "pfut";
    return nominal(aspect === "Perf" ? "pperf" : aspect === "Prosp" ? prospective : "ppres");
  }
  const voice = !feats.Deponent && one("Voice") === "Pass" ? "pass" : "act";
  if (verbForm === "Inf") {
    const tense = aspect === "Perf" ? "perf" : aspect === "Prosp" ? "fut" : "pres";
    return [`${voice}|inf_${tense}`];
  }
  if (verbForm !== "Fin") return [];
  const tense = finiteTense(one("Tense"), aspect);
  const persons = feats.Person ?? [];
  const mood = { Ind: "ind", Sub: "sub", Imp: "imp" }[one("Mood")];
  if (!tense || !mood || !persons.length || !numbers.length) return [];
  return combine([`${voice}|${tense}_${mood}_`], persons, numbers.map((n) => (n === "s" ? "sg" : "pl")));
}
