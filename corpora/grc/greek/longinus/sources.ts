// Pinned sources of "Longinus" in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0) is both the text and its
// annotation (lib/glaux-text.ts): its tokens of W. Rhys Roberts's text as Perseus gives it, each with its chapter and
// section. The English is the reader's own (<work>.en.md beside this file).
import { GLAUX_COMMIT } from "../epictetus/sources";

const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;

/** Each work's GLAUx file: its GLAUx number and SHA-256, by work slug. */
export const WORKS = {
  "on-the-sublime": ["0560-001", "96c10f33d24f96303622959d0dbcc79dd31015f12351d1dee9dd303c822c5bfa"],
} as const satisfies Record<string, readonly [string, string]>;

export type LonginusWork = keyof typeof WORKS;
export const glauxFile = (work: LonginusWork): string => `${work}.xml`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = Object.fromEntries(
  Object.entries(WORKS).map(([work, [file, sha]]) => [glauxFile(work as LonginusWork), [`${GLAUX}/${file}.xml`, sha]]),
);
