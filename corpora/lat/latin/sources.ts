// Pinned sources the Latin collections share: LASLA's Aeneid and the dictionaries.
// LASLA (Université de Liège), converted to CoNLL-U by CIRCSE, is CC BY-NC-SA 4.0 (release v1.0.1).
// All twelve books provide candidate analyses and the counts that match LASLA’s homographs to Frieze’s entries.
// DCC exports Frieze’s vocabulary live, so the hash pins the snapshot the build was checked against.
// For Lewis and Short, the Perseus file with Greek in Unicode (perseus-eng2) is used.
export const LASLA_COMMIT = "d54a3044dabd9367bad38f0b76f8a95269e6da32";
export const PERSEUS_COMMIT = "8b536bdf3ed1f43494055efe112433b4a58eab67";
export const LEXICA_COMMIT = "1c34cdf756c63cf37db61bd366d733431dbd7aa0";

const LASLA_BOOKS: readonly string[] = [
  "e2228aa0ef17a8e757b4e1fea28cd7dfb414aa35993151f3d1147377b892ea24",
  "a42c61c6661173b1d9029dda3e141941b0083c058851e76bdb4c337ccda34e7c",
  "ad3ad4576ec7dd6b12c43e247ca2d8613b41fa8fa74da44a67fcd9f74aab11dd",
  "f3bde277dea762a896a9e4997fa8e083ed1421876759d0d9d61f3aa3cf93c58c",
  "36a1ebf3f06898cd1fa4500a6b1a5aa4a97d987124ab8626e20be109a54aa79c",
  "ab585c641fdcb263c1971d285ceef6477f5120fe998aca79aef9721ddcbbc099",
  "26b8d37ce3c6dd17c2e360a9f65940f8cba74c000fd4d75f9762441062b22d7f",
  "eb9cc874951b01bed111d588d51827a8c41ee6452d45736d8a8ac3cf1ce90065",
  "24edb23b4068b990f17217dd9c20adb829b21c80c74830735c1bbe45a19b549d",
  "d169bd1f480a9025926414ff79afadc0ad2aa474008936b38fe3c3a926d81c6d",
  "f0d729dfbef02a9227362367ae8c8dc1e3503921e72502de0f150bfcdf09b8d5",
  "2691670fc145f954209e56950b35fefdf430af32fbe3513258dfe201412be331",
];

export const AENEID_BOOKS = LASLA_BOOKS.length;
/** LASLA's file for an Aeneid book, under the cache. */
export const aeneidFile = (book: number): string => `lasla/VerAen${String(book).padStart(2, "0")}.conllup`;

export const KAIKKI_URL = "https://kaikki.org/dictionary/Latin/kaikki.org-dictionary-Latin.jsonl";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  ...Object.fromEntries(LASLA_BOOKS.map((sha, i) => [
    aeneidFile(i + 1),
    [`https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Vergilius_Aeneis_VerAen${String(i + 1).padStart(2, "0")}.conllup`, sha],
  ])),
  "frieze.xml": ["https://dcc.dickinson.edu/frieze-export-xml", "3c32219f5c24da02806d8384aedb4fbe10819e2b26a0c5a856d299139d995986"],
  "lewis-short.xml": [
    `https://raw.githubusercontent.com/PerseusDL/lexica/${LEXICA_COMMIT}/CTS_XML_TEI/perseus/pdllex/lat/ls/lat.ls.perseus-eng2.xml`,
    "933ba8fde0ef06823f69a130c95ba6f345ece3cb1603514b17972d1edd421d32",
  ],
};
