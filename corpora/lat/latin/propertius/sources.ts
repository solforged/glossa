// Pinned sources of Propertius in the Latin reader: the first book of the Elegies.
//
// LASLA (Université de Liège), lemmatized and tagged, as CIRCSE converted it to CoNLL-U: CC BY-NC-SA 4.0. Release v1.0.1.
//
// Perseus canonical-latinLit (CC BY-SA 4.0): Lucian Mueller's Latin (Teubner, 1898), public domain. The English is the
// reader's own (elegies-1.en.md beside this file).
import { LASLA_COMMIT, PERSEUS_COMMIT } from "../sources";

export const LASLA_FILE = "lasla/Propert1.conllup";
export const LATIN_FILE = "perseus-lat3.xml";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [LASLA_FILE]: [
    `https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Propertius_PropertiusElegiae_Propert1.conllup`,
    "16dc847474d7d805cfa5292a9575262615d37b3174dbc9da6f1942691b936419",
  ],
  [LATIN_FILE]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0620/phi001/phi0620.phi001.perseus-lat3.xml`,
    "36db8975bad90a5ce73967b54025dad7fa2811f1dd71ad7a14c44e7121188a10",
  ],
};
