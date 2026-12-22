// Old French inflection tables: the kind of table a word has, its cells and how a written form is found in them.
// The treebank records no case, number, person or tense, so an analysis names no cell: the table marks the cells whose
// forms are the word as written.
//
// Cell keys:
//   noun  `${case}${number}`: case n (nominative) o (oblique), number s p: "os".
//   verb  inf, ger, part_pres, part_past; `${tense}_${person}${number}` with tense ind_pres, ind_impf, ind_pret,
//         ind_fut, cond, sub_pres, sub_impf; imp_2s, imp_1p, imp_2p.

import { parseMorph } from "../../src/lib/morph";
import type { Paradigm } from "../../src/lib/paradigm";
import { fold } from "./spelling";

export type ParadigmKind = "noun" | "verb";

export function paradigmKind(morph: string): ParadigmKind | undefined {
  const { upos } = parseMorph(morph);
  if (upos === "NOUN") return "noun";
  if (upos === "VERB" || upos === "AUX") return "verb";
  return undefined;
}

/**
 * The Oxford text's Anglo-Norman spellings against the tables' central French ones: u for o and ou (amur, amor),
 * al for au before a consonant (chevalchet, chevauche), k for qu (ki), and a final -t or -d after a vowel that the
 * tables no longer write (portet, ad).
 */
const loose = (form: string): string =>
  fold(form).replace(/al(?=[^aeiouy])/gu, "au").replace(/ou/gu, "o").replace(/u(?=[mnr])/gu, "o").replace(/qu(?=[ei])/gu, "k").replace(/(?<=[ae])[td]$/u, "");

/** The cells that hold the written form: as written, else by the spelling correspondences above. */
export function cellsHolding(paradigm: Paradigm, written: string): string[] {
  const cells = Object.entries(paradigm.cells);
  for (const key of [fold, loose]) {
    const wanted = key(written);
    const found = cells.filter(([, forms]) => forms.some((form) => key(form) === wanted));
    if (found.length) return found.map(([cell]) => cell);
  }
  return [];
}
