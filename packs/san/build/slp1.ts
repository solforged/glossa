// SLP1 (Sanskrit Library Phonetic Basic) -> IAST conversion for Cologne Digital Sanskrit Dictionaries (CDSL).

const SLP1: Readonly<Record<string, string>> = {
  a: "a", A: "ā", i: "i", I: "ī", u: "u", U: "ū",
  f: "ṛ", F: "ṝ", x: "ḷ", X: "ḹ",
  e: "e", E: "ai", o: "o", O: "au",
  M: "ṃ", H: "ḥ", "~": "m̐",
  k: "k", K: "kh", g: "g", G: "gh", N: "ṅ",
  c: "c", C: "ch", j: "j", J: "jh", Y: "ñ",
  w: "ṭ", W: "ṭh", q: "ḍ", Q: "ḍh", R: "ṇ",
  t: "t", T: "th", d: "d", D: "dh", n: "n",
  p: "p", P: "ph", b: "b", B: "bh", m: "m",
  y: "y", r: "r", l: "l", v: "v",
  S: "ś", z: "ṣ", s: "s", h: "h",
  L: "ḻ", "|": "ḻh",
  "'": "'", "-": "-", "˚": "-",
};

export function slp1ToIast(input: string): string {
  let out = "";
  for (const ch of input) out += SLP1[ch] ?? ch;
  return out.normalize("NFC");
}
