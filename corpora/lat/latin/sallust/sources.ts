// Pinned sources of Sallust in the Latin reader: the Catiline.
//
// LASLA (Université de Liège), lemmatized and tagged, as CIRCSE converted it to CoNLL-U: CC BY-NC-SA 4.0. Release v1.0.1.
//
// Perseus canonical-latinLit (CC BY-SA 4.0): Axel W. Ahlberg's Latin (C. Sallusti Crispi Catilina, Iugurtha,
// Leipzig, 1919), public domain. The English is the reader's own (catiline.en.md beside this file).
import { LASLA_COMMIT, PERSEUS_COMMIT } from "../sources";

export const LASLA_FILE = "lasla/SalCatil.conllup";
export const LATIN_FILE = "perseus-lat3.xml";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [LASLA_FILE]: [
    `https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Sallustius_Catilina_SalCatil.conllup`,
    "1e9e74a34da68bfa218af157170dea79482cd26f822f89f5b9e913b5e98e7f54",
  ],
  [LATIN_FILE]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0631/phi001/phi0631.phi001.perseus-lat3.xml`,
    "a822a627901ca9b9d31d6dee3e229f2f939b6a2bb1795c837624ccd16831de80",
  ],
};
