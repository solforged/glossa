// Pinned sources for the Greek New Testament, a collection of the Greek Bible reader. Each file is checked against its
// SHA-256 after download.
//
// Tischendorf's eighth edition with morphology, Strong's numbers and lemmas (Ulrik Sandborg-Petersen, version 2.8,
// 2019; public domain by its README), in MorphGNT's release repository: the word-per-line text in Unicode, a file per
// book. The King James Version (Project Gutenberg #10) and Jeffrey Dodson's lexicon of the Greek New Testament
// (public domain; CC0 in the Biblical Humanities repository's TEI) are the Codex Marianus edition's files and pins.
//
// The Middle Liddell and the LSJ are the Ancient Greek readers' shared pins (packs/grc/build/sources.ts), fetched into
// their cache.
import { MIRRORS as SLAVONIC_MIRRORS, SOURCES as SLAVONIC } from "../../../chu/slavonic/sources";
import { BOOKS } from "./books";

export const TISCHENDORF_COMMIT = "795f2f4f9fe7cb98bf8736b0c5cb59c43aa9c32e";
const TISCHENDORF = `https://raw.githubusercontent.com/morphgnt/tischendorf-data/${TISCHENDORF_COMMIT}/word-per-line/2.8/Unicode`;

/** SHA-256 of each book's file. */
const TISCHENDORF_FILES: Readonly<Record<string, string>> = {
  MT: "1818d545682706faef9e6cb97da1302b7926b8b27b5c745469e8d1d5e0bc7ad2",
  MR: "7df9f94d6732bf3d977f40be9daea27be00689e681ba32b8886c28904729103f",
  LU: "bb821a570ae8e70cee64d891015656b2bd9bad971019654f3730e90c344fd45b",
  JOH: "8135b7a383c72e1c23d2c44458bf0b29233323b80ff825c6f8376111cafac085",
  AC: "fe6eb79525ee381ff84be1b0d8139ae6da830fd706f09679301c421ca228d11c",
  RO: "e9161b52062e61b8c5008466b3daba44d0c3fb26970861d5d2e617b1b72d6386",
  "1CO": "b3b08a25f606493925d160ced6d448f50583d7634a91682fc06a8762e6023161",
  "2CO": "4af580421ad97423fb820a25282f8bf25400dbbc0a6da7908792b2bce488ac33",
  GA: "1d7c8096f362bd6e8dd68eb338e744cbf77b33ac297749e43c9ab122794b7574",
  EPH: "2c16e25fb8a277caf2bed50da70049f352d1b96f4b4e62edc75e685c696439ca",
  PHP: "a656cb9059e1234b6c8493782bb0364d1feb52b0de3856f7a2d78a8b897dee23",
  COL: "0ef65b2fd8e8dd65331c170e21106227bc9a6b81c162d88621ef6793def56295",
  "1TH": "c3a6f2d1dbc6943609fa3ee30dc8081eea6618931373367eb31c560ca8a0ba11",
  "2TH": "844e823c1f23105eceb112f9d535184cb503e500f09543536823c5d9650b4e54",
  "1TI": "11bcc59e9a738ed166f9422517709c1d15660da3ddf5a47075821a620458ea6c",
  "2TI": "6c05e6c437deb91785f5762092f52c7323e33e0851efc0b95b7c692dabb5da1c",
  TIT: "1d5539cc7cb3eae334587d81211545c506b68e008f9c49301fb5f29a4994bff3",
  PHM: "00ab26a9ad5a2e6e2d848f498530e7674954f4b245fcd53bb2da11b332253563",
  HEB: "a57b67557d58f5b266e39592ffc89e6d4e86d8be2e30cbc17ffb47b106a22a5e",
  JAS: "95c001970ae8c7029644a7bd20b42ae03356e0fafb54be51a437fb7d5fa38217",
  "1PE": "0a81559fefbabd2ff2c9d4a4e3a9928542a305a440b538cf0c94e24c72797bb5",
  "2PE": "314c11a898ed534447c9e213fcc10b2ae6528d66b95bd16755b3607fa9725d51",
  "1JO": "3fcddb0c5b66c0d25231018a54c15fb8474a5e486b16fdeb1c2990cc78dfc590",
  "2JO": "03d6d361e28c431c4854efcc2a8173d2497b73555c0715cc3ea150b98245202e",
  "3JO": "4880f1c5f6c5466e76ccc459ded9c475bc6b3081cbba312f3e75f29dec97ec07",
  JUDE: "df06ee784b063422d5b59d6529676608352e9c3826a10d58e3bdbf15efdbd74d",
  RE: "ef736122ea6b75b9c8f63a224cfbcb96d04610e4d98bc189ce8382730bf3022d",
};

/** A book's file under the cache. */
export const tischendorfFile = (file: string): string => `tischendorf/${file}.txt`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  ...Object.fromEntries(BOOKS.map((book) => [
    tischendorfFile(book.file), [`${TISCHENDORF}/${book.file}.txt`, TISCHENDORF_FILES[book.file]!] as const,
  ])),
  "kjv.txt": SLAVONIC["kjv.txt"]!,
  "dodson.xml": SLAVONIC["dodson.xml"]!,
};

export const MIRRORS: Readonly<Record<string, readonly string[]>> = { "kjv.txt": SLAVONIC_MIRRORS["kjv.txt"]! };
