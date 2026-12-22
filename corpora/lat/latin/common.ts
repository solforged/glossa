import { join } from "node:path";
import { ROOT } from "../../../scripts/core/outputs";
import type { Work } from "../../../scripts/core/types";

/** The dictionaries and LASLA's Aeneid are shared; each collection's sources are under its id. */
export const CACHE = join(ROOT, ".cache", "sources", "latin");

/** Reads a cached file of a collection or, with no collection, of the reader. */
export const cached = (collection?: string) => (rel: string): Promise<string> =>
  Bun.file(collection ? join(CACHE, collection, rel) : join(CACHE, rel)).text();

/**
 * A transcription's text without its spaces before a mark of punctuation or a closing bracket (an ellipsis keeps them),
 * and with one after a comma or semicolon the next word is glued to.
 */
export const tidy = (text: string): string =>
  text.replace(/ (?=\))|(?<![.…]) (?=[,;]|\.(?![ .]*\.))/gu, "").replace(/(?<=[,;])(?=\p{L})/gu, " ");

export interface CollectionBuild {
  works: Work[];
  summary: string[];
}
