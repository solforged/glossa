// The texts of the shelf (sources.ts TEXTS): where each one's data lies, and the parser that reads its OpenITI file into
// works and rows.
import { join } from "node:path";
import { cacheDir } from "../../../../../scripts/core/fetch";
import { readPinned } from "../../../../../scripts/core/pins";
import { TEXTS, type TextId } from "../sources";
import { FIRST_LINE, LAST_LINE, parseOpenITI, type Cuts, type OitiWork } from "./openiti";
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

/** data/<text>/cuts.tsv: "<first line of a paragraph>\t<first words of a row it is cut into>", in the text's order. */
async function readCuts(text: TextId): Promise<Cuts> {
  const cuts = new Map<number, string[]>();
  for (const line of (await Bun.file(join(textData(text), "cuts.tsv")).text()).split("\n")) {
    if (!line) continue;
    const [first, words] = line.split("\t") as [string, string];
    const list = cuts.get(Number(first));
    if (list) list.push(words);
    else cuts.set(Number(first), [words]);
  }
  return cuts;
}

/** A text's works and rows, from its OpenITI file. */
async function parseText(text: TextId, markdown: string): Promise<OitiWork[]> {
  switch (text) {
    case "muqaddimah":
      return parseOpenITI(markdown, await readCuts(text));
    case "ifada":
      return parseLAL(markdown);
    case "futuh":
      return parseFutuh(markdown, await readCuts(text));
  }
}

/** A text's works and rows, from the download fetch.ts left in the cache, checked against its pin. */
export async function readText(text: TextId, path = join(CACHE, TEXTS[text].file)): Promise<OitiWork[]> {
  return parseText(text, await readPinned(path, TEXTS[text].sha256, `the OpenITI file of ${text}`));
}
