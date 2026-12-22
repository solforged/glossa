// Builds Strabo for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts): the first
// chapter of Book XVII of the Geography (17.1.1–54, Egypt), from Perseus's Greek and English of the whole work and one
// GLAUx file.
import type { CollectionBuild } from "../common";
import { outlined } from "../lib/outline";
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
import { HEADINGS } from "./headings";
import { strabo } from "./site";
import { FILES } from "./sources";

const STRABO: ProseCollection = {
  id: "strabo", translator: "Hamilton and Falconer", noteKey: "hf", annotation: ANNOTATION,
  works: [{ info: strabo.works[0]!, files: FILES, book: "17", excerpts: [["17.1.1", "17.1.54"]] }],
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(STRABO);
export async function build(): Promise<CollectionBuild> {
  const built = await buildProse(STRABO);
  // One chapter is printed, so its sections number the contents.
  return { ...built, works: outlined(built.works, HEADINGS, (_work, cite) => cite.slice(cite.lastIndexOf(".") + 1)) };
}
