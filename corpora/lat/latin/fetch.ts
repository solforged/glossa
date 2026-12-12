// Downloads and checks the pinned Latin sources. With --kaikki, refreshes the shared Wiktionary extract.
import { exists, mkdir, rename } from "node:fs/promises";
import { dirname, join } from "node:path";
import { extractWiktionary, formatExtract, WIKTIONARY, WIKTIONARY_SHA } from "../../../packs/lat/build/wiktionary";
import { downloadToFile, fetchPinned, fetchR2Blobs, kaikkiDump } from "../../../scripts/core/fetch";
import { sha256, SOURCE_ZSTD_LEVEL } from "../../../scripts/core/pins";
import { COLLECTIONS } from "./collections";
import { KAIKKI_URL, SOURCES } from "./sources";

if (import.meta.main) {
  const force = process.argv.includes("--force");
  const collections = COLLECTIONS.flatMap(({ id, sources }) => Object.entries(sources).map(([rel, source]) => [join(id, rel), source] as const));
  // Wikisource's API limits the rate of requests; fetchPinned waits as it says.
  await fetchPinned({ reader: "latin", sources: { ...SOURCES, ...Object.fromEntries(collections) }, verify: true }, force);

  if (process.argv.includes("--kaikki")) {
    const lemmas = new Set<string>();
    for (const { words } of COLLECTIONS) for (const { lemma } of await words()) lemmas.add(lemma);
    // kaikki republishes the dump weekly, so it is kept in the cache unpinned and only read to rewrite the extract.
    const dump = kaikkiDump("Latin");
    if (force || !await exists(dump)) await downloadToFile(dump, KAIKKI_URL, { reader: "latin" });
    const text = formatExtract(await extractWiktionary(dump, lemmas));
    if (!text.trim()) throw new Error("No Latin entries extracted; refusing to replace the shared extract");
    await mkdir(dirname(WIKTIONARY), { recursive: true });
    await Bun.write(`${WIKTIONARY}.${process.pid}.part`, Bun.zstdCompressSync(new TextEncoder().encode(text), { level: SOURCE_ZSTD_LEVEL }));
    await rename(`${WIKTIONARY}.${process.pid}.part`, WIKTIONARY);
    const sha = sha256(text);
    console.log(`wrote ${WIKTIONARY}; SHA-256 of JSONL: ${sha}`);
    if (sha !== WIKTIONARY_SHA) console.log("review the changed tables before updating WIKTIONARY_SHA in packs/lat/build/wiktionary.ts and running `bun run publish:sources`");
  } else {
    await fetchR2Blobs({ reader: "lat", dir: dirname(WIKTIONARY), files: { "wiktionary.jsonl.zst": WIKTIONARY_SHA }, force });
    console.log("checked Latin sources and the Wiktionary extract");
  }
}
