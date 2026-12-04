// Builds Sallust's Catiline from Ahlberg's Latin (Perseus) and LASLA beside the reader's own English
// (lib/translated.ts): each chapter is a passage, aligned to LASLA's tokens of the same chapter, and its sections are
// printed as paragraphs.
import { join } from "node:path";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { laslaWords, readLasla, repairLasla, type LaslaWord } from "../../../../packs/lat/build/lasla";
import { cached, type CollectionBuild } from "../common";
import { buildTranslated, perseusDivisions, type Passage } from "../lib/translated";
import { sallust } from "./site";
import { LASLA_FILE, LATIN_FILE } from "./sources";

const read = cached("sallust");
const laslaSource = async (): Promise<string> => repairLasla(await read(LASLA_FILE)).source;

export async function words(): Promise<LaslaWord[]> {
  return laslaWords(await laslaSource());
}

/**
 * Ahlberg's chapters. Perseus marks his sections, and chapter 54 inside chapter 53, by milestones; perseusDivisions
 * reads sections and chapters as divisions, so each milestone opens one.
 */
async function chapters(): Promise<ReturnType<typeof perseusDivisions>> {
  const xml = (await read(LATIN_FILE))
    .replace(/<milestone unit="chapter" n="(\d+)"\s*\/>/gu, '</div><div type="textpart" subtype="chapter" n="$1">')
    .replace(/<milestone unit="section" n="(\d+)"\s*\/>/gu, '</div><div type="textpart" subtype="section" n="$1">');
  const divisions = perseusDivisions(xml, "chapter", "section");
  if (divisions.length !== 61 || divisions.some(({ n }, i) => n !== String(i + 1))) throw new Error("Sallust: Perseus's chapters are not 1–61");
  return divisions;
}

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const source = await laslaSource();
  const lasla = readLasla(source);
  const divisions = await chapters();
  const passages = divisions.map(({ n, lines }): Passage => {
    const tokens = lasla.filter((line) => line.book === Number(n)).flatMap((line) => line.tokens);
    if (!tokens.length) throw new Error(`Sallust: LASLA has no chapter ${n}`);
    return { prefix: n, lines, tokens };
  });
  if (new Set(lasla.map((line) => line.book)).size !== divisions.length) throw new Error("Sallust: LASLA's chapters are not Ahlberg's");
  const { work, summary } = await buildTranslated({
    info: sallust.works[0]!, passages, laslaSource: source,
    english: join(import.meta.dir, "catiline.en.md"), noteKey: "tr", prose: true,
  }, annotator);
  return { works: [work], summary: [summary] };
}
