// Builds offline-first columnar wire packs (`.pack.zst`) and hydrated local SQLite packs from reader data:
//   corpus-<id>.pack.zst   irreducible columnar wire pack hydrated into local OPFS `corpus-<id>.db` on install
//   lang-<pack>.pack.zst   single-stream dictionaries & compact paradigms hydrated into local OPFS `lang-<pack>.db`
//   catalog.json           manifest of every language and corpus pack (hashes, sizes, works and citation abbreviations)
//
// Inside a corpus pack, rows/tokens/postings use compact local integer IDs (ordered by frequency for 1-byte varints);
// across packs, joins use stable natural keys (`fold` for dictionaries, `(lang, lemma, homograph)` for user state)
// so rebuilding or adding a reader never renumbers another pack or invalidates user data.
import { Database } from "bun:sqlite";
import { existsSync } from "node:fs";
import { mkdir, readdir, rename, rm } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import type { LanguagePack } from "../../src/lang/types";
import type { Article, DictHit } from "../../src/lib/dict";
import { parseMorph } from "../../src/lib/morph";
import { buildWorkOutline } from "../../src/lib/outline";
import { abbrNumber, citeSpan, rowsRepeat, type CiteLevel, type CiteSpan } from "../../src/lib/cite";
import {
  compareCodePoints,
  CORPUS_DB_SCHEMA,
  decodeCompressedBlock,
  encodeRowSource,
  encodeRowTranslations,
  LANG_DB_SCHEMA,
  PACK_SCHEMA_VERSION,
  SIDE_SEP,
  UNIT_SEP,
  USER_DB_SCHEMA,
  type CatalogCollection,
  type CatalogLanguage,
  type CatalogReader,
  type CatalogWork,
  type CompressedPackInfo,
  type PackCatalog,
  type PackedSiteMeta,
  type PackedWorkMeta,
} from "../../src/lib/pack-codec";
import {
  decodeWireContainer,
  encodeCorpusWirePack,
  encodeLangWirePack,
  hydrateCorpusPack,
  hydrateLangPack,
  type CorpusWireAnalysis,
  type CorpusWireLemmaTuple,
  type CorpusWireRow,
  type PackSqlQueryTarget,
} from "../../src/lib/pack-wire";
import type { Paradigm } from "../../src/lib/paradigm";
import type { ReaderSite, WorkInfo } from "../../src/sites/types";
import { writeFileAtomic } from "./outputs";
import { sourceUnits, textUnits, type Analysis, type LemmaStat, type Work } from "./types";

export {
  CORPUS_DB_SCHEMA,
  LANG_DB_SCHEMA,
  PACK_SCHEMA_VERSION,
  USER_DB_SCHEMA,
  type CatalogCollection,
  type CatalogLanguage,
  type CatalogReader,
  type CatalogWork,
  type CompressedPackInfo,
  type PackCatalog,
};

const deflateFast = (raw: Uint8Array): Uint8Array => deflateRawSync(raw, { level: 6 });
export const inflateBlock = <T>(body: Uint8Array): Record<string, T> =>
  decodeCompressedBlock<T>(body, (buf) => inflateRawSync(buf));

/** The records of every .json shard in a directory (generated/<id>/public/lex, para), merged; an absent directory is empty. */
export async function readShardDir<T>(dir: string): Promise<Map<string, T>> {
  const out = new Map<string, T>();
  if (!existsSync(dir)) return out;
  const files = (await readdir(dir)).filter((name) => name.endsWith(".json")).sort();
  for (const name of files) {
    const rec = (await Bun.file(join(dir, name)).json()) as Record<string, T>;
    for (const [key, value] of Object.entries(rec)) out.set(key, value);
  }
  return out;
}

