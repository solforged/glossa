// Downloads and checks the reader's pinned sources and the classical reader's dictionaries. With --kaikki, rewrites
// data/wiktionary.jsonl: Wiktionary's entries for the lemmas the shared extract lacks.
import { join } from "node:path";
import { pack } from "../../../packs/lat";
import { fetchPinned, keepWiktionary } from "../../../scripts/core/fetch";
import { readText } from "../../../scripts/core/pins";
import { Wiktionary } from "../../../scripts/core/wiktionary";
import { SOURCES as CLASSICAL, KAIKKI_URL, AENEID_BOOKS, aeneidFile } from "../latin/sources";
import { WIKTIONARY } from "../vulgate/fetch";
import { SOURCES } from "./sources";

export const OWN_WIKTIONARY = join(import.meta.dir, "data", "wiktionary.jsonl");
export const OWN_WIKTIONARY_SHA = "6b6f6bafbb8161b575e8704649f1701e255df6d703774a0895c866268df9094c";

/** The lemmas of the annotation. */
export async function wiktionaryKeys(): Promise<Set<string>> {
  const { words } = await import("./build");
  return new Set((await words()).map((word) => pack.fold(word.lemma)));
}

if (import.meta.main) {
  const force = process.argv.includes("--force");
  await fetchPinned({ reader: "latin-prose", sources: SOURCES }, force);
  const shared = ["frieze.xml", "lewis-short.xml", ...Array.from({ length: AENEID_BOOKS }, (_, i) => aeneidFile(i + 1))];
  await fetchPinned({ reader: "latin", sources: Object.fromEntries(shared.map((rel) => [rel, CLASSICAL[rel]!])) }, force);
  await keepWiktionary({
    reader: "latin-prose", path: OWN_WIKTIONARY, sha: OWN_WIKTIONARY_SHA, url: KAIKKI_URL, language: "Latin", fold: pack.fold,
    keys: async () => {
      const known = new Wiktionary(await readText(WIKTIONARY), { fold: pack.fold, lemmasOnly: true });
      return new Set([...await wiktionaryKeys()].filter((key) => !known.has(key)));
    },
  }, process.argv.includes("--kaikki"), force);
}
