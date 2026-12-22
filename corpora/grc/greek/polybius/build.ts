// Builds Polybius for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts): a work
// to each book of the Histories of which Paton prints something, from Perseus's Greek, the Loeb's English on
// LacusCurtius's pages (lib/thayer.ts) and one GLAUx file. Where Paton prints no English, the reader's own
// (histories.en.md).
import { join } from "node:path";
import type { CollectionBuild } from "../common";
import { outlinedByChapter } from "../lib/outline";
import { parseThayer } from "../lib/thayer";
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION, mendGreek, PAGE_FIXES } from "./annotation";
import { HEADINGS } from "./headings";
import { polybius } from "./site";
import { BOOKS, englishFile, GLAUX, GREEK } from "./sources";

const POLYBIUS: ProseCollection = {
  id: "polybius", translator: "the Loeb", noteKey: "pa", annotation: ANNOTATION, joinUnmarked: true, mendGreek,
  own: join(import.meta.dir, "histories.en.md"),
  parseEnglish: ([page], book, what) => {
    const sections = parseThayer([page!], what, PAGE_FIXES[book!]);
    // Paton numbers Book 21's chapters 41–46 one short.
    if (book !== "21") return sections;
    return sections.map((s) => (+s.chapter >= 40 && +s.chapter <= 45 ? { ...s, chapter: String(+s.chapter + 1) } : s));
  },
  works: BOOKS.map((book, i) =>
    ({ info: polybius.works[i]!, files: { greek: GREEK, english: englishFile(book), glaux: GLAUX }, book })),
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(POLYBIUS);
export async function build(): Promise<CollectionBuild> {
  const built = await buildProse(POLYBIUS);
  return { ...built, works: outlinedByChapter(built.works, HEADINGS) };
}
