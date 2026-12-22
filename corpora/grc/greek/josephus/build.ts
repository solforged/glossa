// Builds Josephus for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts): Against
// Apion, Book 1, from one Perseus file of each language and one GLAUx file.
import type { CollectionBuild } from "../common";
import { outlined } from "../lib/outline";
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
import { HEADINGS } from "./headings";
import { josephus } from "./site";
import { FILES } from "./sources";

const JOSEPHUS: ProseCollection = {
  id: "josephus", translator: "Whiston", noteKey: "wh", annotation: ANNOTATION,
  works: [{ info: josephus.works[0]!, files: FILES, book: "1" }],
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(JOSEPHUS);
export async function build(): Promise<CollectionBuild> {
  const built = await buildProse(JOSEPHUS);
  // One book is printed, so its sections number the contents.
  return { ...built, works: outlined(built.works, HEADINGS, (_work, cite) => cite.slice(cite.lastIndexOf(".") + 1)) };
}
