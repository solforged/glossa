// What the builds of the Ancient Greek reader's collections share. Each collection's build.ts turns its texts and
// annotation into works and counts its lemmas; corpora/grc/greek/build.ts then looks every lemma up once, draws the
// inflection tables and writes the reader's outputs.
import { join } from "node:path";
import { pack as greek } from "../../../packs/grc";
import { agdtMorph, type AgdtWord } from "../../../packs/grc/build/agdt";
import { GRC_CACHE } from "../../../packs/grc/build/sources";
import { lemmaSpelling } from "../../../packs/grc/build/spellings";
import type { Analysis, Work } from "../../../scripts/core/types";

/** The reader's cache: the dictionaries and the Wiktionary dump, and each collection's sources under its id. */
export const CACHE = GRC_CACHE;

/** Reads a cached source of a collection (or, with no collection, of the reader) by its path under the cache. */
export const cached = (collection?: string) => (rel: string): Promise<string> =>
  Bun.file(collection ? join(CACHE, collection, rel) : join(CACHE, rel)).text();

/** What a collection's build gives the reader's. */
export interface CollectionBuild {
  /** The collection's works, in the order its site lists them. */
  works: Work[];
  /** Every lemma of the works, with its number of tokens. */
  lemmaTokens: Map<string, number>;
  /** Lemmas no dictionary lists, with the reason (annotation.ts NO_ENTRY). */
  noEntry: Readonly<Record<string, string>>;
  /** Lines for the build's log. */
  summary: string[];
}

/** Counts a token of `lemma`, under the spelling the reader lists it in (spellings.ts). */
export const countLemma = (counts: Map<string, number>, lemma: string): void => {
  const listed = lemmaSpelling(lemma);
  counts.set(listed, (counts.get(listed) ?? 0) + 1);
};

/** Morphologies already checked for English labels. */
export const labelled = new Set<string>();

/**
 * A token's analysis: its lemma and its tag as UD morphology, from the edition's annotation. A word the annotation
 * divides (οὐδέ as οὐ + δέ) has one analysis for each part, named by the part's letters (`segment`).
 */
export function analysis(token: AgdtWord, segment?: string): Analysis {
  const morph = agdtMorph(token);
  if (!labelled.has(morph)) {
    greek.describeMorph(morph); // Throws on any word class, feature or value without an English label.
    labelled.add(morph);
  }
  const lemma = lemmaSpelling(token.lemma);
  return segment === undefined ? [lemma, morph, "e"] : [lemma, morph, "e", segment];
}
