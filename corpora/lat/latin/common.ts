import { join } from "node:path";
import { ROOT } from "../../../scripts/core/outputs";
import type { Work } from "../../../scripts/core/types";

/** The dictionaries and LASLA's Aeneid are shared; each collection's sources are under its id. */
export const CACHE = join(ROOT, ".cache", "sources", "latin");

/** Reads a cached file of a collection or, with no collection, of the reader. */
export const cached = (collection?: string) => (rel: string): Promise<string> =>
  Bun.file(collection ? join(CACHE, collection, rel) : join(CACHE, rel)).text();

export interface CollectionBuild {
  works: Work[];
  summary: string[];
}
