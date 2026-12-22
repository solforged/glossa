// The glosses the Latin readers bring themselves, ahead of the dictionaries: the hand-checked ones (glossary.jsonl) of
// frequent words whose dictionary translation is not the word as these texts use it, and the values of Roman numerals.
import { join } from "node:path";
import { type GlossaryItem, readGlossaryJsonl } from "../../../scripts/core/glossary";

export const GLOSSARY: readonly GlossaryItem[] = readGlossaryJsonl(join(import.meta.dir, "glossary.jsonl"));

const ROMAN = /^(?=.)m*(?:cm|cd|d?c{0,4})(?:xc|xl|l?x{0,4})(?:ix|iv|v?i{0,4})$/iu;
const DIGITS: Readonly<Record<string, number>> = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };

/** The gloss of a Roman numeral ("xiiii" → "the numeral 14"), or undefined for another word. */
export function numeralItem(lemma: string): GlossaryItem | undefined {
  if (!ROMAN.test(lemma)) return undefined;
  const values = [...lemma.toLowerCase()].map((letter) => DIGITS[letter]!);
  // A smaller letter before a larger is taken from it (ix).
  const value = values.reduce((sum, digit, i) => sum + (digit < (values[i + 1] ?? 0) ? -digit : digit), 0);
  return { head: lemma, pos: "numeral", gloss: `the numeral ${value}` };
}
