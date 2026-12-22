// Assembles a lemma's dictionary record (src/lib/dict.ts) from the treebank's own glosses, Wiktionary and Unihan, and
// its reading line: pinyin (with Middle Chinese) from Wiktionary, else Unihan, else composed from the characters of a
// name when each has a single modern reading.
import type { Article, DictHit } from "../../../src/lib/dict";
import { parseMorph } from "../../../src/lib/morph";
import { glossText, kyotoGrammar } from "../morph";
import type { UnihanChar } from "./unihan";
import { type WiktEntry, wiktionaryArticle, wiktionaryReadings } from "./wiktionary";
import { esc } from "../../../scripts/core/html";

/** What the treebank says about one lemma. */
export interface LemmaUse {
  /** The lemma as shown. */
  lemma: string;
  /** UPOS → morphology string → occurrences. A treebank token's morphology carries its gloss. */
  morphs: Map<string, Map<string, number>>;
}

export interface Lookups {
  wiktionary: ReadonlyMap<string, readonly WiktEntry[]>;
  unihan: ReadonlyMap<string, UnihanChar>;
}

const TONED = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹḿ]/u;
const byCount = <T,>(map: ReadonlyMap<T, number>): T[] => [...map].sort((a, b) => b[1] - a[1]).map(([key]) => key);

const total = (counts: ReadonlyMap<string, number>): number => [...counts.values()].reduce((a, b) => a + b, 0);

/** The treebank's glosses for each tag of the lemma, most frequent word class, then tag, then gloss first. */
function kyotoArticle(use: LemmaUse): Article {
  const classes = [...use.morphs.values()].map((morphs) => {
    const tags = new Map<string, Map<string, number>>();
    for (const [morph, count] of morphs) {
      const gloss = parseMorph(morph).feats.Gloss?.[0];
      if (!gloss) continue;
      const tag = kyotoGrammar(morph);
      const glosses = tags.get(tag) ?? new Map<string, number>();
      glosses.set(gloss, (glosses.get(gloss) ?? 0) + count);
      tags.set(tag, glosses);
    }
    const sorted = [...tags].sort((a, b) => total(b[1]) - total(a[1]));
    return { count: sorted.reduce((sum, [, glosses]) => sum + total(glosses), 0), tags: sorted };
  });
  return {
    head: use.lemma,
    sections: classes.sort((a, b) => b.count - a.count).flatMap(({ tags }) => tags.map(([tag, glosses]) => ({
      grammar: esc(tag),
      senses: byCount(glosses).map((gloss) => ({
        gloss: `${esc(glossText(gloss).text)} <span class="gloss-count">×${glosses.get(gloss)}</span>`,
      })),
    }))),
  };
}

/** Readings of a headword: Wiktionary's, without a neutral-tone one beside toned ones. */
function wiktionaryReading(entries: readonly WiktEntry[] | undefined): { pinyin: string; mc: string[] }[] {
  const all = entries ? wiktionaryReadings(entries) : [];
  const toned = all.filter((reading) => TONED.test(reading.pinyin));
  return toned.length ? toned : all;
}

/** A character's modern pinyin readings: Wiktionary's, else Unihan's Xiandai Hanyu Cidian ones. */
function charReadings(char: string, lookups: Lookups): string[] {
  const own = wiktionaryReading(lookups.wiktionary.get(char));
  if (own.length) return own.map((reading) => reading.pinyin);
  const unihan = lookups.unihan.get(char);
  return unihan ? [...new Set(unihan.readings.length ? unihan.readings : unihan.mandarin ? [unihan.mandarin] : [])] : [];
}

/** The reading line, or undefined when the lemma has no unambiguous reading. */
export function readingLine(lemma: string, lookups: Lookups): string | undefined {
  const own = wiktionaryReading(lookups.wiktionary.get(lemma));
  if (own.length) return own.map((reading) => (reading.mc.length ? `${reading.pinyin} (MC ${reading.mc.join(", ")})` : reading.pinyin)).join(", ");
  const chars = [...lemma].map((char) => charReadings(char, lookups));
  if (chars.some((readings) => !readings.length)) return undefined;
  if (chars.length === 1) return chars[0]!.join(", ");
  return chars.every((readings) => readings.length === 1) ? chars.map((readings) => readings[0]!).join("") : undefined;
}

/** The first pinyin of a reading line, for the lexicon's short gloss. */
export const firstPinyin = (reading: string): string => reading.split(/,| \(/u)[0]!.trim();

export function dictionaryRecord(use: LemmaUse, lookups: Lookups): DictHit {
  const entries: Record<string, Article[]> = {};
  const kyoto = kyotoArticle(use);
  if (kyoto.sections.length) entries.kyoto = [kyoto];
  const wiktionary = wiktionaryArticle(use.lemma, lookups.wiktionary.get(use.lemma) ?? []);
  if (wiktionary) entries.wiktionary = [wiktionary];
  const unihan = lookups.unihan.get(use.lemma);
  if (unihan?.definition) {
    const cantonese = unihan.cantonese.length ? ` · Cantonese ${unihan.cantonese.join(", ")}` : "";
    entries.unihan = [{ head: use.lemma, sections: [{ text: `${esc(unihan.definition)}${cantonese}` }] }];
  }
  const reading = readingLine(use.lemma, lookups);
  return { entries, ...(reading ? { reading } : {}) };
}
