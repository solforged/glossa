// Pinned sources for the Marx reader. Each file is checked against its SHA-256 on fetch and build.
//
// German texts, vendored as paragraph TSVs under data/de/: the text of Marx and Engels, Werke (MEW), from zeno.org
// (http://www.zeno.org/Philosophie/M/Marx,+Karl): the Manifesto and its seven prefaces (vols. 4, 18, 19, 21, 22; the
// Manifesto is the edition of 1890), the Theses on Feuerbach as Engels redacted them (vol. 3) and Capital, vol. 1,
// chapter 1, section 4 (vol. 23). Zeno's scanning slips are corrected against the 1848 first edition on German
// Wikisource and the MEW text of the Marxists Internet Archive; the editors’ variant readings are left out and their
// bracketed expansions written out.
//
// English texts, vendored beside them under data/en/:
//   Manifesto and the preface of 1888: Samuel Moore's translation as reprinted by Charles H. Kerr, Chicago, 1910
//     (proofread scan, https://en.wikisource.org/wiki/Manifesto_of_the_Communist_Party), with Engels's notes.
//   The other prefaces and the notes Engels added in German in 1890: drafted for this reader from the German.
//   Theses: Austin Lewis, 1903 (https://www.gutenberg.org/ebooks/27814).
//   Capital: Samuel Moore and Edward Aveling, 1887 (https://www.marxists.org/archive/marx/works/1867-c1/ch01.htm).
// Long paragraphs are cut at sentence ends on both sides into rows marked `C` in the German TSVs.
//
// Lemmas and morphology: UDPipe 2 (german-gsd-ud-2.17-251125, CC BY-NC-SA 4.0), vendored per work under data/conllu/
// and pinned by SHA-256 below.
//
// Dictionary: Wiktionary's German entries (CC BY-SA 4.0 / GFDL) extracted from kaikki.org into
// packs/deu/data/wiktionary.jsonl (`READER=<id> bun run fetch --kaikki` regenerates it from the current dump).

export const WORK_SLUGS = ["manifest", "vorreden", "thesen", "warenfetischismus"] as const;

export type WorkSlug = (typeof WORK_SLUGS)[number];

/** Vendored German source TSVs → SHA-256. */
export const SOURCE_SHA: Readonly<Record<WorkSlug, string>> = {
  manifest: "3ee32eb92cd6a041de91e078bff8f5c2013b9d4e6a502390c100acf510eb51df",
  vorreden: "d46ab25113688ca22af02d4e7eb5841de8d405cd1f58fd4a7aba1b082ebd2d69",
  thesen: "bfab9a5cddcb48afd1b80e76c53647b01852bcaefe49682dc04b25a23a990652",
  warenfetischismus: "c9839454b7dbc3fbb5598c343d4bce702e8d7821133b530b4f6f2c0518c6fd39",
};

/** Vendored CoNLL-U files → SHA-256. */
export const CONLLU_SHA: Readonly<Record<WorkSlug, string>> = {
  manifest: "c313931da56c694af69edd117fec4b78b47c04607b432017539ed850c1016761",
  vorreden: "d0b6cee3759c7eb716ed8b89b73613f7217dcd6461359c5d2d359a5ab19f2e02",
  thesen: "16daa5c83a0720de709dc5d235c692c32047d12ee0849f8867981137911b1013",
  warenfetischismus: "0bf8d93352379ebdf8b7d98ccb5e3e8fc9c75a69a190270a60471c6fa2b7085e",
};
