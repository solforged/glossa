// Pinned sources of Ovid in the Latin reader: books 6, 7, 9, 10, 11 and 14 of the Metamorphoses.
//
// LASLA (Université de Liège), lemmatized and tagged, as CIRCSE converted it to CoNLL-U: CC BY-NC-SA 4.0. Release v1.0.1.
// LASLA's file of books 9 and 10 holds both, and its file of book 11 holds books 7 and 14.
//
// Perseus canonical-latinLit (CC BY-SA 4.0): Hugo Magnus's Latin (Gotha, 1892), public domain. The English is the
// reader's own (metamorphoses-<book>.en.md beside this file).
import { LASLA_COMMIT, PERSEUS_COMMIT } from "../sources";

/** LASLA's file of each book: its name in LASLA and SHA-256. */
const LASLA_BOOKS = {
  6: ["OvMETAM06", "b13e742dfa8590744bc3e2246a79ba026d3eea7173315a1f5fe6b9de0311e202"],
  7: ["OvMETAM071114", "850780ae6e1cdb88b735b9e728a4e4cc41df7df9c957f764afc14ba5c78a2c2b"],
  9: ["OvMETAM0910", "b0f520aba71facb4b5914a0c321a2327d198a9e1446b9b1a180740fcc0e907ea"],
  10: ["OvMETAM0910", "b0f520aba71facb4b5914a0c321a2327d198a9e1446b9b1a180740fcc0e907ea"],
  11: ["OvMETAM071114", "850780ae6e1cdb88b735b9e728a4e4cc41df7df9c957f764afc14ba5c78a2c2b"],
  14: ["OvMETAM071114", "850780ae6e1cdb88b735b9e728a4e4cc41df7df9c957f764afc14ba5c78a2c2b"],
} as const satisfies Record<number, readonly [string, string]>;

export type OvidBook = keyof typeof LASLA_BOOKS;
export const laslaFile = (book: OvidBook): string => `lasla/${LASLA_BOOKS[book][0]}.conllup`;
export const LATIN_FILE = "perseus-lat2.xml";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  ...Object.fromEntries(Object.entries(LASLA_BOOKS).map(([book, [name, sha]]) => [
    laslaFile(Number(book) as OvidBook),
    [`https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Ovidius_Metamorphoseon_${name}.conllup`, sha],
  ])),
  [LATIN_FILE]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0959/phi006/phi0959.phi006.perseus-lat2.xml`,
    "8719b7d375018d4f519561287badb7bc55de57341c136e6ff4c3141bad45d407",
  ],
};
