// The UDPipe 2 model the French readers' CoNLL-U is tagged with (scripts/core/udpipe.ts).
import type { UdpipeModel } from "../../../scripts/core/conllu";
import { normalizeFrenchMorph } from "./morph";

export const UDPIPE: UdpipeModel = {
  name: "french-gsd-ud-2.17-251125",
  // French-GSD tokenizes ASCII quotes and apostrophes cleanly, but glues typographic ’ onto elisions (l’homme, qu’il, n’eût).
  quotes: /[«»“”"]/gu,
  apostrophes: /[’']/gu,
  morph: normalizeFrenchMorph,
};
