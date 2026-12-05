// Pinned sources of Josephus in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// Perseus canonical-greekLit (CC BY-SA 4.0): the Greek of Benedikt Niese's edition, Flavii Iosephi opera, vol. 5
// (Berlin: Weidmann, 1889; public domain), perseus-grc2, and William Whiston's English (1737) as printed in The Works of
// Flavius Josephus (Auburn and Rochester: Alden and Beardsley, 1856; public domain), perseus-eng2, with his notes. Both
// divide each book by Niese's sections; Whiston's English is divided only at his own chapters, each under the number
// of the section it opens.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word of the same Perseus text, by its tagger.
import { GLAUX_COMMIT, PERSEUS_COMMIT } from "../herodotus/sources";

const WORK = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0526/tlg003/tlg0526.tlg003`;

export const FILES = { greek: "against-apion.xml", english: "whiston.xml", glaux: "glaux.xml" } as const;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [FILES.greek]: [`${WORK}.perseus-grc2.xml`, "75cc3dabaeb12a2224e3524eae9e5a25695f6cdac20389d76de347c8cf35dbcd"],
  [FILES.english]: [`${WORK}.perseus-eng2.xml`, "8152ee3c0f5706c2f1f1903b97a354a51ec63cd72cc56dcd0a70ae162428d640"],
  [FILES.glaux]: [
    `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml/0526-003.xml`,
    "2ff3d00b52211eac57ab37a96ccdb342ad3e059660bf810c760ab0c6d6264222",
  ],
};
