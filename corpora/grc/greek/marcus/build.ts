// Builds Marcus Aurelius for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts): the
// twelve books of the Meditations, one work each, from one Perseus file and one GLAUx file. Long's English, from
// Wikisource (long.ts), is divided only by chapters; annotation.ts cuts it at the Greek's sections.
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
import { parseLong } from "./long";
import { marcus } from "./site";
import { FILES } from "./sources";

const MARCUS: ProseCollection = {
  id: "marcus", translator: "Long", noteKey: "lo", annotation: ANNOTATION, parseEnglish: ([json], book, what) => parseLong(json!, book, what),
  works: marcus.works.map((info) => ({ info, files: FILES, book: info.slug.split("-")[1]! })),
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(MARCUS);
export const build = () => buildProse(MARCUS);