/** Wraps a `bun:sqlite` `Database` as a `PackSqlQueryTarget` for shared wire hydration & collection ingest. */
export function bunSqlTarget(db: Database): PackSqlQueryTarget {
  return {
    exec: (sql) => {
      db.exec(sql);
    },
    prepare: (sql) => {
      const stmt = db.prepare(sql);
      return {
        run: (...params) => {
          stmt.run(...(params as never[]));
        },
        finalize: () => {
          stmt.finalize();
        },
      };
    },
    queryAll: <T extends Record<string, unknown>>(sql: string, bind?: unknown[]): T[] => {
      const stmt = db.query<T, never[]>(sql);
      return bind?.length ? stmt.all(...(bind as never[])) : stmt.all();
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Splitting & merging language-shared vs corpus-specific dictionaries and paradigms

/** Dictionary ids that belong to one corpus rather than the shared language (proper-name indices and corpus-only glosses). */
export function corpusDictionaryIds(pack: LanguagePack): Set<string> {
  return new Set(pack.dictionaries.filter((d) => d.style === "names" || d.corpusOnly).map((d) => d.id));
}

/** Splits a reader's dictionary records into shared language entries and corpus-local entries (e.g. Toynbee, Bellows). */
export function splitDictRecords(
  records: ReadonlyMap<string, DictHit>,
  corpusIds: ReadonlySet<string>,
): { langRecords: Map<string, DictHit>; corpusRecords: Map<string, DictHit> } {
  const langRecords = new Map<string, DictHit>();
  const corpusRecords = new Map<string, DictHit>();
  for (const [key, hit] of records) {
    const langEntries: DictHit["entries"] = {};
    const corpusEntries: DictHit["entries"] = {};
    const langNotes: Record<string, string> = {};
    const corpusNotes: Record<string, string> = {};
    for (const [dictId, articles] of Object.entries(hit.entries)) {
      if (!articles.length) continue;
      if (corpusIds.has(dictId)) {
        corpusEntries[dictId] = articles;
        if (hit.notes?.[dictId]) corpusNotes[dictId] = hit.notes[dictId]!;
      } else {
        langEntries[dictId] = articles;
        if (hit.notes?.[dictId]) langNotes[dictId] = hit.notes[dictId]!;
      }
    }
    const hasLang = Object.keys(langEntries).length > 0 || Boolean(hit.parts?.length) || Boolean(hit.reading);
    if (hasLang) {
      langRecords.set(key, {
        entries: langEntries,
        ...(hit.via ? { via: hit.via } : {}),
        ...(hit.parts?.length ? { parts: hit.parts } : {}),
        ...(hit.reading ? { reading: hit.reading } : {}),
        ...(Object.keys(langNotes).length ? { notes: langNotes } : {}),
      });
    }
    if (Object.keys(corpusEntries).length > 0) {
      corpusRecords.set(key, {
        entries: corpusEntries,
        ...(Object.keys(corpusNotes).length ? { notes: corpusNotes } : {}),
      });
    }
  }
  return { langRecords, corpusRecords };
}

const INITIAL_CAPITAL = /^\p{Lu}/u;

function compareArticles(a: Article, b: Article): number {
  const capDiff = Number(INITIAL_CAPITAL.test(a.head)) - Number(INITIAL_CAPITAL.test(b.head));
  return capDiff || compareCodePoints(a.head, b.head);
}

function sortedRecord<T>(rec: Readonly<Record<string, T>>): Record<string, T> {
  const out: Record<string, T> = {};
  for (const key of Object.keys(rec).sort(compareCodePoints)) out[key] = rec[key]!;
  return out;
}

function dedupeSortArticles(articles: readonly Article[]): Article[] {
  const unique: Article[] = [];
  for (const article of articles) {
    if (!unique.some((a) => a.head === article.head && isDeepStrictEqual(a, article))) unique.push(article);
  }
  return unique.sort(compareArticles);
}

function sortedAttestedCounts(counts: Readonly<Record<string, number>>): Record<string, number> {
  const out: Record<string, number> = {};
  const entries = Object.entries(counts).sort(
    ([formA, countA], [formB, countB]) => countB - countA || compareCodePoints(formA, formB),
  );
  for (const [form, count] of entries) out[form] = count;
  return out;
}

function normalizeParadigm(para: Paradigm): Paradigm {
  const cells: Record<string, string[]> = {};
  for (const cell of Object.keys(para.cells).sort(compareCodePoints)) {
    // Preserve primary-first alternative form order (table renderers show the first two, cloze tests forms[0]).
    cells[cell] = [...new Set(para.cells[cell]!)];
  }
  const attested: Record<string, Record<string, number>> = {};
  for (const cell of Object.keys(para.attested).sort(compareCodePoints)) {
    attested[cell] = sortedAttestedCounts(para.attested[cell]!);
  }
  return {
    lemma: para.lemma,
    kind: para.kind,
    ...(para.label !== undefined ? { label: para.label } : {}),
    cells,
    attested,
    source: para.source,
    ...(para.note !== undefined ? { note: para.note } : {}),
  };
}

/** Keep distinct articles under the same headword with sorted keys and headwords. */
export function mergeDictRecords(target: Map<string, DictHit>, incoming: ReadonlyMap<string, DictHit>): void {
  const incomingEntries = [...incoming.entries()].sort(([a], [b]) => compareCodePoints(a, b));
  for (const [key, hit] of incomingEntries) {
    const existing = target.get(key);
    if (!existing) {
      const entries: DictHit["entries"] = {};
      for (const dictId of Object.keys(hit.entries).sort(compareCodePoints)) {
        entries[dictId] = dedupeSortArticles(hit.entries[dictId]!);
      }
      target.set(key, {
        entries,
        ...(hit.via ? { via: hit.via } : {}),
        ...(hit.parts?.length ? { parts: [...hit.parts] } : {}),
        ...(hit.reading ? { reading: hit.reading } : {}),
        ...(hit.notes && Object.keys(hit.notes).length ? { notes: sortedRecord(hit.notes) } : {}),
      });
      continue;
    }
    const mergedEntries: DictHit["entries"] = {};
    const dictIds = [...new Set([...Object.keys(existing.entries), ...Object.keys(hit.entries)])].sort(compareCodePoints);
    for (const dictId of dictIds) {
      mergedEntries[dictId] = dedupeSortArticles([...(existing.entries[dictId] ?? []), ...(hit.entries[dictId] ?? [])]);
    }
    existing.entries = mergedEntries;

    if (!existing.via && hit.via) existing.via = hit.via;
    if (!existing.parts?.length && hit.parts?.length) existing.parts = [...hit.parts];
    if (!existing.reading && hit.reading) existing.reading = hit.reading;
    if (hit.notes && Object.keys(hit.notes).length) {
      existing.notes = sortedRecord({ ...hit.notes, ...existing.notes });
    }
  }
}

/**
 * Merges paradigm records from another reader of the same language: prefers non-edition sources
 * (e.g. Wiktionary) over attested-only edition tables, deduplicates cell forms in primary-first
 * order across readers, and sums attested form counts sorted by descending frequency.
 */
export function mergeParadigmRecords(target: Map<string, Paradigm[]>, incoming: ReadonlyMap<string, Paradigm[]>): void {
  const incomingEntries = [...incoming.entries()].sort(([a], [b]) => compareCodePoints(a, b));
  for (const [key, list] of incomingEntries) {
    let existing = target.get(key);
    if (!existing) {
      existing = list.map(normalizeParadigm).sort((a, b) => compareCodePoints(a.lemma, b.lemma) || compareCodePoints(a.kind, b.kind));
      target.set(key, existing);
      continue;
    }
    for (const para of list) {
      const match = existing.find((p) => p.lemma === para.lemma && p.kind === para.kind);
      if (!match) {
        existing.push(normalizeParadigm(para));
        continue;
      }
      const promoteIncoming = match.source === "edition" && para.source !== "edition";
      const mergedCells: Record<string, string[]> = {};
      const cellKeys = [...new Set([...Object.keys(match.cells), ...Object.keys(para.cells)])].sort(compareCodePoints);
      for (const cell of cellKeys) {
        const base = promoteIncoming ? para.cells[cell] ?? [] : match.cells[cell] ?? [];
        const extra = promoteIncoming ? match.cells[cell] ?? [] : para.cells[cell] ?? [];
        mergedCells[cell] = [...new Set([...base, ...extra])];
      }
      match.cells = mergedCells;

      if (promoteIncoming) {
        match.source = para.source;
        if (para.label !== undefined) match.label = para.label;
        if (para.note !== undefined) match.note = para.note;
      } else {
        if (!match.label && para.label) match.label = para.label;
        if (!match.note && para.note) match.note = para.note;
      }

      const mergedAttested: Record<string, Record<string, number>> = {};
      const attCellKeys = [...new Set([...Object.keys(match.attested), ...Object.keys(para.attested)])].sort(compareCodePoints);
      for (const cell of attCellKeys) {
        const counts: Record<string, number> = { ...(match.attested[cell] ?? {}) };
        for (const [form, count] of Object.entries(para.attested[cell] ?? {})) {
          counts[form] = (counts[form] ?? 0) + count;
        }
        mergedAttested[cell] = sortedAttestedCounts(counts);
      }
      match.attested = mergedAttested;
    }
    existing.sort((a, b) => compareCodePoints(a.lemma, b.lemma) || compareCodePoints(a.kind, b.kind));
  }
}

/**
 * Splits a reader's paradigm records into:
 * - `langRecords`: corpus-independent canonical inflection tables (`source !== "edition"`, `attested: {}`),
 *   so adding or editing books never mutates shared `lang-<pack>.pack.zst` hashes.
 * - `corpusRecords`: corpus-specific attested counts (`source: "attested"`) and edition-only tables (`source: "edition"`),
 *   shipped with the corpus/collection pack and merged locally on lookup.
 */
export function splitParadigmRecords(
  records: ReadonlyMap<string, Paradigm[]>,
): { langRecords: Map<string, Paradigm[]>; corpusRecords: Map<string, Paradigm[]> } {
  const langRecords = new Map<string, Paradigm[]>();
  const corpusRecords = new Map<string, Paradigm[]>();
  for (const [key, list] of records) {
    const langList: Paradigm[] = [];
    const corpusList: Paradigm[] = [];
    for (const p of list) {
      if (p.source !== "edition") {
        langList.push({
          lemma: p.lemma,
          kind: p.kind,
          ...(p.label !== undefined ? { label: p.label } : {}),
          cells: structuredClone(p.cells),
          attested: {},
          source: p.source,
          ...(p.note !== undefined ? { note: p.note } : {}),
        });
      }
      if (Object.keys(p.attested).length > 0) {
        corpusList.push({
          lemma: p.lemma,
          kind: p.kind,
          ...(p.source === "edition" && p.label !== undefined ? { label: p.label } : {}),
          cells: {},
          attested: structuredClone(p.attested),
          source: p.source === "edition" ? "edition" : "attested",
          ...(p.source === "edition" && p.note !== undefined ? { note: p.note } : {}),
        });
      }
    }
    if (langList.length) langRecords.set(key, langList);
    if (corpusList.length) corpusRecords.set(key, corpusList);
  }
  return { langRecords, corpusRecords };
}

/**
 * Computes corpus-local paradigm attestations and edition-only records for a subset of a reader's works
 * (e.g., one collection of `greek` or `latin`), guided by the reader's prebuilt `readerPara` for exact
 * multi-cell disambiguation and canonical-vs-edition classification.
 */
export function collectCollectionParadigmAttestations(
  site: ReaderSite,
  pack: LanguagePack,
  works: readonly Work[],
  readerPara: ReadonlyMap<string, Paradigm[]>,
): Map<string, Paradigm[]> {
  const out = new Map<string, Paradigm[]>();
  if (!pack.tables || !readerPara.size) return out;
  const sourceSideIds = site.sides.filter((s) => s.role === "source").map((s) => s.id);
  if (!sourceSideIds.length) return out;

  // Map (fold -> lemma -> kind -> attested)
  const rules = pack.tables.attestation;
  const byFold = new Map<string, Map<string, Paradigm["attested"]>>();
  const sharedAttested: Paradigm["attested"] = {};
  const sharedLemmas = new Set<string>();

  const refOf = (lemma: string, kind: string): Paradigm | undefined =>
    readerPara.get(pack.fold(lemma))?.find((p) => p.lemma === lemma && p.kind === kind);

  const disambiguateCells = (cells: string[], form: string, ref: Paradigm | undefined): string[] =>
    !ref || cells.length <= 1 || !Object.keys(ref.cells).length || !rules?.disambiguate
      ? cells
      : rules.disambiguate(cells, form, ref);

  const normalizeForm = (lemma: string, kind: string, surface: string, seg?: string): string | null => {
    if (rules?.normalizeForm) return rules.normalizeForm(lemma, kind, surface, seg);
    const own = seg ?? surface;
    return /^\p{Lu}/u.test(lemma) ? own : own.toLowerCase();
  };

  const attestToken = (surface: string, work: Work, ids: readonly number[]): void => {
    const seen = rules?.dedupePerToken ? new Set<string>() : null;
    for (const localId of ids) {
      const an = work.analyses[localId];
      if (!an || an[2] !== "e") continue;
      const [lemma, morph, , seg] = an;
      if (rules?.skip?.(morph, seg)) continue;
      const kind = pack.tables!.kind(morph, lemma);
      if (!kind) continue;
      let cells = [...new Set(pack.tables!.cells(morph, lemma))];
      if (!cells.length) continue;
      const form = normalizeForm(lemma, kind, surface, seg);
      if (!form) continue;
      if (rules?.mapCells) cells = rules.mapCells(cells, lemma, kind);
      const ref = refOf(lemma, kind);
      cells = disambiguateCells(cells, form, ref);
      if (rules?.sharedKind && kind === rules.sharedKind) {
        sharedLemmas.add(lemma);
        for (const cell of cells) {
          if (seen) {
            const pk = `${kind}\t${cell}`;
            if (seen.has(pk)) continue;
            seen.add(pk);
          }
          const counts = (sharedAttested[cell] ??= {});
          counts[form] = (counts[form] ?? 0) + 1;
        }
        continue;
      }
      const foldKey = pack.fold(lemma);
      let map = byFold.get(foldKey);
      if (!map) {
        map = new Map();
        byFold.set(foldKey, map);
      }
      const entryKey = `${lemma}\0${kind}`;
      let attested = map.get(entryKey);
      if (!attested) {
        attested = {};
        map.set(entryKey, attested);
      }
      for (const cell of cells) {
        if (seen) {
          const sk = `${lemma}\t${kind}\t${cell}`;
          if (seen.has(sk)) continue;
          seen.add(sk);
        }
        const counts = (attested[cell] ??= {});
        counts[form] = (counts[form] ?? 0) + 1;
      }
    }
  };

  const sameIds = (a: readonly number[], b: readonly number[]) =>
    a.length === b.length && a.every((v, i) => v === b[i]);

  for (const work of works) {
    let pendingSurface = "";
    let pendingIds: readonly number[] | null = null;
    let pendingHyphen = false;
    const flushPending = () => {
      if (pendingIds) {
        attestToken(pendingSurface, work, pendingIds);
        pendingIds = null;
        pendingSurface = "";
        pendingHyphen = false;
      }
    };
    for (const row of work.rows) {
      for (const sideId of sourceSideIds) {
        for (const unit of sourceUnits(row, sideId)) {
          for (const line of unit.lines) {
            for (let pIdx = 0; pIdx < line.length; pIdx++) {
              const piece = line[pIdx]!;
              if (typeof piece === "string") {
                if (pendingIds && piece === "-" && pIdx === line.length - 1) pendingHyphen = true;
                else flushPending();
                continue;
              }
              const [part, ids] = piece;
              if (pendingIds && pendingHyphen && sameIds(pendingIds, ids)) {
                pendingSurface += part;
                pendingHyphen = false;
              } else {
                flushPending();
                pendingSurface = part;
                pendingIds = ids;
                pendingHyphen = false;
              }
            }
          }
        }
      }
    }
    flushPending();
  }

  if (rules?.sharedKind) {
    for (const lemma of sharedLemmas) {
      const foldKey = pack.fold(lemma);
      let map = byFold.get(foldKey);
      if (!map) {
        map = new Map();
        byFold.set(foldKey, map);
      }
      map.set(`${lemma}\0${rules.sharedKind}`, structuredClone(sharedAttested));
    }
  }

  for (const [foldKey, map] of byFold) {
    const list: Paradigm[] = [];
    for (const [entryKey, attested] of map) {
      if (!Object.keys(attested).length) continue;
      const [lemma, kind] = entryKey.split("\0") as [string, string];
      const ref = refOf(lemma, kind);
      const isEdition = !ref || ref.source === "edition";
      list.push({
        lemma,
        kind,
        ...(isEdition && ref?.label !== undefined ? { label: ref.label } : {}),
        cells: {},
        attested,
        source: isEdition ? "edition" : "attested",
        ...(isEdition && ref?.note !== undefined ? { note: ref.note } : {}),
      });
    }
    if (list.length) out.set(foldKey, list);
  }
  return out;
}

/**
 * Slices reader-wide `lexicon`, `corpusDict`, and `readerPara` down to one collection's `works`,
 * preserving homograph split definitions and exact per-collection posting counts. Articles of a dictionary written for
 * other collections (Dictionary.collections) stay only where `langDict`, the reader's shared records, lacks the word.
 */
export function sliceCollectionData(
  site: ReaderSite,
  pack: LanguagePack,
  works: readonly Work[],
  lexicon: readonly LemmaStat[],
  corpusDict: ReadonlyMap<string, DictHit>,
  readerPara: ReadonlyMap<string, Paradigm[]>,
  langDict: ReadonlyMap<string, DictHit>,
): {
  lexicon: LemmaStat[];
  corpusDict: Map<string, DictHit>;
  corpusPara: Map<string, Paradigm[]>;
} {
  const workSlugs = new Set(works.map((w) => w.slug));
  const usedLemmas = new Set<string>();
  const usedFolds = new Set<string>();
  for (const w of works) {
    for (const a of w.analyses) {
      usedLemmas.add(a[0]);
      usedFolds.add(pack.fold(a[0]));
    }
  }

  const slicedLex: LemmaStat[] = [];
  for (const stat of lexicon) {
    let count = 0;
    const subWorks: Record<string, number> = {};
    for (const [slug, n] of Object.entries(stat.works)) {
      if (workSlugs.has(slug)) {
        count += n;
        subWorks[slug] = n;
      }
    }
    if (count > 0 || usedLemmas.has(stat.lemma)) {
      slicedLex.push({ ...stat, count, works: subWorks });
    }
  }
  slicedLex.sort(
    (a, b) =>
      b.count - a.count
      || (a.lemma < b.lemma ? -1 : a.lemma > b.lemma ? 1 : 0)
      || ((a.homograph ?? "") < (b.homograph ?? "") ? -1 : (a.homograph ?? "") > (b.homograph ?? "") ? 1 : 0),
  );

  const collections = new Set(site.works.filter((w) => workSlugs.has(w.slug)).map((w) => w.collection));
  const foreign = new Set(pack.dictionaries
    .filter((d) => d.collections && !d.collections.some((id) => collections.has(id)))
    .map((d) => d.id));
  const slicedDict = new Map<string, DictHit>();
  for (const [key, hit] of corpusDict) {
    if (!usedFolds.has(key)) continue;
    if (!foreign.size || !Object.keys(langDict.get(key)?.entries ?? {}).length) {
      slicedDict.set(key, hit);
      continue;
    }
    const entries = Object.fromEntries(Object.entries(hit.entries).filter(([id]) => !foreign.has(id)));
    if (Object.keys(entries).length) slicedDict.set(key, { ...hit, entries });
  }

  const corpusPara = collectCollectionParadigmAttestations(site, pack, works, readerPara);
  return { lexicon: slicedLex, corpusDict: slicedDict, corpusPara };
}

// ---------------------------------------------------------------------------------------------------------------
// Corpus wire pack builder + local SQLite pack builder

export interface CorpusWireBuildInput {
  site: ReaderSite;
  pack: LanguagePack;
  packId?: string;
  /** Optional collection id when building a per-collection pack for a multi-collection reader. */
  collectionId?: string;
  works: readonly Work[];
  /** Lexicon metadata from `generated/<id>/data/lexicon.json` (glosses, homographs, expected counts). */
  lexicon: readonly LemmaStat[];
  /** Corpus-specific dictionary entries (style === "names"), keyed by `pack.fold(lemma)`. */
  corpusDict?: ReadonlyMap<string, DictHit>;
  /** Corpus-specific paradigm attestations & edition-only paradigms, keyed by `pack.fold(lemma)`. */
  corpusPara?: ReadonlyMap<string, Paradigm[]>;
}

export interface CorpusPackInput extends CorpusWireBuildInput {
  /** Output path for the `.db` file (written via temp file and atomically renamed). */
  outPath: string;
  /** Build FTS5 index into the DB (default true). */
  includeFts?: boolean;
  /** Target uncompressed block size for corpus `dict_blocks` (default 65_536). */
  targetBlockBytes?: number;
}

export interface CorpusPackStats {
  works: number;
  rows: number;
  tokens: number;
  morphs: number;
  lemmas: number;
  analyses: number;
  postings: number;
  dictBlocks: number;
  bytes: number;
}

interface LemmaEntry {
  id: number;
  lemma: string;
  homograph: string;
  classes: string[];
  morphId: number;
  gloss: string;
  expectedCount?: number;
  count: number;
}

/** A hash of each row's source text, by work slug and citation. */
export type RowHashes = Map<string, Map<string, number | bigint>>;

/** Adds the rows of a corpus wire pack to `into`, hashing their texts in place. */
export function readRowHashes(wireBytes: Uint8Array, into: RowHashes): void {
  const { sections } = decodeWireContainer(wireBytes);
  const decoder = new TextDecoder();
  const works = JSON.parse(decoder.decode(sections.get("works")!)) as { slug: string }[];
  const { workRowCounts } = JSON.parse(decoder.decode(sections.get("rows_meta")!)) as { workRowCounts: number[] };
  const cites = sections.get("cites")!;
  const texts = sections.get("src_text")!;
  let cite = 0;
  let text = 0;
  for (const [i, { slug }] of works.entries()) {
    const rows = new Map<string, number | bigint>();
    for (let n = workRowCounts[i]!; n > 0; n--) {
      // Each cite and text in these streams ends with a 0xFF byte.
      const citeEnd = cites.indexOf(0xff, cite);
      const textEnd = texts.indexOf(0xff, text);
      rows.set(decoder.decode(cites.subarray(cite, citeEnd)), Bun.hash(texts.subarray(text, textEnd)));
      cite = citeEnd + 1;
      text = textEnd + 1;
    }
    into.set(slug, rows);
  }
}

/** One line per work whose citations or texts differ: how many are gone, added or changed, and the first of each. */
export function rowChanges(before: RowHashes, after: RowHashes): string[] {
  const out: string[] = [];
  for (const slug of new Set([...before.keys(), ...after.keys()])) {
    const old = before.get(slug);
    const now = after.get(slug);
    const gone: string[] = [];
    const changed: string[] = [];
    const added: string[] = [];
    for (const [cite, hash] of old ?? []) {
      const next = now?.get(cite);
      if (next === undefined) gone.push(cite);
      else if (next !== hash) changed.push(cite);
    }
    for (const cite of now?.keys() ?? []) if (!old?.has(cite)) added.push(cite);
    const found = [["gone", gone], ["added", added], ["with changed text", changed]] as const;
    const summary = found.filter(([, list]) => list.length > 0).map(([what, list]) =>
      `${list.length} ${what} (${list.slice(0, 5).join(", ")}${list.length > 5 ? ", …" : ""})`);
    if (summary.length > 0) out.push(`${slug}: ${summary.join("; ")}`);
  }
  return out;
}

/**
 * What a work holds, for citations: its span, the verses that stand in another verse's row (a translation unit keyed by
 * a verse no row is numbered), and its levels, marked when its rows do not begin with the abbreviation's number.
 */
export function citeHoldings(work: Work, info: WorkInfo, sourceSideId: string, translationSideIds: readonly string[]): {
  levels: readonly CiteLevel[];
  span?: CiteSpan;
  joined?: Record<string, string>;
} {
  const byVerse = info.levels.at(-1)!.name === "Verse";
  const rowIds = new Set(byVerse ? work.rows.map((row) => row.id) : []);
  const cites: string[] = [];
  let joined: Record<string, string> | undefined;
  for (const row of work.rows) {
    cites.push(row.id);
    let lastLine = 0;
    for (const unit of sourceUnits(row, sourceSideId)) {
      if (unit.firstLine !== undefined) lastLine = Math.max(lastLine, unit.firstLine + unit.lines.length - 1);
    }
    if (lastLine) cites.push(`${row.id.slice(0, row.id.lastIndexOf(".") + 1)}${lastLine}`);
    if (!byVerse || info.levels.length !== 2) continue;
    for (const side of translationSideIds) {
      for (const unit of textUnits(row, side)) {
        const key = /-(\d+)-(\d+)$/.exec(unit.key);
        const verse = key && `${key[1]}.${key[2]}`;
        if (!verse || rowIds.has(verse)) continue;
        (joined ??= {})[verse] = row.id;
        cites.push(verse);
      }
    }
  }
  const span = citeSpan(cites, info.levels.at(-1)!.name);
  const number = abbrNumber(info.abbr);
  const below = span && number !== undefined && info.levels.length > 1 && !rowsRepeat(number, span);
  return {
    levels: below ? [{ ...info.levels[0]!, belowAbbr: true }, ...info.levels.slice(1)] : info.levels,
    span,
    joined,
  };
}

/** Builds a lossless columnar `CRPK` v3 wire payload for one corpus, verifying posting counts against `lexicon.json`. */
export function buildCorpusWirePack(input: CorpusWireBuildInput): {
  wireBytes: Uint8Array;
  /** The packed works as `catalog.json` lists them. */
  catalogWorks: CatalogWork[];
  stats: Omit<CorpusPackStats, "dictBlocks" | "bytes"> & { wireBytes: number };
} {
  const { site, pack, packId = pack.code, collectionId, works, lexicon, corpusDict, corpusPara } = input;
  const sourceSides = site.sides.filter((s) => s.role === "source");
  if (sourceSides.length !== 1) {
    throw new Error(`${site.id}: pack builder expects exactly 1 source side, got ${sourceSides.length}`);
  }
  const sourceSideId = sourceSides[0]!.id;
  const translationSides = site.sides.filter((s) => s.role === "translation");
  const translationSideIds = translationSides.map((s) => s.id);

  const workInfoBySlug = new Map(site.works.map((w) => [w.slug, w]));
  for (const work of works) {
    if (!workInfoBySlug.has(work.slug)) throw new Error(`${site.id}: work "${work.slug}" is not listed in site.ts`);
  }

  // 1. Intern morph strings across the corpus.
  const morphList: string[] = [];
  const morphIds = new Map<string, number>();
  const getMorphId = (ud: string): number => {
    let id = morphIds.get(ud);
    if (id === undefined) {
      id = morphList.length + 1;
      morphList.push(ud);
      morphIds.set(ud, id);
    }
    return id;
  };

  // 2. Register lexicon lemmas first (already sorted by descending frequency -> top 127 get 1-byte varints).
  const lemmas: LemmaEntry[] = [];
  const lemmasByText = new Map<string, LemmaEntry[]>();
  const registerLemma = (entry: Omit<LemmaEntry, "id">): LemmaEntry => {
    const full: LemmaEntry = { ...entry, id: lemmas.length + 1 };
    lemmas.push(full);
    const list = lemmasByText.get(full.lemma);
    if (list) list.push(full);
    else lemmasByText.set(full.lemma, [full]);
    return full;
  };

  for (const stat of lexicon) {
    registerLemma({
      lemma: stat.lemma,
      homograph: stat.homograph ?? "",
      classes: stat.classes ? [...stat.classes] : [],
      morphId: getMorphId(stat.morph),
      gloss: stat.gloss,
      expectedCount: stat.count,
      count: 0,
    });
  }

  const resolveAnalysisLemma = (lemma: string, morph: string): LemmaEntry => {
    const upos = parseMorph(morph).upos;
    const list = lemmasByText.get(lemma);
    if (list?.length) {
      if (list.length === 1) return list[0]!;
      return list.find((entry) => entry.classes.includes(upos)) ?? list.find((entry) => !entry.homograph) ?? list[0]!;
    }
    return registerLemma({
      lemma,
      homograph: "",
      classes: [],
      morphId: getMorphId(morph),
      gloss: "",
      count: 0,
    });
  };

  const resolveConcordanceLemma = (lemma: string, readings: readonly Analysis[]): LemmaEntry | undefined => {
    const list = lemmasByText.get(lemma);
    if (!list?.length) return undefined;
    if (list.length === 1 && !list[0]!.classes.length) return list[0]!;
    const matched = new Set<LemmaEntry | undefined>();
    for (const reading of readings) {
      const upos = parseMorph(reading[1]).upos;
      matched.add(list.find((entry) => entry.classes.includes(upos)));
    }
    if (matched.size !== 1 || matched.has(undefined)) return undefined;
    return [...matched][0]!;
  };

  // 3. Pass 1: count corpus-wide analysis frequencies so top analyses get 1-byte varint IDs.
  interface UniqueAnalysis {
    lemmaId: number;
    morphId: number;
    src: Analysis[2];
    seg: string | null;
    freq: number;
    id: number;
  }
  const analysisByKey = new Map<string, UniqueAnalysis>();
  const analysisKey = (lemmaId: number, morphId: number, src: string, seg: string | null) =>
    `${lemmaId}\t${morphId}\t${src}\t${seg ?? ""}`;

  const workAnalysisLookup = new Map<string, UniqueAnalysis[]>();
  for (const work of works) {
    const mapped: UniqueAnalysis[] = work.analyses.map((a) => {
      const lemmaEntry = resolveAnalysisLemma(a[0], a[1]);
      const morphId = getMorphId(a[1]);
      const seg = a[3] ?? null;
      const key = analysisKey(lemmaEntry.id, morphId, a[2], seg);
      let rec = analysisByKey.get(key);
      if (!rec) {
        rec = { lemmaId: lemmaEntry.id, morphId, src: a[2], seg, freq: 0, id: 0 };
        analysisByKey.set(key, rec);
      }
      return rec;
    });
    workAnalysisLookup.set(work.slug, mapped);
    for (const row of work.rows) {
      for (const unit of sourceUnits(row, sourceSideId)) {
        for (const line of unit.lines) {
          for (const piece of line) {
            if (typeof piece === "string") continue;
            for (const localId of piece[1]) mapped[localId]!.freq++;
          }
        }
      }
    }
  }

  const sortedAnalyses = [...analysisByKey.values()].sort(
    (a, b) =>
      b.freq - a.freq
      || a.lemmaId - b.lemmaId
      || a.morphId - b.morphId
      || (a.src < b.src ? -1 : a.src > b.src ? 1 : 0)
      || ((a.seg ?? "") < (b.seg ?? "") ? -1 : (a.seg ?? "") > (b.seg ?? "") ? 1 : 0),
  );
  sortedAnalyses.forEach((a, i) => { a.id = i + 1; });

  // 4. Pass 2: encode rows, precompute per-work outlines & activeSideIds, and verify lexicon counts.
  const wireRows: CorpusWireRow[] = [];
  const packedWorks: PackedWorkMeta[] = [];
  const catalogWorks: CatalogWork[] = [];
  const notes: [number, string, string][] = [];
  let totalTokens = 0;
  let totalPostings = 0;

  for (let wIdx = 0; wIdx < works.length; wIdx++) {
    const work = works[wIdx]!;
    const workId = wIdx + 1;
    const mapped = workAnalysisLookup.get(work.slug)!;
    const info = workInfoBySlug.get(work.slug)!;

    for (const [key, html] of Object.entries(work.notes)) notes.push([workId, key, html]);

    let hasSourceText = false;
    const hasTrSide = translationSides.map(() => false);
    const outlineRows: {
      id: string;
      ord: number;
      headText?: string;
      firstBodyLine?: string;
      firstLine?: number;
      lineCount?: number;
    }[] = [];

    for (let ord = 0; ord < work.rows.length; ord++) {
      const row = work.rows[ord]!;
      // Sources divide a verse line's halves with " ... ". The stored text, which search results and saved phrases
      // quote, has a wide space there instead; the page draws it as a gap (app/src/render.ts).
      const srcUnits = sourceUnits(row, sourceSideId).map((unit) => unit.hemistichs ? {
        ...unit,
        lines: unit.lines.map((line) => line.map((p) => typeof p === "string" ? p.replace(/\s*\.\.\.\s*/g, "\u2003") : p)),
      } : unit);
      const encodedSrc = encodeRowSource(srcUnits, (localId) => mapped[localId]!.id);
      const trSides = translationSideIds.map((sideId) => textUnits(row, sideId));
      const encodedTr = encodeRowTranslations(trSides);

      if (encodedSrc.text.length > 0) hasSourceText = true;
      if (encodedTr.trText !== null && encodedTr.trText.length > 0) {
        if (translationSides.length === 1) {
          hasTrSide[0] = true;
        } else if (translationSides.length > 1) {
          const parts = encodedTr.trText.split(SIDE_SEP);
          for (let s = 0; s < translationSides.length; s++) {
            if ((parts[s]?.length ?? 0) > 0) hasTrSide[s] = true;
          }
        }
      }

      // Collect outline input matching app/src/db.worker.ts buildOutline().
      const unitTexts = encodedSrc.text.split(UNIT_SEP);
      const layouts = encodedSrc.layoutJson
        ? (JSON.parse(encodedSrc.layoutJson) as [number, number, string?, number?][])
        : [[0, 1] as [number, number]];
      const headIdx = layouts.findIndex((l) => l[0] === 2);
      const bodyIdx = layouts.findIndex((l) => l[0] !== 2 && l[1] > 0);
      const verseIdx = layouts.findIndex((l) => l[3] != null);
      outlineRows.push({
        id: row.id,
        ord,
        headText: headIdx >= 0 ? (unitTexts[headIdx] ?? "").replace(/\n+/g, " ").trim() : undefined,
        firstBodyLine: verseIdx >= 0
          ? (unitTexts[verseIdx] ?? "").split("\n")[0] ?? ""
          : bodyIdx >= 0
            ? (unitTexts[bodyIdx] ?? "").split("\n")[0] ?? ""
            : undefined,
        firstLine: verseIdx >= 0 ? layouts[verseIdx]![3]! : undefined,
        lineCount: verseIdx >= 0 ? layouts[verseIdx]![1] : undefined,
      });

      let tokIdx = 0;
      for (const unit of srcUnits) {
        for (const line of unit.lines) {
          for (const piece of line) {
            if (typeof piece === "string") continue;
            const as = piece[1].map((id) => work.analyses[id]!);
            const hasEdition = as.some((a) => a[2] === "e");
            const lemmaNames = new Set(as.filter((a) => a[2] === "e").map((a) => a[0]));
            if (!lemmaNames.size) {
              const cands = new Set(as.map((a) => a[0]));
              if (cands.size === 1) lemmaNames.add([...cands][0]!);
            }
            for (const lemmaName of lemmaNames) {
              const readings = as.filter((a) => a[0] === lemmaName && (!hasEdition || a[2] === "e"));
              const entry = resolveConcordanceLemma(lemmaName, readings);
              if (!entry) continue;
              entry.count++;
              totalPostings++;
            }
            tokIdx++;
          }
        }
      }
      if (tokIdx !== encodedSrc.tokens.length) {
        throw new Error(`${site.id}/${work.slug}#${row.id}: token count mismatch (${tokIdx} vs ${encodedSrc.tokens.length})`);
      }
      totalTokens += tokIdx;

      wireRows.push({
        workId,
        cite: row.id,
        continues: row.continues ? 1 : 0,
        srcText: encodedSrc.text,
        trText: encodedTr.trText,
        layoutJson: encodedSrc.layoutJson,
        trLayoutJson: encodedTr.trLayoutJson,
        tokens: encodedSrc.tokens,
      });
    }

    const activeSideIds: string[] = [];
    if (hasSourceText) activeSideIds.push(sourceSideId);
    translationSides.forEach((side, idx) => {
      if (hasTrSide[idx]) activeSideIds.push(side.id);
    });
    const ordOf = work.outline && new Map(work.rows.map((row, ord) => [row.id, ord]));
    const outline = work.outline?.map(({ cite, num, text }) => ({ cite, ord: ordOf!.get(cite)!, num, text }))
      ?? buildWorkOutline(info.levels, outlineRows).map(({ id, ...entry }) => ({ cite: id, ...entry }));

    const { levels, span, joined } = citeHoldings(work, info, sourceSideId, translationSideIds);
    packedWorks.push({
      ...info,
      levels,
      ...(joined ? { joined } : {}),
      ...(work.intro?.length ? { intro: work.intro } : {}),
      outline,
      activeSideIds,
    });
    catalogWorks.push({
      slug: info.slug,
      abbr: info.abbr,
      title: info.title,
      english: info.english,
      levels,
      // A collection's page groups its works before it is downloaded.
      ...(collectionId ? { group: info.group } : {}),
      ...(span ? { span } : {}),
    });
  }

  // Exactness invariant: posting totals must equal lexicon.json counts for every lexicon entry.
  for (const entry of lemmas) {
    if (entry.expectedCount !== undefined && entry.count !== entry.expectedCount) {
      throw new Error(
        `${site.id}: lemma "${entry.lemma}" (${entry.homograph || "default"}) counted ${entry.count} postings, expected ${entry.expectedCount}`,
      );
    }
  }

  const siteMeta: PackedSiteMeta = collectionId
    ? (() => {
        const ownGroups = new Set(packedWorks.map((w) => w.group));
        return {
          id: site.id,
          name: site.name,
          shortName: site.shortName,
          eyebrow: "",
          lede: "",
          credits: "",
          corpus: site.corpus,
          searchHint: "",
          searchPlaceholder: "",
          countNote: "",
          sides: site.sides,
          collections: site.collections.filter((c) => c.id === collectionId),
          groups: site.groups.filter((g) => ownGroups.has(g)),
          sourceNotes: site.sourceNotes,
          ...(site.notes ? { notes: site.notes } : {}),
        };
      })()
    : buildSiteMeta(site);

  const lemmaTuples: CorpusWireLemmaTuple[] = lemmas.map((l) => [
    l.lemma,
    l.homograph,
    l.classes.join(","),
    l.morphId,
    l.gloss,
  ]);
  const wireAnalyses: CorpusWireAnalysis[] = sortedAnalyses.map((a) => ({
    lemmaId: a.lemmaId,
    morphId: a.morphId,
    src: a.src,
    seg: a.seg,
  }));

  const wireBytes = encodeCorpusWirePack({
    meta: {
      readerId: site.id,
      packId,
      ...(collectionId ? { collectionId } : {}),
      langCode: pack.code,
      langName: pack.name,
      ...(pack.dir ? { langDir: pack.dir } : {}),
      site: siteMeta,
    },
    works: packedWorks,
    morphs: morphList,
    lemmas: lemmaTuples,
    analyses: wireAnalyses,
    rows: wireRows,
    notes,
    corpusDict,
    corpusPara,
  });

  return {
    wireBytes,
    catalogWorks,
    stats: {
      works: works.length,
      rows: wireRows.length,
      tokens: totalTokens,
      morphs: morphList.length,
      lemmas: lemmas.length,
      analyses: sortedAnalyses.length,
      postings: totalPostings,
      wireBytes: wireBytes.byteLength,
    },
  };
}

async function buildSqliteAtomic<T>(outPath: string, hydrate: (db: Database) => Promise<T>): Promise<T> {
  await mkdir(dirname(outPath), { recursive: true });
  const tmpPath = `${outPath}.tmp-${process.pid}-${Date.now()}-${crypto.randomUUID()}`;
  await rm(tmpPath, { force: true });

  try {
    const db = new Database(tmpPath, { create: true });
    let stats: T;
    try {
      stats = await hydrate(db);
      db.run("VACUUM");
      db.run("PRAGMA optimize");
    } finally {
      db.close();
    }
    await rename(tmpPath, outPath);
    return stats;
  } catch (error) {
    await Promise.all([
      rm(tmpPath, { force: true }),
      rm(`${tmpPath}-wal`, { force: true }),
      rm(`${tmpPath}-shm`, { force: true }),
      rm(`${tmpPath}-journal`, { force: true }),
    ]);
    throw error;
  }
}

/** Builds a self-contained `corpus-<id>.db` SQLite pack by encoding the corpus wire pack and hydrating it locally. */
export async function buildCorpusPack(input: CorpusPackInput): Promise<CorpusPackStats> {
  const { pack, outPath, includeFts = true, targetBlockBytes = 65_536 } = input;
  const { wireBytes } = buildCorpusWirePack(input);

  const stats = await buildSqliteAtomic(outPath, (db) =>
    hydrateCorpusPack(
      bunSqlTarget(db),
      wireBytes,
      { fold: pack.fold, searchKey: pack.searchKey, searchContext: pack.searchContext },
      deflateFast,
      { includeFts, targetBlockBytes },
    ),
  );
  return { ...stats, bytes: Bun.file(outPath).size };
}

// ---------------------------------------------------------------------------------------------------------------
// Language wire pack builder + local SQLite pack builder

export interface LangWireBuildInput {
  packId: string;
  pack: LanguagePack;
  dictRecords: ReadonlyMap<string, DictHit>;
  paradigms?: ReadonlyMap<string, Paradigm[]>;
}

export interface LangPackInput extends LangWireBuildInput {
  outPath: string;
  targetBlockBytes?: number;
}

export interface LangPackStats {
  dictEntries: number;
  dictBlocks: number;
  paradigmKeys: number;
  paradigmBlocks: number;
  bytes: number;
}

/** Builds a single-stream `CRPK` v2 wire payload for a shared language pack. */
export function buildLangWirePack(input: LangWireBuildInput): {
  wireBytes: Uint8Array;
  stats: { dictEntries: number; paradigmKeys: number; wireBytes: number };
} {
  const { packId, pack, dictRecords, paradigms } = input;
  const wireBytes = encodeLangWirePack({
    meta: {
      packId,
      code: pack.code,
      name: pack.name,
      ...(pack.dir ? { dir: pack.dir } : {}),
      dictEntries: dictRecords.size,
      paradigmKeys: paradigms?.size ?? 0,
      dictionaries: pack.dictionaries.map(({ id, title, fullTitle, style, collapsed, fallbackFor }) => ({
        id,
        title,
        fullTitle,
        style,
        ...(collapsed ? { collapsed } : {}),
        ...(fallbackFor ? { fallbackFor } : {}),
      })),
    },
    dictRecords,
    paradigms,
  });
  return {
    wireBytes,
    stats: {
      dictEntries: dictRecords.size,
      paradigmKeys: paradigms?.size ?? 0,
      wireBytes: wireBytes.byteLength,
    },
  };
}

/** Builds a local `lang-<pack>.db` SQLite pack by encoding Wire v2 and hydrating it locally. */
export async function buildLangPack(input: LangPackInput): Promise<LangPackStats> {
  const { outPath, targetBlockBytes } = input;
  const { wireBytes } = buildLangWirePack(input);

  const stats = await buildSqliteAtomic(outPath, (db) =>
    hydrateLangPack(bunSqlTarget(db), wireBytes, deflateFast, { targetBlockBytes }),
  );
  return { ...stats, bytes: Bun.file(outPath).size };
}

// ---------------------------------------------------------------------------------------------------------------
// Wire compression (.pack.zst / .db.zst) & pack catalog (catalog.json)

const sha256Hex = (data: Uint8Array): string => {
  const hasher = new Bun.CryptoHasher("sha256");
  hasher.update(data);
  return hasher.digest("hex");
};

/**
 * Writes `<stem>.<hash12>.pack.zst` (or `<stem>.pack.zst` when `contentAddressed` is false) at zstd level 19
 * from an uncompressed `CRPK` wire payload and returns exact sizes & digests.
 */
export async function writeWirePackFile(
  wireBytes: Uint8Array,
  dbFileName: string,
  outDir: string,
  options: { level?: number; wireStem?: string; contentAddressed?: boolean } | number = 19,
): Promise<CompressedPackInfo> {
  const opts = typeof options === "number" ? { level: options } : options;
  const level = opts.level ?? 19;
  const stem = opts.wireStem ?? dbFileName.replace(/\.db$/, "");
  const contentAddressed = opts.contentAddressed ?? true;
  await mkdir(outDir, { recursive: true });
  const compressed = new Uint8Array(await Bun.zstdCompress(wireBytes, { level }));
  const zstSha256 = sha256Hex(compressed);
  const zstFile = contentAddressed ? `${stem}.${zstSha256.slice(0, 12)}.pack.zst` : `${stem}.pack.zst`;
  const targetPath = join(outDir, zstFile);
  if (!contentAddressed || !existsSync(targetPath) || Bun.file(targetPath).size !== compressed.byteLength) {
    await writeFileAtomic(targetPath, compressed);
  }
  return {
    file: dbFileName,
    zstFile,
    bytes: wireBytes.byteLength,
    zstBytes: compressed.byteLength,
    sha256: sha256Hex(wireBytes),
    zstSha256,
  };
}

/** Writes `<dbPath>.zst` (level 19) alongside `<dbPath>` and returns exact byte sizes and SHA-256 digests. */
export async function compressPackFile(dbPath: string, level = 19): Promise<CompressedPackInfo> {
  const raw = new Uint8Array(await Bun.file(dbPath).arrayBuffer());
  const compressed = new Uint8Array(await Bun.zstdCompress(raw, { level }));
  const zstPath = `${dbPath}.zst`;
  await writeFileAtomic(zstPath, compressed);
  return {
    file: basename(dbPath),
    zstFile: basename(zstPath),
    bytes: raw.byteLength,
    zstBytes: compressed.byteLength,
    sha256: sha256Hex(raw),
    zstSha256: sha256Hex(compressed),
  };
}

/** Extracts reader-level metadata stored in `corpus-<id>.db` (`meta['site_json']`) or `site-<id>.<hash>.json`. */
export function buildSiteMeta(site: ReaderSite): PackedSiteMeta {
  return {
    id: site.id,
    name: site.name,
    shortName: site.shortName,
    eyebrow: site.eyebrow,
    lede: site.lede,
    credits: site.credits,
    corpus: site.corpus,
    searchHint: site.searchHint,
    searchPlaceholder: site.searchPlaceholder,
    countNote: site.countNote,
    sides: site.sides,
    collections: site.collections,
    groups: site.groups,
    sourceNotes: site.sourceNotes,
    ...(site.notes ? { notes: site.notes } : {}),
  };
}

/** Writes content-addressed `site-<id>.<hash12>.json` so editing reader prose or siblings does not bust collection packs. */
export async function writeSiteMetaFile(
  site: ReaderSite,
  outDir: string,
): Promise<{ siteFile: string; siteSha256: string }> {
  await mkdir(outDir, { recursive: true });
  const bytes = new TextEncoder().encode(JSON.stringify(buildSiteMeta(site)));
  const siteSha256 = sha256Hex(bytes);
  const siteFile = `site-${site.id}.${siteSha256.slice(0, 12)}.json`;
  const targetPath = join(outDir, siteFile);
  if (!existsSync(targetPath) || Bun.file(targetPath).size !== bytes.byteLength) {
    await writeFileAtomic(targetPath, bytes);
  }
  return { siteFile, siteSha256 };
}

/** Writes `catalog.json` into `packsDir`, omitting duplicate top-level `works` on collection-split readers. */
export async function writePackCatalog(packsDir: string, catalog: PackCatalog): Promise<string> {
  const path = join(packsDir, "catalog.json");
  const compact = {
    ...catalog,
    readers: catalog.readers.map((r) => {
      if (!r.collections?.length) return r;
      const { works: _omit, ...rest } = r;
      return rest;
    }),
  };
  await writeFileAtomic(path, JSON.stringify(compact) + "\n");
  return path;
}
