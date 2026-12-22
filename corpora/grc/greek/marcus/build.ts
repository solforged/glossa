// Builds Marcus Aurelius for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts): the
// twelve books of the Meditations, one work each, from one Perseus file and one GLAUx file. Long's English, from
// Wikisource (long.ts), is divided only by chapters; annotation.ts cuts it at the Greek's sections.
import type { CollectionBuild } from "../common";
import { outlinedByChapter } from "../lib/outline";
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
import { HEADINGS } from "./headings";
import { parseLong } from "./long";
import { marcus } from "./site";
import { FILES } from "./sources";

const MARCUS: ProseCollection = {
  id: "marcus", translator: "Long", noteKey: "lo", annotation: ANNOTATION, parseEnglish: ([json], book, what) => parseLong(json!, book, what),
  works: marcus.works.map((info) => ({ info, files: FILES, book: info.slug.split("-")[1]! })),
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(MARCUS);
export async function build(): Promise<CollectionBuild> {
  const built = await buildProse(MARCUS);
  return { ...built, works: outlinedByChapter(built.works, HEADINGS) };
}
