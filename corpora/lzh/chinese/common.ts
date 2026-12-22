// What the builds of the Classical Chinese reader's collections share. Each collection's build.ts turns its texts
// and annotation into works and tells the reader-wide LemmaState (packs/lzh/build/state.ts) its words; build.ts
// then looks every lemma up once and writes the reader's outputs.
import { join } from "node:path";
import type { KyotoWord } from "../../../packs/lzh/build/kyoto";
import { ROOT } from "../../../scripts/core/outputs";
import type { Work } from "../../../scripts/core/types";

/** The reader's cache: Unihan's files, the treebank's, and each collection's sources under its id. */
export const CACHE = join(ROOT, ".cache", "sources", "chinese");

/** The treebank documents of a collection, in its cache directory. */
export const KYOTO_FILE = "kyoto.conllu";

/** Reads a cached file of a collection or, with no collection, of the reader. */
export const cached = (collection?: string) => (rel: string): Promise<string> =>
  Bun.file(collection ? join(CACHE, collection, rel) : join(CACHE, rel)).text();

/**
 * Makes <collection>/amended.tsv's changes to the treebank's words, where it leaves out or misplaces a character of the
 * text (Mencius 3A.4 lacks its last 33). Every row must find its sentence.
 */
export async function amend(collection: string, sentences: readonly { id: string; text: string; tokens: KyotoWord[] }[]): Promise<void> {
  const file = Bun.file(join(import.meta.dir, collection, "amended.tsv"));
  if (!(await file.exists())) return;
  const rows = (await file.text()).split("\n").filter((line) => line && !line.startsWith("#")).map((line) => line.split("\t"));
  const changes = Map.groupBy(rows, ([id]) => id!);
  for (const sentence of sentences) {
    const here = changes.get(sentence.id);
    if (!here) continue;
    const tokens: KyotoWord[] = [];
    for (let place = 0; place <= sentence.tokens.length; place++) {
      let token = sentence.tokens[place];
      for (const [, at, form, lemma, upos, xpos, feats, gloss] of here) {
        if (Number(at) !== place) continue;
        if (form!.startsWith("-")) {
          if (form !== `-${token?.form}`) throw new Error(`${sentence.id}: no ${form!.slice(1)} to take out at place ${place}`);
          token = undefined;
        } else {
          tokens.push({
            form: form!, lemma: lemma!, upos: upos!, xpos: xpos!, gloss: gloss!,
            feats: feats === "_" ? {} : Object.fromEntries(feats!.split("|").map((pair) => pair.split("="))),
          });
        }
      }
      if (token) tokens.push(token);
    }
    sentence.tokens = tokens;
    sentence.text = tokens.map((token) => token.form).join("");
    changes.delete(sentence.id);
  }
  if (changes.size) throw new Error(`${collection}/amended.tsv: no sentence ${[...changes.keys()].join(", ")}`);
}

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
