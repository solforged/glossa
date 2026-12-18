// The UDPipe 2 model the Russian readers' CoNLL-U is tagged with (scripts/core/udpipe.ts).
import type { UdpipeModel } from "../../../scripts/core/conllu";
import { normalizeRussianMorph } from "./morph";

export const UDPIPE: UdpipeModel = {
  name: "russian-syntagrus-ud-2.17-251125",
  // «» glue onto the next word and corrupt its lemma ("«телам»" → "«теламо"); an ASCII " is tagged cleanly.
  quotes: /[«»"]/gu,
  morph: normalizeRussianMorph,
};
