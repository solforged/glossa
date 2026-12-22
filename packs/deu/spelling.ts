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

/**
 * The modern spelling of a folded lemma printed before the reform of 1901, for dictionary lookup only (the reader shows
 * the lemma as the author spells it): Ue- Oe- Ae- → Ü- Ö- Ä-, th → t, todt → tot, ey → ei, c → z before a front vowel
 * and k elsewhere, -iren → -ieren, -elung → -lung, -niss → -nis, sämmt- → sämt-, Litter- → Liter-, aass → ass
 * (Maass → Maß), hülf- → hilf-. Undefined when no rule applies, and for a letter or two, which abbreviate. The rules
 * also change words spelled so today (Theater), so a word is looked up in its own spelling first.
 */
export function modernSpelling(key: string): string | undefined {
  if (key.length < 3) return undefined;
  const modern = key
    .replace(/^ue/u, "ü").replace(/^oe/u, "ö").replace(/^ae/u, "ä")
    .replace(/th/gu, "t")
    .replace(/t([oö])dt/gu, "t$1t")
    .replace(/ey/gu, "ei")
    .replace(/c(?![hk])(?=[eiäöy])/gu, "z")
    .replace(/c(?![hk])/gu, "k")
    .replace(/ir(en|end|ung|t|te|ten|ter|tes|bar)$/u, "ier$1")
    .replace(/elung$/u, "lung")
    .replace(/niss(?![aeiouäöü])/gu, "nis")
    .replace(/(sa|sä)mmt/gu, "$1mt")
    .replace(/litter/gu, "liter")
    .replace(/aass/gu, "ass")
    .replace(/hülf/gu, "hilf");
  return modern === key ? undefined : modern;
}
