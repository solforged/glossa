// The works of Mikhailovsky's «Герои и толпа» for the Russian Radical Thought reader (corpora/rus/russian-radicals/build.ts):
// the rows from lib/works.ts, their words repaired by the reader's lemma aliases (../lemmas.ts).
import type { Words } from "../../../../scripts/core/udpipe-reader";
import { LEMMA_ALIASES } from "../lemmas";
import { mikhailovskyWorks } from "./lib/works";

export const works = (words: Words) =>
  mikhailovskyWorks(words.repairing(({ lemma, morph }) => ({ lemma: LEMMA_ALIASES[lemma] ?? lemma, morph })));
