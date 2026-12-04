// Downloads the pinned sources of the Cantar de mio Cid edition (sources.ts) into .cache/sources/spanish and checks the text, the
// tags and the Wiktionary extracts kept in data/; with --kaikki, rewrites the extracts from kaikki.org's current
// dumps: the Old Spanish entries whose word is one of the tags' Old Spanish lemmas, and the
// Spanish entries of their modern lemmas.
import { join } from "node:path";
import { pack } from "../../../packs/osp";
import { cacheDir, fetchPinned, keepWiktionary } from "../../../scripts/core/fetch";
import { spelling } from "./lib/lemmas";
import { parseTags } from "./lib/tags";
import { KAIKKI_ES_URL, KAIKKI_URL, MIRRORS, PIDAL_SHA, SOURCES, TAGS_SHA, WIKTIONARY_ES_SHA, WIKTIONARY_SHA } from "./sources";
import { sha256 } from "../../../scripts/core/pins";

export const CACHE = cacheDir("spanish");
export const PIDAL = join(import.meta.dir, "data", "pidal.txt");
export const TAGS = join(import.meta.dir, "data", "tags.tsv");
export const WIKTIONARY = join(import.meta.dir, "data", "wiktionary.jsonl");
export const WIKTIONARY_ES = join(import.meta.dir, "data", "wiktionary-es.jsonl");

if (import.meta.main) {
  const force = process.argv.includes("--force");
  const kaikki = process.argv.includes("--kaikki");
  await fetchPinned({ reader: "spanish", sources: SOURCES, mirrors: MIRRORS }, force);
  for (const [path, sha] of [[PIDAL, PIDAL_SHA], [TAGS, TAGS_SHA]] as const) {
    const actual = sha256(await Bun.file(path).bytes());
    if (actual !== sha) throw new Error(`${path}: SHA-256 ${actual}, expected ${sha}`);
    console.log(`checked ${path.slice(join(import.meta.dir, "../..").length + 1)}`);
  }
  const tags = async () => [...parseTags(await Bun.file(TAGS).text()).values()].flat(2);
  await keepWiktionary({
    reader: "spanish", path: WIKTIONARY, sha: WIKTIONARY_SHA, url: KAIKKI_URL, language: "Old Spanish", fold: pack.fold,
    keys: async () => new Set((await tags()).map((part) => pack.fold(spelling(part.lemma, part.morph.split(" ")[0]!)))),
  }, kaikki, force);
  await keepWiktionary({
    reader: "spanish", path: WIKTIONARY_ES, sha: WIKTIONARY_ES_SHA, url: KAIKKI_ES_URL, language: "Spanish", fold: pack.fold,
    keys: async () => new Set((await tags()).map((part) => pack.fold(part.modern))),
  }, kaikki, force);
}
