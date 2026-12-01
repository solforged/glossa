// Builds a Kyoto + Legge collection of the Classical Chinese reader: the Great Learning, the Doctrine of the Mean and
// Mencius. The text is the treebank's (every token with its lemma, UPOS, features and gloss); James Legge's bilingual
// pages on English Wikisource give the sections and the punctuation (aligned by packs/lzh/build/kyoto.ts) and his
// English the translation. One work per treatise or book, one row per section.
import { AnalysisTable } from "../../../scripts/core/analyses";
import type { Row, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import { alignKyotoToPunctuated, blockPieces, parseKyotoDocs, parseLeggeWikisource } from "../../../packs/lzh/build/kyoto";
import type { LemmaState } from "../../../packs/lzh/build/state";
import { cached, type CollectionBuild, KYOTO_FILE } from "./common";

/** A work of a Kyoto + Legge collection. */
export interface LeggeWork {
  slug: string;
  /** Its document in the treebank. */
  kyotoDoc: string;
  /** The cache file of Legge's page for it, under the collection's cache directory. */
  legge: string;
  /** What follows "kyoto-" and "legge-" in the keys of its units, before the section number: "1A-" for book 1A of Mencius. */
  keyStem: string;
}

export async function buildLegge(id: string, workList: readonly LeggeWork[], state: LemmaState): Promise<CollectionBuild> {
  const read = cached(id);
  const docs = new Map(parseKyotoDocs(await read(KYOTO_FILE)).map((doc) => [doc.id, doc]));
  const works: Work[] = [];
  let same = 0;
  let kyotoChars = 0;
  let diffs = 0;
  for (const work of workList) {
    const doc = docs.get(work.kyotoDoc);
    if (!doc) throw new Error(`${id}: missing Kyoto document ${work.kyotoDoc}`);
    const pairs = parseLeggeWikisource(await read(work.legge), work.slug);
    const aligned = alignKyotoToPunctuated(doc.tokens, pairs.map((p) => p.zh), work.slug);
    same += aligned.same;
    kyotoChars += aligned.kyotoChars;
    diffs += aligned.diffs;

    const table = new AnalysisTable();
    const rows: Row[] = pairs.map((pair, i) => {
      const n = i + 1;
      const src: SourceUnit = { key: `kyoto-${work.keyStem}${n}`, kind: "prose", lines: [blockPieces(state, aligned.blocks[i]!, table)] };
      const en: TextUnit[] = pair.en.map((para, j) => ({ key: `legge-${work.keyStem}${n}${j ? `.${j + 1}` : ""}`, kind: "prose", lines: [para] }));
      return { id: String(n), sides: { lzh: [src], en } };
    });
    works.push({ slug: work.slug, rows, analyses: table.list, notes: {} });
  }
  return { works, summary: [`aligned: ${same.toLocaleString()}/${kyotoChars.toLocaleString()} chars exact (${diffs} edits)`] };
}
