// Fetches pinned sources for the German classics reader into .cache/sources/german/ and checks the German Wiktionary
// extract (packs/deu/build/wiktionary.ts); with --kaikki, rewrites it from kaikki.org's dump for the lemmas of every
// German reader, the German collections' CoNLL-U among them (wiktionaryKeys).
import { join } from "node:path";
import { GERMAN } from "../../../packs/deu/build/reader";
import { spellingKeys } from "../../../packs/deu/build/wiktionary";
import { fetchPinned, fetchR2Conllu } from "../../../scripts/core/fetch";
import { conlluKeys } from "../../../scripts/core/udpipe-reader";
import { normalizeLemma, unsyncopated } from "./lib/lemmas";
import { FAUST1_CONLLU_SHA, GOETHE_MIRRORS, GOETHE_SOURCES } from "./sources";

export const FAUST1_CONLLU = join(import.meta.dir, "goethe", "data", "conllu", "faust-1.conllu");

/** The folded lemmas of the collections' CoNLL-U, with the spellings the build tries: what the reader needs of Wiktionary. */
export const wiktionaryKeys = (): Promise<Set<string>> =>
  conlluKeys(GERMAN, [["faust-1", FAUST1_CONLLU]], (w) => {
    const key = GERMAN.pack.fold(normalizeLemma(w.lemma, w.form, w.upos));
    return [...spellingKeys(key), ...unsyncopated(key)];
  });

async function main(): Promise<void> {
  const force = process.argv.includes("--force");
  await fetchPinned({
    reader: "german",
    sources: GOETHE_SOURCES,
    mirrors: GOETHE_MIRRORS,
  }, force);
  await fetchR2Conllu("german", join(import.meta.dir, "goethe", "data", "conllu"), { "faust-1": FAUST1_CONLLU_SHA }, force);
  await GERMAN.keepExtract(process.argv.includes("--kaikki"), force);
}

if (import.meta.main) void main();
