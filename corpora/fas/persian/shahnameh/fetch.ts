// Downloads the pinned sources (sources.ts), checks every download's SHA-256 and leaves what the build reads in
// .cache/sources/shahnameh: Ganjoor's JSON files for the story and Steingass's dictionary in SQLite. The CoNLL-U, the
// English, the alignment and the Wiktionary extract are checked into data/; the extract is checked against its pin, or,
// with --kaikki, rewritten from kaikki.org's current dump for the lemmas of the CoNLL-U.
//
//   bun corpora/shahnameh/fetch.ts           what a build needs
//   bun corpora/shahnameh/fetch.ts --force   fetch again what is cached
//   bun corpora/shahnameh/fetch.ts --kaikki  rewrite data/wiktionary.jsonl (then run tools/pins.ts)
import { join } from "node:path";
import { fold } from "../../../../packs/fas/spelling";
import { cacheDir, fetchPinned, keepWiktionary } from "../../../../scripts/core/fetch";
import { CONLLU_SHA as WISDOM_CONLLU } from "../wisdom/sources";
import { parseSection } from "./lib/conllu";
import { DERIVED, GANJOOR, KAIKKI_URL, SECTIONS, STEINGASS, WIKTIONARY_SHA } from "./sources";

export const CACHE = cacheDir("shahnameh");
export const DATA = join(import.meta.dir, "data");
export const WIKTIONARY = join(DATA, "wiktionary.jsonl");

export async function fetchAll(argv: readonly string[]): Promise<void> {
  const force = argv.includes("--force");
  const ganjoor = (name: string) => `https://raw.githubusercontent.com/ganjoor/ganjoor-data/${GANJOOR.commit}/${GANJOOR.path}/${name}.json`;
  await fetchPinned({
    reader: "shahnameh", verify: true,
    sources: {
      ...Object.fromEntries(Object.entries(GANJOOR.sha256).map(([name, sha]) => [join(DERIVED.ganjoor, `${name}.json`), [ganjoor(name), sha] as const])),
      [DERIVED.steingass]: [STEINGASS.url, STEINGASS.sha256],
    },
  }, force);
  await keepWiktionary({
    reader: "shahnameh", path: WIKTIONARY, sha: WIKTIONARY_SHA, url: KAIKKI_URL, language: "Persian", fold,
    // The Persian reader's lemmas: the Shahnameh's sections and the House of Wisdom's works.
    keys: async () => {
      const lemmas = new Set<string>();
      const files = [
        ...SECTIONS.map((section) => [join(DATA, "conllu", `${section}.conllu`), section] as const),
        ...Object.keys(WISDOM_CONLLU).map((slug) => [join(import.meta.dir, "..", "wisdom", "data", "conllu", `${slug}.conllu`), slug] as const),
      ];
      for (const [path, section] of files) {
        for (const sentence of parseSection(await Bun.file(path).text(), section)) {
          for (const surface of sentence.surfaces) for (const word of surface.words) lemmas.add(fold(word.lemma));
        }
      }
      return lemmas;
    },
  }, argv.includes("--kaikki"), force);
  console.log("shahnameh sources are in place");
}

if (import.meta.main) await fetchAll(process.argv);
