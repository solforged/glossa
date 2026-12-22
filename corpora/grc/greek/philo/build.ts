// Builds Philo for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts): Against Flaccus,
// from First1KGreek's Greek and English and one GLAUx file.
import type { CollectionBuild } from "../common";
import { outlined } from "../lib/outline";
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
import { HEADINGS } from "./headings";
import { philo } from "./site";
import { FILES } from "./sources";

const PHILO: ProseCollection = {
  id: "philo", translator: "Yonge", noteKey: "yo", annotation: ANNOTATION,
  works: [{ info: philo.works[0]!, files: FILES }],
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(PHILO);
export async function build(): Promise<CollectionBuild> {
  const built = await buildProse(PHILO);
  return { ...built, works: outlined(built.works, HEADINGS, (_work, cite) => cite) };
}
