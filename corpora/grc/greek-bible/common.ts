// What the builds of the Greek Bible reader's collections share. Each collection's build.ts turns its texts and
// annotation into works and looks its lemmas up under its own policy; build.ts then joins the collections' dictionary
// records and writes the reader's outputs.
import { join } from "node:path";
import type { Lookups } from "../../../packs/grc/build/lookup";
import type { Article } from "../../../src/lib/dict";
import type { ParadigmBuilder } from "../../../packs/grc/build/paradigms";
import { ROOT } from "../../../scripts/core/outputs";
import type { Work } from "../../../scripts/core/types";

/** The reader's cache: each collection's sources under its id. */
export const CACHE = join(ROOT, ".cache", "sources", "greek-bible");

/** Reads a cached file of a collection. */
export const cached = (collection: string) => (rel: string): Promise<string> =>
  Bun.file(join(CACHE, collection, rel)).text();

/** What the collections' builds share: the inflection tables attest the forms of both Testaments. */
export interface BibleState {
  /** Morphologies already checked to have an English label. */
  labelled: Set<string>;
  paradigms: ParadigmBuilder;
}

/**
 * The names the New Testament and Dodson's lexicon spell, by their letters (spellings.ts `letters`): the lemma each
 * is listed under, and for a name only Dodson has, its entry and gloss.
 */
export type Names = ReadonlyMap<string, { lemma: string; own?: { entries: Record<string, Article[]>; gloss: string } }>;

/** What a collection's build gives the reader's. */
export interface CollectionBuild {
  /** The collection's works, in the order its site lists them. */
  works: Work[];
  /** Its lemmas' dictionary records and glosses. */
  lookups: Lookups;
  /** Lines for the build's log. */
  summary: string[];
}
