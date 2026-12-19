// Checks the pinned French source TSVs and vendored CoNLL-U files under corpora/fustel/data/ and the French Wiktionary
// extract (packs/fra/build/wiktionary.ts); with --kaikki, rewrites the extract from kaikki.org's dump for the lemmas of
// every French reader, these works' among them (wiktionaryKeys).
import { join } from "node:path";
import { FRENCH } from "../../../../packs/fra/build/reader";
import { fetchR2Conllu } from "../../../../scripts/core/fetch";
import { readPinned } from "../../../../scripts/core/pins";
import { conlluKeys } from "../../../../scripts/core/udpipe-reader";
import { modernKey, normalizeLemma } from "./lib/lemmas";
import { CONLLU_SHA, SOURCE_SHA, WORK_SLUGS } from "./sources";

export const DATA = join(import.meta.dir, "data");

/** The folded lemmas of the works in the author's spelling and the modern one: what the reader needs of Wiktionary. */
export const wiktionaryKeys = (): Promise<Set<string>> =>
  conlluKeys(FRENCH, WORK_SLUGS.map((slug) => [slug, join(DATA, "conllu", `${slug}.conllu`)] as const), (w) => {
    const key = FRENCH.pack.fold(normalizeLemma(w.lemma, w.form));
    const modern = modernKey(key);
    return modern ? [key, modern] : [key];
  });

export async function checkPinned(force = false): Promise<void> {
  for (const slug of WORK_SLUGS) {
    await readPinned(join(DATA, "fr", `${slug}.tsv`), SOURCE_SHA[slug]!, `corpora/fra/french-scholarship/fustel/data/fr/${slug}.tsv`);
    console.log(`checked corpora/fra/french-scholarship/fustel/data/fr/${slug}.tsv`);
  }
  await fetchR2Conllu("french-scholarship/fustel", join(DATA, "conllu"), CONLLU_SHA, force);
}

async function main(): Promise<void> {
  const force = process.argv.includes("--force");
  await checkPinned(force);
  await FRENCH.keepExtract(process.argv.includes("--kaikki"), force);
}

if (import.meta.main) void main();
