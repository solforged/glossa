// Pinned sources of Catullus in the Latin reader: the Carmina.
//
// LASLA (Université de Liège), lemmatized and tagged, as CIRCSE converted it to CoNLL-U: CC BY-NC-SA 4.0. Release v1.0.1.
//
// Perseus canonical-latinLit (CC BY-SA 4.0): Elmer Truesdell Merrill's Latin (Ginn, 1893), public domain. The English is
// the reader's own (carmina.en.md beside this file).
import { LASLA_COMMIT, PERSEUS_COMMIT } from "../sources";

export const LASLA_FILE = "lasla/Catul.conllup";
export const LATIN_FILE = "perseus-lat2.xml";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [LASLA_FILE]: [
    `https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Catullus_Catullus_Catul.conllup`,
    "2350841e0fc127482bfca031056cfe677ca29abe88aea74f11325d92e15f43fc",
  ],
  [LATIN_FILE]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0472/phi001/phi0472.phi001.perseus-lat2.xml`,
    "2a52b461b1114b9a7e0a8166e0248044594890a50313b905b8c7d7639145baa1",
  ],
};
