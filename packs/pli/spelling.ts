// Pali in roman letters. The niggahīta is written ṃ or ṁ; both are one letter, and the lookup keys keep every mark.

export const fold = (text: string): string => text.normalize("NFC").toLowerCase().replaceAll("ṁ", "ṃ");

/**
 * The niggahīta and a class nasal spell the same sound before a stop (saṃgha, saṅgha): once diacritics are gone, m
 * before a non-labial stop reads n.
 */
export const searchContext = (key: string): string => key.replace(/m(?=[kgcjtd])/g, "n");

/** Search key: no diacritics, and no closing quotation mark that sandhi leaves inside a word (kata’nti). */
export const searchKey = (text: string): string =>
  searchContext(fold(text).normalize("NFD").replace(/[\p{M}’”]/gu, ""));
