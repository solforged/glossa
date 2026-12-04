// Pinned sources of Pindar in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// Perseus canonical-greekLit (CC BY-SA 4.0): the Greek of Sir John Sandys's Loeb, The Odes of Pindar (1915; Perseus
// scanned the 1937 reprint), perseus-grc2, and Diane Arnson Svarlien's English (1990), which she typed in for Perseus
// and which Perseus publishes under the same licence (perseus-eng2; the Pythians' file is perseus-eng3).
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word of the same Perseus text, assigned automatically (no treebank annotates Pindar by hand).
export const PERSEUS_COMMIT = "6d5136fa5a7b50578a054e2217be0cab6badc935";
export const GLAUX_COMMIT = "be838c1ac152a0a8380ffbb0844504d7d253c1d6"; // tag v2.1

const PERSEUS = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0033`;
const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;

/** One book of the odes: its TLG work number, its Perseus English edition, and how the reader names it. */
export interface Book {
  /** TLG work number, e.g. "001". */
  tlg: string;
  english: "eng2" | "eng3";
  /** "Olympian", "Pythian", "Nemean", "Isthmian". */
  name: string;
  /** Citation abbreviation: "O.", "P.", "N.", "I.". */
  abbr: string;
}
export const BOOKS: readonly Book[] = [
  { tlg: "001", english: "eng2", name: "Olympian", abbr: "O." },
  { tlg: "002", english: "eng3", name: "Pythian", abbr: "P." },
  { tlg: "003", english: "eng2", name: "Nemean", abbr: "N." },
  { tlg: "004", english: "eng2", name: "Isthmian", abbr: "I." },
];

export const greekFile = (book: Book) => `${book.tlg}-greek.xml`;
export const englishFile = (book: Book) => `${book.tlg}-svarlien.xml`;
export const glauxFile = (book: Book) => `${book.tlg}-glaux.xml`;

const SHA: Readonly<Record<string, string>> = {
  "001-greek.xml": "adb4b90108f58a5e4a1b1aaea3c0798bbf8819467af9461b39c18bea1816dba6",
  "002-greek.xml": "45fa7ce34c7545013a4f7c1d9fe020138e2547bb4f04d9bb6b113676b725a3fc",
  "003-greek.xml": "b46e7873b0da092d14571a794db8d41ed85d1c3b61589bad4314e88d08accbb5",
  "004-greek.xml": "cb1628645595653c90e5b4d441a72b2e795016a1117b3943df27121064d47d82",
  "001-svarlien.xml": "f418ca5aa4f0703f89991a2022b33c35bcb8ea1ec4ba5c3ed5187d35f37022b5",
  "002-svarlien.xml": "f26a4dc58465708a4a0cc1302befb9df690881648130b61485cb7d973abebeff",
  "003-svarlien.xml": "e940e2478d74e006e0de4c14ee61dfb12610fab3461915eafa61475ee11ca07b",
  "004-svarlien.xml": "c3928c898a64832aa718f6bb770e7c99fed1556b6b2325a2e3d5fd61cdbfab31",
  "001-glaux.xml": "d79bc4e7aafeeba437f4d1f9e388d3ae5b1fc507b1d21f142ee1c0dd493b618e",
  "002-glaux.xml": "a0c0878caa5b3230b73a32feff8d8d7a91fc8a01bfe800bfc09138a9c7a7af9d",
  "003-glaux.xml": "162d6b4f9ee7393072f31c3193816755c0634cbe63a1779d368fc06afa0796a4",
  "004-glaux.xml": "874b492b176426912fe3bdb14ef84a62833c06b2ba5333ba1bf0bcb35f3d8709",
};

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = Object.fromEntries(BOOKS.flatMap((book) => {
  const work = `${PERSEUS}/tlg${book.tlg}/tlg0033.tlg${book.tlg}`;
  return [
    [greekFile(book), [`${work}.perseus-grc2.xml`, SHA[greekFile(book)]!]],
    [englishFile(book), [`${work}.perseus-${book.english}.xml`, SHA[englishFile(book)]!]],
    [glauxFile(book), [`${GLAUX}/0033-${book.tlg}.xml`, SHA[glauxFile(book)]!]],
  ];
}));
