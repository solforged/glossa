// Which dictionary spellings stand for a glossary line: Wiktionary's Old French entry under the reader's headword, or
// under its spelling of the word (data/spellings.tsv); else its French entry under the treebank's modern lemma.
import { pack } from "../../../../packs/fro";
import type { Glossary } from "./glossary";

/** The keys (fold) a lemma's Old French entries may stand under. */
export function oldKeys(glossary: Glossary, lemma: string, head: string): string[] {
  const spelled = glossary.spellings.get(lemma);
  return [...new Set([head, ...spelled ? [spelled] : []].map(pack.fold))];
}

/** A treebank lemma without its homograph number: the modern French word, where there is one. */
export const modernLemma = (lemma: string): string => lemma.replace(/\d+$/u, "");

/**
 * The Old French keys of the whole glossary and, given the keys that have entries (`old`), the modern lemmas of the
 * words that have none. Names have no dictionary but the glossary.
 */
export function dictionaryKeys(glossary: Glossary, old: ReadonlySet<string> = new Set()): { old: Set<string>; modern: Set<string> } {
  const keys = new Set<string>(), modern = new Set<string>();
  for (const [lemma, { head }] of glossary.words) {
    const own = oldKeys(glossary, lemma, head);
    for (const key of own) keys.add(key);
    if (!own.some((key) => old.has(key))) modern.add(modernLemma(lemma));
  }
  return { old: keys, modern };
}
