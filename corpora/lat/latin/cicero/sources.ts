// Pinned editions and LASLA annotation for Cicero.
//
// LASLA (Laboratoire d'Analyse Statistique des Langues Anciennes, Université de Liège), lemmatized and tagged
// De Senectute, De Amicitia and the four speeches In Catilinam, as CIRCSE converted them to CoNLL-U: CC BY-NC-SA 4.0.
// Release v1.0.1.
//
// Perseus canonical-latinLit: William Armistead Falconer's Latin and English of De Senectute and De Amicitia (Loeb,
// 1923), A. C. Clark's Latin of the Catilinarians (Oxford, 1908) and C. D. Yonge's English (1856), all public domain;
// Perseus's encoding is CC BY-SA 4.0.
import { LASLA_COMMIT, PERSEUS_COMMIT } from "../sources";

/** A work of the reader: its LASLA files, its Perseus texts, and the speech it is in a file of several. */
export interface CiceroWork {
  slug: string;
  /** LASLA's file under conllup/, without the extension. */
  lasla: string;
  /** Perseus work (phi0474.phiNNN) and the edition files of the Latin and the English. */
  perseus: string;
  latin: string;
  english: string;
  /** The speech, in Perseus's file of the four Catilinarians; LASLA's book of the same number. */
  speech?: string;
}

export const WORKS: readonly CiceroWork[] = [
  ...["1", "2", "3", "4"].map((n): CiceroWork => ({
    slug: `in-catilinam-${n}`, lasla: `Cicero_InCatilinam_CicCat${n}`, perseus: "phi013", latin: "lat2", english: "eng2", speech: n,
  })),
  { slug: "de-senectute", lasla: "Cicero_DeSenectute_CicSenec", perseus: "phi051", latin: "lat2", english: "eng1" },
  { slug: "de-amicitia", lasla: "Cicero_DeAmicitia_CicAmici", perseus: "phi052", latin: "lat2", english: "eng2" },
];

/** The Pro Archia, beside the reader's own English (pro-archia.en.md): LASLA's file and Perseus's Latin, under the cache. */
export const ARCHIA = { lasla: "lasla/Cicero_ProArchia_CicArch.conllup", latin: "perseus/phi0474.phi016.perseus-lat2.xml" } as const;

const LASLA_SHA: Readonly<Record<string, string>> = {
  Cicero_InCatilinam_CicCat1: "da05962fdd95a246b229e033bc364361bebf4daff271a8b9295351a756ae1660",
  Cicero_InCatilinam_CicCat2: "a04f41ff1f3fc05ed71ec0d5ec7853d80d3b8c5a2bd0341908a0ef446aca3566",
  Cicero_InCatilinam_CicCat3: "185fa08e9c9ecc368d9a75145397e6e3d96630fbc56387c583e56372e26bfdcc",
  Cicero_InCatilinam_CicCat4: "e6bbe036975d304a361f7e915f9b7e7fe2c13b687a1f3b47bcaaa6c5a0bfa8bb",
  Cicero_DeSenectute_CicSenec: "022a66a7651388d0e1ff36683be7b4f73a9bfd34df06426243c16cd89303f30a",
  Cicero_DeAmicitia_CicAmici: "75a9f580b033f53474d3232d91aceedffc2643401cd4b286ca58eae53f54ee77",
  Cicero_ProArchia_CicArch: "0b7b2b6dc1000b87608c1353c00c6e7b72eadba8eab474bddc2a2d22d384c30e",
};

const PERSEUS_SHA: Readonly<Record<string, string>> = {
  "phi0474.phi013.perseus-lat2": "3e0f7f8d3d12c1bb43b2b27838a51bc81c32427e71dcc207ef7c8c8b2e5e91aa",
  "phi0474.phi013.perseus-eng2": "3bc560631ba6297905cac0be93cd28ddb3c0f60d2a034fd65d2ffa7c50e14dce",
  "phi0474.phi051.perseus-lat2": "9c05be8471cec3abc50f0b0166ff4ebbaaff43c804251d3ff2cc19ce9c18fda1",
  "phi0474.phi051.perseus-eng1": "3c6f0e42cf7fffc1c102724754966321762d1a440ac2a18d73bd6123ad6ae196",
  "phi0474.phi052.perseus-lat2": "72b06bbc51124747f047ab7bd376bb20bac10a260a413c6359ff25aa7b7d3f52",
  "phi0474.phi052.perseus-eng2": "ba5521bd239168dbff0ad34a49707a1235ef8c54381b77d57c660897c0c8f662",
  "phi0474.phi016.perseus-lat2": "c8228e4af1de60d366f11be5ee8739e45358ab1bd6bea9e4fc02d62043050e1a",
};

/** LASLA's file for a work, under the cache. */
export const laslaFile = (work: CiceroWork): string => `lasla/${work.lasla}.conllup`;
/** A Perseus file of a work ("lat2", "eng1"), under the cache. */
export const perseusFile = (work: CiceroWork, edition: string): string => `perseus/phi0474.${work.perseus}.perseus-${edition}.xml`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  ...Object.fromEntries(Object.entries(LASLA_SHA).map(([name, sha]) => [
    `lasla/${name}.conllup`,
    [`https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/${name}.conllup`, sha],
  ])),
  ...Object.fromEntries(Object.entries(PERSEUS_SHA).map(([name, sha]) => [
    `perseus/${name}.xml`,
    [`https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi0474/${name.split(".")[1]}/${name}.xml`, sha],
  ])),
};
