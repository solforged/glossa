// How the Codex Marianus's verses meet the King James Version's (scripts/core/proiel-bible.ts). PROIEL cites each
// token by the verse of Jagić's edition, which numbers the verses as the King James Version does except in a few places:
//
// - RENUMBER: a treebank verse that translates another King James verse. Jagić numbers John 1 from verse 39 one ahead
//   (his 1:38 and 1:39 are the King James 1:38); the Marianus has the two woes of Matthew 23:13 and 14 in the other
//   order; it lacks Luke 17:36, so its 17:36 is the King James 17:37.
// - JOINED: a King James verse whose words the Marianus has in the verse before it, which Jagić does not divide.
// - LACUNAE: King James verses inside a chapter that the treebank lacks: John 18:14–28, which the manuscript has lost,
//   and two verses its scribe left out.
export const RENUMBER: Readonly<Record<string, string>> = {
  "MATT 23.13": "23.14", "MATT 23.14": "23.13", "LUKE 17.36": "17.37",
  ...Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`JOHN 1.${39 + i}`, `1.${38 + i}`])),
};

export const JOINED: readonly string[] = ["MATT 7.4", "MATT 10.31", "MATT 23.39", "MARK 2.28", "LUKE 17.36"];

export const LACUNAE: Readonly<Record<string, readonly string[]>> = { MATT: ["9.7", "12.42"], JOHN: ["18.14–28"] };
