// Pinned sources for the Analects collection. Every download is checked against its SHA-256; corpora/lzh/chinese/fetch.ts
// keeps only what the build reads (see CACHE) under .cache/sources/chinese/analects.
//
// Kyoto University Treebank for Classical Chinese (pinned in packs/lzh/build/sources.ts): the Analects are the
// documents KR1h0004_001 … KR1h0004_020, spread over the treebank's train, dev and test files by book. The underlying
// text is Kanripo KR1h0004 (CHANT).
//
// James Legge, The Chinese Classics, vol. 1: Confucian Analects (1861, 2nd ed. 1893), Project Gutenberg #4094, with
// Legge's Chinese interleaved: public domain. Project Gutenberg regenerates cache/epub files; the hash pins the
// copy this build was checked against.

/** The Analects' documents in the treebank: KR1h0004_001 … _020. */
export const KYOTO = { matchDoc: (id: string) => /^KR1h0004_(\d{3})$/u.test(id), count: 20 };

/** What corpora/lzh/chinese/fetch.ts leaves under .cache/sources/chinese/analects, besides the treebank documents (common.ts KYOTO_FILE). */
export const CACHE = { legge: "legge.txt" } as const;

/** Cache path → [URL, SHA-256]. */
export const SOURCES: Readonly<Record<string, readonly [url: string, sha: string]>> = {
  [CACHE.legge]: [
    "https://www.gutenberg.org/cache/epub/4094/pg4094.txt",
    "e92780d776ce096aac09e8416a70e1d421d3074de9e35c852c0565b456e42d30",
  ],
};
