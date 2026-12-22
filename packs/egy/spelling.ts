// Egyptian spelling keys. Text and lemmas are in the Egyptological transliteration of the Berlin school (j for yod,
// z and s distinct), with the edition's brackets and the dots that set off endings; lemmas that share a spelling carry
// superscript numbers, and so do the papyrus line numbers printed inside a sentence.

/** Lookup key for lemmas; dictionary shards are keyed by it. Case and the homograph number tell lemmas apart. */
export const fold = (text: string): string => text.normalize("NFC");

const SUPERSCRIPTS = /[⁰¹²³⁴-⁹]/gu;

/**
 * Search key: what a reader types without the special letters. ꜣ and ꜥ are both "a", j is "i", z is "s", w is "u",
 * the marked letters are their plain ones, and dots, hyphens and brackets are ignored. The "e" that English spellings
 * put between consonants is dropped, so that "kemet" finds Km.t and "Sinuhe" the alias the reader gives the name.
 */
export const searchKey = (text: string): string =>
  text.replace(SUPERSCRIPTS, "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[ꜣꜥ3'’]/gu, "a").replace(/j/gu, "i").replace(/z/gu, "s").replace(/w/gu, "u")
    .replace(/[ʾe.,\-~≡\[\]()⟨⟩{}⸢⸣⸮?]/gu, "").replace(/=/gu, " ").normalize("NFC");
