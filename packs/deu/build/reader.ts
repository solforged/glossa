// What the German readers of UDPipe-tagged prose share (scripts/core/udpipe-reader.ts).
import type { UdpipeLanguage } from "../../../scripts/core/udpipe-reader";
import { pack } from "../index";
import { UDPIPE } from "./udpipe";
import { keepExtract, readWiktionary } from "./wiktionary";

// Digits without a word ("1848/49", "3)"), page and Stephanus references ("146f", "27a", "35b—35d") and Roman
// numerals ("XIV.", "I."; single letters otherwise are initials).
const NUMERAL = /^(?:[^\p{L}]+|\d+[a-e]?(?:ff?)?\.?(?:[—–-]\d+[a-e]?(?:ff?)?\.?)?|(?:[IVXL]{2,}|[IVX]{2,}[a-c]?)\.?|I\.)$/u;

export const GERMAN: UdpipeLanguage = {
  pack,
  model: UDPIPE,
  letters: /[a-zäöüß]/iu,
  wiktionary: readWiktionary,
  keepExtract,
  plain: (lemma) => NUMERAL.test(lemma),
  // GSD keeps the plural determiner as a lemma of its own, which Wiktionary has only as the colloquial adjective
  // "finished, gone": the word is all.
  repair: (word) => (word.lemma === "alle" && (word.upos === "DET" || word.upos === "PRON") ? { ...word, lemma: "all" } : word),
};
