// Pinned sources for the Cantar de mio Cid edition. Each file is checked against its SHA-256 after download.
//
// The Old Spanish text is Ramón Menéndez Pidal's Poema de mio Cid (Madrid, La Lectura, 1913; public domain),
// transcribed for this reader from the Internet Archive's scan (SCAN) by tools/ and kept in data/pidal.txt, pinned by
// PIDAL_SHA (data/TEXT.md). The tags, a language model's lemma and grammar for every word, are kept in data/tags.tsv,
// pinned by TAGS_SHA (data/ANNOTATION.md).
//
// R. Selden Rose and Leonard Bacon's verse translation, The Lay of the Cid (Berkeley 1919; public domain), from Project
// Gutenberg (ebook 6088) by its stable plain-text address, with the PGLAF mirrors for when gutenberg.org is down.
//
// Wiktionary's Old Spanish and Spanish entries (CC BY-SA 4.0), as extracted by kaikki.org: the build reads extracts
// kept in data/wiktionary.jsonl and data/wiktionary-es.jsonl, pinned by their SHAs; `bun corpora/osp/spanish/fetch.ts
// --kaikki` rewrites them from the current dumps.
export const SCAN = "https://archive.org/details/poemademiocid00men";

export const KAIKKI_URL = "https://kaikki.org/dictionary/Old%20Spanish/kaikki.org-dictionary-OldSpanish.jsonl";
export const KAIKKI_ES_URL = "https://kaikki.org/dictionary/Spanish/kaikki.org-dictionary-Spanish.jsonl";
/** SHA-256 of data/wiktionary.jsonl. */
export const WIKTIONARY_SHA = "23b89ccb35d18e207d737b1ba6198c1990805130cfb61712c8d4e7842cb01ac3";
/** SHA-256 of data/wiktionary-es.jsonl. */
export const WIKTIONARY_ES_SHA = "5c9126ea276f2efcb4f8ba066088418c3ee870cd9966addaa6736dddcc8358f3";
/** SHA-256 of data/pidal.txt. */
export const PIDAL_SHA = "98e17cd2f7d2aa64f501b593202a743b26d8e0ecf5ce7c7b34b0af9e1f87f91d";
/** SHA-256 of data/tags.tsv. */
export const TAGS_SHA = "8f89165a8178bd7ce5f4b1b1c15d173de981cf953a3e3cd61df35eb6f4694058";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  "rose.txt": ["https://www.gutenberg.org/files/6088/6088.txt", "ce18185894f03572db40fcba6c976aea877e07d694135689b3b83ec187a7d627"],
};

export const MIRRORS: Readonly<Record<string, readonly string[]>> = {
  "rose.txt": ["https://gutenberg.pglaf.org/6/0/8/6088/6088.txt", "https://aleph.pglaf.org/6/0/8/6088/6088.txt"],
};
