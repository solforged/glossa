// Pinned sources of Sophocles in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0) is both the text and its
// annotation (lib/glaux-text.ts): its tokens of the Perseus text, each with its line and speaker. The English is the
// reader's own (<work>.en.md beside this file).
import { GLAUX_COMMIT } from "../epictetus/sources";

const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;

/** Each work's GLAUx file: its GLAUx number and SHA-256, by work slug. */
export const WORKS = {
  trachiniae: ["0011-001", "99b1a47edd078ab247ad861b98fa641f1ec2c822a58207dfe3c78576c1eed2a9"],
  ajax: ["0011-003", "1841323275750a304097ce1d71498c63909dc65f22a3ae79d2df674264a99cde"],
  electra: ["0011-005", "b79fe82eea62d2613e723b6639c60b5209aabd9d39ad18acfc4ffa0c219655f4"],
  antigone: ["0011-002", "2fa970fdf1cdd8834f336ed912f7afdb679ec63ed8e74edec9b37f40430b85bc"],
  "oedipus-tyrannus": ["0011-004", "ef18605abc8038154c7b829dd0de5a39e4a68cc6a123f7c32c26101dfa8c05bc"],
  philoctetes: ["0011-006", "895f77befb9c1f02e1a3a38020e76574cee2fc635e953ea36c0653cb9874af0a"],
  "oedipus-at-colonus": ["0011-007", "d04639c5633297385d655bd3d294e2542656f1aad1f4aa6d2d8d3041fd603498"],
} as const satisfies Record<string, readonly [string, string]>;

export type SophoclesWork = keyof typeof WORKS;
export const glauxFile = (work: SophoclesWork): string => `${work}.xml`;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = Object.fromEntries(
  Object.entries(WORKS).map(([work, [file, sha]]) => [glauxFile(work as SophoclesWork), [`${GLAUX}/${file}.xml`, sha]]),
);
