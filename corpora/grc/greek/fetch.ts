// Downloads the Ancient Greek reader's pinned sources into .cache/sources/greek: the dictionaries (sources.ts) at its
// top, and each collection's texts and annotation (<collection>/sources.ts) under the collection's id. Each file is
// checked against its SHA-256; Perseus's hopper truncates a download now and then, so a file whose hash differs is
// fetched again (ATTEMPTS) before the fetch fails. Checks the Wiktionary extract all Ancient Greek readers share
// (packs/grc/data/wiktionary.jsonl.zst); with --kaikki, rewrites it from kaikki.org's current dump
// (packs/grc/build/wiktionary.ts) for the lemmas of every Ancient Greek reader.
import { join } from "node:path";
import { GRC_SOURCES } from "../../../packs/grc/build/sources";
import { keepWiktionary } from "../../../packs/grc/build/wiktionary";
import { fetchPinned, sharedWiktionaryKeys } from "../../../scripts/core/fetch";
import { COLLECTIONS } from "./collections";

const ATTEMPTS = 4;

/** The lemmas of every collection, for the Ancient Greek readers' shared Wiktionary extract. */
export async function wiktionaryKeys(): Promise<Set<string>> {
  const wanted = new Set<string>();
  for (const { lemmas } of COLLECTIONS) for (const lemma of await lemmas()) wanted.add(lemma);
  return wanted;
}

/**
 * The downloads and the extract's check or rewrite. Not awaited at the top level: the rewrite imports every Ancient
 * Greek reader's fetch.ts (sharedWiktionaryKeys), this one included, which must have finished evaluating by then.
 */
async function main(): Promise<void> {
  const force = process.argv.includes("--force");
  const sources = {
    ...GRC_SOURCES,
    ...Object.fromEntries(COLLECTIONS.flatMap(({ id, sources }) => Object.entries(sources).map(([rel, pin]) => [join(id, rel), pin]))),
  };
  await fetchPinned({ reader: "greek", sources, attempts: ATTEMPTS, backoffMs: 0 }, force);
  await keepWiktionary(() => sharedWiktionaryKeys("grc"), process.argv.includes("--kaikki"), force);
}

if (import.meta.main) void main();
