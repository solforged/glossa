// Pinned sources for the Nibelungenlied edition. Each file is checked against its SHA-256 after download.
//
// MHDBDB (Mittelhochdeutsche Begriffsdatenbank, Salzburg; CC BY-NC-SA 4.0): manuscript B of the Nibelungenlied in
// Bartsch and de Boor's text, every word lemmatized, as TEI, and the lexicon its lemmas point to; from the
// mhdbdb-tei-only repository at MHDBDB_COMMIT.
//
// MHDBDB's Parzival, after Albert Leitzmann's edition, from the same repository and commit.
//
// George Henry Needler's verse translation (1904), Jessie L. Weston's of Parzival (1894, first volume) and Joseph
// Wright's A Middle High German Primer (2nd ed., 1917), all public domain, from Project Gutenberg (ebooks 7321, 47297
// and 22636) by their stable plain-text addresses, with the PGLAF mirrors for when gutenberg.org is down.
//
// The tags: data/tags.tsv, pinned by TAGS_SHA. Wiktionary's Middle High German entries (CC BY-SA 4.0), as extracted
// by kaikki.org: the build reads an extract kept in data/wiktionary.jsonl, pinned by WIKTIONARY_SHA;
// `bun corpora/gmh/nibelungen/fetch.ts --kaikki` rewrites it from the current dump.
export const MHDBDB_COMMIT = "eba550c1fd5d4031254d2aec955c538776d6b16e";
const MHDBDB = `https://raw.githubusercontent.com/DigitalHumanitiesCraft/mhdbdb-tei-only/${MHDBDB_COMMIT}`;

export const KAIKKI_URL = "https://kaikki.org/dictionary/Middle%20High%20German/kaikki.org-dictionary-MiddleHighGerman.jsonl";
/** SHA-256 of data/wiktionary.jsonl. */
export const WIKTIONARY_SHA = "35fea9dc5323207e8c2d00b29367818154d962eb7da771ca918a3d28f9313a6e";
/** SHA-256 of data/tags.tsv. */
export const TAGS_SHA = "91c4c31ac336658fd3db514505097bc587c6d5b580410c4f59001549876bd7c0";

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [string, string]>> = {
  "NLB.tei.xml": [`${MHDBDB}/tei/NLB.tei.xml`, "d9b8dd7a4e7ec752b7eb48bd075409017c90a538ab35cd4a44605400c3c08526"],
  "lexicon.xml": [`${MHDBDB}/authority-files/lexicon.xml`, "37997c0984ebf006ef1f36e794aff95098cf9351b8394ce0f289ff4480bea2f9"],
  "needler.txt": ["https://www.gutenberg.org/files/7321/7321.txt", "b10730d2ebebdfddb66e0873fed5943840ac3a382c3a5d20358e346468f1887d"],
  "PZ.tei.xml": [`${MHDBDB}/tei/PZ.tei.xml`, "7b2589bba9252da537fb460327550510f537bc379272d4348d1c645c13ecae40"],
  "weston.txt": ["https://www.gutenberg.org/files/47297/47297-0.txt", "5ad897216f9177dee1f02bd05d36258761b0e63dae6093b1474e96b7276e313e"],
  "wright.txt": ["https://www.gutenberg.org/files/22636/22636-0.txt", "c8a8ec7847b82d8e48a1fb2e5123cddebdcebf94dd3ea991c1e506eef027dafe"],
};

export const MIRRORS: Readonly<Record<string, readonly string[]>> = {
  "needler.txt": ["https://gutenberg.pglaf.org/7/3/2/7321/7321.txt", "https://aleph.pglaf.org/7/3/2/7321/7321.txt"],
  "wright.txt": ["https://gutenberg.pglaf.org/2/2/6/3/22636/22636-0.txt", "https://aleph.pglaf.org/2/2/6/3/22636/22636-0.txt"],
  "weston.txt": ["https://gutenberg.pglaf.org/4/7/2/9/47297/47297-0.txt", "https://aleph.pglaf.org/4/7/2/9/47297/47297-0.txt"],
};
