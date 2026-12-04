// Pinned sources of Aeschylus in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0) is both the text and its
// annotation (lib/glaux-text.ts): its tokens of the Perseus text, each with its line and speaker. The English is the
// reader's own (<work>.en.md beside this file).
import { GLAUX_COMMIT } from "../epictetus/sources";

const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;

/** Each work's GLAUx file: its GLAUx number and SHA-256, by work slug. */
export const WORKS = {
  persians: ["0085-002", "5ea8e632ba8ed271e47b2c7ec756cd8f2b46acff231497856826e4a6e09af1b3"],
  agamemnon: ["0085-005", "ea15665b808ed876bd065e423962bb312fe095808e5e4338b3bbb66520c20df9"],
  "libation-bearers": ["0085-006", "d8ff3ccda15bde3b9b2cd15cc12050aa6e35d26de7ecd1be6a49e172d404189e"],
  eumenides: ["0085-007", "56ea9d1b7cf267008e9a303edc6969302328881026899acb415393ed93aa63c6"],
  "prometheus-bound": ["0085-003", "ea5aba75d6c42ee19561d469779bfe914057abdfa8d984be040406056f503630"],
} as const satisfies Record<string, readonly [string, string]>;

export type AeschylusWork = keyof typeof WORKS;
export const glauxFile = (work: AeschylusWork): string => `${work}.xml`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = Object.fromEntries(
  Object.entries(WORKS).map(([work, [file, sha]]) => [glauxFile(work as AeschylusWork), [`${GLAUX}/${file}.xml`, sha]]),
);
