// Pinned sources for the Akkadian reader.
//
// Texts and lemmatization: ORACC, the Open Richly Annotated Cuneiform Corpus, whose JSON is CC0: RINAP 3 (Sennacherib;
// A. Kirk Grayson and Jamie Novotny), RINAP 4 (Esarhaddon; Erle Leichty) and RIBo Babylon 8 (the Cyrus Cylinder;
// Alexa Bartelmus, Bastian Still and Jamie Novotny). ORACC rebuilds its archives, so they are not pinned; what the
// reader needs of them is kept in data/texts.jsonl and data/oracc-glossary.jsonl, pinned here, which
// `bun corpora/akk/akkadian/fetch.ts --oracc` rewrites.
//
// English: the translations of the same editions, CC BY-SA 3.0, cut to the reader's rows in data/en/.
//
// Dictionary: the projects' ORACC glossaries (CC0) and Wiktionary's Akkadian entries (CC BY-SA 4.0, as extracted by
// kaikki.org), kept in data/wiktionary.jsonl.

/** The server sends its certificate without the one that signed it (data/incommon-intermediate.pem, from its issuer). */
export const ORACC = "https://oracc.museum.upenn.edu/json";

/** The texts by work: where ORACC keeps each, and for an excerpt the first line past it. */
export const TEXTS = {
  "sennacherib-prism": { project: "rinap/rinap3", id: "Q003496" },
  "esarhaddon-accession": { project: "rinap/rinap4", id: "Q003230", before: "ii 12" },
  "cyrus-cylinder": { project: "ribo/babylon8", id: "Q006653" },
} as const;

export type WorkSlug = keyof typeof TEXTS;

/** SHA-256 of data/texts.jsonl and data/oracc-glossary.jsonl. */
export const TEXTS_SHA = "c4daec62fff4a700350459e073b6f498fa73494c0369283580bd0726c49354ad";
export const GLOSSARY_SHA = "d840fcb1b722b477a23d6c5983a1bde9431f1249eb19c4e46619a645b288b3d4";

export const KAIKKI_URL = "https://kaikki.org/dictionary/Akkadian/kaikki.org-dictionary-Akkadian.jsonl";
/** SHA-256 of data/wiktionary.jsonl. */
export const WIKTIONARY_SHA = "ba9cc324c1bac25cd764dd2c7d9c4cb19ea4ed08eaaaa9530c625c98738a7054";
