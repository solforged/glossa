// How Tischendorf's verses meet the King James Version's rows (corpora/grc/greek-bible/new-testament/build.ts). Rows are the
// King James verses, so that a citation names the same verse here as in the other Bible readers. The build stops if a
// verse is out of place, or if any exception below goes unused.
//
// - RENUMBER: Tischendorf's verse → the King James row it stands in. He divides John 1:38 in two, so his 1:39 ends the
//   King James 1:38 and his 1:40–52 are its 1:39–51; his 2 Corinthians 13:13 is its 13:14, his 3 John 15 the end of its
//   14, and his Revelation 12:18 the start of its 13:1.
// - JOINED: King James verses whose Greek stands in the row before: Tischendorf's 2 Corinthians 13:12 holds the King
//   James 13:12 and 13:13.
// - OMITTED: King James verses that Tischendorf's text leaves out, where the English stands alone.
// - CARRIED: King James verses whose last words translate the Greek of the next verse.
export const RENUMBER: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`JOHN 1.${39 + i}`, `1.${38 + i}`])),
  "2COR 13.13": "13.14",
  "3JOHN 1.15": "1.14",
  "REV 12.18": "13.1",
};

export const JOINED: readonly string[] = ["2COR 13.13"];

/** The row → the words from which its English stands with the next row. */
export const CARRIED: Readonly<Record<string, string>> = {
  "LUKE 4.18": "to preach deliverance to the captives",
  "ACTS 24.2": "Seeing that by thee",
  "PHIL 3.13": "but this one thing I do",
};

export const OMITTED: Readonly<Record<string, readonly string[]>> = {
  MATT: ["17.21", "18.11", "21.44", "23.14"],
  MARK: ["7.16", "9.44", "9.46", "11.26", "15.28"],
  LUKE: ["17.36", "23.17", "24.12", "24.40"],
  JOHN: ["5.4", "21.25"],
  ACTS: ["8.37", "15.34", "24.7", "28.29"],
  ROM: ["16.24"],
};

/** What a book's introduction says of its verses where Tischendorf numbers them otherwise. */
export const RENUMBERED: Readonly<Record<string, string>> = {
  JOHN: "Tischendorf divides the King James 1:38 in two, so his 1:39–52 are its 1:38–51.",
  "2COR": "Tischendorf’s 13:12 holds the King James 13:12 and 13:13, and his 13:13 is its 13:14.",
  "3JOHN": "Tischendorf’s verse 15 is the end of the King James verse 14.",
  REV: "Tischendorf’s 12:18 is the beginning of the King James 13:1.",
};
