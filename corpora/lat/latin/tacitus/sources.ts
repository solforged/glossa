// Pinned sources of Tacitus in the Latin reader: the Agricola, the Germania and the Dialogue on Orators.
//
// LASLA (Université de Liège), lemmatized and tagged, as CIRCSE converted it to CoNLL-U: CC BY-NC-SA 4.0. Release v1.0.1.
//
// Perseus canonical-latinLit (CC BY-SA 4.0): Henry Furneaux's Latin (Cornelii Taciti Opera Minora, Oxford, 1900),
// public domain. The English is the reader's own (<slug>.en.md beside this file).
import { LASLA_COMMIT, PERSEUS_COMMIT } from "../sources";

/** Each work's cache paths: LASLA's annotation and Furneaux's Latin. */
export const FILES = {
  agricola: { lasla: "lasla/TacAgric.conllup", latin: "agricola.perseus-lat2.xml" },
  germania: { lasla: "lasla/TacGerma.conllup", latin: "perseus-lat2.xml" },
  dialogus: { lasla: "lasla/TacDialo.conllup", latin: "dialogus.perseus-lat2.xml" },
} as const;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [FILES.agricola.lasla]: [
    `https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Tacitus_TacAgricola_TacAgric.conllup`,
    "cde0cda353b8837d491478c1dfded79ddac8379a7da2e767298858adbd046922",
  ],
  [FILES.agricola.latin]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi1351/phi001/phi1351.phi001.perseus-lat2.xml`,
    "c6ed0dbc08ef63e3291468445fa3e489356b66faf3dfa9018ee5471228210676",
  ],
  [FILES.germania.lasla]: [
    `https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Tacitus_TacGermania_TacGerma.conllup`,
    "3ad878f1c238bfdbee4caf688aa978cf147f54a49971a069dc12d4640ef22d47",
  ],
  [FILES.germania.latin]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi1351/phi002/phi1351.phi002.perseus-lat2.xml`,
    "ecc70d87e3f8d6ef00ed30e8bf41ecd85841fcc8852b8e1884cb979b7f9f74a1",
  ],
  [FILES.dialogus.lasla]: [
    `https://raw.githubusercontent.com/CIRCSE/LASLA/${LASLA_COMMIT}/conllup/Tacitus_TacDialogusDeOratoribus_TacDialo.conllup`,
    "4983eb2a18a51d8f8cc04041af4113e82a763a963b3e02cf6d800aa90a296444",
  ],
  [FILES.dialogus.latin]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-latinLit/${PERSEUS_COMMIT}/data/phi1351/phi003/phi1351.phi003.perseus-lat2.xml`,
    "311b7e221a81103d10438c5d583b9baecf8217895d869b6e48ea6ff13c77cc3b",
  ],
};
