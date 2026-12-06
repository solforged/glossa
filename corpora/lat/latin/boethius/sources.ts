// Pinned sources for Boethius. The text is downloaded and checked against its SHA-256; the annotation is checked
// into data/ and pinned here, so a build never depends on the tagging service.
//
// Rand's Latin and I. T.'s English of 1609 as Stewart revised it, facing each other in the Loeb volume of 1918
// (Boethius, The Theological Tractates and The Consolation of Philosophy, ed. H. F. Stewart and E. K. Rand):
// public domain, Project Gutenberg #13316, read from PGLAF's server (gutenberg.org serves the same file).
//
// Morphology: UDPipe 2 with the model latin-circse-ud-2.17-251125 (trained on LASLA's annotation, CIRCSE), whose
// output the service marks CC BY-NC-SA, tagging the text with its punctuation and the case of sentence and line
// openings set aside; then normalized to the features LASLA uses and checked by hand word by word.
// data/conllu/<book>.<m|p><n>.conllu is that annotation; ANNOTATION_SHA pins the files together, so a correction is
// an edit of a file and of the pin. data/rows/<book>.p<n>.json, also made by hand, groups each prose's Latin
// sentences and I. T.'s English sentences into the reader's rows.

export const MODEL = "latin-circse-ud-2.17-251125";
export const GUTENBERG = "gutenberg-13316.txt";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  [GUTENBERG]: [
    "https://gutenberg.pglaf.org/1/3/3/1/13316/13316-0.txt",
    "50b50911b5b75398dea6693a6e3df9b0b712ba127ff1ec388eabaf45f92798bc",
  ],
};

/** SHA-256 of the files of data/conllu/ joined in the order of their names. */
export const ANNOTATION_SHA = "8849a616cc39ecd09f2585119a5a67c867bcbe4fd092cec9e00267416f68adb8";
