// Builds Thucydides's books for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts).
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
import { thucydides } from "./site";
import { FILES } from "./sources";

const HISTORY: ProseCollection = {
  id: "thucydides", translator: "Crawley", noteKey: "cr", annotation: ANNOTATION,
  works: thucydides.works.map((info, i) => ({ info, files: FILES, book: String(i + 1) })),
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(HISTORY);
export const build = () => buildProse(HISTORY);
