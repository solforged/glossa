// Builds Thucydides's books for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts).
import type { CollectionBuild } from "../common";
import { outlinedByChapter } from "../lib/outline";
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
import { HEADINGS } from "./headings";
import { thucydides } from "./site";
import { FILES } from "./sources";

const HISTORY: ProseCollection = {
  id: "thucydides", translator: "Crawley", noteKey: "cr", annotation: ANNOTATION,
  works: thucydides.works.map((info, i) => ({ info, files: FILES, book: String(i + 1) })),
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(HISTORY);
export async function build(): Promise<CollectionBuild> {
  const built = await buildProse(HISTORY);
  return { ...built, works: outlinedByChapter(built.works, HEADINGS) };
}
