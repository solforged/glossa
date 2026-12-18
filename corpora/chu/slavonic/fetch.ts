// Downloads the pinned Old Church Slavonic sources (sources.ts) into .cache/sources/slavonic and checks the Wiktionary
// extract kept in data/; with --kaikki, rewrites the extract from kaikki.org's current dump for the treebank's lemmas.
import { join } from "node:path";
import { pack } from "../../../packs/chu";
import { cacheDir, fetchPinned, keepWiktionary } from "../../../scripts/core/fetch";
import { parseProiel } from "../../../scripts/core/proiel";
import { lemmaOf } from "./lemmas";
import { KAIKKI_URL, MIRRORS, SOURCES, WIKTIONARY_SHA } from "./sources";

export const CACHE = cacheDir("slavonic");
export const WIKTIONARY = join(import.meta.dir, "data", "wiktionary.jsonl");

if (import.meta.main) {
  const force = process.argv.includes("--force");
  await fetchPinned({ reader: "slavonic", sources: SOURCES, mirrors: MIRRORS }, force);
  await keepWiktionary({
    reader: "slavonic", path: WIKTIONARY, sha: WIKTIONARY_SHA, url: KAIKKI_URL, language: "Old Church Slavonic",
    fold: pack.fold,
    keys: async () => {
      const text = parseProiel(await Bun.file(join(CACHE, "proiel/marianus.xml")).text());
      const tokens = text.divisions.flatMap((d) => d.sentences.flatMap((s) => s.tokens));
      return new Set(tokens.map((token) => pack.fold(lemmaOf(token.lemma, ""))));
    },
  }, process.argv.includes("--kaikki"), force);
}
