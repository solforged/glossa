// Downloads the pinned sources of the Coptic reader (sources.ts) into .cache/sources/coptic and checks the Wiktionary
// extract kept in data/; with --kaikki, rewrites it from kaikki.org's current dump: the entries under the words the
// texts have.
import { join } from "node:path";
import { pack } from "../../../packs/cop";
import { cacheDir, fetchPinned, keepWiktionary } from "../../../scripts/core/fetch";
import { parseTt } from "./lib/tt";
import { KAIKKI_URL, SOURCES, WIKTIONARY_SHA } from "./sources";

export const CACHE = cacheDir("coptic");
export const DATA = join(import.meta.dir, "data");
export const WIKTIONARY = join(DATA, "wiktionary.jsonl");
/** The Gospel of Mark's files, a chapter each. */
export const MARK = Object.keys(SOURCES).filter((rel) => rel.startsWith("mark/") && rel.endsWith(".tt")).sort();

/** The keys of every lemma of the texts. */
export async function wiktionaryKeys(): Promise<Set<string>> {
  const keys = new Set<string>();
  for (const rel of ["thomas.tt", ...MARK]) {
    for (const group of parseTt(await Bun.file(join(CACHE, rel)).text(), "0")) {
      for (const part of group.parts) keys.add(pack.fold(part.lemma));
    }
  }
  return keys;
}

async function main(): Promise<void> {
  const force = process.argv.includes("--force");
  await fetchPinned({ reader: "coptic", sources: SOURCES }, force);
  await keepWiktionary({
    reader: "coptic", path: WIKTIONARY, sha: WIKTIONARY_SHA, url: KAIKKI_URL, language: "Coptic", fold: pack.fold,
    keys: wiktionaryKeys,
  }, process.argv.includes("--kaikki"), force);
}

if (import.meta.main) void main();
