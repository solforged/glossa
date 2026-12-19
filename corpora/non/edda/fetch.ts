// Downloads every pinned Edda source (sources.ts) into .cache/sources/ and checks each file's SHA-256.
// Run: READER=edda bun run fetch [--force] [--check]
import { join } from "node:path";
import { fetchPinned, gutenbergMirrors } from "../../../scripts/core/fetch";
import { ROOT } from "../../../scripts/core/outputs";
import { pinnedPart, SOURCES } from "./sources";

if (import.meta.main) {
  const force = process.argv.includes("--force");
  const check = process.argv.includes("--check");
  // The files are under .cache/sources/ by their own directories (eae/, bugge/, …), not under one for the reader.
  await fetchPinned({
    reader: "edda", dir: join(ROOT, ".cache", "sources"), sources: SOURCES, mirrors: gutenbergMirrors, pinnedPart,
    attempts: 3, backoffMs: 1500, verify: true, offline: check && !force,
  }, force);
}
