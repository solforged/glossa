// Old Spanish spelling keys. Menéndez Pidal's text of the Cantar de mio Cid (1913) accents words as modern Spanish does
// and keeps the old letters: ç (Çid, cabeça), ss (assí), the -nn- and -ll- of its time; Wiktionary's Old Spanish
// headwords write ç and ñ but seldom an accent. ç and ñ are letters of their own, so lookup keeps them; a search typed
// without them (Cid, senor) still finds the word.

/** Lookup key for lemmas and forms; dictionary shards are keyed by it. Case and accents ignored; ç and ñ kept. */
export const fold = (text: string): string =>
  text.toLowerCase().normalize("NFD").replace(/[\u0300\u0301\u0302\u0308]/gu, "").normalize("NFC").replace(/[’']/gu, "'");

/** Search key: the lookup key without ç's cedilla and ñ's tilde, so “Cid” finds “Çid”, “senor” “señor”. */
export const searchKey = (text: string): string =>
  fold(text).normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC");
