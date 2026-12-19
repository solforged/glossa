// Each language's first word: the opening word of its founding text in the library, atop the reader's pages.
import { PACK_CODES, READERS, type PackId, type ReaderId } from "../../src/sites/registry";
import { esc } from "./render";

/** As the edition sets it, in the pack's stored script; applyDisplayScript shows it in the reader's chosen one. */
const FIRST_WORDS: Readonly<Record<PackId, { word: string; source: string }>> = {
  ang: { word: "Hwæt", source: "Beowulf 1" },
  ara: { word: "بسم", source: "Muqaddimah, preface" },
  chu: { word: "Зачѧло", source: "Mark 1.1" },
  deu: { word: "Ihr", source: "Faust, Zueignung" },
  fas: { word: "اَگَر", source: "Rostam and Sohrab 1" },
  fra: { word: "Cette", source: "Michelet, Préface de 1869" },
  gmh: { word: "Uns", source: "Nibelungenlied 1" },
  got: { word: "Anastodeins", source: "Mark 1.1" },
  grc: { word: "μῆνιν", source: "Iliad 1.1" },
  hbo: { word: "בְּרֵאשִׁית", source: "Genesis 1.1" },
  ita: { word: "Nel", source: "Inferno 1.1" },
  lat: { word: "Arma", source: "Aeneid 1.1" },
  lzh: { word: "子", source: "Analects 1.1" },
  non: { word: "Hljóðs", source: "Völuspá 1" },
  osp: { word: "De", source: "Cantar de mio Cid 1" },
  rus: { word: "Научная", source: "Klyuchevsky, Lecture 1" },
  san: { word: "agnim", source: "Ṛgveda 1.1.1" },
};

/** The reader's language's first word, set in the language's own face, over where it comes from. */
export function firstWordHtml(readerId: string): string {
  if (!Object.hasOwn(READERS, readerId)) return "";
  const pack = READERS[readerId as ReaderId].pack;
  const { word, source } = FIRST_WORDS[pack];
  return `<p class="first-word" aria-hidden="true"><span lang="${PACK_CODES[pack]}">${esc(word)}</span><small>${esc(source)}</small></p>`;
}
