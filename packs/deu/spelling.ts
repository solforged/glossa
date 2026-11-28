// Modern German spelling keys. Preserves umlauts in `fold` so minimal pairs such as schon/schön and Macht/Mächte stay
// distinct in dictionary lookup, while folding ß to ss so pre-1996 orthography (daß, muß, Schloß, Bewußtsein) matches
// post-1996 Wiktionary headwords and UDPipe lemmas without altering displayed text.

/** Lookup key for lemmas and dictionary shards: lowercase NFC with ß folded to ss (umlauts preserved). */
export const fold = (text: string): string =>
  text.normalize("NFC").toLowerCase().replaceAll("ß", "ss");

/**
 * Search key: folded German with umlauts and diacritics stripped, so plain ASCII queries find umlauted and ß-spelled
 * words alike ("preussisch" finds preußisch, "uber" finds über, "junger" finds Jünger, "volker" finds Völker).
 */
export const searchKey = (text: string): string =>
  fold(text).normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC");
