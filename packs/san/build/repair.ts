// DCS stores two vocalic letters as halfwidth-forms code points in a few lemmas, forms, and dictionary headwords
// (āp\uFFDE for āpṝ, atit\uFFDE for atitṝ, k\uFFB1p for kḷp at the pinned commit; the corpus forms āpūryamāṇam,
// atitaranti and kalpate confirm the roots). The mapping is one-to-one in classical/Upaniṣad DCS text, so parseConllu
// and the dictionary reader apply it there (Ṛgveda overrides form repair in rigveda/alignment.ts for Vedic ḻ).
const DAMAGED: Readonly<Record<string, string>> = { "\uFFDE": "ṝ", "\uFFB1": "ḷ" };

export function repairSpelling(text: string): string {
  return text.replace(/[\uFFDE\uFFB1]/gu, (c) => DAMAGED[c]!);
}
