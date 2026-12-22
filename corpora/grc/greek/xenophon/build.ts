// Builds Xenophon's Hellenica and Anabasis for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose
// (corpora/grc/greek/prose.ts): one work per book, each from its work's Perseus and GLAUx files.
import type { CollectionBuild } from "../common";
import { outlinedByChapter } from "../lib/outline";
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
import { HEADINGS } from "./headings";
import { xenophon } from "./site";
import { filesOf } from "./sources";

const XENOPHON: ProseCollection = {
  id: "xenophon", translator: "Brownson", noteKey: "br", annotation: ANNOTATION,
  works: xenophon.works.map((info) => {
    const [work = "", book] = info.slug.split("-"); // "anabasis-4"
    return { info, files: filesOf(work), book };
  }),
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(XENOPHON);
export async function build(): Promise<CollectionBuild> {
  const built = await buildProse(XENOPHON);
  return { ...built, works: outlinedByChapter(built.works, HEADINGS) };
}
