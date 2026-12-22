// What the Russian readers of UDPipe-tagged prose share (scripts/core/udpipe-reader.ts).
import type { UdpipeLanguage } from "../../../scripts/core/udpipe-reader";
import { pack } from "../index";
import { UDPIPE } from "./udpipe";
import { keepExtract, readWiktionary } from "./wiktionary";

export const RUSSIAN: UdpipeLanguage = {
  pack,
  model: UDPIPE,
  letters: /[а-яё]/iu,
  wiktionary: readWiktionary,
  keepExtract,
  // Figures, years and the numbers of a list ("2)", "1848–1849").
  plain: (lemma) => !/\p{L}/u.test(lemma),
};
