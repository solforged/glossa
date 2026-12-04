// Pinned sources of Caesar in the Latin reader: book 1 of the Gallic War.
//
// LASLA (Université de Liège), lemmatized and tagged, as CIRCSE converted it to CoNLL-U: CC BY-NC-SA 4.0. Release v1.0.1.
//
// Perseus canonical-latinLit (CC BY-SA 4.0): T. Rice Holmes's Latin (C. Iuli Commentarii, Oxford, 1914), public
// domain. The English is the reader's own (gallic-war-1.en.md beside this file).
import { LASLA_COMMIT, PERSEUS_COMMIT } from "../sources";

export const LASLA_FILE = "lasla/CaesBG1.conllup";
export const LATIN_FILE = "perseus-lat2.xml";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [LASLA_FILE]: [
    `https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Caesar_BellumGallicum_CaesBG1.conllup`,
    "1a3360256f5666fa8d0dc44003dfa853a42629348d4a6065704922f9f3d9972e",
  ],
  [LATIN_FILE]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0448/phi001/phi0448.phi001.perseus-lat2.xml`,
    "15ec3ef2a36352742ddb75d4f7da23a143899b6b60ee3a7ca3192d4917ca1568",
  ],
};
