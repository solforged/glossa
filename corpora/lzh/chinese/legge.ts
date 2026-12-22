// Builds a Kyoto + Legge collection of the Classical Chinese reader: the Great Learning, the Doctrine of the Mean and
// Mencius. The text is the treebank's (every token with its lemma, UPOS, features and gloss), with
// <collection>/amended.tsv putting back what it drops; James Legge's bilingual pages on English Wikisource give the
// paragraphs and the punctuation (aligned by packs/lzh/build/kyoto.ts) and his English the translation. One work per
// treatise or book, one row per paragraph of Legge's, numbered through the work or, in a work of chapters, within its
// chapter.
import { AnalysisTable } from "../../../scripts/core/analyses";
import type { Row, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import { alignKyotoToPunctuated, blockPieces, parseKyotoDocs, parseLeggeWikisource, type AlignedBlock, type KyotoDoc, type KyotoWord } from "../../../packs/lzh/build/kyoto";
import type { LemmaState } from "../../../packs/lzh/build/state";
import { amend, cached, type CollectionBuild, KYOTO_FILE } from "./common";
import { markSenses } from "./senses";

/** Misprints of the Wikisource pages, by work. */
const MISPRINTS: Readonly<Record<string, readonly (readonly [wrong: string, right: string])[]>> = {
  "mencius-1a": [["not lifted ,", "not lifted,"]],
  "mencius-1b": [["in in motion", "in motion"], ["a areat State", "a great State"]],
  "mencius-2a": [["man should awell", "man should dwell"]],
  "mencius-3a": [["three vears", "three years"]],
  "mencius-4a": [["as flial piety", "as filial piety"]],
  "mencius-4b": [["禽於獸", "禽獸"]],
  "mencius-6b": [["things offeredred", "things offered"]],
  "mencius-6a": [["qi-willow ,", "qi-willow,"]],
};

/** A work of a Kyoto + Legge collection. */
export interface LeggeWork {
  slug: string;
  /** Its document in the treebank. */
  kyotoDoc: string;
  /** The cache file of Legge's page for it, under the collection's cache directory. */
  legge: string;
  /** What follows "kyoto-" and "legge-" in the keys of its units, before the row's number: "1A-" for book 1A of Mencius. */
  keyStem: string;
  /**
   * The number of chapters in a work whose treebank paragraphs are its traditional chapters (Mencius's). Its rows are
   * cited chapter.paragraph, "7.1"; without it they are numbered through.
   */
  chapters?: number;
}

/**
 * The row ids "chapter.paragraph" of a work's blocks, the chapter being the treebank paragraph its words come from.
 * Throws unless the chapters run 1 to `chapters` in order and every block lies within one.
 */
function chapterIds(doc: KyotoDoc, blocks: readonly AlignedBlock[], chapters: number): string[] {
  const chapterOf = new Map<KyotoWord, number>();
  for (const sentence of doc.sentences) {
    const chapter = Number(/_par(\d+)_/u.exec(sentence.id)?.[1]);
    for (const token of sentence.tokens) chapterOf.set(token, chapter);
  }
  let chapter = 0;
  let paragraph = 0;
  const ids = blocks.map((block, i) => {
    const found = new Set(block.tokens.map((token) => chapterOf.get(token)));
    const [next] = found;
    if (found.size !== 1 || (next !== chapter && next !== chapter + 1)) {
      throw new Error(`${doc.id}: paragraph ${i + 1} is in chapter ${[...found].join(" and ")} after chapter ${chapter}`);
    }
    paragraph = next === chapter ? paragraph + 1 : 1;
    chapter = next;
    return `${chapter}.${paragraph}`;
  });
  if (chapter !== chapters) throw new Error(`${doc.id}: ${chapter} chapters, expected ${chapters}`);
  return ids;
}

export async function buildLegge(id: string, workList: readonly LeggeWork[], state: LemmaState): Promise<CollectionBuild> {
  const read = cached(id);
  const docs = new Map(parseKyotoDocs(await read(KYOTO_FILE)).map((doc) => [doc.id, doc]));
  await amend(id, [...docs.values()].flatMap((doc) => doc.sentences));
  for (const doc of docs.values()) doc.tokens = doc.sentences.flatMap((sentence) => sentence.tokens);
  const works: Work[] = [];
  let same = 0;
  let kyotoChars = 0;
  let diffs = 0;
  for (const work of workList) {
    const doc = docs.get(work.kyotoDoc);
    if (!doc) throw new Error(`${id}: missing Kyoto document ${work.kyotoDoc}`);
    markSenses(work.slug, doc.tokens);
    const page = (MISPRINTS[work.slug] ?? []).reduce((text, [wrong, right]) => {
      if (!text.includes(wrong)) throw new Error(`${work.slug}: the page no longer prints "${wrong}"`);
      return text.replace(wrong, right);
    }, await read(work.legge));
    const pairs = parseLeggeWikisource(page, work.slug);
    const aligned = alignKyotoToPunctuated(doc.tokens, pairs.map((p) => p.zh), work.slug);
    if (aligned.lacking.length) throw new Error(`${work.slug}: the treebank lacks characters of Legge's Chinese, after ${aligned.lacking.join(", ")}`);
    same += aligned.same;
    kyotoChars += aligned.kyotoChars;
    diffs += aligned.diffs;

    const table = new AnalysisTable();
    const ids = work.chapters === undefined ? undefined : chapterIds(doc, aligned.blocks, work.chapters);
    const rows: Row[] = pairs.map((pair, i) => {
      const id = ids?.[i] ?? String(i + 1);
      const src: SourceUnit = { key: `kyoto-${work.keyStem}${id}`, kind: "prose", lines: [blockPieces(state, aligned.blocks[i]!, table)] };
      // The pages type Legge's dash as a spaced hyphen.
      const en: TextUnit[] = pair.en.map((para, j) => ({
        key: `legge-${work.keyStem}${id}${j ? `.${j + 1}` : ""}`,
        kind: "prose",
        lines: [para.replace(/-- ?| - ?(?=["'])| -(?: |$)/gu, "—")],
      }));
      return { id, sides: { lzh: [src], en } };
    });
    works.push({ slug: work.slug, rows, analyses: table.list, notes: {} });
  }
  return { works, summary: [`aligned: ${same.toLocaleString()}/${kyotoChars.toLocaleString()} chars exact (${diffs} edits)`] };
}
