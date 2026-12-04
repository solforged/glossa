// Builds Epictetus for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts): Arrian's
// preface and the four books of the Discourses, one work each, and the Enchiridion, each from its work's Perseus and
// GLAUx files. Long divides his English only by chapters; annotation.ts cuts it at the Greek's sections.
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
import { epictetus } from "./site";
import { filesOf } from "./sources";

const EPICTETUS: ProseCollection = {
  id: "epictetus", translator: "Long", noteKey: "lo", annotation: ANNOTATION,
  works: epictetus.works.map((info) => {
    const [work = "", book] = info.slug.split("-"); // "discourses-2", "discourses-preface", "enchiridion"
    return { info, files: filesOf(work), ...(book ? { book: book === "preface" ? "0" : book } : {}) };
  }),
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(EPICTETUS);
export const build = () => buildProse(EPICTETUS);
