// Middle High German spelling keys. Bartsch and de Boor's text, as MHDBDB gives it, marks long vowels with a
// circumflex (hôchgezît) and writes æ and œ as ae and oe; MHDBDB's lemmas write æ, œ and ʒ (heiʒʒen); Wright's
// glossary marks long vowels with a macron (hōchgezīt) and writes ȥ; Wiktionary's headwords mix these.

/**
 * Lookup key for lemmas and forms; dictionary shards are keyed by it. Case, length marks, the diaeresis of ë and the
 * umlaut marks ignored; ȥ, ʒ and ß are z, æ is ae, œ is oe; the hyphen, asterisk, parentheses and apostrophe of
 * dictionary headwords (kün(e)gin, z'aller) dropped.
 */
export const fold = (text: string): string =>
  text.toLowerCase().replace(/[ȥʒß]/gu, "z").replace(/æ/gu, "ae").replace(/œ/gu, "oe")
    .normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC").replace(/[-*()'’]/gu, "");

/** Search key: the lookup key, which is already plain ASCII letters for the text's spellings. */
export const searchKey = fold;
