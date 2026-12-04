// Pinned sources of Lucian in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0) is both the text and its
// annotation (lib/glaux-text.ts): its tokens of A. M. Harmon's text as Perseus gives it, each with its book and
// section. The English is the reader's own (<work>.en.md beside this file).
import { GLAUX_COMMIT } from "../epictetus/sources";

const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;

/** GLAUx's file of the True Histories (both books), its GLAUx number and SHA-256. */
export const TRUE_HISTORIES = ["0062-012", "91079fc0d672ef65c9869d673567760f570a1a33b5ee86399e694367f2d9e1e5"] as const;
export const glauxFile = "true-histories.xml";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [glauxFile]: [`${GLAUX}/${TRUE_HISTORIES[0]}.xml`, TRUE_HISTORIES[1]],
};
