// Pinned sources of Theocritus in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0) is both the text and its
// annotation (lib/glaux-text.ts): its tokens of R. J. Cholmeley's text of the Idylls as Perseus gives it, each with its
// idyll, line and speaker. The English is the reader's own (<work>.en.md beside this file).
import { GLAUX_COMMIT } from "../epictetus/sources";

const GLAUX = `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml`;

/** GLAUx's file of the Idylls (all thirty), its GLAUx number and SHA-256. */
export const IDYLLS = ["0005-001", "071e694d117cbb0e28a831f620c4341760b7e168b057e4c1f783b2f3156d11fa"] as const;
export const glauxFile = "idylls.xml";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [glauxFile]: [`${GLAUX}/${IDYLLS[0]}.xml`, IDYLLS[1]],
};
