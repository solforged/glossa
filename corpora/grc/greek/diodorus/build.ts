// Builds Diodorus for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts): a work
// to each book of the Library of History that survives whole (1–5, 11–20), from Perseus's Greek, the Loeb's English on
// LacusCurtius's pages (lib/thayer.ts) and one GLAUx file.
import type { CollectionBuild } from "../common";
import { outlinedByChapter } from "../lib/outline";
import { parseThayer } from "../lib/thayer";
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION, PAGE_FIXES } from "./annotation";
import { HEADINGS } from "./headings";
import { diodorus } from "./site";
import { BOOKS, englishFiles, GLAUX, greekFile } from "./sources";

const DIODORUS: ProseCollection = {
  id: "diodorus", translator: "the Loeb", noteKey: "ol", annotation: ANNOTATION,
  mendGreek: (xml) => xml.replaceAll("|", ""), // bars of Perseus's digitization
  parseEnglish: (pages, book, what) => parseThayer(pages, what, PAGE_FIXES[book!]),
  works: BOOKS.map((book, i) =>
    ({ info: diodorus.works[i]!, files: { greek: greekFile(book), english: englishFiles(book), glaux: GLAUX }, book })),
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(DIODORUS);
export async function build(): Promise<CollectionBuild> {
  const built = await buildProse(DIODORUS);
  return { ...built, works: outlinedByChapter(built.works, HEADINGS) };
}
