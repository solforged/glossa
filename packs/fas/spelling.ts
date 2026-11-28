// Persian spelling keys. The Shahnameh edition shows Ganjoor's text with vowel signs added, Persian ی and ک (one Arabic
// ي), the zero-width non-joiner inside words (می‌رفت), and the old spellings of the poem's manuscripts (افگند, براید for
// برآید). Nothing here rewrites displayed text: fold() keys lemmas and the dictionary shards, and searchKey() lets a
// query typed with or without those marks find the text.

const MARKS = /[\u064B-\u065F\u0670]/gu;
const TATWEEL = /\u0640/gu;
const JOINERS = /[\u200C\u200D]/gu;

/** Arabic letter forms and their Persian equivalents, and the hamza and madda seats read as their plain letter. */
const LETTERS: Readonly<Record<string, string>> = {
  "ي": "ی", "ى": "ی", "ئ": "ی", "ك": "ک", "ة": "ه", "ۀ": "ه", "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ؤ": "و",
};
const LETTER = new RegExp(`[${Object.keys(LETTERS).join("")}]`, "gu");

/**
 * Lookup key for lemmas and dictionary headwords: no vowel or hamza marks, no tatweel, no joiners or spaces (برآمدن and
 * بر آمدن are one key), Arabic letter forms as Persian ones and آ as ا (the text writes براید where Steingass prints
 * برآمدن). Distinct Persian words seldom differ only in these, and the dictionaries print them inconsistently.
 */
export const fold = (text: string): string =>
  text.normalize("NFC").replace(LETTER, (letter) => LETTERS[letter]!).normalize("NFD").replace(MARKS, "")
    .replace(TATWEEL, "").replace(JOINERS, "").replace(/\s+/gu, "").normalize("NFC");

const DIGIT = /[\u0660-\u0669\u06F0-\u06F9]/gu;

/**
 * Search key: as fold(), but spaces stay (they divide words), and one key character for each character of the text
 * that is not a mark: the search page maps matches back to the text a character at a time. Persian and Arabic digits
 * are written as ASCII; other text (the English side shares this key) loses its accents and its case.
 */
export function searchKey(text: string): string {
  return text.normalize("NFKD").replace(/\p{M}/gu, "").replace(TATWEEL, "").replace(JOINERS, "")
    .replace(DIGIT, (digit) => String(digit.codePointAt(0)! % 16))
    .replace(LETTER, (letter) => LETTERS[letter]!).toLowerCase();
}
