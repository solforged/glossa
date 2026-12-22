// Coptic spelling keys. Supralinear strokes, the diaeresis and the other marks above and below letters, the manuscripts'
// word dividers and apostrophes and an editor's brackets are no part of a word's spelling.
import { transliterate } from "./script";

const NOISE = /[\p{M}\u2CFF'’ʼ\[\]()⟨⟩{}]/gu;

/** Lookup key for lemmas; dictionary shards are keyed by it. */
export const fold = (text: string): string => text.normalize("NFD").replace(NOISE, "").toLowerCase();

/** Search key: the word in Latin letters without macrons, so that "rome" and ⲣⲱⲙⲉ both find ⲣⲱⲙⲉ. */
export const searchKey = (text: string): string => transliterate(fold(text)).normalize("NFD").replace(/\p{M}/gu, "");
