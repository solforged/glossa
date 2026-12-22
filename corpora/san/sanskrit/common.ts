// What the builds of the Sanskrit reader's collections share. Each collection's build turns its texts and DCS annotation
// into works, under its own annotation scope, and tells which DCS dictionary rows its lemmas look up; build.ts then
// gives every lemma of the reader one dictionary record and writes the reader's outputs.
import { join } from "node:path";
import { pack as sanskrit } from "../../../packs/san";
import { dictionaryArticle, parseDictionary, type DcsDictionary, type DictionaryRow } from "../../../packs/san/build/dictionary";
import { macdonellArticle, parseMacdonell, type MacdonellEntry } from "../../../packs/san/build/macdonell";
import { nameArticles } from "../../../scripts/core/names";
import { NAMES } from "./names";
import { SAN_CACHE } from "../../../packs/san/build/sources";
import { parseVei, veiArticles, type VeiEntry } from "../../../packs/san/build/vei";
import type { Work } from "../../../scripts/core/types";
import type { Article, DictHit } from "../../../src/lib/dict";
import { CACHE } from "./sources";

/** The dictionaries every collection's lemmas look up, read once. */
export interface Dictionaries {
  dcs: DcsDictionary;
  macdonell: ReadonlyMap<string, MacdonellEntry[]>;
  vei: ReadonlyMap<string, VeiEntry[]>;
}

export async function readDictionaries(): Promise<Dictionaries> {
  return {
    dcs: parseDictionary(await Bun.file(join(CACHE, "dictionary.csv")).text()),
    macdonell: parseMacdonell(await Bun.file(join(SAN_CACHE, "md.txt")).text()),
    vei: parseVei(await Bun.file(join(SAN_CACHE, "vei.txt")).text()),
  };
}

/** The DCS dictionary rows a lemma's words look up, by row id, and how many words look each up. */
type RowCounts = Map<string, { row: DictionaryRow; words: number }>;
/** Those rows, by folded lemma. */
export type LemmaRows = Map<string, RowCounts>;

/** Notes a word of `key` and the rows it names (several, when DCS names none and the spelling decides). */
export function countRows(rows: LemmaRows, key: string, matches: readonly (DictionaryRow | undefined)[]): void {
  let found = rows.get(key);
  if (!found) rows.set(key, found = new Map());
  for (const row of matches) {
    if (!row) continue;
    const seen = found.get(row.id);
    if (seen) seen.words++;
    else found.set(row.id, { row, words: 1 });
  }
}

/** What a collection's build gives the reader's. */
export interface CollectionBuild {
  /** The collection's works, in the order its site lists them. */
  works: Work[];
  lemmaRows: LemmaRows;
  /** The collection's lemmas have entries of the Vedic Index, which names and subjects of the Vedic texts. */
  vei?: true;
  /** Lines for the build's log. */
  summary: string[];
}

export interface Lookups {
  /** Dictionary records keyed like the shards: the fold of the lemma. */
  records: Map<string, DictHit>;
  /** Records with an entry of each dictionary, for the build's log. */
  counts: { macdonell: number; vei: number; names: number };
}

/**
 * Looks every lemma of the collections up. A lemma several collections have gets the DCS rows of all of them, the row
 * most words name first, so that of two roots of one spelling the commoner gives the short gloss; the Macdonell and
 * names entries depend on the lemma alone; the Vedic Index's, on a collection that asks for it having the lemma.
 */
export function lookUp(dictionaries: Dictionaries, builds: readonly CollectionBuild[]): Lookups {
  const rows: LemmaRows = new Map();
  const vedic = new Set<string>();
  for (const build of builds) {
    for (const [key, found] of build.lemmaRows) {
      const merged: RowCounts = rows.get(key) ?? new Map();
      for (const [id, { row, words }] of found) merged.set(id, { row, words: (merged.get(id)?.words ?? 0) + words });
      rows.set(key, merged);
      if (build.vei) vedic.add(key);
    }
  }
  const records = new Map<string, DictHit>();
  const counts = { macdonell: 0, vei: 0, names: 0 };
  // Every word of a written token counts, not just its first: a name is often a later member of a compound.
  const nameEntries = nameArticles(NAMES, builds.flatMap((build) => build.works), "sa", sanskrit.fold, 1,
    (analysis) => Object.hasOwn(NAMES, analysis[0]), true);
  for (const [key, matches] of rows) {
    const entries: Record<string, Article[]> = {};
    const dcsArticles = [...matches.values()].sort((a, b) => b.words - a.words).flatMap(({ row }) => {
      const article = dictionaryArticle(row);
      return article ? [article] : [];
    });
    if (dcsArticles.length) entries.dcs = dcsArticles;

    const md = dictionaries.macdonell.get(key);
    const mdArticle = md ? macdonellArticle(md) : undefined;
    if (mdArticle) {
      entries.macdonell = [mdArticle];
      counts.macdonell++;
    }

    const names = nameEntries.get(key);
    if (names) {
      entries.names = names;
      counts.names++;
    }

    const vei = vedic.has(key) ? dictionaries.vei.get(key) : undefined;
    if (vei?.length) {
      entries.vei = veiArticles(vei);
      counts.vei++;
    }

    if (Object.keys(entries).length) records.set(key, { entries });
  }
  return { records, counts };
}
