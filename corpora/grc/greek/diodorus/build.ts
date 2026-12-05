// Builds Diodorus for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts): the account
// of Egypt in Book I of the Library of History (1.10–98), from Perseus's Greek of Books 1–5, Oldfather's English of
// Book I on four LacusCurtius pages (diodorus/oldfather.ts), and one GLAUx file.
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
import { parseOldfather } from "./oldfather";
import { diodorus } from "./site";
import { FILES } from "./sources";

const DIODORUS: ProseCollection = {
  id: "diodorus", translator: "Oldfather", noteKey: "ol", annotation: ANNOTATION,
  parseEnglish: (pages, _book, what) => parseOldfather(pages, what),
  works: [{ info: diodorus.works[0]!, files: FILES, book: "1", excerpts: [["1.10.1", "1.98.10"]] }],
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(DIODORUS);
export const build = () => buildProse(DIODORUS);
