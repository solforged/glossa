// Renders dictionary shard records (src/lib/dict.ts) for the word panel and the lemma pages of the current Astro reader.
import { lang } from "../lang";
import type { DictHit } from "./dict";
import { dictionaryHtmlFor, type DictionaryOptions } from "./entry-html";

export type { DictionaryOptions };

/** Source blocks shared by the reader panel and build-time lemma pages. */
export function dictionaryHtml(hit: DictHit | undefined, options: DictionaryOptions = {}): string {
  return dictionaryHtmlFor(lang, hit, options);
}
