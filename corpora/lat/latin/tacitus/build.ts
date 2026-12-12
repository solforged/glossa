// Builds Tacitus's Agricola, Germania and Dialogue on Orators from Furneaux's Latin (Perseus) and LASLA beside the reader's own English
// (lib/translated.ts): each chapter is a passage, aligned to LASLA's tokens of the same chapter, and its sections are
// printed as paragraphs.
import { join } from "node:path";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { laslaWords, readLasla, repairLasla, type LaslaWord } from "../../../../packs/lat/build/lasla";
import { cached, type CollectionBuild } from "../common";
import { buildTranslated, perseusDivisions, type Passage } from "../lib/translated";
import { tacitus } from "./site";
import { FILES } from "./sources";

const read = cached("tacitus");
const filesOf = (slug: string): (typeof FILES)[keyof typeof FILES] => {
  if (!(slug in FILES)) throw new Error(`Tacitus: no sources for ${slug}`);
  return FILES[slug as keyof typeof FILES];
};
const laslaSource = async (slug: string): Promise<string> => repairLasla(await read(filesOf(slug).lasla)).source;

export async function words(): Promise<LaslaWord[]> {
  return (await Promise.all(tacitus.works.map((info) => laslaSource(info.slug)))).flatMap(laslaWords);
}

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const out: CollectionBuild = { works: [], summary: [] };
  for (const info of tacitus.works) {
    const source = await laslaSource(info.slug);
    const lasla = readLasla(source);
    const chapters = perseusDivisions(await read(filesOf(info.slug).latin), "chapter", "section");
    const passages = chapters.map(({ n, lines }): Passage => {
      const tokens = lasla.filter((line) => line.book === Number(n)).flatMap((line) => line.tokens);
      if (!tokens.length) throw new Error(`Tacitus, ${info.title}: LASLA has no chapter ${n}`);
      return { prefix: n, lines, tokens };
    });
    if (new Set(lasla.map((line) => line.book)).size !== chapters.length) {
      throw new Error(`Tacitus, ${info.title}: LASLA's chapters are not Furneaux's`);
    }
    const { work, summary } = await buildTranslated({
      info, passages, laslaSource: source,
      english: join(import.meta.dir, `${info.slug}.en.md`), noteKey: "tr", prose: true,
    }, annotator);
    out.works.push(work);
    out.summary.push(summary);
  }
  return out;
}
