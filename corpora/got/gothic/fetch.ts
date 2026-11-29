// Downloads the pinned Gothic sources (sources.ts) into .cache/sources/gothic and checks the Wiktionary extract kept
// in data/; with --kaikki, rewrites the extract from kaikki.org's current dump for the treebank's lemmas.
import { join } from "node:path";
import { pack } from "../../../packs/got";
import { cacheDir, fetchPinned, keepWiktionary } from "../../../scripts/core/fetch";
import { parseProiel } from "../../../scripts/core/proiel";
import { lemmaOf } from "./lemmas";
import { KAIKKI_URL, MIRRORS, SOURCES, WIKTIONARY_SHA } from "./sources";

export const CACHE = cacheDir("gothic");
export const WIKTIONARY = join(import.meta.dir, "data", "wiktionary.jsonl");

if (import.meta.main) {
  const force = process.argv.includes("--force");
  await fetchPinned({ reader: "gothic", sources: SOURCES, mirrors: MIRRORS }, force);
  await keepWiktionary({
    reader: "gothic", path: WIKTIONARY, sha: WIKTIONARY_SHA, url: KAIKKI_URL, language: "Gothic", fold: pack.fold,
    keys: async () => {
      const text = parseProiel(await Bun.file(join(CACHE, "proiel/gothic-nt.xml")).text());
      const tokens = text.divisions.flatMap((d) => d.sentences.flatMap((s) => s.tokens));
      return new Set(tokens.map((token) => pack.fold(lemmaOf(token.lemma))));
    },
  }, process.argv.includes("--kaikki"), force);
}
