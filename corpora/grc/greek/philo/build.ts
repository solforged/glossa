// Builds Philo for the Ancient Greek reader (corpora/grc/greek/build.ts) as prose (corpora/grc/greek/prose.ts): Against Flaccus,
// from First1KGreek's Greek and English and one GLAUx file.
import { buildProse, proseLemmas, type ProseCollection } from "../prose";
import { ANNOTATION } from "./annotation";
import { philo } from "./site";
import { FILES } from "./sources";

const PHILO: ProseCollection = {
  id: "philo", translator: "Yonge", noteKey: "yo", annotation: ANNOTATION,
  works: [{ info: philo.works[0]!, files: FILES }],
};

export const lemmas = (): Promise<Set<string>> => proseLemmas(PHILO);
export const build = () => buildProse(PHILO);
