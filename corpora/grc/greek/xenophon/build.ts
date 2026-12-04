// Builds Xenophon's Hellenica and Anabasis for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose
// (corpora/grc/greek/prose.ts): one work per book, each from its work's Perseus and GLAUx files.
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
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
export const build = () => buildProse(XENOPHON);
