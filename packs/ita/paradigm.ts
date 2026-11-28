// Italian inflection tables: table kinds and the cells a treebank analysis (UD_Italian-Old for Dante, the Machiavelli edition’s
// own annotation) occupies. The build (build/paradigms.ts) fills the same cells from Wiktionary; tables.ts
// draws them.
//
// Cell keys are `${mode}|${code}`:
//   noun  mode "", code s or p (singular, plural): "|p".
//   adj   mode "" or sup (the absolute superlative, grandissimo), code `${gender}${number}` with gender m f and number
//         s p: "sup|fp". Adjectives, determiners, articles, possessives and pronouns that inflect like them (quello).
//   verb  mode "": inf, ger (gerund), ppres (present participle), aux (the auxiliary, from Wiktionary only), and the past
//         participle's `pp${gender}${number}`: "|ppfs". Finite forms have the tense as mode and `${person}${number}`
//         as code: pres, impf, hist (past historic), fut, cnd (conditional), subpres, subimpf, imp: "hist|3s".

import { parseMorph } from "../../src/lib/morph";
import type { Paradigm } from "../../src/lib/paradigm";
import { looseKey } from "./spelling";

export type ParadigmKind = "noun" | "adj" | "verb";

export interface ItalianParadigm extends Paradigm {
  kind: ParadigmKind;
  /** "wiktionary": table from Wiktionary; "edition": only forms the annotation attests. */
  source: "wiktionary" | "edition";
}

export const PERSONS = [["1s", "1st sg"], ["2s", "2nd sg"], ["3s", "3rd sg"], ["1p", "1st pl"], ["2p", "2nd pl"], ["3p", "3rd pl"]] as const;

const NUMBER: Record<string, string> = { Sing: "s", Plur: "p" };
const GENDER: Record<string, string> = { Masc: "m", Fem: "f" };

/**
 * Whether a written form is a table's form, accents and case aside, or that form cut short as Italian writes it
 * before another word: without its final e or o after l, n, r or m (esser, son, buon), or the syllable of quel, gran
 * and san; or elided with an apostrophe (l', se', un'). Such a form is the table's, not a spelling it lacks.
 */
export function sameForm(written: string, form: string): boolean {
  const [w, f] = [looseKey(written), looseKey(form)];
  if (w === f) return true;
  if (!w || !f.startsWith(w) || f.length - w.length > 2) return false;
  return /['\u2019]$/u.test(written) || (/[lnrm]$/u.test(w) && /^(?:[eo]|lo|de|to)$/u.test(f.slice(w.length)));
}

/** Table kind for an analysis, or undefined for uninflected classes, names and personal pronouns. */
export function paradigmKind(morph: string): ParadigmKind | undefined {
  const { upos, feats } = parseMorph(morph);
  if (upos === "VERB" || upos === "AUX") return "verb";
  if (upos === "NOUN") return feats.Number ? "noun" : undefined;
  if (!feats.Number && !feats.Gender) return undefined;
  if (upos === "ADJ" || upos === "NUM") return "adj";
  // Personal pronouns (io, lo) have no Wiktionary table; possessives (suo) inflect as adjectives.
  if ((upos === "DET" || upos === "PRON") && (!feats.PronType?.includes("Prs") || feats.Poss)) return "adj";
  return undefined;
}

/** Every combination of one value from each list, joined. */
const combine = (...lists: readonly string[][]): string[] =>
  lists.reduce<string[]>((acc, list) => acc.flatMap((prefix) => list.map((value) => prefix + value)), [""]);

/** The tense block of a finite analysis, or undefined (a compound or unclear tense). */
function tenseOf(mood: string | undefined, tense: string | undefined, aspect: string | undefined): string | undefined {
  if (mood === "Imp") return "imp";
  if (mood === "Cnd") return tense === "Past" ? undefined : "cnd";
  // The imperfect is Tense=Imp in one annotation and Tense=Past|Aspect=Imp in the other.
  const imperfect = tense === "Imp" || (tense === "Past" && aspect === "Imp");
  if (mood === "Sub") return tense === "Pres" ? "subpres" : imperfect ? "subimpf" : undefined;
  if (mood !== "Ind") return undefined;
  if (tense === "Pres") return "pres";
  if (tense === "Fut") return "fut";
  return imperfect ? "impf" : tense === "Past" ? "hist" : undefined;
}

/**
 * Table cells for an analysis, e.g. "NOUN Gender=Fem|Number=Plur" → ["|p"]. A gender, number or person the
 * annotation does not give stands for each value, so the reading occupies several cells.
 */
export function morphCells(morph: string): string[] {
  const { feats } = parseMorph(morph);
  const kind = paradigmKind(morph);
  const codes = (name: string, table: Record<string, string>) =>
    (feats[name] ?? []).map((value) => table[value]).filter((code): code is string => code !== undefined);
  const numbers = codes("Number", NUMBER);
  const genders = codes("Gender", GENDER);
  const nominal = combine(genders.length ? genders : ["m", "f"], numbers.length ? numbers : ["s", "p"]);
  if (kind === "noun") return numbers.map((number) => `|${number}`);
  if (kind === "adj") return nominal.map((code) => `${feats.Degree?.includes("Abs") ? "sup" : ""}|${code}`);
  if (kind !== "verb") return [];
  const one = (name: string) => (feats[name]?.length === 1 ? feats[name][0] : undefined);
  const [verbForm, tense, aspect] = [one("VerbForm"), one("Tense"), one("Aspect")];
  if (verbForm === "Inf") return tense === "Past" ? [] : ["|inf"];
  if (verbForm === "Conv") return ["|ger"];
  if (verbForm === "Part") {
    // A participle with a person is a finite form the treebank mislabels (fossi, sono).
    if (tense === "Fut" || feats.Person) return [];
    if (tense === "Pres" || (aspect === "Imp" && tense !== "Past")) return ["|ppres"];
    return nominal.map((code) => `|pp${code}`);
  }
  const block = tenseOf(one("Mood"), tense, aspect);
  if (!block || !numbers.length) return [];
  return combine([`${block}|`], feats.Person ?? ["1", "2", "3"], numbers);
}
