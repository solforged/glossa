// What the builds of the Italian Classics reader's collections share. Each collection's build.ts turns its texts and
// annotation into works and looks its lemmas up in Wiktionary (and, for the Commedia's names, in Toynbee) under its own
// extract and coverage floor; corpora/ita/italian/build.ts then joins the collections' dictionary records and writes the
// reader's outputs.
import { join } from "node:path";
import type { DictHit } from "../../../src/lib/dict";
import { ROOT } from "../../../scripts/core/outputs";
import type { Work } from "../../../scripts/core/types";

/** The reader's cache: each collection's sources under its id. */
export const CACHE = join(ROOT, ".cache", "sources", "italian");

/** Reads a cached file of a collection. */
export const cached = (collection: string, rel: string): Promise<string> => Bun.file(join(CACHE, collection, rel)).text();

/** A collection's lemmas in the dictionaries. */
export interface Lookups {
  /** Dictionary records keyed like the shards: the fold of the lemma. */
  records: Map<string, DictHit>;
  /** The lexicon's gloss of each lemma in each word class it has in the texts, by `<lemma> <UPOS>`. */
  glosses: Map<string, string>;
}

/** What a collection's build gives the reader's. */
export interface CollectionBuild {
  /** The collection's works, in the order its site lists them. */
  works: Work[];
  lookups: Lookups;
  /** The collection's Wiktionary extract, which the reader's inflection tables read together with the other's. */
  extract: string;
  /** The works whose coverage line the build prints. */
  reported: ReadonlySet<string>;
  /** Lines for the build's log. */
  summary: string[];
}

/**
 * One record for each lemma either collection looks up: each dictionary's articles of both, an article once (the
 * articles of one headword are the same wherever they are found), the first collection's first. The first collection's
 * redirect and gloss win. Consumes the records of `parts`.
 */
export function mergeLookups(parts: readonly Lookups[]): Lookups {
  const records = new Map<string, DictHit>();
  const glosses = new Map<string, string>();
  for (const part of parts) {
    for (const [key, hit] of part.records) {
      const have = records.get(key);
      if (!have) {
        records.set(key, hit);
        continue;
      }
      for (const [id, articles] of Object.entries(hit.entries)) {
        const kept = (have.entries[id] ??= []);
        const heads = new Set(kept.map((article) => article.head));
        kept.push(...articles.filter((article) => !heads.has(article.head)));
      }
      if (hit.via && !have.via) have.via = hit.via;
    }
    for (const [key, gloss] of part.glosses) if (!glosses.has(key)) glosses.set(key, gloss);
  }
  return { records, glosses };
}
