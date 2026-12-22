// How a word is written on the papyrus, as one string of hieroglyphs. Where the database gives Gardiner sign codes
// instead, for a writing with a sign Unicode lacks, the codes Unicode has become their signs and the rest stay as
// codes in braces, which the reader sets apart.

/** The signs of the codes these texts use, and the numerals the codes abbreviate to a number. */
const SIGNS: Readonly<Record<string, number>> = {
  A1: 0x13000, A2: 0x13001, A17: 0x13014, Aa1: 0x1340d, Aa28: 0x1342a, B1: 0x13050, D21: 0x1308b, D35: 0x1309c,
  D46: 0x130a7, D54: 0x130bb, D58: 0x130c0, E8: 0x130d9, F12: 0x1310a, F20: 0x13113, F32: 0x13121, F35: 0x13124,
  F37A: 0x13127, G17: 0x13153, G36: 0x13168, G43: 0x13171, M2: 0x131b0, M17: 0x131cb, M36: 0x131e5, N35: 0x13216,
  N41: 0x1321e, O34: 0x13283, O50: 0x13297, Q3: 0x132aa, S29: 0x132f4, T22: 0x13322, V14: 0x13380, V20: 0x13386,
  V28: 0x1339b, V30: 0x1339f, V31A: 0x133a2, W14: 0x133bf, W24: 0x133cc, X1: 0x133cf, Z2: 0x133e5, Z7: 0x133f2,
  "2": 0x133fb, "3": 0x133fc, "4": 0x133fd, "20": 0x13387, "200": 0x13363,
};

/** `codes` is hyphenated ("F35-F35-F35-B56"), with brackets around damaged signs and "." for a sign left unread. */
export function writingFromCodes(codes: string): string {
  return codes.split("-").map((code) => {
    if (code === "[[" || code === "]]" || code === ".") return "";
    const sign = SIGNS[code];
    return sign === undefined ? `{${code}}` : String.fromCodePoint(sign);
  }).join("");
}
