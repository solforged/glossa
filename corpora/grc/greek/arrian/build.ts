// Builds Arrian for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts): a work to
// each book of the Anabasis (Chinnock's English, chinnock.ts) and the Indica (Robson's, robson.ts), from Perseus's Greek
// and GLAUx's annotation of it.
import type { CollectionBuild } from "../common";
import { outlinedByChapter } from "../lib/outline";
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION, mendGreek } from "./annotation";
import { parseChinnock } from "./chinnock";
import { HEADINGS } from "./headings";
import { parseRobson } from "./robson";
import { arrian } from "./site";
import { ANABASIS, INDICA } from "./sources";

const ARRIAN: ProseCollection = {
  id: "arrian", translator: "Chinnock and Robson", noteKey: "ch", annotation: ANNOTATION, joinUnmarked: true, mendGreek,
  parseEnglish: ([html], book, what) => (book === undefined ? parseRobson(html!, what) : parseChinnock(html!, book, what)),
  works: arrian.works.map((info, i) => (i < arrian.works.length - 1
    ? { info, files: ANABASIS, book: String(i + 1) }
    : { info, files: INDICA })),
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(ARRIAN);
export async function build(): Promise<CollectionBuild> {
  const built = await buildProse(ARRIAN);
  return { ...built, works: outlinedByChapter(built.works, HEADINGS) };
}
