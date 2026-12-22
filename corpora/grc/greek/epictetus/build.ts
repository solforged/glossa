// Builds Epictetus for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts): Arrian's
// preface and the four books of the Discourses, one work each, and the Enchiridion, each from its work's Perseus and
// GLAUx files. Long divides his English only by chapters; annotation.ts cuts it at the Greek's sections.
import { textUnits, type Work } from "../../../../scripts/core/types";
import type { CollectionBuild } from "../common";
import { outlinedByChapter, type Headings } from "../lib/outline";
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
import { HEADINGS } from "./headings";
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

/** Long's heading over each chapter, without the period and the glosses in parentheses. */
const headingsOf = (work: Work): Headings => work.rows.flatMap((row) => {
  const head = textUnits(row, "en").find((unit) => unit.kind === "head");
  return head ? [[row.id.split(".").at(-2)!, head.lines[0]!.replace(/\s*\([^)]*\)/gu, "").replace(/\.$/u, "")] as const] : [];
});

export async function build(): Promise<CollectionBuild> {
  const built = await buildProse(EPICTETUS);
  const headings: Record<string, Headings> = { ...HEADINGS };
  for (const work of built.works) if (work.slug.startsWith("discourses-") && work.slug !== "discourses-preface") headings[work.slug] = headingsOf(work);
  return { ...built, works: outlinedByChapter(built.works, headings) };
}
