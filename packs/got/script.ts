// Gothic in Wulfila's alphabet. The treebank, the lemmas and search use Streitberg's Latin transliteration (þ, ƕ, ï);
// the reader's script toggle shows the text in the Gothic letters it transliterates, one letter for one. Gothic has
// no capitals, so case is lost; the macrons some lemmas carry (jūs) are not written. ï keeps its diaeresis.
const GOTHIC: Readonly<Record<string, string>> = {
  a: "𐌰", b: "𐌱", g: "𐌲", d: "𐌳", e: "𐌴", q: "𐌵", z: "𐌶", h: "𐌷", þ: "𐌸", i: "𐌹", k: "𐌺", l: "𐌻", m: "𐌼", n: "𐌽",
  j: "𐌾", u: "𐌿", p: "𐍀", r: "𐍂", s: "𐍃", t: "𐍄", w: "𐍅", f: "𐍆", x: "𐍇", ƕ: "𐍈", o: "𐍉",
};
const LATIN: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(GOTHIC).map(([latin, gothic]) => [gothic, latin]));

/** Streitberg's transliteration in Gothic letters; other characters (punctuation, the diaeresis) pass through. */
export const latinToGothic = (text: string): string =>
  text.normalize("NFD").replace(/[\u0304\u0301]/gu, "").toLowerCase().replace(/[a-zþƕ]/gu, (c) => GOTHIC[c] ?? c).normalize("NFC");

/** Gothic letters as Streitberg's transliteration (Wiktionary's headwords are in Gothic letters). */
export const gothicToLatin = (text: string): string => text.replace(/[\u{10330}-\u{1034A}]/gu, (c) => LATIN[c] ?? c);
