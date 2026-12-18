// What the collections of the Russian Radical Thought reader share: its id and its cache. Each collection keeps its
// pinned sources in the cache under its own id, and corpora/rus/russian-radicals/collections.ts lists them for the build
// and the fetch.
import { join } from "node:path";
import { cacheDir } from "../../../scripts/core/fetch";

export const READER = "russian-radicals";

/** The reader's cache, with each collection's sources under its id. */
export const CACHE = cacheDir(READER);

/** The cache directory of a collection. */
export const collectionCache = (collection: string): string => join(CACHE, collection);
