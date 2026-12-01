// What the builds of the Classical Chinese reader's collections share. Each collection's build.ts turns its texts
// and annotation into works and tells the reader-wide LemmaState (packs/lzh/build/state.ts) its words; build.ts
// then looks every lemma up once and writes the reader's outputs.
import { join } from "node:path";
import { ROOT } from "../../../scripts/core/outputs";
import type { Work } from "../../../scripts/core/types";

/** The reader's cache: Unihan's files, the treebank's, and each collection's sources under its id. */
export const CACHE = join(ROOT, ".cache", "sources", "chinese");

/** The treebank documents of a collection, in its cache directory. */
export const KYOTO_FILE = "kyoto.conllu";

/** Reads a cached file of a collection or, with no collection, of the reader. */
export const cached = (collection?: string) => (rel: string): Promise<string> =>
  Bun.file(collection ? join(CACHE, collection, rel) : join(CACHE, rel)).text();

/** What a collection's build gives the reader's. */
export interface CollectionBuild {
  /** The collection's works, in the order its site lists them. */
  works: Work[];
  /** Lines for the build's log. */
  summary: string[];
}

/** Credits the three Stanza collections share for their tagging, and every collection with its own translation for its English (HTML). */
export const STANZA_TAGGING = "Word segmentation, parts of speech, features and semantic classes: " +
  '<a href="https://stanfordnlp.github.io/stanza/">Stanza</a> 1.15.1 Classical Chinese model ' +
  "(<code>lzh</code>, <code>kyoto_nocharlm</code>, trained on the Kyoto University Treebank for Classical Chinese), " +
  "machine-tagged and not yet checked word by word by hand.";
export const AI_ENGLISH = "English: a new translation made for this reader from the Chinese with AI assistance and " +
  "reviewed against the Chinese; not a published translation.";
