// Pinned sources of Tibullus in the Latin reader: the three books of the Elegies.
//
// LASLA (Université de Liège), lemmatized and tagged, as CIRCSE converted it to CoNLL-U: CC BY-NC-SA 4.0. Release v1.0.1.
//
// Perseus canonical-latinLit (CC BY-SA 4.0): J. P. Postgate's Latin (Oxford, 1905), public domain. The English is the
// reader's own (tibullus-<book>.en.md beside this file).
import { LASLA_COMMIT, PERSEUS_COMMIT } from "../sources";

/** LASLA's file of each book: its name in LASLA and SHA-256. */
const LASLA_BOOKS = {
  1: ["TibEleg1", "3c1cda8d93c454d5cece349c89d650df2f60f1e35e61d818ecfb6bc11af7b6a4"],
  2: ["TibEleg2", "0f1fef0206aef9a33ed570c55438499c73eb2ec1899cc7feb213e89069a6bddb"],
  3: ["TibEleg3", "1d7ad31adef360ca2ccc0eec27feb530aa00109533307fd6ed1d693d4bc86e9e"],
} as const satisfies Record<number, readonly [string, string]>;

export type TibullusBook = keyof typeof LASLA_BOOKS;
export const laslaFile = (book: TibullusBook): string => `lasla/${LASLA_BOOKS[book][0]}.conllup`;
export const LATIN_FILE = "perseus-lat2.xml";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  ...Object.fromEntries(Object.entries(LASLA_BOOKS).map(([book, [name, sha]]) => [
    laslaFile(Number(book) as TibullusBook),
    [`https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Tibullus_TibElegiae_${name}.conllup`, sha],
  ])),
  [LATIN_FILE]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0660/phi001/phi0660.phi001.perseus-lat2.xml`,
    "bcbec6571f86a3f34717cb88f039432af72495d1270ac39fcf239a1ed39b97b8",
  ],
};
