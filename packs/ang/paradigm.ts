// Old English inflection tables: table kinds and the cells an ISWOC analysis (packs/ang/build/morph.ts) occupies. The
// build (build/paradigms.ts) fills the same cells from Wiktionary; tables.ts draws them.
//
// Cell keys are `${mode}|${code}`:
//   noun      mode "", code `${case}${number}`: case n a g d i (nominative, accusative, genitive, dative,
//             instrumental), number s p: "|gs".
//   personal  mode "", code `${person}${case}${number}`, with the gender after a third person singular: "|3asm",
//             "|1np", "|2gd" (number d is the dual). One table holds every person, as Wiktionary's does.
//   adj       mode str or wk (strong, weak declension), cmp (comparative, weak only), sup_str or sup_wk; code
//             `${case}${number}${gender}` with gender m f n: "str|dsm". Adjectives, determiners, numerals and gendered
//             pronouns (se, þes, hwā) use it; a pronoun's one table is its str.
//   verb      mode "", code inf; `${tense}_ind_${person}${number}` in the singular and `${tense}_ind_pl` in the plural,
//             which has one form for every person; `${tense}_sub_sg`, `${tense}_sub_pl`; imp_sg, imp_pl; part_pres,
//             part_past (tense pres or past): "|past_ind_3sg". Wiktionary gives no declensions of Old English
//             participles, so a declined participle (helpendum) occupies its participle's cell.

import { parseMorph } from "../../src/lib/morph";
import type { Paradigm } from "../../src/lib/paradigm";

export type ParadigmKind = "noun" | "personal" | "adj" | "verb";

export interface OldEnglishParadigm extends Paradigm {
  kind: ParadigmKind;
  /** "wiktionary": table from Wiktionary; "edition": only forms ISWOC attests. */
  source: "wiktionary" | "edition";
}

export const CASES = [
  ["n", "nominative"], ["a", "accusative"], ["g", "genitive"], ["d", "dative"], ["i", "instrumental"],
] as const;
export const GENDERS = [["m", "masculine"], ["f", "feminine"], ["n", "neuter"]] as const;

const CASE: Record<string, string> = { Nom: "n", Acc: "a", Gen: "g", Dat: "d", Ins: "i" };
const NUMBER: Record<string, string> = { Sing: "s", Plur: "p", Dual: "d" };
const GENDER: Record<string, string> = { Masc: "m", Fem: "f", Neut: "n" };

/** Table kind for an analysis, or undefined for uninflected classes and words ISWOC gives no case. */
export function paradigmKind(morph: string): ParadigmKind | undefined {
  const { upos, feats } = parseMorph(morph);
  if (upos === "VERB" || upos === "AUX") return "verb";
  if (!feats.Case || feats.Poss) return undefined;
  if (upos === "NOUN" || upos === "PROPN") return "noun";
  if (upos === "PRON" && feats.Person) return "personal";
  if (upos === "ADJ" || upos === "DET" || upos === "NUM" || upos === "PRON") return "adj";
  return undefined;
}

/** Every combination of one value from each list, joined. */
const combine = (...lists: readonly string[][]): string[] =>
  lists.reduce<string[]>((acc, list) => acc.flatMap((prefix) => list.map((value) => prefix + value)), [""]);

/**
 * Table cells for an analysis, e.g. "NOUN Case=Gen|Gender=Masc|Number=Sing" → ["|gs"]. A value ISWOC leaves open
 * (Case=Acc,Dat; a mood it does not decide) gives a cell for each reading; a missing case or number gives none.
 */
export function morphCells(morph: string): string[] {
  const { feats } = parseMorph(morph);
  const kind = paradigmKind(morph);
  const codes = (name: string, table: Record<string, string>) =>
    (feats[name] ?? []).map((value) => table[value]).filter((code): code is string => code !== undefined);
  const cases = codes("Case", CASE);
  const numbers = codes("Number", NUMBER);
  const genders = codes("Gender", GENDER);
  // A gender ISWOC does not give stands for all three.
  const nominal = combine(cases, numbers, genders.length ? genders : ["m", "f", "n"]);
  if (kind === "noun") return combine(["|"], cases, numbers);
  if (kind === "personal") {
    return (feats.Person ?? []).flatMap((person) => combine([`|${person}`], cases, numbers)
      .flatMap((key) => (person === "3" && key.endsWith("s") ? (genders.length ? genders : ["m", "f", "n"])
        .map((gender) => key + gender) : [key])));
  }
  const strengths = (feats.Strength ?? ["Strong", "Weak"]).map((value) => (value === "Weak" ? "wk" : "str"));
  if (kind === "adj") {
    const degree = feats.Degree?.[0];
    const modes = degree === "Cmp" ? ["cmp"] : degree === "Sup" ? strengths.map((s) => `sup_${s}`) : strengths;
    return combine(modes.map((mode) => `${mode}|`), nominal);
  }
  if (kind !== "verb") return [];
  const verbForm = feats.VerbForm?.[0];
  const tense = feats.Tense?.length === 1 ? (feats.Tense[0] === "Past" ? "past" : "pres") : "";
  if (verbForm === "Inf") return ["|inf"];
  if (verbForm === "Part") return tense ? [`|part_${tense}`] : [];
  const moods = feats.Mood ?? ["Ind", "Sub"];
  const persons = feats.Person ?? ["1", "2", "3"];
  return numbers.flatMap((number) => moods.flatMap((mood) => {
    const n = number === "s" ? "sg" : "pl";
    if (mood === "Imp") return [`|imp_${n}`];
    if (!tense) return [];
    if (mood === "Sub") return [`|${tense}_sub_${n}`];
    return n === "pl" ? [`|${tense}_ind_pl`] : persons.map((person) => `|${tense}_ind_${person}sg`);
  }));
}
