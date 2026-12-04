// Pinned editions and LASLA annotation for Horace.
//
// LASLA (Laboratoire d'Analyse Statistique des Langues Anciennes, Université de Liège), lemmatized and tagged Odes and
// Ars Poetica, as CIRCSE converted them to CoNLL-U: CC BY-NC-SA 4.0. Release v1.0.1.
//
// Perseus canonical-latinLit: Shorey and Laing's Latin (1919) and John Conington's English (1882), both public domain;
// Perseus's encoding is CC BY-SA 4.0.
import { LASLA_COMMIT, PERSEUS_COMMIT } from "../sources";

/** The four books of the Odes. */
export const BOOKS = 4;

const LASLA_ODES: readonly string[] = [
  "8152796d3a46bb10e1bb1554cd93e36ea204b3514296349a71086138baac603a",
  "bc4a054cdaf412c9f40bf836c13762adce8ab6f84b08749eefaf9c01c8a6a691",
  "a4640cd4eb160056e51ccdf4ce06e2cff4f4b8bf31e9416a4e5788d4d56e94a9",
  "023a9eb82d617da01017d1738802df44f42b1d25ff284d03ec0a133a09770a78",
];

/** The Ars Poetica: LASLA's annotation and Perseus's Latin, whose English is the reader's own (ars-poetica.en.md). */
export const ARS_LASLA = "lasla/HorArsPo.conllup";
export const ARS_LATIN = "ars-poetica.xml";

/** LASLA's file for a book of the Odes, under the cache. */
export const laslaFile = (book: number): string => `lasla/HorCarm${book}.conllup`;
const PERSEUS = `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0893/phi001`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  ...Object.fromEntries(LASLA_ODES.map((sha, i) => [
    laslaFile(i + 1),
    [`https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Horatius_Carmina_HorCarm${i + 1}.conllup`, sha],
  ])),
  "shorey-laing.xml": [`${PERSEUS}/phi0893.phi001.perseus-lat2.xml`, "ddac1805d6120b78db476ac94c4d88b066b1fcd7676cd520e6abd927360655dc"],
  "conington.xml": [`${PERSEUS}/phi0893.phi001.perseus-eng2.xml`, "1d8432d34c37568d2b75118a7cbee53d1b149c78db8d9532ed09049bb31a2e1c"],
  [ARS_LASLA]: [
    `https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Horatius_ArsPoetica_HorArsPo.conllup`,
    "8a07ea2fb755c546afe7514a0f44d9ff5aecfd75b3595dfce832254cc55f7857",
  ],
  [ARS_LATIN]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0893/phi006/phi0893.phi006.perseus-lat2.xml`,
    "bb1648af0ec8a8a64dee8a26c74defee9226eeac62edfc1a3397f6fad2e447d5",
  ],
};
