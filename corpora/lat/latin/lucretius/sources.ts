// Pinned sources of Lucretius in the Latin reader: book 1 of De rerum natura.
//
// LASLA (Université de Liège), lemmatized and tagged, as CIRCSE converted it to CoNLL-U: CC BY-NC-SA 4.0. Release v1.0.1.
//
// Perseus canonical-latinLit (CC BY-SA 4.0): the Latin text Perseus catalogues with William Ellery Leonard's De Rerum
// Natura (E. P. Dutton, 1916); its header names no editor of the Latin. Public domain. The English is the reader's own
// (de-rerum-natura-1.en.md beside this file).
import { LASLA_COMMIT, PERSEUS_COMMIT } from "../sources";

export const LASLA_FILE = "lasla/LucrDRN1.conllup";
export const LATIN_FILE = "perseus-lat1.xml";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [LASLA_FILE]: [
    `https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Lucretius_DeRerumNatura_LucrDRN1.conllup`,
    "a71ec38e5a359a67950046f1feabac3db869c51ba3467f975deb212b30cc0005",
  ],
  [LATIN_FILE]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0550/phi001/phi0550.phi001.perseus-lat1.xml`,
    "d976ad4b361c7f5ebc253e0308a91b7178034a894f749a49c408460c9f7241a6",
  ],
};
