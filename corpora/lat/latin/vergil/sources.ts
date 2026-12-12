// Pinned editions of Vergil: Greenough’s Latin of the Aeneid and Williams’s English, and Greenough’s Latin of the
// Eclogues and Georgics with LASLA's annotation (CC BY-NC-SA 4.0), whose English is the reader's own (<slug>.en.md),
// via Perseus.
// The Aeneid's LASLA files are pinned with the other books of LASLA (../sources.ts).
import { LASLA_COMMIT, PERSEUS_COMMIT } from "../sources";

const PERSEUS = `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0690/phi003`;

export const ECLOGUES_LATIN = "eclogues.xml";
export const ECLOGUES_LASLA = "lasla/VergEclo.conllup";
export const GEORGICS_LATIN = "georgics.xml";
export const georgicsLasla = (book: number): string => `lasla/VerGeor${book}.conllup`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  "greenough.xml": [`${PERSEUS}/phi0690.phi003.perseus-lat2.xml`, "e639e6a0e27427ef28031850c4d73aa2b63b9f2cf8a5cf584b37685c52fb874c"],
  "williams.xml": [`${PERSEUS}/phi0690.phi003.perseus-eng2.xml`, "d90941028d778852a947c492648636de0696c930a8eae8c5305c81a79664d1d3"],
  [ECLOGUES_LATIN]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0690/phi001/phi0690.phi001.perseus-lat2.xml`,
    "9ee345595bb859b452b421df0dd32eb4b9f99e3abaa383fafbb8ec9832299005",
  ],
  [ECLOGUES_LASLA]: [
    `https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Vergilius_Eclogae_VergEclo.conllup`,
    "14897e5a2cd1df668da66fa570deb33eb6670fdef86888e4a505cf4cb9db3b4b",
  ],
  [GEORGICS_LATIN]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0690/phi002/phi0690.phi002.perseus-lat2.xml`,
    "dfc41a5863b4979d78901bddc526b37452167eda949699f0d1c9ec1564f4729b",
  ],
  [georgicsLasla(4)]: [
    `https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Vergilius_Georgica_VerGeor4.conllup`,
    "9a5d2322bf9a9226e91ad6820935bc786eaed444152f52f5ac40245f19623775",
  ],
};
