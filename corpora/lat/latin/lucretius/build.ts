// Builds book 1 of Lucretius from Perseus's Latin and LASLA beside the reader's own English (lib/translated.ts).
// Each of Perseus's paragraphs ("cards") is a passage, aligned to LASLA's tokens of the same lines.
import { join } from "node:path";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { laslaWords, readLasla, repairLasla, type LaslaWord } from "../../../../packs/lat/build/lasla";
import { cached, type CollectionBuild } from "../common";
import { buildTranslated, lineNumber, perseusDivisions, type Passage, type PrintedLine } from "../lib/translated";
import { lucretius } from "./site";
import { LASLA_FILE, LATIN_FILE } from "./sources";

const read = cached("lucretius");
const laslaSource = async (): Promise<string> => repairLasla(await read(LASLA_FILE)).source;

export async function words(): Promise<LaslaWord[]> {
  return laslaWords(await laslaSource());
}

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const source = await laslaSource();
  const book = perseusDivisions(await read(LATIN_FILE), "book").find((division) => division.n === "1");
  if (!book) throw new Error("Lucretius: Perseus has no book 1");
  const cards: PrintedLine[][] = [];
  for (const line of book.lines) {
    if (line.card || !cards.length) cards.push([]);
    cards.at(-1)!.push(line);
  }
  const lasla = readLasla(source);
  const passages = cards.map((lines, c): Passage => {
    const from = lineNumber(lines[0]!.n);
    const to = c + 1 < cards.length ? lineNumber(cards[c + 1]![0]!.n) : Infinity;
    return { prefix: "1", lines, tokens: lasla.filter((line) => lineNumber(line.line) >= from && lineNumber(line.line) < to).flatMap((line) => line.tokens) };
  });
  if (lineNumber(lasla[0]!.line) < lineNumber(book.lines[0]!.n)) throw new Error("Lucretius: LASLA's lines begin before Perseus's");
  const { work, summary } = await buildTranslated({
    info: lucretius.works[0]!, passages, laslaSource: source,
    english: join(import.meta.dir, "de-rerum-natura-1.en.md"), noteKey: "tr",
  }, annotator);
  return { works: [work], summary: [summary] };
}
