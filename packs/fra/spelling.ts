/** Lookup preserves French accents and ligatures (cote, côte and côté are distinct). */
export const fold = (text: string): string =>
  text.normalize("NFC").toLowerCase().replaceAll("’", "'");

/** Search also accepts unaccented and unligatured spellings: e.g. moeurs for mœurs. */
export const searchKey = (text: string): string =>
  fold(text).normalize("NFD").replace(/\p{M}/gu, "").replaceAll("œ", "oe").replaceAll("æ", "ae");
