// Old French spelling keys. Moignet's text of the Chanson de Roland marks a vowel said on its own with a diaeresis
// (Anseïs, poür) and a stressed final e with an acute (citét is citet); it keeps ç (ço), which lookup keeps too and
// search lets a query leave out.

/** Lookup key for lemmas and forms; dictionary and table shards are keyed by it. Case and accents ignored; ç kept. */
export const fold = (text: string): string =>
  text.toLowerCase().normalize("NFD").replace(/[\u0300\u0301\u0302\u0308]/gu, "").normalize("NFC").replace(/’/gu, "'");

/** Search key: the lookup key without ç's cedilla, so “co” finds “ço”. */
export const searchKey = (text: string): string => fold(text).replace(/ç/gu, "c");
