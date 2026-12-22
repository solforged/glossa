// Downloads the pinned Nibelungenlied sources (sources.ts) into .cache/sources/nibelungen, checks the tags and the
// Wiktionary extract kept in data/; with --kaikki, rewrites the extract from kaikki.org's current dump for the words
// whose lemma could be the poem's (lib/lemmas.ts), matched by the loose key.
import { join } from "node:path";
import { pack } from "../../../packs/gmh";
import { cacheDir, fetchPinned, keepWiktionary } from "../../../scripts/core/fetch";
import { ALIASES, LEMMAS, looseKey } from "./lib/lemmas";
import { parseLexicon, parseParzival, parseStanzas } from "./lib/mhdbdb";
import { PARZIVAL_FORMS } from "./lib/parzival";
import { KAIKKI_URL, MIRRORS, SOURCES, TAGS_SHA, WIKTIONARY_SHA } from "./sources";
import { sha256 } from "../../../scripts/core/pins";

export const CACHE = cacheDir("nibelungen");
export const WIKTIONARY = join(import.meta.dir, "data", "wiktionary.jsonl");
export const TAGS = join(import.meta.dir, "data", "tags.tsv");

/** The dictionaries' key for a word: the loose key of its fold. */
export const dictionaryKey = (word: string): string => looseKey(pack.fold(word));

if (import.meta.main) {
  const force = process.argv.includes("--force");
  await fetchPinned({ reader: "nibelungen", sources: SOURCES, mirrors: MIRRORS }, force);
  const tags = sha256(await Bun.file(TAGS).bytes());
  if (tags !== TAGS_SHA) throw new Error(`corpora/gmh/nibelungen/data/tags.tsv: SHA-256 ${tags}, expected ${TAGS_SHA}`);
  console.log("checked corpora/gmh/nibelungen/data/tags.tsv");
  await keepWiktionary({
    reader: "nibelungen", path: WIKTIONARY, sha: WIKTIONARY_SHA, url: KAIKKI_URL, language: "Middle High German",
    fold: dictionaryKey,
    keys: async () => {
      const lexicon = parseLexicon(await Bun.file(join(CACHE, "lexicon.xml")).text());
      const words = [
        ...parseStanzas(await Bun.file(join(CACHE, "NLB.tei.xml")).text()).flatMap((stanza) => stanza.lines.flat()),
        ...parseParzival(await Bun.file(join(CACHE, "PZ.tei.xml")).text(), 6).flatMap((line) => line.items),
      ].flatMap((item) => item.kind === "w" ? [item] : []);
      // Every lemma MHDBDB gives, and for the words it leaves without one, the written form and every lemma the rules
      // may choose.
      const lemmas = [
        ...words.map((word) => word.lemmaRef ? lexicon.get(word.lemmaRef)! : word.form),
        ...Object.values(LEMMAS), ...Object.values(ALIASES), "ich", "wir", "dû", "ir", "er", "ez", "sie",
        ...Object.values(PARZIVAL_FORMS).map((reading) => reading.split(" ")[0]!),
      ];
      return new Set(lemmas.map(dictionaryKey));
    },
  }, process.argv.includes("--kaikki"), force);
}
