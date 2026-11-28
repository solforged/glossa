// Modern Russian spelling keys. Preserves NFC so й stays distinct from и while stripping dictionary stress marks
// (combining acute/grave) and folding ё to е so un-dotted texts match Wiktionary's ё-spelled headwords. Nothing here
// rewrites displayed text.

const STRESS = /[\u0300\u0301]/gu;

/**
 * Lookup key for lemmas and dictionary shards: lowercase NFC without stress accents, with ё folded to е.
 * Note: NFC keeps й (U+0439) intact rather than decomposing it to и + breve, so мой and мои never collide.
 */
export const fold = (text: string): string =>
  text.normalize("NFC").replace(STRESS, "").toLowerCase().replaceAll("ё", "е");

/**
 * Character-by-character ASCII Latin transliteration for search keys (BGN/PCGN-style, without hard/soft signs), so a
 * query typed in Cyrillic or Latin finds the text ("poznanie" finds познание, "zhizn" finds жизнь).
 */
const LATIN: Readonly<Record<string, string>> = {
  "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k",
  "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "х": "kh",
  "ц": "ts", "ч": "ch", "ш": "sh", "щ": "shch", "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya",
};

/** Search key: folded Russian mapped to ASCII Latin, so both Cyrillic and Latin queries match. */
export const searchKey = (text: string): string =>
  fold(text).replace(/[а-я]/gu, (c) => LATIN[c] ?? c);
