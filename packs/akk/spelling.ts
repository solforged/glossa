// Akkadian spelling keys. Text and lemmas are in normalized Akkadian with ḫ, š, ṣ, ṭ, ʾ and long vowels marked; lemmas
// that share a spelling carry superscript numbers, and so do the line numbers printed inside a sentence.

/** Lookup key for lemmas; dictionary shards are keyed by it. Case tells names from words. */
export const fold = (text: string): string => text.normalize("NFC");

const SUPERSCRIPTS = /[⁰¹²³⁴-⁹]/gu;

/**
 * Search key: what a reader types without the special letters. Marked letters are their plain ones, "sh" and "sz" are
 * š, "kh" is ḫ, and ʾ, apostrophes, hyphens and brackets are ignored: šarru, sarru and sharru are one.
 */
export const searchKey = (text: string): string =>
  text.replace(SUPERSCRIPTS, "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/s[hz]/gu, "s").replace(/kh/gu, "h").replace(/[ʾʼ'’\-\[\]()<>⸢⸣?]/gu, "").normalize("NFC");
