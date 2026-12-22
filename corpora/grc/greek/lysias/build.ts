// Builds Lysias for the Ancient Greek reader (corpora/grc/greek/build.ts) from GLAUx alone (lib/glaux-text.ts), each speech
// beside the reader's own English (<work>.en.md), a section per row.
import { join } from "node:path";
import { buildGlauxText, glauxTextLemmas, type GlauxTextCollection } from "../lib/glaux-text";
import { HEADINGS } from "./headings";
import { lysias } from "./site";
import { glauxFile, type LysiasWork } from "./sources";

const LYSIAS: GlauxTextCollection = {
  id: "lysias",
  noteKey: "tr",
  works: lysias.works.map((info) => ({
    info, glaux: glauxFile(info.slug as LysiasWork), english: join(import.meta.dir, `${info.slug}.en.md`), parts: HEADINGS[info.slug],
  })),
  LEMMA_FIXES: {},
  NO_ENTRY: {},
};

export const lemmas = (): Promise<Set<string>> => glauxTextLemmas(LYSIAS);
export const build = () => buildGlauxText(LYSIAS);
