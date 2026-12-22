// The hand-checked glosses of a reader's frequent and misread words (<reader>/data/glossary.jsonl), one for each lemma
// and word class: they stand first in the panel and the word list, where the dictionaries' first sense is wrong for the
// word as these texts use it.
import { buildGlossary, readGlossaryJsonl } from "../../scripts/core/glossary";
import type { DictHit } from "../../src/lib/dict";
import { parseMorph } from "../../src/lib/morph";

/**
 * Adds each gloss to the record of its lemma's key, one article for each: the `glossary` dictionary shows an article only
 * for its own lemma and class, which records that several spellings share need. Returns the gloss of a reading. Throws
 * on a gloss for a lemma and class that no word of `analyses` has.
 */
export function addGlossary(path: string, records: Map<string, DictHit>, fold: (text: string) => string,
  analyses: Iterable<readonly [lemma: string, morph: string, ...rest: unknown[]]>): (lemma: string, morph: string) => string | undefined {
  const read = new Set<string>();
  for (const [lemma, morph] of analyses) read.add(`${lemma}\t${parseMorph(morph).upos}`);
  const glosses = new Map<string, string>();
  for (const item of readGlossaryJsonl(path)) {
    for (const upos of item.classes!) {
      const key = `${item.head}\t${upos}`;
      if (!read.has(key)) throw new Error(`${path}: no word of the reader is ${item.head} ${upos}`);
      if (glosses.has(key)) throw new Error(`${path}: two glosses for ${item.head} ${upos}`);
      glosses.set(key, item.gloss);
    }
    const hit = records.get(fold(item.head)) ?? { entries: {} };
    const [{ article }] = buildGlossary([item], fold, path).values() as unknown as [{ article: never }];
    hit.entries.glossary = [...hit.entries.glossary ?? [], article];
    records.set(fold(item.head), hit);
  }
  return (lemma, morph) => glosses.get(`${lemma}\t${parseMorph(morph).upos}`);
}
