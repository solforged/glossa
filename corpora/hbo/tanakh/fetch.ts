// Downloads the pinned Tanakh sources (sources.ts) into .cache/sources/tanakh and checks each file's SHA-256.
import { cacheDir, fetchPinned } from "../../../scripts/core/fetch";
import { SOURCES } from "./sources";

export const CACHE = cacheDir("tanakh");

if (import.meta.main) {
  const sources = Object.fromEntries(Object.entries(SOURCES).map(([rel, { url, sha256, member }]) => [rel, [url, sha256, member] as const]));
  await fetchPinned({ reader: "tanakh", sources }, process.argv.includes("--force"));
}
