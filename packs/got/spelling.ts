// Gothic spelling keys. Text, lemmas and search are in Streitberg's Latin transliteration; Wiktionary's headwords are
// in Gothic letters and are transliterated first.
import { gothicToLatin } from "./script";

/**
 * Lookup key for lemmas; dictionary shards are keyed by it. Gothic letters transliterated; case, macrons, accents and
 * the diaeresis of ï ignored; the hyphen PROIEL writes after a prefix (ga-saiƕan) and the asterisk of an unattested
 * form dropped.
 */
export const fold = (text: string): string =>
  gothicToLatin(text).normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC").toLowerCase().replace(/[-*]/gu, "");

/** Search key: the lookup key in ASCII, so a query typed on an ordinary keyboard finds the text (thata finds þata, hwas ƕas). */
export const searchKey = (text: string): string => fold(text).replace(/þ/gu, "th").replace(/ƕ/gu, "hw");
