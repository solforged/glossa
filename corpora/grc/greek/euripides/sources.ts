// Pinned sources of Euripides in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0) is both the text and its
// annotation (lib/glaux-text.ts): its tokens of the Perseus text, each with its line and speaker. The English is the
// reader's own (<work>.en.md beside this file).
import { GLAUX_COMMIT } from "../epictetus/sources";

const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;

/** Each work's GLAUx file: its GLAUx number and SHA-256, by work slug. */
export const WORKS = {
  medea: ["0006-003", "bd114ae9ec68de1d1cc9ec59bebf88b6ae1d43712d3b669b59e3684070e4c146"],
  hippolytus: ["0006-005", "5e09eec55cdbb2423961b109c5186ebbe58b41cbc77fc54aa9c0bba4490e37e8"],
  "trojan-women": ["0006-011", "5ced00cf5b3cf51f1079e2af06ec024f3fef497a9a5dc4ee306fc91bd52e30a3"],
  bacchae: ["0006-017", "6696ce291b1f811407aeb9bc1b4936fc98e3d0b2e8c635e2fa568fb9db7f23ef"],
} as const satisfies Record<string, readonly [string, string]>;

export type EuripidesWork = keyof typeof WORKS;
export const glauxFile = (work: EuripidesWork): string => `${work}.xml`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = Object.fromEntries(
  Object.entries(WORKS).map(([work, [file, sha]]) => [glauxFile(work as EuripidesWork), [`${GLAUX}/${file}.xml`, sha]]),
);
