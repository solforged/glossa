// Old Church Slavonic spelling keys. The reader shows Jagić's Cyrillic transcription of the Codex Marianus as the
// treebank prints it, with its abbreviations under titlo (и҃съ), letters written above the line (ⷣ), breathings and
// the variant letters of the manuscripts (ꙇ beside и, ѣ for ꙗ). Lemmas and Wiktionary's headwords are normalized
// spellings. Nothing here rewrites displayed text.

/** The combining letters written above the line, as the letters they are (U+2DE0–2DFF, U+A674–A67B, U+A69E–A69F). */
const SUPERSCRIPT: Readonly<Record<string, string>> = {
  "\u2de0": "б", "\u2de1": "в", "\u2de2": "г", "\u2de3": "д", "\u2de4": "ж", "\u2de5": "з", "\u2de6": "к", "\u2de7": "л",
  "\u2de8": "м", "\u2de9": "н", "\u2dea": "о", "\u2deb": "п", "\u2dec": "р", "\u2ded": "с", "\u2dee": "т", "\u2def": "х",
  "\u2df0": "ц", "\u2df1": "ч", "\u2df2": "ш", "\u2df3": "щ", "\u2df4": "ѳ", "\u2df5": "ст", "\u2df6": "а", "\u2df7": "е",
  "\u2df8": "ꙉ", "\u2df9": "ѹ", "\u2dfa": "ѣ", "\u2dfb": "ю", "\u2dfc": "ꙗ", "\u2dfd": "ѧ", "\u2dfe": "ѫ", "\u2dff": "ѭ",
  "\ua674": "є", "\ua675": "і", "\ua676": "ї", "\ua677": "у", "\ua678": "ъ", "\ua679": "ꙑ", "\ua67a": "ь", "\ua67b": "ѡ",
  "\ua69e": "ф", "\ua69f": "ѥ",
};
const SUPERSCRIPTS = /[\u2de0-\u2dff\ua674-\ua67b\ua69e\ua69f]/gu;

/** Letters as lowercase base letters, written-above letters as letters, and no titlo, breathing or other mark. */
const letters = (text: string): string =>
  text.normalize("NFD").replace(SUPERSCRIPTS, (c) => SUPERSCRIPT[c]!).replace(/[\p{M}\ua67f]/gu, "").toLowerCase();

/** Spellings of one letter: the manuscripts' and the dictionaries' variants. */
const VARIANTS: Readonly<Record<string, string>> = {
  "ꙇ": "и", "і": "и", "ї": "и", "й": "и", "ѵ": "и", "ѹ": "оу", "ꙋ": "оу", "ы": "ꙑ", "я": "ꙗ", "ѥ": "е", "є": "е",
  "ѡ": "о", "ѻ": "о", "ꙁ": "з", "ꙃ": "ѕ", "ꙉ": "г", "ꙙ": "ѧ",
};
const VARIANT = new RegExp(`[${Object.keys(VARIANTS).join("")}]`, "gu");

/**
 * Lookup key for lemmas; dictionary shards are keyed by it. Case, marks and abbreviation signs go; the variant letters
 * fold to one (ꙇ і и, ѹ оу, ꙑ ы, ꙗ я, ѥ е, ѡ о), so that the treebank's lemma and Wiktionary's headword meet. The
 * jers (ъ, ь) and the nasal vowels stay distinct.
 */
export const fold = (text: string): string =>
  letters(text).replace(VARIANT, (c) => VARIANTS[c]!).normalize("NFC");

/**
 * Each letter as Wiktionary romanizes it, without diacritics: ъ u, ь i, ѣ e, ѧ e, ѫ o, ꙑ y, х x, ч c, ш s, ж z,
 * щ st, ꙗ ja, ѥ je, ѭ jo, ю ju. A letter gives the same key wherever it stands (the search page keys the text a
 * character at a time), so оу is "ou".
 */
const LATIN: Readonly<Record<string, string>> = {
  "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ж": "z", "ѕ": "dz", "з": "z", "и": "i", "к": "k",
  "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "ѳ": "f", "х": "x",
  "ц": "c", "ч": "c", "ш": "s", "щ": "st", "ъ": "u", "ь": "i", "ꙑ": "y", "ѣ": "e", "ю": "ju", "ꙗ": "ja", "ѧ": "e",
  "ѩ": "je", "ѫ": "o", "ѭ": "jo", "ѯ": "ks", "ѱ": "ps",
};

/** Search key: the lookup key spelled in ASCII, so a query typed in Cyrillic or in Latin letters finds the text. */
export const searchKey = (text: string): string =>
  fold(text).replace(/[\u0400-\u04ff\ua640-\ua69f]/gu, (c) => LATIN[c] ?? c);
