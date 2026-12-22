// Downloads the pinned Vulgate sources (sources.ts) into .cache/sources/vulgate and checks the Wiktionary extract kept
// in data/; with --kaikki, rewrites the extract from kaikki.org's current dump for the lemmas of the treebank and of the
// Clementine verses (data/clementine/).
import { readdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { pack } from "../../../packs/lat";
import { cacheDir, fetchPinned, keepWiktionary } from "../../../scripts/core/fetch";
import { parseProiel } from "../../../scripts/core/proiel";
import { SOURCES as CLASSICAL } from "../latin/sources";
import { lemmaSpellings } from "./latin";
import { readClementine, type ClementineVerse } from "./lib/clementine";
import { CLEMENTINE_SHA, KAIKKI_URL, SOURCES, WIKTIONARY_SHA } from "./sources";
import { sha256 } from "../../../scripts/core/pins";

export const CACHE = cacheDir("vulgate");
export const WIKTIONARY = join(import.meta.dir, "data", "wiktionary.jsonl");
export const CLEMENTINE_DATA = join(import.meta.dir, "data", "clementine");
export const SEPTUAGINT = join(import.meta.dir, "data", "septuagint.json.gz");
export const HEBREW = join(import.meta.dir, "data", "hebrew.json.gz");

/** The Clementine verses of data/clementine/, checked against CLEMENTINE_SHA. */
export async function clementineVerses(): Promise<ClementineVerse[]> {
  const files = (await readdir(CLEMENTINE_DATA)).filter((name) => name.endsWith(".conllu.gz")).sort();
  const texts = await Promise.all(files.map(async (name) =>
    new TextDecoder().decode(Bun.gunzipSync(await Bun.file(join(CLEMENTINE_DATA, name)).bytes()))));
  const hasher = new Bun.CryptoHasher("sha256");
  for (const text of texts) hasher.update(text);
  if (hasher.digest("hex") !== CLEMENTINE_SHA) throw new Error("data/clementine/ does not match CLEMENTINE_SHA in sources.ts");
  return texts.flatMap(readClementine);
}

/** The Old Testament aligned word by word with a parallel text, the Septuagint or the Hebrew (tools/align.ts). */
export interface ParallelAlignment {
  /**
   * The Latin verses paired with a verse of the parallel text, by sent_id ("GEN 1.1"): where that verse stands in its
   * source ("genesis 1:1", "Gen 1:1"), and for each word of the Latin verse in order the lemma of the word aligned with
   * it, or "".
   */
  verses: Record<string, [string, string[]]>;
  /** The gloss of each lemma the alignment gives, where its dictionary has one. */
  glosses: Record<string, string>;
}

/** An alignment tools/align.ts wrote (SEPTUAGINT, HEBREW), checked against its SHA-256 in sources.ts. */
export async function parallelAlignment(path: string, sha: string): Promise<ParallelAlignment> {
  const text = new TextDecoder().decode(Bun.gunzipSync(await Bun.file(path).bytes()));
  if (sha256(text) !== sha) {
    throw new Error(`data/${basename(path)} does not match its SHA-256 in sources.ts`);
  }
  // Written by tools/align.ts and pinned by its hash.
  return JSON.parse(text) as ParallelAlignment;
}

if (import.meta.main) {
  const force = process.argv.includes("--force");
  await fetchPinned({ reader: "vulgate", sources: SOURCES }, force);
  // The build spells its lemmas as the classical reader does, from that reader's dictionaries.
  await fetchPinned({ reader: "latin", sources: { "frieze.xml": CLASSICAL["frieze.xml"]!, "lewis-short.xml": CLASSICAL["lewis-short.xml"]! } }, force);
  await keepWiktionary({
    reader: "vulgate", path: WIKTIONARY, sha: WIKTIONARY_SHA, url: KAIKKI_URL, language: "Latin", fold: pack.fold,
    keys: async () => {
      const text = parseProiel(await Bun.file(join(CACHE, "proiel/latin-nt.xml")).text());
      const treebank = text.divisions.flatMap((d) => d.sentences.flatMap((s) => s.tokens.map((token) => token.lemma)));
      const clementine = (await clementineVerses()).flatMap((v) => v.tokens.flatMap((t) => t.words.map((w) => w.lemma)));
      return new Set([...treebank, ...clementine].flatMap(lemmaSpellings).map(pack.fold));
    },
  }, process.argv.includes("--kaikki"), force);
}
