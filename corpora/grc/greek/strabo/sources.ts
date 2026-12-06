// Pinned sources of Strabo in the Ancient Greek reader. Each file is checked against its SHA-256 after download.
//
// Perseus canonical-greekLit (CC BY-SA 4.0): the Greek of August Meineke's edition, Strabonis Geographica (Leipzig:
// Teubner, 1877; public domain), perseus-grc2, and H. C. Hamilton and W. Falconer's English, The Geography of Strabo
// (London: Bohn, 1854–1857; public domain), perseus-eng4, with their notes; both divided by book, chapter and section.
//
// GLAUx v2.1 (Alek Keersmaekers, KU Leuven; Zenodo 10.5281/zenodo.17295426, CC BY-SA 4.0): lemma, part-of-speech tag
// and syntax for every word of the same Perseus text, by its tagger.
import { GLAUX_COMMIT, PERSEUS_COMMIT } from "../herodotus/sources";

const WORK = `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg0099/tlg001/tlg0099.tlg001`;

export const FILES = { greek: "geography.xml", english: "hamilton.xml", glaux: "glaux.xml" } as const;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [FILES.greek]: [`${WORK}.perseus-grc2.xml`, "5c44c39ccfb0c2fbd096354987b39195edbd1cb63c03339c61f70fc7e8e2032d"],
  [FILES.english]: [`${WORK}.perseus-eng4.xml`, "2cbb3f2fc0337d82649258b8d3ea00169970e4ea8d7b89b4b84363f8bfd282dd"],
  [FILES.glaux]: [
    `https://raw.githubusercontent.com/alekkeersmaekers/glaux/${GLAUX_COMMIT}/xml/0099-001.xml`,
    "cc85a712d541d3e3ad94d2e741447f03b8991987e247c82d2ba3a4557cd00edc",
  ],
};
