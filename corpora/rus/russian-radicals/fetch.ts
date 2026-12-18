// Downloads the Russian Radical Thought reader's pinned sources into .cache/sources/russian-radicals, each collection's
// (<collection>/sources.ts) under its id, and checks the collections' vendored CoNLL-U and the Russian Wiktionary extract
// (packs/rus/build/wiktionary.ts); with --kaikki, rewrites the extract from kaikki.org's dump for the lemmas of every
// Russian reader, these collections' among them (wiktionaryKeys).
import { join } from "node:path";
import { keepExtract } from "../../../packs/rus/build/wiktionary";
import { fetchPinned } from "../../../scripts/core/fetch";
import { COLLECTIONS } from "./collections";
import { READER } from "./common";

/** The folded lemmas of the collections and of their repaired lemmas: what the reader needs of Wiktionary. */
export async function wiktionaryKeys(): Promise<Set<string>> {
  const keys = new Set<string>();
  for (const collection of COLLECTIONS) for (const key of await collection.keys()) keys.add(key);
  return keys;
}

async function main(): Promise<void> {
  const force = process.argv.includes("--force");
  const sources: Record<string, readonly [url: string, sha: string]> = {};
  const mirrors: Record<string, readonly string[]> = {};
  for (const { id, sources: pins, mirrors: fallbacks } of COLLECTIONS) {
    for (const [rel, pin] of Object.entries(pins)) sources[join(id, rel)] = pin;
    for (const [rel, urls] of Object.entries(fallbacks ?? {})) mirrors[join(id, rel)] = urls;
  }
  await fetchPinned({ reader: READER, sources, mirrors }, force);
  for (const collection of COLLECTIONS) await collection.check(force);
  await keepExtract(process.argv.includes("--kaikki"), force);
}

if (import.meta.main) void main();
