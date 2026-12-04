// Pinned sources of Lysias in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0) is both the text and its
// annotation (lib/glaux-text.ts): its tokens of W. R. M. Lamb's text as Perseus gives it, each with its section. The
// English is the reader's own (<work>.en.md beside this file).
import { GLAUX_COMMIT } from "../epictetus/sources";

const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;

/** Each work's GLAUx file: its GLAUx number and SHA-256, by work slug. */
export const WORKS = {
  "eratosthenes": ["0540-001", "31e79c70780facb09583446baa0a9ab00baeffd35a32bff850b1ac9daf0c6ac8"],
} as const satisfies Record<string, readonly [string, string]>;

export type LysiasWork = keyof typeof WORKS;
export const glauxFile = (work: LysiasWork): string => `${work}.xml`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = Object.fromEntries(
  Object.entries(WORKS).map(([work, [file, sha]]) => [glauxFile(work as LysiasWork), [`${GLAUX}/${file}.xml`, sha]]),
);
