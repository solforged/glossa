// Coptic in Latin letters, the reading aid: the usual scholarly values, with sh, j and č for ϣ, ϫ and ϭ. A supralinear
// stroke is not written.
const LATIN: Readonly<Record<string, string>> = {
  ⲁ: "a", ⲃ: "b", ⲅ: "g", ⲇ: "d", ⲉ: "e", ⲋ: "6", ⲍ: "z", ⲏ: "ē", ⲑ: "th", ⲓ: "i", ⲕ: "k", ⲗ: "l", ⲙ: "m", ⲛ: "n",
  ⲝ: "ks", ⲟ: "o", ⲡ: "p", ⲣ: "r", ⲥ: "s", ⲧ: "t", ⲩ: "u", ⲫ: "ph", ⲭ: "kh", ⲯ: "ps", ⲱ: "ō", ϣ: "sh", ϥ: "f",
  ϧ: "x", ϩ: "h", ϫ: "j", ϭ: "č", ϯ: "ti",
};

/** A number written in letters (ⲓ̅ⲃ̅, ⲃ︦), which Latin letters would misread. */
const NUMERAL = /^(?:\p{L}[\u0305\uFE24-\uFE26]){1,3}$/u;

export function transliterate(text: string): string {
  if (NUMERAL.test(text.normalize("NFD"))) return "";
  return text.normalize("NFD").toLowerCase()
    // The diaeresis keeps a vowel apart; every other mark goes.
    .replace(/(?!\u0308)\p{M}|\u2CFF/gu, "")
    .replace(/\p{Script=Coptic}/gu, (letter) => LATIN[letter] ?? letter)
    .normalize("NFC");
}
