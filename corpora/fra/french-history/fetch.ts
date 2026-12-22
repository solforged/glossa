// Checks the pinned HTML transcriptions, the vendored CoNLL-U of their French and the French Wiktionary extract
// (packs/fra/build/wiktionary.ts); with --kaikki, rewrites the extract for the lemmas of every French reader.
import { join } from "node:path";
import { FRENCH } from "../../../packs/fra/build/reader";
import { fetchPinned, fetchR2Conllu } from "../../../scripts/core/fetch";
import { conlluKeys } from "../../../scripts/core/udpipe-reader";
import { modernKey, repairWord } from "./lemmas";
import { CONLLU_SHA, ID, PIN } from "./sources";

const CONLLU = join(import.meta.dir, "data", "conllu");

/** The folded lemmas of the French in Michelet's spelling and the modern one: what the reader needs of Wiktionary. */
export const wiktionaryKeys = (): Promise<Set<string>> =>
  conlluKeys(FRENCH, Object.keys(CONLLU_SHA).map((unit) => [unit, join(CONLLU, `${unit}.conllu`)] as const), (word) => {
    const key = FRENCH.pack.fold(repairWord(word).lemma);
    const modern = modernKey(key);
    return modern ? [key, modern] : [key];
  });

async function main(): Promise<void> {
  const force = process.argv.includes("--force");
  await fetchPinned(PIN, force);
  await fetchR2Conllu(ID, CONLLU, CONLLU_SHA, force);
  await FRENCH.keepExtract(process.argv.includes("--kaikki"), force);
}

if (import.meta.main) void main();
