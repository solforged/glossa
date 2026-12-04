// Builds book 1 of Caesar's Gallic War from Holmes's Latin (Perseus) and LASLA beside the reader's own English
// (lib/translated.ts): each chapter is a passage, aligned to LASLA's tokens of the same chapter, and its sections are
// printed as paragraphs. Perseus's file holds all eight books; the build reads the first.
import { join } from "node:path";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { laslaWords, readLasla, repairLasla, type LaslaWord } from "../../../../packs/lat/build/lasla";
import { cached, type CollectionBuild } from "../common";
import { buildTranslated, perseusDivisions, type Passage } from "../lib/translated";
import { caesar } from "./site";
import { LASLA_FILE, LATIN_FILE } from "./sources";

const read = cached("caesar");
/** LASLA's source, each word cited by its chapter as the book ("Capitulum_12,Paragraphus_3"), as for Sallust's chapters. */
const laslaSource = async (): Promise<string> =>
  repairLasla((await read(LASLA_FILE)).replace(/CitationHierarchy=Liber_1,Capitulum_/gu, "CitationHierarchy=Capitulum_")).source;

export async function words(): Promise<LaslaWord[]> {
  return laslaWords(await laslaSource());
}

/**
 * Book 1's chapters: the text from its division to book 2's. Perseus writes a book's number before its type, and two
 * spaces before a chapter's or section's, where perseusDivisions reads "<div type=…" with the number after.
 */
async function chapters(): Promise<ReturnType<typeof perseusDivisions>> {
  const xml = (await read(LATIN_FILE))
    .replace(/<div n="([^"]+)" type="textpart" subtype="(\w+)"/gu, '<div type="textpart" subtype="$2" n="$1"')
    .replace(/<div {2}type=/gu, "<div type=");
  const book = (n: number): number => xml.indexOf(`<div type="textpart" subtype="book" n="${n}"`);
  const [start, end] = [book(1), book(2)];
  if (start < 0 || end < start) throw new Error("Caesar: Perseus has no book 1 before book 2");
  const divisions = perseusDivisions(xml.slice(start, end), "chapter", "section");
  if (divisions.length !== 54) throw new Error(`Caesar: book 1 has ${divisions.length} chapters, not 54`);
  return divisions;
}

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const source = await laslaSource();
  const lasla = readLasla(source);
  const divisions = await chapters();
  const passages = divisions.map(({ n, lines }): Passage => {
    const tokens = lasla.filter((line) => line.book === Number(n)).flatMap((line) => line.tokens);
    if (!tokens.length) throw new Error(`Caesar: LASLA has no chapter ${n}`);
    return { prefix: n, lines, tokens };
  });
  const { work, summary } = await buildTranslated({
    info: caesar.works[0]!, passages, laslaSource: source,
    english: join(import.meta.dir, "gallic-war-1.en.md"), noteKey: "tr", prose: true,
  }, annotator);
  return { works: [work], summary: [summary] };
}
