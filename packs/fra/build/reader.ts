// What the French readers of UDPipe-tagged prose share (scripts/core/udpipe-reader.ts).
import type { UdpipeLanguage } from "../../../scripts/core/udpipe-reader";
import { pack } from "../index";
import { UDPIPE } from "./udpipe";
import { keepExtract, readWiktionary } from "./wiktionary";

export const FRENCH: UdpipeLanguage = {
  pack,
  model: UDPIPE,
  letters: /[a-zàâäæçéèêëîïôöœùûüÿ]/iu,
  wiktionary: readWiktionary,
  keepExtract,
};
