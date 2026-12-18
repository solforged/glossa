// The texts of the shelf (sources.ts TEXTS): where each one's data lies, and the parser that reads its OpenITI file into
// works and rows.
import { join } from "node:path";
import { cacheDir } from "../../../../../scripts/core/fetch";
import { readPinned } from "../../../../../scripts/core/pins";
import { TEXTS, type TextId } from "../sources";
import { FIRST_LINE, LAST_LINE, parseOpenITI, type OitiWork } from "./openiti";
import { FUTUH_LINES, parseFutuh } from "./futuh";
import { parseLAL } from "./lal";

/** .cache/sources/muqaddimah: what fetch.ts downloads and unpacks. */
export const CACHE = cacheDir("muqaddimah");

/** corpora/muqaddimah/data: the shared Wiktionary extract, and a directory per text. */
export const DATA = join(import.meta.dir, "..", "data");

/** data/<text>: the text's units.json, conllu/, en/ and notes.tsv. */
export const textData = (text: TextId): string => join(DATA, text);

/** The lines of the OpenITI file a text's works come from, where they are part of a larger file (units.json `lines`). */
export const EXTENT: Readonly<Record<TextId, readonly [number, number] | undefined>> = {
  muqaddimah: [FIRST_LINE, LAST_LINE],
  ifada: undefined,
  futuh: FUTUH_LINES,
};

/** A text's works and rows, from its OpenITI file. */
export function parseText(text: TextId, markdown: string): OitiWork[] {
  switch (text) {
    case "muqaddimah":
      return parseOpenITI(markdown);
    case "ifada":
      return parseLAL(markdown);
    case "futuh":
      return parseFutuh(markdown);
  }
}

/** A text's works and rows, from the download fetch.ts left in the cache, checked against its pin. */
export async function readText(text: TextId, path = join(CACHE, TEXTS[text].file)): Promise<OitiWork[]> {
  return parseText(text, await readPinned(path, TEXTS[text].sha256, `the OpenITI file of ${text}`));
}
