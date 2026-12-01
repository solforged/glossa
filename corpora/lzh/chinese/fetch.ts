// Downloads the Classical Chinese reader's pinned sources into .cache/sources/chinese: Unihan (sources.ts) at its top,
// and each collection's texts under the collection's id (<collection>/sources.ts), with the collection's documents of
// the Kyoto University Treebank. Each file is checked against its SHA-256. Checks the Wiktionary extract kept in
// packs/lzh/data/; with --kaikki, rewrites it from kaikki.org's current dump for the words of every collection.
import { join } from "node:path";
import { fetchKyotoDocs, headwordsFromConllu, keepChineseWiktionary } from "../../../packs/lzh/build/fetch";
import { fetchPinned, gutenbergMirrors } from "../../../scripts/core/fetch";
import { COLLECTIONS } from "./collections";
import { KYOTO_FILE } from "./common";
import { SOURCES } from "./sources";

if (import.meta.main) {
  const force = process.argv.includes("--force");
  const sources: Record<string, readonly [url: string, sha: string, member?: string]> = { ...SOURCES };
  for (const { id, sources: pins } of COLLECTIONS) {
    for (const [rel, pin] of Object.entries(pins)) sources[join(id, rel)] = pin;
  }
  await fetchPinned({ reader: "chinese", sources, mirrors: gutenbergMirrors }, force);
  const extracts = COLLECTIONS.flatMap(({ id, kyoto }) => (kyoto ? [{ dest: join(id, KYOTO_FILE), ...kyoto }] : []));
  await fetchKyotoDocs("chinese", extracts, force);
  if (!process.argv.includes("--no-wiktionary")) {
    await keepChineseWiktionary("chinese", process.argv.includes("--kaikki"), () => headwordsFromConllu(COLLECTIONS.flatMap((c) => c.conllu)));
  }
}
