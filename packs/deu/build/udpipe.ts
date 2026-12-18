// The UDPipe 2 model the German readers' CoNLL-U is tagged with (scripts/core/udpipe.ts).
import type { UdpipeModel } from "../../../scripts/core/conllu";
import { normalizeGermanMorph } from "./morph";

export const UDPIPE: UdpipeModel = {
  name: "german-gsd-ud-2.17-251125",
  // GSD handles ASCII " cleanly but can glue typographic German quotes onto adjacent tokens, corrupting lemmas.
  // Keep straight closing quotes in the restoration sequence too (e.g. Meyer’s „Gerichtshof").
  quotes: /["„“»«‹›]/gu,
  morph: normalizeGermanMorph,
};
