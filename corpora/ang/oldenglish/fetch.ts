// Downloads the pinned Old English sources (sources.ts) into .cache/sources/oldenglish and checks each file's SHA-256.
import { cacheDir, fetchPinned } from "../../../scripts/core/fetch";
import { MIRRORS, SOURCES } from "./sources";

export const CACHE = cacheDir("oldenglish");

if (import.meta.main) {
  await fetchPinned({ reader: "oldenglish", sources: SOURCES, mirrors: MIRRORS }, process.argv.includes("--force"));
}
