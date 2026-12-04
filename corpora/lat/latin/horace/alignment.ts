// Joins Shorey and Laing's printed words (Perseus) to LASLA's annotated tokens, poem by poem (packs/lat/build/align.ts).
// LASLA follows another edition: a word may be spelled differently (pinna for penna, celeris for celeres), written as
// two (si quis for siquis), or be another word or form altogether (quod for quia). Spellings keep LASLA's annotation;
// different words are listed in READINGS and get candidate analyses instead. A poem is aligned whole, as LASLA divides
// the lines of Odes 3.12 differently and cites a word broken across two lines (u-|xorius) at the second.

/**
 * Shorey and Laing's reading where LASLA's edition has another word or form ("book.poem.line word": LASLA's word).
 * LASLA's annotation describes its own reading, so these words take analyses LASLA gives the printed form elsewhere in
 * the Latin texts.
 */
export const READINGS: Readonly<Record<string, string>> = {
  "1.7.17 perpetuos": "perpetuo", // adjective with imbris, not the adverb
  "1.12.31 quia": "quod",
  "1.12.57 latum": "laetum",
  "1.13.5 tum": "tunc",
  "1.32.1 Poscimur": "poscimus", // passive, not active
  "1.36.6 dividet": "diuidit", // future, not present
  "2.4.18 dilectam": "delectam", // dīligō, not dēligō
  "2.13.23 discriptas": "discretas", // discrībō, not discernō
  "3.5.15 trahentis": "trahenti", // genitive, not dative
  "3.17.5 ducis": "ducit", // second person, not third
  "4.1.22 lyraeque": "lyraque", // genitive with carminibus, not ablative
  "4.1.22 Berecyntiae": "Berecyntia",
  "4.1.23 tibiae": "tibia",
  "4.6.21 victus": "flexus",
  "4.10.5 Ligurinum": "Ligurine", // accusative, not vocative
};

/** The odes whose line count Conington does not keep, each one row beside his whole translation. */
export const MISCOUNTED: ReadonlySet<string> = new Set(["1.8", "3.6"]);
