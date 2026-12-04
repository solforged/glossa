// Downloads the Sanskrit reader's pinned sources into .cache/sources/sanskrit, and the shared CDSL dictionaries: the
// classical collections' at its top (sources.ts), and the Ṛgveda's, the Upaniṣads' and the Bhagavadgītā's under their
// collection's id (<collection>/sources.ts). Run `READER=sanskrit bun run fetch [--force]`.
import { join } from "node:path";
import { fetchSanDictionaries } from "../../../packs/san/build/sources";
import { fetchPinned } from "../../../scripts/core/fetch";
import { SOURCES as GITA } from "./gita/sources";
import { SOURCES as RIGVEDA } from "./rigveda/sources";
import { SOURCES } from "./sources";
import { fetchWikisourceBatch } from "./upanishads/lib/wikisource";
import { SA_WIKISOURCE_PAGES, SBE_PAGES, SOURCES as UPANISHADS } from "./upanishads/sources";

/** A collection's sources, under its id. */
const under = (collection: string, sources: Readonly<Record<string, string>>): Record<string, string> =>
  Object.fromEntries(Object.entries(sources).map(([rel, url]) => [join(collection, rel), url]));

if (import.meta.main) {
  const force = process.argv.includes("--force");
  await fetchSanDictionaries(force);
  await fetchPinned({ reader: "sanskrit", sources: SOURCES }, force);
  await fetchPinned({ reader: "sanskrit", sources: under("rigveda", RIGVEDA), concurrency: 16, attempts: 3, backoffMs: 400 }, force);
  await fetchPinned({ reader: "sanskrit", sources: under("upanishads", UPANISHADS), concurrency: 10 }, force);
  const sbeFetched = await fetchWikisourceBatch("en.wikisource.org", SBE_PAGES, force);
  console.log(`sbe: ${SBE_PAGES.length} pages (${sbeFetched} fetched, ${SBE_PAGES.length - sbeFetched} cached)`);
  const saFetched = await fetchWikisourceBatch("sa.wikisource.org", SA_WIKISOURCE_PAGES, force);
  console.log(`sa.ws: ${SA_WIKISOURCE_PAGES.length} pages (${saFetched} fetched, ${SA_WIKISOURCE_PAGES.length - saFetched} cached)`);
  // Hundreds of Page: transclusions otherwise trigger Wikimedia's HTTP 429 limit.
  await fetchPinned({ reader: "sanskrit", sources: under("gita", GITA), spacing: { "en.wikisource.org": 1000 } }, force);
}
