// Pinned sources of Marcus Aurelius in the Ancient Greek reader: the twelve books of the Meditations. Each file is
// checked against its SHA-256 after download.
//
// Perseus canonical-greekLit (CC BY-SA 4.0): the Greek of Jan Hendrik Leopold's Teubner text, M. Antoninus Imperator
// Ad Se Ipsum (1908; public domain), perseus-grc2.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word of the same Perseus text, by its tagger.
//
// English Wikisource (CC BY-SA 4.0): George Long's English, The Thoughts of the Emperor Marcus Aurelius Antoninus
// (1862, revised; Boston: Little, Brown, 1889; public domain), one page per book, read through the MediaWiki API at
// the revisions below, the current ones when they were pinned.
import { GLAUX_COMMIT, PERSEUS_COMMIT } from "../epictetus/sources";

export { GLAUX_COMMIT, PERSEUS_COMMIT };

/** The revision of each book's page ("The Thoughts of the Emperor Marcus Aurelius Antoninus/Book IV"), in order. */
export const LONG_REVISIONS: readonly number[] = [
  11501510, 10781505, 13750052, 10781559, 14147113, 10781569, 13402914, 10781838, 10781584, 10781586, 10781587, 10781589,
];

export const FILES = { greek: "greek.xml", english: "long.json", glaux: "glaux.xml" } as const;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [FILES.greek]: [
    `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0562/tlg001/tlg0562.tlg001.perseus-grc2.xml`,
    "9752103971dbbfcee8d483e926c4e926f78e8304abdff795f88e9f8766c178dc",
  ],
  [FILES.english]: [
    "https://en.wikisource.org/w/api.php?action=query&format=json&formatversion=2&prop=revisions&rvprop=content" +
      `&rvslots=main&revids=${LONG_REVISIONS.join("|")}`,
    "90b6307462865383952de79edd30489a6782050f6173606342b21bb654a77452",
  ],
  [FILES.glaux]: [
    `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml/0562-001.xml`,
    "029c752c71e4bc08fd9a83ea38f606dae6b63e7dcfeb33bc2be58a1945ad13d2",
  ],
};
