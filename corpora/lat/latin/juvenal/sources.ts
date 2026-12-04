// Pinned sources of Juvenal in the Latin reader: the tenth Satire.
//
// LASLA (Université de Liège), lemmatized and tagged, as CIRCSE converted it to CoNLL-U: CC BY-NC-SA 4.0. Release v1.0.1.
//
// Perseus canonical-latinLit (CC BY-SA 4.0): G. G. Ramsay's Latin (Loeb, 1918), public domain. The English is the
// reader's own (satire-10.en.md beside this file).
import { LASLA_COMMIT, PERSEUS_COMMIT } from "../sources";

export const LASLA_FILE = "lasla/JuvSatur.conllup";
export const LATIN_FILE = "perseus-lat2.xml";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [LASLA_FILE]: [
    `https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Juvenalis_JuvSaturae_JuvSatur.conllup`,
    "190eb2a7103a52b4016fca8952d6d95afbb982d0c65c4cca49ddecd6556f4600",
  ],
  [LATIN_FILE]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi1276/phi001/phi1276.phi001.perseus-lat2.xml`,
    "7539945f88afb4c33b121c5a1b43e572d5a12a67b5ef68b297b6c8b43c287e3a",
  ],
};
