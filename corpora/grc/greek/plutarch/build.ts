// Builds Plutarch for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts): one work
// per life, comparison or essay of the Moralia, each from its own Perseus and GLAUx files.
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
import { plutarch, WORKS } from "./site";
import { filesOf } from "./sources";

const PLUTARCH: ProseCollection = {
  id: "plutarch", translator: "Perrin and Babbitt", noteKey: "pe", annotation: ANNOTATION,
  works: plutarch.works.map((info, i) => {
    const { tlg, book, glaux = tlg } = WORKS[i]!;
    return { info, files: filesOf(tlg, glaux), book };
  }),
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(PLUTARCH);
export const build = () => buildProse(PLUTARCH);
