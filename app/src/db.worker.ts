// Dedicated Web Worker hosting SQLite WASM (@sqlite.org/sqlite-wasm).
// Primary storage uses OPFS SAHPool (fast synchronous OPFS with zero COOP/COEP header requirements);
// falls back gracefully to in-memory SQLite when OPFS is unavailable (e.g. private browsing).
import sqlite3InitModule, { type Database, type SAHPoolUtil, type Sqlite3Static } from "@sqlite.org/sqlite-wasm";
import { decompress as zstdDecompress } from "fzstd";
import { fold as foldAng, searchKey as searchKeyAng } from "../../packs/ang/spelling";
import { fold as foldAra, searchKey as searchKeyAra } from "../../packs/ara/spelling";
import { fold as foldChu, searchKey as searchKeyChu } from "../../packs/chu/spelling";
import { fold as foldDeu, searchKey as searchKeyDeu } from "../../packs/deu/spelling";
import { fold as foldFas, searchKey as searchKeyFas } from "../../packs/fas/spelling";
import { fold as foldFra, searchKey as searchKeyFra } from "../../packs/fra/spelling";
import { fold as foldGmh, searchKey as searchKeyGmh } from "../../packs/gmh/spelling";
import { fold as foldGot, searchKey as searchKeyGot } from "../../packs/got/spelling";
import { fold as foldGrc, searchKey as searchKeyGrc } from "../../packs/grc/spelling";
import { fold as foldHbo, searchKey as searchKeyHbo } from "../../packs/hbo/spelling";
import { fold as foldIta, searchKey as searchKeyIta } from "../../packs/ita/spelling";
import { fold as foldLat, searchKey as searchKeyLat } from "../../packs/lat/spelling";
import { fold as foldLzh, searchKey as searchKeyLzh } from "../../packs/lzh/spelling";
import { fold as foldNon, searchKey as searchKeyNon } from "../../packs/non/spelling";
import { fold as foldOsp, searchKey as searchKeyOsp } from "../../packs/osp/spelling";
import { fold as foldRus, searchKey as searchKeyRus } from "../../packs/rus/spelling";
import { fold as foldSan, searchContext as searchContextSan, searchKey as searchKeySan } from "../../packs/san/spelling";
import type { DictHit } from "../../src/lib/dict";
import { buildWorkOutline } from "../../src/lib/outline";
import {
  decodeIdList,
  decodePostings,
  decodeRowSource,
  decodeRowTranslations,
  decodeTokenStream,
  ensureUserDbSchema,
  extractTokenExcerpt,
  findBlockKey,
  SIDE_SEP,
  UNIT_SEP,
  type CatalogCollection,
  type CompressedPackInfo,
  type PackedSiteMeta,
  type PackedWorkMeta,
} from "../../src/lib/pack-codec";
import {
  decodeCompactParadigmList,
  hydrateCorpusPack,
  hydrateLangPack,
  ingestCorpusCollection,
  isWirePack,
  mergeParadigmLists,
  removeCorpusCollection,
  type CompactParadigm,
  type HydrationSpelling,
  type PackSqlQueryTarget,
} from "../../src/lib/pack-wire";
import type { Paradigm } from "../../src/lib/paradigm";
import { MOVED } from "../../src/sites/registry";
import { searchSql } from "./search-sql";
import type {
  AnalysisSummary,
  BookmarkRecord,
  BootInfo,
  ConcordanceHit,
  DecodedRow,
  DueReviewItem,
  InstalledPackRecord,
  InstallProgress,
  LemmaDetailData,
  LexiconPage,
  LexiconRow,
  MorphDrillItem,
  MorphDrillSet,
  OutlineEntry,
  ParadigmDrillItem,
  ProgressRecord,
  ReaderHomeData,
  ReviewQueueResult,
  RpcRequest,
  RpcResponse,
  SavedCardRecord,
  SearchResponse,
  StudyPassageHit,
  VocabStateRecord,
  VocabSummary,
  WordLookupResult,
  WorkCoverageStats,
  WorkMetaData,
  WorkRowsChunk,
  WorkSummary,
  WorkerMethodName,
  WorkerMethods,
} from "./protocol";
import {
  buildParadigmDrill,
  computeWorkCoverage,
  inflectionSignature,
  mergeVocabStatusAfterReview,
  morphDrillTier,
  mulberry32,
  paradigmDrillTier,
  planBulkVocabChanges,
  rankPassagesIPlusOne,
  scheduleReview,
  shuffleInPlace,
  VOCAB_FAMILIAR,
  VOCAB_KNOWN,
  VOCAB_LEARNING,
  VOCAB_NEW,
  type BulkVocabChange,
  type DrillSource,
  type VocabStatus,
} from "./study";

let sqlite3: Sqlite3Static;
let poolUtil: SAHPoolUtil | null = null;
let storageMode: "opfs" | "memory" = "memory";
let storageReason: "locked" | "unsupported" | undefined;
let userDb!: Database;

/** Open pack handles keyed by filename (e.g. "corpus-machiavelli.db", "lang-ita.db"). */
const openPacks = new Map<string, Database>();
/** In-memory pack bytes (used only when OPFS is unavailable). */
const memoryPackBytes = new Map<string, Uint8Array>();
/** Cached OPFS file names (`/${file}`), invalidated whenever a file is imported or unlinked. */
let cachedOpfsFiles: Set<string> | null = null;
/** Cached `meta` key-value map per open pack handle. */
const packMetaCache = new Map<string, Record<string, string>>();
/** Cached compact-paradigm cell key table per open pack (`null` for legacy v1 non-compact packs). */
const paraCellKeysCache = new Map<string, string[] | null>();
/** Cached sorted `first_fold[]` block boundaries per `${file}:${table}` so warm LRU hits execute 0 SQL. */
const blockBoundariesCache = new Map<string, string[]>();

interface CorpusHandleCache {
  meta: Record<string, string>;
  site: PackedSiteMeta;
  worksList: { id: number; slug: string; meta: PackedWorkMeta }[];
  worksById: Map<number, { slug: string; meta: PackedWorkMeta }>;
  worksBySlug: Map<string, { id: number; meta: PackedWorkMeta }>;
  hasSearchKey: boolean;
  lexiconTotals: { total: number; totalOccurrences: number } | null;
}
/** Cached parsed site/works/schema metadata per open corpus DB handle. */
const corpusHandleCache = new Map<string, CorpusHandleCache>();

const SPELLING_BY_LANG: Readonly<Record<string, HydrationSpelling>> = {
  ang: { fold: foldAng, searchKey: searchKeyAng },
  ar: { fold: foldAra, searchKey: searchKeyAra },
  ara: { fold: foldAra, searchKey: searchKeyAra },
  cu: { fold: foldChu, searchKey: searchKeyChu },
  chu: { fold: foldChu, searchKey: searchKeyChu },
  de: { fold: foldDeu, searchKey: searchKeyDeu },
  deu: { fold: foldDeu, searchKey: searchKeyDeu },
  fa: { fold: foldFas, searchKey: searchKeyFas },
  fas: { fold: foldFas, searchKey: searchKeyFas },
  fr: { fold: foldFra, searchKey: searchKeyFra },
  fra: { fold: foldFra, searchKey: searchKeyFra },
  gmh: { fold: foldGmh, searchKey: searchKeyGmh },
  got: { fold: foldGot, searchKey: searchKeyGot },
  grc: { fold: foldGrc, searchKey: searchKeyGrc },
  hbo: { fold: foldHbo, searchKey: searchKeyHbo },
  it: { fold: foldIta, searchKey: searchKeyIta },
  ita: { fold: foldIta, searchKey: searchKeyIta },
  la: { fold: foldLat, searchKey: searchKeyLat },
  lat: { fold: foldLat, searchKey: searchKeyLat },
  "lzh-Hant": { fold: foldLzh, searchKey: searchKeyLzh },
  lzh: { fold: foldLzh, searchKey: searchKeyLzh },
  non: { fold: foldNon, searchKey: searchKeyNon },
  osp: { fold: foldOsp, searchKey: searchKeyOsp },
  ru: { fold: foldRus, searchKey: searchKeyRus },
  rus: { fold: foldRus, searchKey: searchKeyRus },
  "sa-Latn": { fold: foldSan, searchKey: searchKeySan, searchContext: searchContextSan },
  san: { fold: foldSan, searchKey: searchKeySan, searchContext: searchContextSan },
};

const DEFAULT_SPELLING: HydrationSpelling = {
  fold: (text) => text.normalize("NFC").toLowerCase(),
  searchKey: (text) => text.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC").toLowerCase(),
};

function spellingForLang(langCode: string): HydrationSpelling {
  return SPELLING_BY_LANG[langCode] ?? DEFAULT_SPELLING;
}

function foldForLang(langCode: string, text: string): string {
  return spellingForLang(langCode).fold(text);
}

// Small LRU cache for inflated dictionary / paradigm blocks.
const BLOCK_CACHE_LIMIT = 64;
const blockCache = new Map<string, Record<string, unknown>>();
const textDecoder = new TextDecoder();

function emitProgress(progress: InstallProgress): void {
  self.postMessage({ event: "progress", progress } satisfies RpcResponse);
}

async function deflateRaw(raw: Uint8Array): Promise<Uint8Array> {
  const copy = new Uint8Array(raw);
  const stream = new Blob([copy]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  const copy = new Uint8Array(compressed);
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function sha256Hex(data: Uint8Array): Promise<string | null> {
  if (!globalThis.crypto?.subtle) return null;
  const buf = data.buffer instanceof ArrayBuffer && data.byteOffset === 0 && data.byteLength === data.buffer.byteLength
    ? data.buffer
    : new Uint8Array(data).buffer;
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function asBytes(value: unknown): Uint8Array {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  return new Uint8Array(0);
}

function queryRows<T extends Record<string, unknown>>(db: Database, sql: string, bind?: unknown[]): T[] {
  return db.exec({ sql, bind: bind as never, rowMode: "object", returnValue: "resultRows" }) as unknown as T[];
}

function queryOne<T extends Record<string, unknown>>(db: Database, sql: string, bind?: unknown[]): T | undefined {
  return queryRows<T>(db, sql, bind)[0];
}

function execSql(db: Database, sql: string, bind?: unknown[]): void {
  db.exec({ sql, bind: bind as never });
}

function openMemoryDbFromBytes(bytes: Uint8Array, writable = false): Database {
  const db = new sqlite3.oo1.DB(":memory:", "ct");
  const p = sqlite3.wasm.allocFromTypedArray(bytes);
  const modeFlag = writable
    ? sqlite3.capi.SQLITE_DESERIALIZE_RESIZEABLE
    : sqlite3.capi.SQLITE_DESERIALIZE_READONLY;
  const rc = sqlite3.capi.sqlite3_deserialize(
    db.pointer!,
    "main",
    p,
    bytes.byteLength,
    bytes.byteLength,
    sqlite3.capi.SQLITE_DESERIALIZE_FREEONCLOSE | modeFlag,
  );
  db.checkRc(rc);
  return db;
}

function getOpfsFiles(): Set<string> {
  if (!poolUtil) return new Set();
  if (!cachedOpfsFiles) cachedOpfsFiles = new Set(poolUtil.getFileNames());
  return cachedOpfsFiles;
}

function hasPackFile(file: string): boolean {
  if (poolUtil) return getOpfsFiles().has(`/${file}`);
  return openPacks.has(file) || memoryPackBytes.has(file);
}

function invalidatePackCache(file: string): void {
  packMetaCache.delete(file);
  corpusHandleCache.delete(file);
  paraCellKeysCache.delete(file);
  blockBoundariesCache.delete(`${file}:dict_blocks`);
  blockBoundariesCache.delete(`${file}:para_blocks`);
  for (const key of blockCache.keys()) {
    if (key.startsWith(`${file}:`)) blockCache.delete(key);
  }
}

function getPackDb(file: string): Database {
  const cached = openPacks.get(file);
  if (cached) return cached;
  if (!hasPackFile(file)) throw new Error(`Pack "${file}" is not installed`);
  const db = poolUtil
    ? new poolUtil.OpfsSAHPoolDb(`/${file}`)
    : openMemoryDbFromBytes(memoryPackBytes.get(file)!);
  openPacks.set(file, db);
  return db;
}

function closePackDb(file: string): void {
  const db = openPacks.get(file);
  if (db) {
    db.close();
    openPacks.delete(file);
  }
  invalidatePackCache(file);
}

function wasmSqlTarget(db: Database): PackSqlQueryTarget {
  return {
    exec: (sql) => {
      db.exec(sql);
    },
    prepare: (sql) => {
      const stmt = db.prepare(sql);
      return {
        run: (...params) => {
          stmt.bind(params as never).stepReset();
        },
        finalize: () => {
          stmt.finalize();
        },
      };
    },
    queryAll: <T extends Record<string, unknown>>(sql: string, bind?: unknown[]): T[] => queryRows<T>(db, sql, bind),
  };
}

function getPackMeta(file: string, db = getPackDb(file)): Record<string, string> {
  let cached = packMetaCache.get(file);
  if (!cached) {
    cached = readMetaMap(db);
    packMetaCache.set(file, cached);
  }
  return cached;
}

function getCorpusCache(file: string): CorpusHandleCache {
  let cached = corpusHandleCache.get(file);
  if (cached) return cached;
  const db = getPackDb(file);
  const meta = getPackMeta(file, db);
  const site = JSON.parse(meta.site_json!) as PackedSiteMeta;
  const worksList = queryRows<{ id: number; slug: string; meta_json: string }>(
    db,
    "SELECT id, slug, meta_json FROM works ORDER BY id",
  ).map((w) => ({ id: w.id, slug: w.slug, meta: JSON.parse(w.meta_json) as PackedWorkMeta }));
  const worksById = new Map<number, { slug: string; meta: PackedWorkMeta }>();
  const worksBySlug = new Map<string, { id: number; meta: PackedWorkMeta }>();
  for (const w of worksList) {
    worksById.set(w.id, { slug: w.slug, meta: w.meta });
    worksBySlug.set(w.slug, { id: w.id, meta: w.meta });
  }
  const hasSearchKey = queryRows<{ name: string }>(db, "PRAGMA table_info(lemmas)").some((r) => r.name === "search_key");
  cached = { meta, site, worksList, worksById, worksBySlug, hasSearchKey, lexiconTotals: null };
  corpusHandleCache.set(file, cached);
  return cached;
}

function getCorpusLexiconTotals(file: string): { total: number; totalOccurrences: number } {
  const ctx = getCorpusCache(file);
  if (!ctx.lexiconTotals) {
    const row = queryOne<{ total: number; occ: number }>(
      getPackDb(file),
      "SELECT COUNT(*) AS total, COALESCE(SUM(count), 0) AS occ FROM lemmas WHERE count > 0",
    );
    ctx.lexiconTotals = { total: Number(row?.total ?? 0), totalOccurrences: Number(row?.occ ?? 0) };
  }
  return ctx.lexiconTotals;
}

function dbByteSize(db: Database): number {
  const pages = Number(queryOne<{ page_count: number }>(db, "PRAGMA page_count")?.page_count ?? 0);
  const pageSize = Number(queryOne<{ page_size: number }>(db, "PRAGMA page_size")?.page_size ?? 4096);
  return pages * pageSize;
}

async function ensureWritableCorpusDb(file: string): Promise<Database> {
  const existing = openPacks.get(file);
  if (existing) {
    // In memory mode, openMemoryDbFromBytes(readonly) cannot be mutated: reopen resizeable if needed.
    if (!poolUtil && memoryPackBytes.has(file)) {
      const bytes = memoryPackBytes.get(file)!;
      existing.close();
      openPacks.delete(file);
      const rw = openMemoryDbFromBytes(bytes, true);
      memoryPackBytes.delete(file);
      openPacks.set(file, rw);
      return rw;
    }
    return existing;
  }
  if (poolUtil) {
    if (!getOpfsFiles().has(`/${file}`)) {
      const needed = Number(poolUtil.getFileCount()) + 6;
      if (Number(poolUtil.getCapacity()) < needed) {
        await poolUtil.reserveMinimumCapacity(needed);
      }
    }
    const db = new poolUtil.OpfsSAHPoolDb(`/${file}`);
    cachedOpfsFiles = null;
    openPacks.set(file, db);
    return db;
  }
  if (memoryPackBytes.has(file)) {
    const rw = openMemoryDbFromBytes(memoryPackBytes.get(file)!, true);
    memoryPackBytes.delete(file);
    openPacks.set(file, rw);
    return rw;
  }
  const db = new sqlite3.oo1.DB(":memory:", "ct");
  openPacks.set(file, db);
  return db;
}

async function storePackBytes(file: string, bytes: Uint8Array): Promise<number> {
  closePackDb(file);
  if (poolUtil) {
    const needed = Number(poolUtil.getFileCount()) + 6;
    if (Number(poolUtil.getCapacity()) < needed) {
      await poolUtil.reserveMinimumCapacity(needed);
    }
    await poolUtil.importDb(`/${file}`, bytes);
    cachedOpfsFiles = null;
  } else {
    memoryPackBytes.set(file, bytes);
  }
  return bytes.byteLength;
}

/** Hydrates a `CRPK` Wire v2 pack directly into a local OPFS (or in-memory) SQLite DB and returns its byte size. */
async function hydrateWirePackToStorage(
  file: string,
  kind: "corpus" | "lang",
  wireBytes: Uint8Array,
  langCode?: string,
): Promise<number> {
  closePackDb(file);
  let db: Database;
  if (poolUtil) {
    const needed = Number(poolUtil.getFileCount()) + 6;
    if (Number(poolUtil.getCapacity()) < needed) {
      await poolUtil.reserveMinimumCapacity(needed);
    }
    if (getOpfsFiles().has(`/${file}`)) {
      poolUtil.unlink(`/${file}`);
      cachedOpfsFiles = null;
    }
    db = new poolUtil.OpfsSAHPoolDb(`/${file}`);
    cachedOpfsFiles = null;
  } else {
    memoryPackBytes.delete(file);
    db = new sqlite3.oo1.DB(":memory:", "ct");
  }

  try {
    if (kind === "corpus") {
      await hydrateCorpusPack(wasmSqlTarget(db), wireBytes, spellingForLang(langCode ?? ""), deflateRaw, {
        includeFts: true,
      });
    } else {
      await hydrateLangPack(wasmSqlTarget(db), wireBytes, deflateRaw);
    }
    const bytes = dbByteSize(db);
    openPacks.set(file, db);
    return bytes;
  } catch (err) {
    db.close();
    if (poolUtil && getOpfsFiles().has(`/${file}`)) {
      poolUtil.unlink(`/${file}`);
      cachedOpfsFiles = null;
    }
    throw err;
  }
}

function removePackFile(file: string): void {
  closePackDb(file);
  if (poolUtil) {
    if (getOpfsFiles().has(`/${file}`)) {
      poolUtil.unlink(`/${file}`);
      cachedOpfsFiles = null;
    }
  } else {
    memoryPackBytes.delete(file);
  }
}

function listInstalledPacks(): InstalledPackRecord[] {
  const rows = queryRows<{
    file: string;
    kind: "corpus" | "lang";
    pack_id: string;
    sha256: string;
    bytes: number;
    installed_at: number;
  }>(userDb, "SELECT file, kind, pack_id, sha256, bytes, installed_at FROM installed_packs ORDER BY installed_at DESC");
  // Drop stale metadata entries if storage was cleared or running in memory fallback.
  const valid: InstalledPackRecord[] = [];
  for (const row of rows) {
    if (hasPackFile(row.file)) {
      let collections: Record<string, string> | undefined;
      if (row.kind === "corpus") {
        try {
          const rawCols = getPackMeta(row.file).installed_collections;
          if (rawCols) collections = JSON.parse(rawCols) as Record<string, string>;
        } catch {
          // Ignore malformed/legacy metadata.
        }
      }
      valid.push({
        file: row.file,
        kind: row.kind,
        packId: row.pack_id,
        sha256: row.sha256,
        bytes: row.bytes,
        installedAt: row.installed_at,
        ...(collections ? { collections } : {}),
      });
    } else {
      execSql(userDb, "DELETE FROM installed_packs WHERE file = ?", [row.file]);
    }
  }
  return valid;
}

function initUserDbSchema(db: Database): void {
  ensureUserDbSchema(
    {
      exec: (sql, bind) => (bind ? execSql(db, sql, bind) : db.exec(sql)),
      tableColumns: (table) => queryRows<{ name: string }>(db, `PRAGMA table_info(${table})`).map((r) => r.name),
    },
    MOVED,
  );
}

const LOOKUP_LOG_RETENTION = 5000;
function pruneLookupLog(db: Database): void {
  const count = Number(queryOne<{ n: number }>(db, "SELECT COUNT(*) AS n FROM lookup_log")?.n ?? 0);
  if (count <= LOOKUP_LOG_RETENTION) return;
  execSql(
    db,
    "DELETE FROM lookup_log WHERE rowid NOT IN (SELECT rowid FROM lookup_log ORDER BY ts DESC LIMIT ?)",
    [LOOKUP_LOG_RETENTION],
  );
}

function isCardWorkInstalled(corpusId: string, workSlug: string): boolean {
  const corpusFile = `corpus-${corpusId}.db`;
  if (!hasPackFile(corpusFile)) return false;
  try {
    return getCorpusCache(corpusFile).worksBySlug.has(workSlug);
  } catch {
    return false;
  }
}

function getDueReviewCount(): number {
  const now = Date.now();
  const rows = queryRows<{ corpus_id: string; work_slug: string }>(
    userDb,
    "SELECT corpus_id, work_slug FROM cards WHERE due_at IS NULL OR due_at <= ?",
    [now],
  );
  return rows.filter((r) => isCardWorkInstalled(r.corpus_id, r.work_slug)).length;
}

function getRecentProgress(limit = 5): ProgressRecord[] {
  const rows = queryRows<{
    corpus_id: string;
    work_slug: string;
    last_cite: string;
    furthest_ord: number;
    updated_at: number;
  }>(userDb, "SELECT corpus_id, work_slug, last_cite, furthest_ord, updated_at FROM progress ORDER BY updated_at DESC LIMIT ?", [limit]);
  return rows.map((row) => ({
    corpusId: row.corpus_id,
    workSlug: row.work_slug,
    lastCite: row.last_cite,
    furthestOrd: row.furthest_ord,
    updatedAt: row.updated_at,
  }));
}

function readMetaMap(db: Database): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of queryRows<{ k: string; v: string }>(db, "SELECT k, v FROM meta")) {
    out[row.k] = row.v;
  }
  return out;
}

function getParaCellKeys(file: string, db: Database): string[] | null {
  const cached = paraCellKeysCache.get(file);
  if (cached !== undefined) return cached;
  const raw = getPackMeta(file, db).para_cell_keys;
  const keys = raw ? (JSON.parse(raw) as string[]) : null;
  paraCellKeysCache.set(file, keys);
  return keys;
}

function getBlockBoundaries(file: string, db: Database, table: "dict_blocks" | "para_blocks"): string[] {
  const bKey = `${file}:${table}`;
  let cached = blockBoundariesCache.get(bKey);
  if (cached !== undefined) return cached;
  const exists = queryOne<{ name: string }>(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?", [table]);
  if (!exists) {
    cached = [];
  } else {
    cached = queryRows<{ first_fold: string }>(db, `SELECT first_fold FROM ${table} ORDER BY first_fold`).map((r) => r.first_fold);
  }
  blockBoundariesCache.set(bKey, cached);
  return cached;
}

async function lookupBlockRecord<T>(file: string, table: "dict_blocks" | "para_blocks", foldKey: string): Promise<T | null> {
  if (!hasPackFile(file)) return null;
  const db = getPackDb(file);
  const boundaries = getBlockBoundaries(file, db, table);
  if (!boundaries.length) return null;
  const firstFold = findBlockKey(boundaries, foldKey);
  if (firstFold === null) return null;

  const cacheKey = `${file}:${table}:${firstFold}`;
  let block = blockCache.get(cacheKey);
  if (!block) {
    const hit = queryOne<{ body: Uint8Array }>(db, `SELECT body FROM ${table} WHERE first_fold = ?`, [firstFold]);
    if (!hit) return null;
    const raw = await inflateRaw(asBytes(hit.body));
    block = JSON.parse(textDecoder.decode(raw)) as Record<string, unknown>;
    if (blockCache.size >= BLOCK_CACHE_LIMIT) {
      const oldest = blockCache.keys().next().value;
      if (oldest !== undefined) blockCache.delete(oldest);
    }
    blockCache.set(cacheKey, block);
  } else {
    // Refresh LRU recency — zero SQL queries or WASM blob copies on warm hits.
    blockCache.delete(cacheKey);
    blockCache.set(cacheKey, block);
  }
  const value = block[foldKey];
  if (value === undefined) return null;
  if (table === "para_blocks") {
    const cellKeys = getParaCellKeys(file, db);
    if (cellKeys) return decodeCompactParadigmList(value as CompactParadigm[], cellKeys) as unknown as T;
  }
  return value as T;
}

async function lookupMergedParadigms(corpusFile: string, langFile: string, foldKey: string): Promise<Paradigm[]> {
  const [langParas, corpusParas] = await Promise.all([
    lookupBlockRecord<Paradigm[]>(langFile, "para_blocks", foldKey),
    lookupBlockRecord<Paradigm[]>(corpusFile, "para_blocks", foldKey),
  ]);
  return mergeParadigmLists(langParas ?? [], corpusParas ?? []);
}

function mergeTwoHits(langHit: DictHit | null, corpusHit: DictHit | null): DictHit | null {
  if (!langHit) return corpusHit;
  if (!corpusHit) return langHit;
  return {
    entries: { ...langHit.entries, ...corpusHit.entries },
    ...(langHit.via ? { via: langHit.via } : {}),
    ...(langHit.parts?.length ? { parts: langHit.parts } : {}),
    ...(langHit.reading ? { reading: langHit.reading } : {}),
    ...(langHit.notes || corpusHit.notes ? { notes: { ...langHit.notes, ...corpusHit.notes } } : {}),
  };
}

function resolveLangFile(packId: string, langCode: string): string {
  if (packId) {
    const candidate = `lang-${packId}.db`;
    if (hasPackFile(candidate) && getPackMeta(candidate).code === langCode) {
      return candidate;
    }
  }
  const langs = queryRows<{ file: string }>(userDb, "SELECT file FROM installed_packs WHERE kind = 'lang'");
  for (const { file } of langs) {
    if (!hasPackFile(file)) continue;
    if (getPackMeta(file).code === langCode) return file;
  }
  return `lang-${packId || langCode}.db`;
}

async function lookupMergedDict(corpusFile: string, langFile: string, foldKey: string): Promise<DictHit | null> {
  const [langHit, corpusHit] = await Promise.all([
    lookupBlockRecord<DictHit>(langFile, "dict_blocks", foldKey),
    lookupBlockRecord<DictHit>(corpusFile, "dict_blocks", foldKey),
  ]);
  return mergeTwoHits(langHit, corpusHit);
}

function loadUserVocabMap(langCode: string): Map<string, VocabStateRecord> {
  const map = new Map<string, VocabStateRecord>();
  const rows = queryRows<{
    lemma: string;
    homograph: string;
    status: number;
    lookups: number;
    due_at: number | null;
    stability: number | null;
    difficulty: number | null;
    updated_at: number;
  }>(
    userDb,
    "SELECT lemma, homograph, status, lookups, due_at, stability, difficulty, updated_at FROM vocab WHERE lang = ?",
    [langCode],
  );
  for (const r of rows) {
    map.set(`${r.lemma}\0${r.homograph}`, {
      lang: langCode,
      lemma: r.lemma,
      homograph: r.homograph,
      status: r.status as VocabStatus,
      lookups: r.lookups,
      dueAt: r.due_at,
      stability: r.stability,
      difficulty: r.difficulty,
      updatedAt: r.updated_at,
    });
  }
  return map;
}

function firstTranslationText(trText: string | null): string | null {
  if (!trText) return null;
  return trText.split(SIDE_SEP)[0]!.replaceAll(UNIT_SEP, " ").replace(/\n+/g, " ").trim();
}

async function lookupPartDicts(
  corpusDb: Database,
  corpusFile: string,
  langFile: string,
  langCode: string,
  partNames: Iterable<string>,
): Promise<Record<string, DictHit | null>> {
  const unique = [...new Set(partNames)];
  const partDicts: Record<string, DictHit | null> = {};
  if (!unique.length) return partDicts;
  await Promise.all(
    unique.map(async (part) => {
      const foldRow = queryOne<{ fold: string }>(corpusDb, "SELECT fold FROM lemmas WHERE lemma = ? LIMIT 1", [part]);
      partDicts[part] = await lookupMergedDict(corpusFile, langFile, foldRow?.fold ?? foldForLang(langCode, part));
    }),
  );
  return partDicts;
}

function getVocabState(lang: string, lemma: string, homograph: string): VocabStateRecord {
  const v = queryOne<{
    status: number;
    lookups: number;
    due_at: number | null;
    stability: number | null;
    difficulty: number | null;
    updated_at: number;
  }>(
    userDb,
    "SELECT status, lookups, due_at, stability, difficulty, updated_at FROM vocab WHERE lang = ? AND lemma = ? AND homograph = ?",
    [lang, lemma, homograph],
  );
  return v
    ? {
      lang,
      lemma,
      homograph,
      status: v.status as VocabStatus,
      lookups: v.lookups,
      dueAt: v.due_at,
      stability: v.stability,
      difficulty: v.difficulty,
      updatedAt: v.updated_at,
    }
    : defaultVocabState(lang, lemma, homograph);
}

function getLemmaCards(lang: string, lemma: string, homograph: string): SavedCardRecord[] {
  return queryRows<{
    id: number;
    corpus_id: string;
    work_slug: string;
    cite: string;
    tok_idx: number;
    morph_ud: string | null;
    user_note: string | null;
    due_at: number | null;
    stability: number | null;
    difficulty: number | null;
    reviewed_at: number | null;
    created_at: number;
  }>(
    userDb,
    "SELECT id, corpus_id, work_slug, cite, tok_idx, morph_ud, user_note, due_at, stability, difficulty, reviewed_at, created_at "
    + "FROM cards WHERE lang = ? AND lemma = ? AND homograph = ? ORDER BY created_at DESC",
    [lang, lemma, homograph],
  ).map((c): SavedCardRecord => ({
    id: c.id,
    lang,
    lemma,
    homograph,
    corpusId: c.corpus_id,
    workSlug: c.work_slug,
    cite: c.cite,
    tokIdx: c.tok_idx,
    morphUd: c.morph_ud,
    userNote: c.user_note,
    dueAt: c.due_at,
    stability: c.stability,
    difficulty: c.difficulty,
    reviewedAt: c.reviewed_at,
    createdAt: c.created_at,
  }));
}

function defaultVocabState(lang: string, lemma: string, homograph: string): VocabStateRecord {
  return {
    lang,
    lemma,
    homograph,
    status: VOCAB_NEW,
    lookups: 0,
    dueAt: null,
    stability: null,
    difficulty: null,
    updatedAt: null,
  };
}

class PackHttpError extends Error {
  constructor(readonly status: number, readonly url: string) {
    super(`HTTP ${status} fetching ${url}`);
  }
}

function fetchWithProgress(url: string, file: string, expectedTotal: number): Promise<Uint8Array> {
  return fetch(url).then(async (res) => {
    if (!res.ok) throw new PackHttpError(res.status, url);
    const total = Number(res.headers.get("content-length")) || expectedTotal;
    if (!res.body) {
      const buf = new Uint8Array(await res.arrayBuffer());
      emitProgress({ file, phase: "download", loaded: buf.byteLength, total: buf.byteLength });
      return buf;
    }
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      emitProgress({ file, phase: "download", loaded, total });
    }
    const out = new Uint8Array(loaded);
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.byteLength;
    }
    return out;
  });
}

async function downloadPackBytes(
  info: CompressedPackInfo,
  packsBaseUrl: string,
  progressLabel: string,
): Promise<Uint8Array> {
  const base = packsBaseUrl.replace(/\/?$/, "/");
  const zstHash = info.zstSha256?.slice(0, 12) ?? "";
  // Skip redundant `?v=` query parameter when the wire filename is already content-addressed.
  const zstQuery = zstHash && !info.zstFile.includes(zstHash) ? `?v=${zstHash}` : "";
  const rawQuery = info.sha256 ? `?v=${info.sha256.slice(0, 12)}` : "";
  let rawBytes: Uint8Array;
  let zstBytes: Uint8Array | null = null;
  try {
    zstBytes = await fetchWithProgress(`${base}${info.zstFile}${zstQuery}`, progressLabel, info.zstBytes);
  } catch (err) {
    // Only fall back to uncompressed .db when the host specifically lacks .zst (404/405/501);
    // surface network errors and 5xx directly instead of masking them with a second 404.
    if (info.file && err instanceof PackHttpError && (err.status === 404 || err.status === 405 || err.status === 501)) {
      rawBytes = await fetchWithProgress(`${base}${info.file}${rawQuery}`, progressLabel, info.bytes);
    } else {
      throw err;
    }
  }
  if (zstBytes) {
    let verifiedWire = false;
    if (info.zstSha256) {
      emitProgress({ file: progressLabel, phase: "verify", loaded: zstBytes.byteLength, total: zstBytes.byteLength });
      const zstDigest = await sha256Hex(zstBytes);
      if (zstDigest && zstDigest !== info.zstSha256) {
        throw new Error(`Integrity check failed for ${info.zstFile} (expected ${info.zstSha256.slice(0, 12)}, got ${zstDigest.slice(0, 12)})`);
      }
      verifiedWire = Boolean(zstDigest);
    }
    emitProgress({ file: progressLabel, phase: "decompress", loaded: info.zstBytes, total: info.zstBytes });
    rawBytes = zstdDecompress(zstBytes);
    zstBytes = null;
    if (!verifiedWire && info.sha256) {
      emitProgress({ file: progressLabel, phase: "verify", loaded: rawBytes.byteLength, total: rawBytes.byteLength });
      const digest = await sha256Hex(rawBytes);
      if (digest && digest !== info.sha256) {
        throw new Error(`Integrity check failed for ${progressLabel} (expected ${info.sha256.slice(0, 12)}, got ${digest.slice(0, 12)})`);
      }
    }
  } else if (info.sha256) {
    emitProgress({ file: progressLabel, phase: "verify", loaded: rawBytes!.byteLength, total: rawBytes!.byteLength });
    const digest = await sha256Hex(rawBytes!);
    if (!digest) {
      console.warn(`[classics-reader] crypto.subtle unavailable; skipping SHA-256 verification for ${progressLabel}`);
    } else if (digest !== info.sha256) {
      throw new Error(`Integrity check failed for ${progressLabel} (expected ${info.sha256.slice(0, 12)}, got ${digest.slice(0, 12)})`);
    }
  }
  return rawBytes!;
}

async function downloadAndInstallOne(
  kind: "corpus" | "lang",
  packId: string,
  info: CompressedPackInfo,
  packsBaseUrl: string,
  langCode?: string,
): Promise<void> {
  const existing = queryOne<{ sha256: string }>(userDb, "SELECT sha256 FROM installed_packs WHERE file = ?", [info.file]);
  if (existing?.sha256 === info.sha256 && hasPackFile(info.file)) {
    emitProgress({ file: info.file, phase: "done", loaded: info.bytes, total: info.bytes });
    return;
  }

  const rawBytes = await downloadPackBytes(info, packsBaseUrl, info.file);
  emitProgress({ file: info.file, phase: "import", loaded: rawBytes.byteLength, total: rawBytes.byteLength });
  const installedBytes = await runExclusive(async () => {
    const dbBytes = isWirePack(rawBytes)
      ? await hydrateWirePackToStorage(info.file, kind, rawBytes, langCode)
      : await storePackBytes(info.file, rawBytes);
    execSql(
      userDb,
      "INSERT INTO installed_packs (file, kind, pack_id, sha256, bytes, installed_at) VALUES (?, ?, ?, ?, ?, ?) "
      + "ON CONFLICT(file) DO UPDATE SET sha256 = excluded.sha256, bytes = excluded.bytes, installed_at = excluded.installed_at",
      [info.file, kind, packId, info.sha256, dbBytes, Date.now()],
    );
    return dbBytes;
  });
  emitProgress({ file: info.file, phase: "done", loaded: installedBytes, total: installedBytes });
}

async function downloadAndIngestCollection(
  readerId: string,
  collection: CatalogCollection,
  packsBaseUrl: string,
  langCode: string,
): Promise<void> {
  const corpusFile = `corpus-${readerId}.db`;
  const progressLabel = collection.title || `${readerId}/${collection.id}`;
  if (hasPackFile(corpusFile)) {
    try {
      const rawCols = getPackMeta(corpusFile).installed_collections;
      const installedCols = rawCols ? (JSON.parse(rawCols) as Record<string, string>) : null;
      if (installedCols && installedCols[collection.id] === collection.sha256) {
        emitProgress({ file: progressLabel, phase: "done", loaded: collection.bytes, total: collection.bytes });
        return;
      }
    } catch {
      // Proceed with ingest if metadata cannot be read.
    }
  }

  const rawBytes = await downloadPackBytes(collection, packsBaseUrl, progressLabel);
  emitProgress({ file: progressLabel, phase: "import", loaded: rawBytes.byteLength, total: rawBytes.byteLength });
  const installedBytes = await runExclusive(async () => {
    const db = await ensureWritableCorpusDb(corpusFile);
    invalidatePackCache(corpusFile);
    try {
      const { installedCollections } = await ingestCorpusCollection(
        wasmSqlTarget(db),
        rawBytes,
        collection.sha256,
        spellingForLang(langCode),
        deflateRaw,
        inflateRaw,
        { includeFts: true },
      );
      invalidatePackCache(corpusFile);
      const dbBytes = dbByteSize(db);
      const aggSha = Object.entries(installedCollections).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => `${k}:${v}`).join(",");
      execSql(
        userDb,
        "INSERT INTO installed_packs (file, kind, pack_id, sha256, bytes, installed_at) VALUES (?, 'corpus', ?, ?, ?, ?) "
        + "ON CONFLICT(file) DO UPDATE SET sha256 = excluded.sha256, bytes = excluded.bytes, installed_at = excluded.installed_at",
        [corpusFile, readerId, aggSha, dbBytes, Date.now()],
      );
      return dbBytes;
    } catch (err) {
      // If initial creation failed before tables existed, remove the empty OPFS file cleanly.
      const hasMeta = queryOne<{ name: string }>(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'meta'");
      if (!hasMeta) removePackFile(corpusFile);
      throw err;
    }
  });
  emitProgress({ file: progressLabel, phase: "done", loaded: installedBytes, total: installedBytes });
}

function cleanupMovedStandalonePacks(readerId: string): void {
  for (const [oldId, target] of Object.entries(MOVED)) {
    if (target.reader !== readerId) continue;
    const oldFile = `corpus-${oldId}.db`;
    if (hasPackFile(oldFile)) {
      removePackFile(oldFile);
      execSql(userDb, "DELETE FROM installed_packs WHERE file = ?", [oldFile]);
    }
  }
}

function cleanupUnusedLangPack(packId: string): void {
  const langFile = `lang-${packId}.db`;
  if (!hasPackFile(langFile)) return;
  const langCode = getPackMeta(langFile).code;
  const remaining = listInstalledPacks();
  const langStillUsed = remaining.some((p) => {
    if (p.kind !== "corpus") return false;
    try {
      return getPackMeta(p.file).lang_code === langCode;
    } catch {
      return false;
    }
  });
  if (!langStillUsed) {
    removePackFile(langFile);
    execSql(userDb, "DELETE FROM installed_packs WHERE file = ?", [langFile]);
  }
}

function buildOutline(
  work: PackedWorkMeta,
  rows: readonly { ord: number; cite: string; src_text: string; layout_json: string | null }[],
): OutlineEntry[] {
  return buildWorkOutline(
    work.levels,
    rows.map((r) => {
      const unitTexts = r.src_text.split(UNIT_SEP);
      const layouts = r.layout_json ? (JSON.parse(r.layout_json) as [number, number, string?, number?][]) : [[0, 1]];
      const headIdx = layouts.findIndex((l) => l[0] === 2);
      const bodyIdx = layouts.findIndex((l) => l[0] !== 2 && l[1] > 0);
      const verseIdx = layouts.findIndex((l) => l[3] != null);
      return {
        id: r.cite,
        ord: r.ord,
        headText: headIdx >= 0 ? (unitTexts[headIdx] ?? "").replace(/\n+/g, " ").trim() : undefined,
        firstBodyLine: verseIdx >= 0
          ? (unitTexts[verseIdx] ?? "").split("\n")[0] ?? ""
          : bodyIdx >= 0
            ? (unitTexts[bodyIdx] ?? "").split("\n")[0] ?? ""
            : undefined,
        firstLine: verseIdx >= 0 ? layouts[verseIdx]![3]! : undefined,
        lineCount: verseIdx >= 0 ? layouts[verseIdx]![1] : undefined,
      };
    }),
  ).map((e) => ({ cite: e.id, ord: e.ord, num: e.num, text: e.text }));
}

// ---------------------------------------------------------------------------------------------------------------
// RPC handlers

const handlers: { [K in WorkerMethodName]: (args: Parameters<WorkerMethods[K]>[0]) => Promise<ReturnType<WorkerMethods[K]>> | ReturnType<WorkerMethods[K]> } = {
  async boot(): Promise<BootInfo> {
    if (!sqlite3) {
      sqlite3 = await sqlite3InitModule();
      try {
        poolUtil = await sqlite3.installOpfsSAHPoolVfs({
          name: "opfs-sahpool",
          directory: "/classics-reader-v1",
          initialCapacity: 12,
        });
        cachedOpfsFiles = null;
        userDb = new poolUtil.OpfsSAHPoolDb("/user.db");
        storageMode = "opfs";
        storageReason = undefined;
      } catch (err) {
        const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
        storageReason = /NoModificationAllowedError|AccessHandle|lock|already open|in use/i.test(msg)
          ? "locked"
          : "unsupported";
        console.warn("[classics-reader] OPFS unavailable, using in-memory storage:", err);
        poolUtil = null;
        cachedOpfsFiles = null;
        userDb = new sqlite3.oo1.DB(":memory:", "ct");
        storageMode = "memory";
      }
      initUserDbSchema(userDb);
      pruneLookupLog(userDb);
    }
    const recentProgress = getRecentProgress();
    return {
      storageMode,
      ...(storageReason ? { storageReason } : {}),
      sqliteVersion: sqlite3.version.libVersion,
      installed: listInstalledPacks(),
      dueReviewCount: getDueReviewCount(),
      latestProgress: recentProgress[0] ?? null,
      recentProgress,
    };
  },

  async installReader({ reader, language, packsBaseUrl, onlyInstalled }): Promise<InstalledPackRecord[]> {
    await downloadAndInstallOne("lang", language.id, language, packsBaseUrl, language.code);
    if (reader.collections?.length) {
      let installedCols: Record<string, string> | null = null;
      const corpusFile = `corpus-${reader.id}.db`;
      if (onlyInstalled && hasPackFile(corpusFile)) {
        try {
          const rawCols = getPackMeta(corpusFile).installed_collections;
          installedCols = rawCols ? (JSON.parse(rawCols) as Record<string, string>) : null;
        } catch {
          installedCols = null;
        }
      }
      for (const col of reader.collections) {
        if (onlyInstalled && installedCols && !Object.hasOwn(installedCols, col.id)) continue;
        await downloadAndIngestCollection(reader.id, col, packsBaseUrl, language.code);
      }
    } else {
      await downloadAndInstallOne("corpus", reader.id, reader, packsBaseUrl, language.code);
    }
    return runExclusive(() => {
      cleanupMovedStandalonePacks(reader.id);
      return listInstalledPacks();
    });
  },

  async installCollection({ readerId, collection, language, packsBaseUrl }): Promise<InstalledPackRecord[]> {
    await downloadAndInstallOne("lang", language.id, language, packsBaseUrl, language.code);
    await downloadAndIngestCollection(readerId, collection, packsBaseUrl, language.code);
    return runExclusive(() => {
      cleanupMovedStandalonePacks(readerId);
      return listInstalledPacks();
    });
  },

  removeReader({ readerId, packId }): InstalledPackRecord[] {
    const corpusFile = `corpus-${readerId}.db`;
    removePackFile(corpusFile);
    execSql(userDb, "DELETE FROM installed_packs WHERE file = ?", [corpusFile]);
    cleanupUnusedLangPack(packId);
    return listInstalledPacks();
  },

  async removeCollection({ readerId, collectionId, packId }): Promise<InstalledPackRecord[]> {
    const corpusFile = `corpus-${readerId}.db`;
    if (!hasPackFile(corpusFile)) return listInstalledPacks();
    const db = await ensureWritableCorpusDb(corpusFile);
    const langCode = getPackMeta(corpusFile, db).lang_code ?? "";
    const { remainingWorks, installedCollections } = await removeCorpusCollection(
      wasmSqlTarget(db),
      collectionId,
      spellingForLang(langCode),
      deflateRaw,
      inflateRaw,
    );
    invalidatePackCache(corpusFile);
    if (remainingWorks === 0) {
      removePackFile(corpusFile);
      execSql(userDb, "DELETE FROM installed_packs WHERE file = ?", [corpusFile]);
      cleanupUnusedLangPack(packId);
    } else {
      const dbBytes = dbByteSize(db);
      const aggSha = Object.entries(installedCollections).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => `${k}:${v}`).join(",");
      execSql(
        userDb,
        "UPDATE installed_packs SET sha256 = ?, bytes = ?, installed_at = ? WHERE file = ?",
        [aggSha, dbBytes, Date.now(), corpusFile],
      );
    }
    return listInstalledPacks();
  },

  getReaderHome({ readerId, packId }): ReaderHomeData {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const ctx = getCorpusCache(corpusFile);
    const { meta, site, worksList } = ctx;
    const langCode = meta.lang_code!;
    const rowCounts = new Map(
      queryRows<{ work_id: number; n: number }>(corpusDb, "SELECT work_id, COUNT(*) AS n FROM rows GROUP BY work_id")
        .map((r) => [r.work_id, Number(r.n)]),
    );
    const progressRows = queryRows<{
      work_slug: string;
      last_cite: string;
      furthest_ord: number;
      updated_at: number;
    }>(userDb, "SELECT work_slug, last_cite, furthest_ord, updated_at FROM progress WHERE corpus_id = ?", [readerId]);
    const progressBySlug = new Map(progressRows.map((p) => [p.work_slug, p]));

    const works: WorkSummary[] = worksList.map((w) => {
      const p = progressBySlug.get(w.slug);
      return {
        id: w.id,
        slug: w.slug,
        meta: w.meta,
        rowCount: rowCounts.get(w.id) ?? 0,
        progress: p
          ? { corpusId: readerId, workSlug: w.slug, lastCite: p.last_cite, furthestOrd: p.furthest_ord, updatedAt: p.updated_at }
          : null,
      };
    });

    const userVocab = loadUserVocabMap(langCode);
    const vocab: VocabSummary = {
      totalLemmas: getCorpusLexiconTotals(corpusFile).total,
      known: 0,
      familiar: 0,
      learning: 0,
    };
    if (userVocab.size > 0) {
      const corpusLemmas = queryRows<{ lemma: string; homograph: string }>(corpusDb, "SELECT lemma, homograph FROM lemmas WHERE count > 0");
      for (const l of corpusLemmas) {
        const st = userVocab.get(`${l.lemma}\0${l.homograph}`)?.status ?? VOCAB_NEW;
        if (st === VOCAB_KNOWN) vocab.known++;
        else if (st === VOCAB_FAMILIAR) vocab.familiar++;
        else if (st === VOCAB_LEARNING) vocab.learning++;
      }
    }

    const bookmarks = queryRows<{ work_slug: string; cite: string; label: string | null; created_at: number }>(
      userDb,
      "SELECT work_slug, cite, label, created_at FROM bookmarks WHERE corpus_id = ? ORDER BY created_at DESC",
      [readerId],
    ).map((b): BookmarkRecord => ({
      corpusId: readerId,
      workSlug: b.work_slug,
      cite: b.cite,
      label: b.label,
      createdAt: b.created_at,
    }));

    return {
      readerId,
      packId,
      langCode,
      langName: meta.lang_name!,
      ...(meta.lang_dir === "rtl" ? { langDir: "rtl" as const } : {}),
      ftsIncluded: meta.fts_included === "1",
      site,
      works,
      vocab,
      bookmarks,
    };
  },

  getWorkMeta({ readerId, packId, slug }): WorkMetaData {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, site, worksList, worksBySlug } = getCorpusCache(corpusFile);
    const langCode = meta.lang_code!;

    const target = worksBySlug.get(slug);
    if (!target) throw new Error(`Work "${slug}" not found in reader "${readerId}"`);
    const work = target.meta;

    let rowCount: number;
    let activeSideIds: string[];
    let outline: OutlineEntry[];
    if (work.outline && work.activeSideIds) {
      rowCount = Number(queryOne<{ n: number }>(corpusDb, "SELECT COUNT(*) AS n FROM rows WHERE work_id = ?", [target.id])?.n ?? 0);
      activeSideIds = [...work.activeSideIds];
      outline = [...work.outline];
    } else {
      const rowMeta = queryRows<{ ord: number; cite: string; src_text: string; tr_text: string | null; layout_json: string | null }>(
        corpusDb,
        "SELECT ord, cite, src_text, tr_text, layout_json FROM rows WHERE work_id = ? ORDER BY ord",
        [target.id],
      );
      rowCount = rowMeta.length;

      const sourceSide = site.sides.find((s) => s.role === "source")!;
      const translationSides = site.sides.filter((s) => s.role === "translation");
      activeSideIds = [];
      if (rowMeta.some((r) => r.src_text.length > 0)) activeSideIds.push(sourceSide.id);
      if (translationSides.length === 1) {
        if (rowMeta.some((r) => r.tr_text !== null && r.tr_text.length > 0)) activeSideIds.push(translationSides[0]!.id);
      } else if (translationSides.length > 1) {
        translationSides.forEach((side, idx) => {
          if (rowMeta.some((r) => r.tr_text !== null && (r.tr_text.split(SIDE_SEP)[idx]?.length ?? 0) > 0)) {
            activeSideIds.push(side.id);
          }
        });
      }

      outline = buildOutline(work, rowMeta);
    }
    const p = queryOne<{ last_cite: string; furthest_ord: number; updated_at: number }>(
      userDb,
      "SELECT last_cite, furthest_ord, updated_at FROM progress WHERE corpus_id = ? AND work_slug = ?",
      [readerId, slug],
    );
    const bookmarkedCites = queryRows<{ cite: string }>(
      userDb,
      "SELECT cite FROM bookmarks WHERE corpus_id = ? AND work_slug = ?",
      [readerId, slug],
    ).map((b) => b.cite);

    const userVocab = loadUserVocabMap(langCode);
    const vocabStatuses: Record<number, VocabStatus> = {};
    if (userVocab.size > 0) {
      for (const l of queryRows<{ id: number; lemma: string; homograph: string }>(corpusDb, "SELECT id, lemma, homograph FROM lemmas")) {
        const st = userVocab.get(`${l.lemma}\0${l.homograph}`)?.status;
        if (st) vocabStatuses[l.id] = st;
      }
    }

    return {
      readerId,
      packId,
      langCode,
      langName: meta.lang_name!,
      ...(meta.lang_dir === "rtl" ? { langDir: "rtl" as const } : {}),
      site,
      workId: target.id,
      work,
      works: worksList.map((w) => ({
        id: w.id,
        slug: w.slug,
        abbr: w.meta.abbr,
        title: w.meta.title,
        english: w.meta.english,
        collection: w.meta.collection,
        levels: w.meta.levels,
      })),
      rowCount,
      activeSideIds,
      outline,
      progress: p
        ? { corpusId: readerId, workSlug: slug, lastCite: p.last_cite, furthestOrd: p.furthest_ord, updatedAt: p.updated_at }
        : null,
      bookmarkedCites,
      vocabStatuses,
    };
  },

  getWorkRows({ readerId, slug, startOrd, limit }): WorkRowsChunk {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { site, worksBySlug } = getCorpusCache(corpusFile);
    const translationSideCount = site.sides.filter((s) => s.role === "translation").length;
    const workRow = worksBySlug.get(slug);
    if (!workRow) throw new Error(`Work "${slug}" not found`);

    const dbRows = queryRows<{
      id: number;
      ord: number;
      cite: string;
      continues: number;
      src_text: string;
      tr_text: string | null;
      layout_json: string | null;
      tr_layout_json: string | null;
      tok_blob: Uint8Array;
    }>(
      corpusDb,
      "SELECT id, ord, cite, continues, src_text, tr_text, layout_json, tr_layout_json, tok_blob "
      + "FROM rows WHERE work_id = ? AND ord >= ? ORDER BY ord LIMIT ?",
      [workRow.id, startOrd, limit],
    );

    const analysisIds = new Set<number>();
    const rows: DecodedRow[] = dbRows.map((r) => {
      const tokBlob = asBytes(r.tok_blob);
      const sourceUnits = decodeRowSource(r.src_text, tokBlob, r.layout_json);
      for (const unit of sourceUnits) {
        for (const line of unit.lines) {
          for (const piece of line) {
            if (typeof piece !== "string") {
              for (const aid of piece[1]) analysisIds.add(aid);
            }
          }
        }
      }
      const translationSides = decodeRowTranslations(r.tr_text, r.tr_layout_json, translationSideCount);
      return {
        id: r.id,
        ord: r.ord,
        cite: r.cite,
        continues: r.continues === 1,
        sourceUnits,
        translationSides,
      };
    });

    const analyses: Record<number, AnalysisSummary> = {};
    const idList = [...analysisIds];
    // Batch IN clauses in slices of 400 to stay comfortably below SQLite's bind-parameter limit.
    for (let i = 0; i < idList.length; i += 400) {
      const slice = idList.slice(i, i + 400);
      const placeholders = slice.map(() => "?").join(",");
      const found = queryRows<{
        id: number;
        lemma_id: number;
        lemma: string;
        homograph: string;
        morph: string;
        src: "e" | "a" | "w" | "n";
        seg: string | null;
        count: number;
      }>(
        corpusDb,
        `SELECT a.id, a.lemma_id, l.lemma, l.homograph, m.ud AS morph, a.src, a.seg, l.count
         FROM analyses a
         JOIN lemmas l ON l.id = a.lemma_id
         JOIN morphs m ON m.id = a.morph_id
         WHERE a.id IN (${placeholders})`,
        slice,
      );
      for (const a of found) {
        analyses[a.id] = {
          id: a.id,
          lemmaId: a.lemma_id,
          lemma: a.lemma,
          homograph: a.homograph,
          morph: a.morph,
          src: a.src,
          seg: a.seg,
          count: a.count,
        };
      }
    }

    return { rows, analyses };
  },

  findRowOrd({ readerId, slug, cite }): { ord: number; cite: string; line?: number } | null {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const workRow = getCorpusCache(corpusFile).worksBySlug.get(slug);
    if (!workRow) return null;

    // 1. Exact row citation.
    const exact = queryOne<{ ord: number; cite: string }>(
      corpusDb,
      "SELECT ord, cite FROM rows WHERE work_id = ? AND cite = ?",
      [workRow.id, cite],
    );
    if (exact) return exact;

    // 2. Prefix match for outer divisions (e.g. "3" -> "3.1", "1.11" -> "1.11.1"); escape LIKE wildcards.
    const escapedCite = cite.replace(/[\\_%]/g, "\\$&");
    const prefix = queryOne<{ ord: number; cite: string }>(
      corpusDb,
      "SELECT ord, cite FROM rows WHERE work_id = ? AND cite LIKE ? ESCAPE '\\' ORDER BY ord LIMIT 1",
      [workRow.id, `${escapedCite}.%`],
    );
    if (prefix) return prefix;

    // 3 & 4. Single scan over non-default layout rows for numbered stichic lines (1.23) or stanza/chapter labels.
    const parts = cite.split(".");
    const lineNum = Number(parts.pop());
    const validLine = Number.isInteger(lineNum) && lineNum > 0;
    const bookPrefix = parts.length ? `${parts.join(".")}.` : "";
    const candidates = queryRows<{ ord: number; cite: string; layout_json: string }>(
      corpusDb,
      "SELECT ord, cite, layout_json FROM rows WHERE work_id = ? AND layout_json IS NOT NULL ORDER BY ord",
      [workRow.id],
    );
    let labelHit: { ord: number; cite: string } | null = null;
    for (const row of candidates) {
      const layouts = JSON.parse(row.layout_json) as [number, number, string?, number?][];
      if (validLine && (!bookPrefix || row.cite.startsWith(bookPrefix))) {
        for (const [, lineCount, , firstLine] of layouts) {
          if (firstLine != null && lineNum >= firstLine && lineNum < firstLine + lineCount) {
            return { ord: row.ord, cite: row.cite, line: lineNum };
          }
        }
      }
      if (!labelHit && layouts.some((u) => u[2] === cite)) {
        labelHit = { ord: row.ord, cite: row.cite };
      }
    }
    return labelHit;
  },

  async lookupWord({ readerId, packId, workSlug, cite, tokIdx, analysisIds, recordLookup }): Promise<WordLookupResult> {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const meta = getPackMeta(corpusFile, corpusDb);
    const langCode = meta.lang_code!;
    const langFile = resolveLangFile(packId, langCode);

    if (!analysisIds.length) {
      return { analyses: [], dicts: {}, partDicts: {}, paradigms: {}, vocab: {}, cards: [] };
    }

    const placeholders = analysisIds.map(() => "?").join(",");
    const found = queryRows<{
      id: number;
      lemma_id: number;
      lemma: string;
      fold: string;
      homograph: string;
      morph: string;
      src: "e" | "a" | "w" | "n";
      seg: string | null;
      count: number;
    }>(
      corpusDb,
      `SELECT a.id, a.lemma_id, l.lemma, l.fold, l.homograph, m.ud AS morph, a.src, a.seg, l.count
       FROM analyses a
       JOIN lemmas l ON l.id = a.lemma_id
       JOIN morphs m ON m.id = a.morph_id
       WHERE a.id IN (${placeholders})`,
      analysisIds,
    );
    const byId = new Map(found.map((r) => [r.id, r]));
    const ordered = analysisIds.map((id) => byId.get(id)).filter((x): x is NonNullable<typeof x> => Boolean(x));

    const lemmaFold = new Map<string, string>();
    const lemmaKeys = new Map<string, { lemma: string; homograph: string }>();
    for (const a of ordered) {
      lemmaFold.set(a.lemma, a.fold);
      lemmaKeys.set(`${a.lemma}\0${a.homograph}`, { lemma: a.lemma, homograph: a.homograph });
    }

    const dicts: Record<string, DictHit | null> = {};
    const paradigms: Record<string, Paradigm[]> = {};
    await Promise.all(
      [...lemmaFold.entries()].map(async ([lemma, fold]) => {
        const [hit, paras] = await Promise.all([
          lookupMergedDict(corpusFile, langFile, fold),
          lookupMergedParadigms(corpusFile, langFile, fold),
        ]);
        dicts[lemma] = hit;
        paradigms[lemma] = paras;
      }),
    );

    // Fetch compound-part dictionaries if any hit references compound parts.
    const partDicts = await lookupPartDicts(
      corpusDb,
      corpusFile,
      langFile,
      langCode,
      Object.values(dicts).flatMap((hit) => hit?.parts ?? []),
    );

    // Optionally record lookup in user.db and return current vocab + saved cards for these lemmas.
    const now = Date.now();
    const vocab: Record<string, VocabStateRecord> = {};
    const cards: SavedCardRecord[] = [];
    for (const [key, { lemma, homograph }] of lemmaKeys) {
      if (recordLookup) {
        execSql(
          userDb,
          "INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at) VALUES (?, ?, ?, 1, 1, ?) "
          + "ON CONFLICT(lang, lemma, homograph) DO UPDATE SET lookups = lookups + 1, "
          + "status = CASE WHEN status = 0 THEN 1 ELSE status END, updated_at = excluded.updated_at",
          [langCode, lemma, homograph, now],
        );
        execSql(
          userDb,
          "INSERT INTO lookup_log (ts, lang, lemma, corpus_id, work_slug, cite, tok_idx) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [now, langCode, lemma, readerId, workSlug, cite, tokIdx],
        );
      }
      vocab[key] = getVocabState(langCode, lemma, homograph);
      cards.push(...getLemmaCards(langCode, lemma, homograph));
    }

    return {
      analyses: ordered.map((a) => ({
        id: a.id,
        lemmaId: a.lemma_id,
        lemma: a.lemma,
        homograph: a.homograph,
        morph: a.morph,
        src: a.src,
        seg: a.seg,
        count: a.count,
      })),
      dicts,
      partDicts,
      paradigms,
      vocab,
      cards,
    };
  },

  getNote({ readerId, workSlug, key }): string {
    const corpusDb = getPackDb(`corpus-${readerId}.db`);
    const row = queryOne<{ html: string }>(
      corpusDb,
      "SELECT n.html FROM notes n JOIN works w ON w.id = n.work_id WHERE w.slug = ? AND n.key = ?",
      [workSlug, key],
    );
    return row?.html ?? "";
  },

  getLexicon({ readerId, query, queryKey, queryFold, sort, statusFilter, offset, limit }): LexiconPage {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, hasSearchKey } = getCorpusCache(corpusFile);
    const langCode = meta.lang_code!;
    const userVocab = loadUserVocabMap(langCode);
    const totals = getCorpusLexiconTotals(corpusFile);

    // Fast short-circuit when filtering for non-new status with an empty user vocab table.
    if (userVocab.size === 0 && (statusFilter === "learning" || statusFilter === "familiar" || statusFilter === "known")) {
      return { total: totals.total, filtered: 0, totalOccurrences: totals.totalOccurrences, rows: [] };
    }

    const q = query.trim().toLowerCase();
    const qKey = queryKey?.trim() ?? "";
    const qFold = queryFold?.trim() ?? (q ? foldForLang(langCode, q) : "");
    const escapeLike = (s: string) => `%${s.replace(/[\\_%]/g, "\\$&")}%`;

    // SQL-backed fast path for frequency-sorted unfiltered or ASCII/folded queries (reads only `limit` rows, not 25k).
    const statusFast = statusFilter === "all" || (userVocab.size === 0 && statusFilter === "new");
    const asciiQuery = /^[\x00-\x7f]*$/.test(q);
    if (sort === "freq" && statusFast && (!q || asciiQuery)) {
      let whereSql = "l.count > 0";
      const bind: unknown[] = [];
      if (q) {
        const conds = ["LOWER(l.lemma) LIKE ? ESCAPE '\\'", "l.fold LIKE ? ESCAPE '\\'", "LOWER(l.gloss) LIKE ? ESCAPE '\\'"];
        bind.push(escapeLike(q), escapeLike(q), escapeLike(q));
        if (qFold && qFold !== q) {
          conds.push("l.fold LIKE ? ESCAPE '\\'");
          bind.push(escapeLike(qFold));
        }
        if (qKey && hasSearchKey) {
          conds.push("l.search_key LIKE ? ESCAPE '\\'");
          bind.push(escapeLike(qKey));
        }
        whereSql += ` AND (${conds.join(" OR ")})`;
      }
      const filteredCount = q
        ? Number(queryOne<{ n: number }>(corpusDb, `SELECT COUNT(*) AS n FROM lemmas l WHERE ${whereSql}`, bind)?.n ?? 0)
        : totals.total;
      const pageRows = queryRows<{
        id: number;
        lemma: string;
        homograph: string;
        upos: string;
        morph: string;
        gloss: string;
        count: number;
      }>(
        corpusDb,
        `SELECT l.id, l.lemma, l.homograph, l.upos, m.ud AS morph, l.gloss, l.count
         FROM lemmas l JOIN morphs m ON m.id = l.morph_id
         WHERE ${whereSql}
         ORDER BY l.count DESC, l.id
         LIMIT ? OFFSET ?`,
        [...bind, limit, offset],
      );
      return {
        total: totals.total,
        filtered: filteredCount,
        totalOccurrences: totals.totalOccurrences,
        rows: pageRows.map((r): LexiconRow => {
          const uv = userVocab.get(`${r.lemma}\0${r.homograph}`);
          return {
            id: r.id,
            lemma: r.lemma,
            homograph: r.homograph,
            upos: r.upos,
            morph: r.morph,
            gloss: r.gloss,
            count: r.count,
            status: uv?.status ?? VOCAB_NEW,
            lookups: uv?.lookups ?? 0,
          };
        }),
      };
    }

    const all = queryRows<{
      id: number;
      lemma: string;
      fold: string;
      search_key?: string;
      homograph: string;
      upos: string;
      morph: string;
      gloss: string;
      count: number;
    }>(
      corpusDb,
      hasSearchKey
        ? "SELECT l.id, l.lemma, l.fold, l.search_key, l.homograph, l.upos, m.ud AS morph, l.gloss, l.count "
          + "FROM lemmas l JOIN morphs m ON m.id = l.morph_id WHERE l.count > 0 ORDER BY l.count DESC, l.id"
        : "SELECT l.id, l.lemma, l.fold, l.homograph, l.upos, m.ud AS morph, l.gloss, l.count "
          + "FROM lemmas l JOIN morphs m ON m.id = l.morph_id WHERE l.count > 0 ORDER BY l.count DESC, l.id",
    );

    const filtered: LexiconRow[] = [];
    for (const r of all) {
      const uv = userVocab.get(`${r.lemma}\0${r.homograph}`);
      const status: VocabStatus = uv?.status ?? VOCAB_NEW;
      if (statusFilter === "new" && status !== VOCAB_NEW) continue;
      if (statusFilter === "learning" && status !== VOCAB_LEARNING) continue;
      if (statusFilter === "familiar" && status !== VOCAB_FAMILIAR) continue;
      if (statusFilter === "known" && status !== VOCAB_KNOWN) continue;
      if (
        q
        && !r.lemma.toLowerCase().includes(q)
        && !r.fold.includes(q)
        && !(qFold && r.fold.includes(qFold))
        && !(qKey && r.search_key && r.search_key.includes(qKey))
        && !r.gloss.toLowerCase().includes(q)
      ) {
        continue;
      }
      filtered.push({
        id: r.id,
        lemma: r.lemma,
        homograph: r.homograph,
        upos: r.upos,
        morph: r.morph,
        gloss: r.gloss,
        count: r.count,
        status,
        lookups: uv?.lookups ?? 0,
      });
    }

    if (sort === "alpha") {
      filtered.sort((a, b) => a.lemma.localeCompare(b.lemma) || b.count - a.count);
    }

    return {
      total: totals.total,
      filtered: filtered.length,
      totalOccurrences: totals.totalOccurrences,
      rows: filtered.slice(offset, offset + limit),
    };
  },

  async getLemmaDetail({ readerId, packId, lemmaId, concOffset, concLimit }): Promise<LemmaDetailData> {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, site, worksById: worksMap } = getCorpusCache(corpusFile);
    const langCode = meta.lang_code!;
    const langFile = resolveLangFile(packId, langCode);

    const l = queryOne<{
      id: number;
      lemma: string;
      fold: string;
      homograph: string;
      classes: string;
      upos: string;
      morph: string;
      gloss: string;
      count: number;
    }>(
      corpusDb,
      "SELECT l.id, l.lemma, l.fold, l.homograph, l.classes, l.upos, m.ud AS morph, l.gloss, l.count "
      + "FROM lemmas l JOIN morphs m ON m.id = l.morph_id WHERE l.id = ?",
      [lemmaId],
    );
    if (!l) throw new Error(`Lemma #${lemmaId} not found in ${readerId}`);

    const [dict, paras] = await Promise.all([
      lookupMergedDict(corpusFile, langFile, l.fold),
      lookupMergedParadigms(corpusFile, langFile, l.fold),
    ]);
    const partDicts = await lookupPartDicts(corpusDb, corpusFile, langFile, langCode, dict?.parts ?? []);

    const postingRows = queryRows<{ work_id: number; count: number; postings: Uint8Array }>(
      corpusDb,
      "SELECT work_id, count, postings FROM lemma_postings WHERE lemma_id = ? ORDER BY work_id",
      [lemmaId],
    );

    const byWork: { slug: string; title: string; count: number }[] = [];
    let totalPostings = 0;
    const slicePostings: { workId: number; rowId: number; tokIdx: number; probable: boolean }[] = [];
    for (const pr of postingRows) {
      const w = worksMap.get(pr.work_id);
      if (w) byWork.push({ slug: w.slug, title: w.meta.title, count: pr.count });
      const bucketStart = totalPostings;
      const bucketEnd = bucketStart + pr.count;
      totalPostings = bucketEnd;
      if (bucketEnd <= concOffset || slicePostings.length >= concLimit) continue;
      const decoded = decodePostings(asBytes(pr.postings));
      const startInBucket = Math.max(0, concOffset - bucketStart);
      for (let i = startInBucket; i < decoded.length && slicePostings.length < concLimit; i++) {
        const p = decoded[i]!;
        slicePostings.push({ workId: pr.work_id, rowId: p.rowId, tokIdx: p.tokIdx, probable: p.probable });
      }
    }

    const rowIds = [...new Set(slicePostings.map((p) => p.rowId))];
    const rowMap = new Map<number, { cite: string; src_text: string; layout_json: string | null; tok_blob: Uint8Array }>();
    for (let i = 0; i < rowIds.length; i += 400) {
      const slice = rowIds.slice(i, i + 400);
      const found = queryRows<{ id: number; cite: string; src_text: string; layout_json: string | null; tok_blob: Uint8Array }>(
        corpusDb,
        `SELECT id, cite, src_text, layout_json, tok_blob FROM rows WHERE id IN (${slice.map(() => "?").join(",")})`,
        slice,
      );
      for (const r of found) rowMap.set(r.id, r);
    }

    const tokenCache = new Map<number, ReturnType<typeof decodeTokenStream>>();
    const concordance: ConcordanceHit[] = [];
    for (const p of slicePostings) {
      const row = rowMap.get(p.rowId);
      const w = worksMap.get(p.workId);
      if (!row || !w) continue;
      let toks = tokenCache.get(p.rowId);
      if (!toks) {
        toks = decodeTokenStream(asBytes(row.tok_blob));
        tokenCache.set(p.rowId, toks);
      }
      const tok = toks[p.tokIdx];
      if (!tok) continue;
      const excerpt = extractTokenExcerpt(row.cite, row.src_text, row.layout_json, tok, 64);
      concordance.push({
        workSlug: w.slug,
        workTitle: w.meta.title,
        workAbbr: w.meta.abbr,
        workLevels: w.meta.levels,
        rowCite: row.cite,
        excerpt,
        probable: p.probable,
      });
    }

    const vocab = getVocabState(langCode, l.lemma, l.homograph);
    const cards = getLemmaCards(langCode, l.lemma, l.homograph);

    return {
      readerId,
      packId,
      langCode,
      langName: meta.lang_name!,
      ...(meta.lang_dir === "rtl" ? { langDir: "rtl" as const } : {}),
      site,
      lemma: {
        id: l.id,
        lemma: l.lemma,
        fold: l.fold,
        homograph: l.homograph,
        classes: l.classes ? l.classes.split(",") : [],
        upos: l.upos,
        morph: l.morph,
        gloss: l.gloss,
        count: l.count,
      },
      vocab,
      dict,
      partDicts,
      paradigms: paras ?? [],
      byWork,
      totalPostings,
      concordance,
      cards,
    };
  },

  searchCorpus(args): SearchResponse {
    const corpusFile = `corpus-${args.readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, worksById: workMap } = getCorpusCache(corpusFile);
    const hasFts = meta.fts_included === "1";
    const workIds = args.collection === "all" ? null :
      [...workMap].filter(([, w]) => w.meta.collection === args.collection).map(([id]) => id);
    const sql = searchSql(args, hasFts, workIds);
    if (!sql) return { total: 0, hits: [], usedFts: hasFts };

    const matched = queryRows<{ work_id: number; cite: string; src_text: string; tr_text: string | null }>(
      corpusDb, sql.page, sql.pageBind,
    );
    return {
      total: matched.length < sql.pageSize ? matched.length : Number(queryOne(corpusDb, sql.count, sql.bind)!.n),
      usedFts: sql.usedFts,
      hits: matched.map((r) => {
        const w = workMap.get(r.work_id)!;
        return {
          workSlug: w.slug,
          workTitle: w.meta.title,
          workAbbr: w.meta.abbr,
          collection: w.meta.collection,
          cite: r.cite,
          srcText: r.src_text,
          trText: r.tr_text,
        };
      }),
    };
  },

  setVocabStatus({ lang, lemma, homograph, status }): VocabStateRecord {
    execSql(
      userDb,
      "INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at) VALUES (?, ?, ?, ?, 0, ?) "
      + "ON CONFLICT(lang, lemma, homograph) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at",
      [lang, lemma, homograph, status, Date.now()],
    );
    return getVocabState(lang, lemma, homograph);
  },

  bulkSetVocabStatus({ readerId, status = VOCAB_KNOWN, onlyNew = false, lemmaIds, workSlug, cite, restore }): { changes: BulkVocabChange[] } {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, worksBySlug } = getCorpusCache(corpusFile);
    const langCode = meta.lang_code!;

    let targets: { lemmaId: number; status: VocabStatus }[] = [];
    if (restore) {
      targets = restore;
    } else if (lemmaIds) {
      targets = lemmaIds.map((lemmaId) => ({ lemmaId, status }));
    } else if (workSlug) {
      const workRow = worksBySlug.get(workSlug);
      if (!workRow) return { changes: [] };
      if (cite !== undefined) {
        const row = queryOne<{ lemmas_blob: Uint8Array }>(
          corpusDb,
          "SELECT lemmas_blob FROM rows WHERE work_id = ? AND cite = ?",
          [workRow.id, cite],
        );
        if (!row) return { changes: [] };
        targets = decodeIdList(asBytes(row.lemmas_blob)).map((lemmaId) => ({ lemmaId, status }));
      } else {
        const postings = queryRows<{ lemma_id: number }>(
          corpusDb,
          "SELECT DISTINCT lemma_id FROM lemma_postings WHERE work_id = ?",
          [workRow.id],
        );
        targets = postings.map((p) => ({ lemmaId: p.lemma_id, status }));
      }
    }
    if (!targets.length) return { changes: [] };

    const uniqueIds = [...new Set(targets.map((t) => t.lemmaId))];
    const lemmaById = new Map<number, { lemma: string; homograph: string }>();
    for (let i = 0; i < uniqueIds.length; i += 400) {
      const slice = uniqueIds.slice(i, i + 400);
      const found = queryRows<{ id: number; lemma: string; homograph: string }>(
        corpusDb,
        `SELECT id, lemma, homograph FROM lemmas WHERE id IN (${slice.map(() => "?").join(",")})`,
        slice,
      );
      for (const l of found) lemmaById.set(l.id, { lemma: l.lemma, homograph: l.homograph });
    }

    const userVocab = loadUserVocabMap(langCode);
    const validTargets = targets.filter((t) => lemmaById.has(t.lemmaId));
    const changes = planBulkVocabChanges(
      validTargets,
      (id) => {
        const l = lemmaById.get(id)!;
        return userVocab.get(`${l.lemma}\0${l.homograph}`)?.status ?? VOCAB_NEW;
      },
      onlyNew && !restore,
    );
    if (!changes.length) return { changes: [] };

    const now = Date.now();
    userDb.exec("BEGIN");
    try {
      for (const ch of changes) {
        const l = lemmaById.get(ch.lemmaId)!;
        execSql(
          userDb,
          "INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at) VALUES (?, ?, ?, ?, 0, ?) "
          + "ON CONFLICT(lang, lemma, homograph) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at",
          [langCode, l.lemma, l.homograph, ch.status, now],
        );
      }
      userDb.exec("COMMIT");
    } catch (err) {
      userDb.exec("ROLLBACK");
      throw err;
    }
    return { changes };
  },

  saveProgress({ corpusId, workSlug, cite, ord }): void {
    execSql(
      userDb,
      "INSERT INTO progress (corpus_id, work_slug, last_cite, furthest_ord, updated_at) VALUES (?, ?, ?, ?, ?) "
      + "ON CONFLICT(corpus_id, work_slug) DO UPDATE SET last_cite = excluded.last_cite, "
      + "furthest_ord = MAX(progress.furthest_ord, excluded.furthest_ord), updated_at = excluded.updated_at",
      [corpusId, workSlug, cite, ord, Date.now()],
    );
  },

  toggleBookmark({ corpusId, workSlug, cite, label }): boolean {
    const exists = queryOne<{ cite: string }>(
      userDb,
      "SELECT cite FROM bookmarks WHERE corpus_id = ? AND work_slug = ? AND cite = ?",
      [corpusId, workSlug, cite],
    );
    if (exists) {
      execSql(userDb, "DELETE FROM bookmarks WHERE corpus_id = ? AND work_slug = ? AND cite = ?", [corpusId, workSlug, cite]);
      return false;
    }
    execSql(
      userDb,
      "INSERT INTO bookmarks (corpus_id, work_slug, cite, label, created_at) VALUES (?, ?, ?, ?, ?)",
      [corpusId, workSlug, cite, label ?? null, Date.now()],
    );
    return true;
  },

  saveCard({ lang, lemma, homograph, corpusId, workSlug, cite, tokIdx, morphUd, userNote }) {
    const now = Date.now();
    // Ensure a vocab row exists and promote untouched New -> Learning without touching Familiar/Known.
    execSql(
      userDb,
      "INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at) VALUES (?, ?, ?, 1, 0, ?) "
      + "ON CONFLICT(lang, lemma, homograph) DO UPDATE SET status = CASE WHEN status = 0 THEN 1 ELSE status END, "
      + "updated_at = excluded.updated_at",
      [lang, lemma, homograph, now],
    );
    // Avoid duplicating the exact same passage token card.
    const existing = queryOne<{
      id: number;
      morph_ud: string | null;
      user_note: string | null;
      due_at: number | null;
      stability: number | null;
      difficulty: number | null;
      reviewed_at: number | null;
      created_at: number;
    }>(
      userDb,
      "SELECT id, morph_ud, user_note, due_at, stability, difficulty, reviewed_at, created_at FROM cards "
      + "WHERE lang = ? AND lemma = ? AND homograph = ? AND corpus_id = ? AND work_slug = ? AND cite = ? AND tok_idx = ?",
      [lang, lemma, homograph, corpusId, workSlug, cite, tokIdx],
    );
    if (existing) {
      return {
        card: {
          id: existing.id,
          lang,
          lemma,
          homograph,
          corpusId,
          workSlug,
          cite,
          tokIdx,
          morphUd: existing.morph_ud,
          userNote: existing.user_note,
          dueAt: existing.due_at,
          stability: existing.stability,
          difficulty: existing.difficulty,
          reviewedAt: existing.reviewed_at,
          createdAt: existing.created_at,
        },
        dueReviewCount: getDueReviewCount(),
      };
    }
    execSql(
      userDb,
      "INSERT INTO cards (lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, morph_ud, user_note, due_at, created_at) "
      + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [lang, lemma, homograph, corpusId, workSlug, cite, tokIdx, morphUd, userNote ?? null, now, now],
    );
    const id = Number(queryOne<{ id: number }>(userDb, "SELECT last_insert_rowid() AS id")!.id);
    return {
      card: {
        id,
        lang,
        lemma,
        homograph,
        corpusId,
        workSlug,
        cite,
        tokIdx,
        morphUd,
        userNote: userNote ?? null,
        dueAt: now,
        stability: null,
        difficulty: null,
        reviewedAt: null,
        createdAt: now,
      },
      dueReviewCount: getDueReviewCount(),
    };
  },

  deleteCard({ cardId }) {
    execSql(userDb, "DELETE FROM cards WHERE id = ?", [cardId]);
    return { dueReviewCount: getDueReviewCount() };
  },

  getDueReviews({ lang, limit = 25, includeAll = false }): ReviewQueueResult {
    const now = Date.now();
    const scopeRows = queryRows<{ corpus_id: string; work_slug: string; due_at: number | null }>(
      userDb,
      lang ? "SELECT corpus_id, work_slug, due_at FROM cards WHERE lang = ?" : "SELECT corpus_id, work_slug, due_at FROM cards",
      lang ? [lang] : undefined,
    ).filter((r) => isCardWorkInstalled(r.corpus_id, r.work_slug));
    const totalSaved = scopeRows.length;
    const dueCount = scopeRows.filter((r) => r.due_at === null || r.due_at <= now).length;

    const bind: unknown[] = [];
    const where: string[] = [];
    if (!includeAll) {
      where.push("(c.due_at IS NULL OR c.due_at <= ?)");
      bind.push(now);
    }
    if (lang) {
      where.push("c.lang = ?");
      bind.push(lang);
    }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const cardRows = queryRows<{
      id: number;
      lang: string;
      lemma: string;
      homograph: string;
      corpus_id: string;
      work_slug: string;
      cite: string;
      tok_idx: number;
      morph_ud: string | null;
      user_note: string | null;
      due_at: number | null;
      stability: number | null;
      difficulty: number | null;
      reviewed_at: number | null;
      created_at: number;
      status: number | null;
      lookups: number | null;
      vocab_due_at: number | null;
      vocab_stability: number | null;
      vocab_difficulty: number | null;
      updated_at: number | null;
    }>(
      userDb,
      `SELECT c.id, c.lang, c.lemma, c.homograph, c.corpus_id, c.work_slug, c.cite, c.tok_idx, c.morph_ud, c.user_note,
              c.due_at, c.stability, c.difficulty, c.reviewed_at, c.created_at,
              v.status, v.lookups, v.due_at AS vocab_due_at, v.stability AS vocab_stability,
              v.difficulty AS vocab_difficulty, v.updated_at
       FROM cards c
       LEFT JOIN vocab v ON v.lang = c.lang AND v.lemma = c.lemma AND v.homograph = c.homograph
       ${whereSql}
       ORDER BY COALESCE(c.due_at, 0) ASC, c.created_at ASC`,
      bind,
    );

    const corpusCtxCache = new Map<string, {
      db: Database;
      meta: Record<string, string>;
      worksBySlug: Map<string, { id: number; meta: PackedWorkMeta }>;
      resolvedPackId: string;
    }>();
    const getCorpusCtx = (corpusId: string) => {
      const cached = corpusCtxCache.get(corpusId);
      if (cached) return cached;
      const corpusFile = `corpus-${corpusId}.db`;
      if (!hasPackFile(corpusFile)) return null;
      const corpusDb = getPackDb(corpusFile);
      const { meta, worksBySlug } = getCorpusCache(corpusFile);
      const langFile = resolveLangFile("", meta.lang_code!);
      const resolvedPackId = /^lang-(.+)\.db$/.exec(langFile)?.[1] ?? meta.lang_code!;
      const ctx = { db: corpusDb, meta, worksBySlug, resolvedPackId };
      corpusCtxCache.set(corpusId, ctx);
      return ctx;
    };

    const items: DueReviewItem[] = [];
    for (const c of cardRows) {
      if (items.length >= limit) break;
      const ctx = getCorpusCtx(c.corpus_id);
      if (!ctx) continue;
      const work = ctx.worksBySlug.get(c.work_slug);
      if (!work) continue;
      const row = queryOne<{ cite: string; src_text: string; tr_text: string | null; layout_json: string | null; tok_blob: Uint8Array }>(
        ctx.db,
        "SELECT cite, src_text, tr_text, layout_json, tok_blob FROM rows WHERE work_id = ? AND cite = ?",
        [work.id, c.cite],
      );
      if (!row) continue;
      const toks = decodeTokenStream(asBytes(row.tok_blob));
      const tok = toks[c.tok_idx];
      if (!tok) continue;
      const excerpt = extractTokenExcerpt(row.cite, row.src_text, row.layout_json, tok, 90);
      const lemmaRow = queryOne<{ id: number; gloss: string }>(
        ctx.db,
        "SELECT id, gloss FROM lemmas WHERE lemma = ? AND homograph = ? LIMIT 1",
        [c.lemma, c.homograph],
      );
      items.push({
        card: {
          id: c.id,
          lang: c.lang,
          lemma: c.lemma,
          homograph: c.homograph,
          corpusId: c.corpus_id,
          workSlug: c.work_slug,
          cite: c.cite,
          tokIdx: c.tok_idx,
          morphUd: c.morph_ud,
          userNote: c.user_note,
          dueAt: c.due_at,
          stability: c.stability,
          difficulty: c.difficulty,
          reviewedAt: c.reviewed_at,
          createdAt: c.created_at,
        },
        vocab: {
          lang: c.lang,
          lemma: c.lemma,
          homograph: c.homograph,
          status: (c.status ?? VOCAB_LEARNING) as VocabStatus,
          lookups: c.lookups ?? 0,
          dueAt: c.vocab_due_at,
          stability: c.vocab_stability,
          difficulty: c.vocab_difficulty,
          updatedAt: c.updated_at,
        },
        lemmaId: lemmaRow?.id ?? null,
        workTitle: work.meta.title,
        workAbbr: work.meta.abbr,
        workLevels: work.meta.levels,
        excerpt,
        translation: firstTranslationText(row.tr_text),
        gloss: lemmaRow?.gloss ?? "",
        langCode: ctx.meta.lang_code!,
        langName: ctx.meta.lang_name!,
        ...(ctx.meta.lang_dir === "rtl" ? { langDir: "rtl" as const } : {}),
        packId: ctx.resolvedPackId,
      });
    }
    return { items, totalSaved, dueCount };
  },

  submitReview({ cardId, rating }) {
    const now = Date.now();
    const card = queryOne<{
      lang: string;
      lemma: string;
      homograph: string;
      due_at: number | null;
      stability: number | null;
      difficulty: number | null;
      reviewed_at: number | null;
    }>(
      userDb,
      "SELECT lang, lemma, homograph, due_at, stability, difficulty, reviewed_at FROM cards WHERE id = ?",
      [cardId],
    );
    if (!card) throw new Error(`Card #${cardId} not found`);

    const prevVocab = getVocabState(card.lang, card.lemma, card.homograph);
    const update = scheduleReview(
      {
        stability: card.stability,
        difficulty: card.difficulty,
        dueAt: card.due_at,
        updatedAt: card.reviewed_at,
        status: prevVocab.status,
      },
      rating,
      now,
    );
    execSql(
      userDb,
      "UPDATE cards SET due_at = ?, stability = ?, difficulty = ?, reviewed_at = ? WHERE id = ?",
      [update.dueAt, update.stability, update.difficulty, now, cardId],
    );

    const nextVocabStatus = mergeVocabStatusAfterReview(prevVocab.status, update.status);
    if (nextVocabStatus !== prevVocab.status) {
      execSql(
        userDb,
        "INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at) VALUES (?, ?, ?, ?, 0, ?) "
        + "ON CONFLICT(lang, lemma, homograph) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at",
        [card.lang, card.lemma, card.homograph, nextVocabStatus, now],
      );
    }
    return { ...update, dueReviewCount: getDueReviewCount() };
  },

  getStudyPassages({ readerId, workSlug, limit = 25 }): StudyPassageHit[] {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, worksById: worksMap, worksBySlug } = getCorpusCache(corpusFile);
    const langCode = meta.lang_code!;
    const userVocab = loadUserVocabMap(langCode);

    const lemmaInfo = new Map<number, { lemma: string; gloss: string }>();
    const knownLemmaIds = new Set<number>();
    for (const l of queryRows<{ id: number; lemma: string; homograph: string; gloss: string }>(
      corpusDb,
      "SELECT id, lemma, homograph, gloss FROM lemmas",
    )) {
      lemmaInfo.set(l.id, { lemma: l.lemma, gloss: l.gloss });
      const status = userVocab.get(`${l.lemma}\0${l.homograph}`)?.status ?? VOCAB_NEW;
      if (status >= VOCAB_FAMILIAR) knownLemmaIds.add(l.id);
    }

    const targetWork = workSlug ? worksBySlug.get(workSlug)?.id : undefined;
    // Rank using compact lemmas_blob only; fetch src_text / tr_text solely for the winning rows.
    const rawRows = queryRows<{ id: number; work_id: number; ord: number; cite: string; lemmas_blob: Uint8Array }>(
      corpusDb,
      targetWork !== undefined
        ? "SELECT id, work_id, ord, cite, lemmas_blob FROM rows WHERE work_id = ? ORDER BY ord"
        : "SELECT id, work_id, ord, cite, lemmas_blob FROM rows ORDER BY id",
      targetWork !== undefined ? [targetWork] : undefined,
    );

    const ranked = rankPassagesIPlusOne(
      rawRows.map((r) => ({ rowId: r.id, workId: r.work_id, ord: r.ord, cite: r.cite, lemmasBlob: asBytes(r.lemmas_blob) })),
      knownLemmaIds,
      { limit },
    );
    if (!ranked.length) return [];

    const textById = new Map<number, { src_text: string; tr_text: string | null }>();
    const winIds = ranked.map((p) => p.rowId);
    for (let i = 0; i < winIds.length; i += 400) {
      const slice = winIds.slice(i, i + 400);
      const found = queryRows<{ id: number; src_text: string; tr_text: string | null }>(
        corpusDb,
        `SELECT id, src_text, tr_text FROM rows WHERE id IN (${slice.map(() => "?").join(",")})`,
        slice,
      );
      for (const r of found) textById.set(r.id, r);
    }

    return ranked.map((p): StudyPassageHit => {
      const row = textById.get(p.rowId)!;
      const w = worksMap.get(p.workId)!;
      const cleanSrc = row.src_text.replaceAll(UNIT_SEP, " ").replace(/\n+/g, " ").trim();
      const cleanTr = firstTranslationText(row.tr_text);
      return {
        workSlug: w.slug,
        workTitle: w.meta.title,
        workAbbr: w.meta.abbr,
        workLevels: w.meta.levels,
        cite: p.cite,
        ord: p.ord,
        srcPreview: cleanSrc.length > 220 ? `${cleanSrc.slice(0, 220).trimEnd()} …` : cleanSrc,
        trPreview: cleanTr && cleanTr.length > 220 ? `${cleanTr.slice(0, 220).trimEnd()} …` : cleanTr,
        totalLemmas: p.totalLemmas,
        knownLemmas: p.knownLemmas,
        coverage: p.coverage,
        unknownLemmas: p.unknownIds.slice(0, 8).map((id) => ({
          id,
          lemma: lemmaInfo.get(id)?.lemma ?? "",
          gloss: lemmaInfo.get(id)?.gloss ?? "",
        })),
      };
    });
  },

  getWorkCoverage({ readerId, workSlug, includePassages = true }): WorkCoverageStats[] {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, worksById: worksMap, worksBySlug } = getCorpusCache(corpusFile);
    const userVocab = loadUserVocabMap(meta.lang_code!);
    const targetIds = workSlug
      ? (worksBySlug.has(workSlug) ? [worksBySlug.get(workSlug)!.id] : [])
      : [...worksMap.keys()];
    if (!targetIds.length) return [];

    const lemmaStatusById = new Map<number, VocabStatus>();
    for (const l of queryRows<{ id: number; lemma: string; homograph: string }>(corpusDb, "SELECT id, lemma, homograph FROM lemmas")) {
      const status = userVocab.get(`${l.lemma}\0${l.homograph}`)?.status;
      if (status) lemmaStatusById.set(l.id, status);
    }

    const whereClause = workSlug ? " WHERE work_id = ?" : "";
    const bind = workSlug ? [targetIds[0]!] : undefined;
    const postings = queryRows<{ work_id: number; lemma_id: number; count: number }>(
      corpusDb,
      `SELECT work_id, lemma_id, count FROM lemma_postings${whereClause}`,
      bind,
    );
    const rows = includePassages
      ? queryRows<{ work_id: number; lemmas_blob: Uint8Array }>(
        corpusDb,
        `SELECT work_id, lemmas_blob FROM rows${whereClause}`,
        bind,
      )
      : [];

    return computeWorkCoverage(
      targetIds,
      postings.map((p) => ({ workId: p.work_id, lemmaId: p.lemma_id, count: p.count })),
      rows.map((r) => ({ workId: r.work_id, lemmasBlob: asBytes(r.lemmas_blob) })),
      lemmaStatusById,
    ).map((m): WorkCoverageStats => {
      const w = worksMap.get(m.workId)!;
      return { ...m, workSlug: w.slug, workTitle: w.meta.title, workAbbr: w.meta.abbr, collection: w.meta.collection };
    });
  },

  getMorphDrills({ readerId, workSlug, upos, vocabFocus = "all", limit = 10, seed }): MorphDrillSet {
    const empty: MorphDrillSet = { items: [], morphsByUpos: {} };
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, worksById: worksMap, worksBySlug } = getCorpusCache(corpusFile);
    const langCode = meta.lang_code!;
    const rng = mulberry32(seed ?? Date.now());
    const allowedUpos = upos?.length ? new Set(upos) : null;

    const morphById = new Map<number, { ud: string; upos: string }>();
    const morphsByUpos = new Map<string, string[]>();
    for (const m of queryRows<{ id: number; ud: string }>(corpusDb, "SELECT id, ud FROM morphs")) {
      const sig = inflectionSignature(m.ud);
      if (!sig) continue;
      if (allowedUpos && !allowedUpos.has(sig.upos)) continue;
      morphById.set(m.id, { ud: m.ud, upos: sig.upos });
      const list = morphsByUpos.get(sig.upos);
      if (list) list.push(m.ud);
      else morphsByUpos.set(sig.upos, [m.ud]);
    }
    if (!morphById.size) return empty;

    const userVocab = loadUserVocabMap(langCode);
    const lemmaById = new Map<number, { lemma: string; homograph: string; upos: string; gloss: string; status: VocabStatus }>();
    for (const l of queryRows<{ id: number; lemma: string; homograph: string; upos: string; gloss: string }>(
      corpusDb,
      "SELECT id, lemma, homograph, upos, gloss FROM lemmas WHERE count > 0",
    )) {
      const status = userVocab.get(`${l.lemma}\0${l.homograph}`)?.status ?? VOCAB_NEW;
      lemmaById.set(l.id, { lemma: l.lemma, homograph: l.homograph, upos: l.upos, gloss: l.gloss, status });
    }

    const analysisById = new Map<number, { lemmaId: number; morphId: number }>();
    const lemmaMorphs = new Map<number, Set<string>>();
    for (const a of queryRows<{ id: number; lemma_id: number; morph_id: number }>(
      corpusDb,
      "SELECT id, lemma_id, morph_id FROM analyses WHERE src = 'e'",
    )) {
      const m = morphById.get(a.morph_id);
      if (!m || !lemmaById.has(a.lemma_id)) continue;
      analysisById.set(a.id, { lemmaId: a.lemma_id, morphId: a.morph_id });
      let set = lemmaMorphs.get(a.lemma_id);
      if (!set) {
        set = new Set();
        lemmaMorphs.set(a.lemma_id, set);
      }
      set.add(m.ud);
    }
    if (!analysisById.size) return empty;

    const targetWorkId = workSlug ? worksBySlug.get(workSlug)?.id : undefined;
    if (workSlug && targetWorkId === undefined) return empty;

    type DrillRow = { id: number; work_id: number; ord: number; cite: string; src_text: string; tr_text: string | null; layout_json: string | null; tok_blob: Uint8Array };
    const allRowIds = queryRows<{ id: number }>(
      corpusDb,
      targetWorkId !== undefined ? "SELECT id FROM rows WHERE work_id = ?" : "SELECT id FROM rows",
      targetWorkId !== undefined ? [targetWorkId] : undefined,
    ).map((r) => r.id);
    if (!allRowIds.length) return empty;

    // Sample saved cards & recent lookups first, then fetch text/blobs only for the sampled subset of rows.
    const maxSampleRows = Math.min(allRowIds.length, Math.max(limit * 16, 120));
    const maxCandidates = Math.max(limit * 8, 60);

    interface TokenCandidate {
      row: DrillRow;
      tokIdx: number;
      tok: { start: number; length: number };
      lemmaId: number;
      morphId: number;
      tier: number;
      rand: number;
    }
    const candidates: TokenCandidate[] = [];
    const seenPairs = new Set<string>();
    const decodedToks = new Map<number, ReturnType<typeof decodeTokenStream>>();
    const tokensOf = (row: DrillRow) => {
      let toks = decodedToks.get(row.id);
      if (!toks) {
        toks = decodeTokenStream(asBytes(row.tok_blob));
        decodedToks.set(row.id, toks);
      }
      return toks;
    };
    const addCandidate = (row: DrillRow, tokIdx: number, source: DrillSource): void => {
      const tok = tokensOf(row)[tokIdx];
      if (!tok || tok.analyses.length !== 1) return;
      const analysis = analysisById.get(tok.analyses[0]!);
      if (!analysis) return;
      const pairKey = `${analysis.lemmaId}:${analysis.morphId}`;
      if (seenPairs.has(pairKey)) return;
      seenPairs.add(pairKey);
      const status = lemmaById.get(analysis.lemmaId)!.status;
      const tier = morphDrillTier(status, vocabFocus, source);
      candidates.push({ row, tokIdx, tok, lemmaId: analysis.lemmaId, morphId: analysis.morphId, tier, rand: rng() });
    };

    const cardLocs = queryRows<{ work_slug: string; cite: string; tok_idx: number }>(
      userDb,
      workSlug
        ? "SELECT work_slug, cite, tok_idx FROM cards WHERE corpus_id = ? AND work_slug = ?"
        : "SELECT work_slug, cite, tok_idx FROM cards WHERE corpus_id = ?",
      workSlug ? [readerId, workSlug] : [readerId],
    );
    const lookupLocs = queryRows<{ work_slug: string; cite: string; tok_idx: number }>(
      userDb,
      workSlug
        ? "SELECT work_slug, cite, tok_idx FROM lookup_log WHERE corpus_id = ? AND work_slug = ? ORDER BY ts DESC LIMIT 80"
        : "SELECT work_slug, cite, tok_idx FROM lookup_log WHERE corpus_id = ? ORDER BY ts DESC LIMIT 80",
      workSlug ? [readerId, workSlug] : [readerId],
    );
    if (cardLocs.length || lookupLocs.length) {
      const slugToWorkId = new Map([...worksMap.entries()].map(([id, w]) => [w.slug, id]));
      const citesByWork = new Map<number, Set<string>>();
      for (const loc of [...cardLocs, ...lookupLocs]) {
        const wid = slugToWorkId.get(loc.work_slug);
        if (wid === undefined) continue;
        let set = citesByWork.get(wid);
        if (!set) {
          set = new Set();
          citesByWork.set(wid, set);
        }
        set.add(loc.cite);
      }
      const rowByKey = new Map<string, DrillRow>();
      for (const [wid, citeSet] of citesByWork) {
        const cites = [...citeSet];
        for (let i = 0; i < cites.length; i += 400) {
          const slice = cites.slice(i, i + 400);
          const found = queryRows<DrillRow>(
            corpusDb,
            `SELECT id, work_id, ord, cite, src_text, tr_text, layout_json, tok_blob FROM rows WHERE work_id = ? AND cite IN (${slice.map(() => "?").join(",")})`,
            [wid, ...slice],
          );
          for (const r of found) rowByKey.set(`${r.work_id}\0${r.cite}`, r);
        }
      }
      const visitLocs = (locs: { work_slug: string; cite: string; tok_idx: number }[], source: DrillSource) => {
        for (const loc of shuffleInPlace([...locs], rng)) {
          if (candidates.length >= maxCandidates) break;
          const wid = slugToWorkId.get(loc.work_slug);
          if (wid === undefined) continue;
          const row = rowByKey.get(`${wid}\0${loc.cite}`);
          if (row) addCandidate(row, loc.tok_idx, source);
        }
      };
      visitLocs(cardLocs, "card");
      visitLocs(lookupLocs, "lookup");
    }

    if (candidates.length < maxCandidates) {
      const sampledIds = shuffleInPlace(allRowIds, rng).slice(0, maxSampleRows);
      const sampledMap = new Map<number, DrillRow>();
      for (let i = 0; i < sampledIds.length; i += 400) {
        const slice = sampledIds.slice(i, i + 400);
        const found = queryRows<DrillRow>(
          corpusDb,
          `SELECT id, work_id, ord, cite, src_text, tr_text, layout_json, tok_blob FROM rows WHERE id IN (${slice.map(() => "?").join(",")})`,
          slice,
        );
        for (const r of found) sampledMap.set(r.id, r);
      }
      for (const id of sampledIds) {
        if (candidates.length >= maxCandidates) break;
        const row = sampledMap.get(id);
        if (!row) continue;
        const toks = tokensOf(row);
        // Walk tokens in random order within the row so drills do not bias toward line openings.
        const tokOrder = shuffleInPlace(toks.map((_, i) => i), rng);
        for (const tokIdx of tokOrder) {
          addCandidate(row, tokIdx, "sample");
          if (candidates.length >= maxCandidates) break;
        }
      }
    }

    candidates.sort((a, b) => a.tier - b.tier || a.rand - b.rand);

    const maxItems = limit * 2;
    const items: MorphDrillItem[] = [];
    const usedUpos = new Set<string>();
    for (const c of candidates) {
      if (items.length >= maxItems) break;
      const morphInfo = morphById.get(c.morphId)!;
      const uposPool = morphsByUpos.get(morphInfo.upos) ?? [];
      if (uposPool.length < 2) continue;
      const lemmaInfo = lemmaById.get(c.lemmaId)!;
      const sameLemmaMorphs = [...(lemmaMorphs.get(c.lemmaId) ?? [])];
      usedUpos.add(morphInfo.upos);

      const w = worksMap.get(c.row.work_id)!;
      const excerpt = extractTokenExcerpt(c.row.cite, c.row.src_text, c.row.layout_json, c.tok, 80);
      const translation = firstTranslationText(c.row.tr_text);
      items.push({
        workSlug: w.slug,
        workTitle: w.meta.title,
        workAbbr: w.meta.abbr,
        workLevels: w.meta.levels,
        rowCite: c.row.cite,
        ord: c.row.ord,
        tokIdx: c.tokIdx,
        excerpt,
        translation,
        lemmaId: c.lemmaId,
        lemma: lemmaInfo.lemma,
        homograph: lemmaInfo.homograph,
        gloss: lemmaInfo.gloss,
        upos: morphInfo.upos,
        morph: morphInfo.ud,
        sameLemmaMorphs,
        vocabStatus: lemmaInfo.status,
      });
    }
    const poolRecord: Record<string, string[]> = {};
    for (const u of usedUpos) poolRecord[u] = morphsByUpos.get(u) ?? [];
    return { items, morphsByUpos: poolRecord };
  },

  async getParadigmDrills({
    readerId,
    packId,
    lemmaId,
    kind,
    vocabFocus = "all",
    cellsPerParadigm = 3,
    limit = 10,
    seed,
  }): Promise<ParadigmDrillItem[]> {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, worksBySlug } = getCorpusCache(corpusFile);
    const langCode = meta.lang_code!;
    const langFile = resolveLangFile(packId, langCode);
    const hasLangPara = hasPackFile(langFile) && getBlockBoundaries(langFile, getPackDb(langFile), "para_blocks").length > 0;
    const hasCorpusPara = getBlockBoundaries(corpusFile, corpusDb, "para_blocks").length > 0;
    if (!hasLangPara && !hasCorpusPara) return [];

    const rng = mulberry32(seed ?? Date.now());
    const userVocab = loadUserVocabMap(langCode);

    // Collect saved cards and recent lookups in this corpus so paradigms and cells that tripped the reader surface first.
    const savedCards = queryRows<{ lemma: string; homograph: string; work_slug: string; cite: string; tok_idx: number }>(
      userDb,
      "SELECT lemma, homograph, work_slug, cite, tok_idx FROM cards WHERE corpus_id = ?",
      [readerId],
    );
    const recentLookups = queryRows<{ lemma: string; work_slug: string; cite: string; tok_idx: number }>(
      userDb,
      "SELECT lemma, work_slug, cite, tok_idx FROM lookup_log WHERE corpus_id = ? ORDER BY ts DESC LIMIT 80",
      [readerId],
    );
    const savedLemmaKeys = new Set(savedCards.map((c) => `${c.lemma}\0${c.homograph}`));
    const lookedUpLemmas = new Set(recentLookups.map((l) => l.lemma));
    const priorityFormsByLemma = new Map<string, Set<string>>();

    if (savedCards.length || recentLookups.length) {
      const citesByWork = new Map<number, Set<string>>();
      const refs: { lemma: string; workId: number; cite: string; tokIdx: number }[] = [];
      for (const item of [...savedCards, ...recentLookups]) {
        const workId = worksBySlug.get(item.work_slug)?.id;
        if (workId === undefined) continue;
        refs.push({ lemma: item.lemma, workId, cite: item.cite, tokIdx: item.tok_idx });
        let cites = citesByWork.get(workId);
        if (!cites) {
          cites = new Set();
          citesByWork.set(workId, cites);
        }
        cites.add(item.cite);
      }
      const rowTokens = new Map<string, { src: string; toks: ReturnType<typeof decodeTokenStream> }>();
      for (const [workId, citeSet] of citesByWork) {
        const cites = [...citeSet];
        for (let i = 0; i < cites.length; i += 400) {
          const slice = cites.slice(i, i + 400);
          const found = queryRows<{ cite: string; src_text: string; tok_blob: Uint8Array }>(
            corpusDb,
            `SELECT cite, src_text, tok_blob FROM rows WHERE work_id = ? AND cite IN (${slice.map(() => "?").join(",")})`,
            [workId, ...slice],
          );
          for (const r of found) {
            rowTokens.set(`${workId}\0${r.cite}`, { src: r.src_text, toks: decodeTokenStream(asBytes(r.tok_blob)) });
          }
        }
      }
      for (const ref of refs) {
        const entry = rowTokens.get(`${ref.workId}\0${ref.cite}`);
        const tok = entry?.toks[ref.tokIdx];
        if (!entry || !tok) continue;
        const form = entry.src.slice(tok.start, tok.start + tok.length).trim().toLowerCase();
        if (!form) continue;
        let forms = priorityFormsByLemma.get(ref.lemma);
        if (!forms) {
          forms = new Set();
          priorityFormsByLemma.set(ref.lemma, forms);
        }
        forms.add(form);
      }
    }

    const rawLemmas = lemmaId !== undefined
      ? queryRows<{ id: number; lemma: string; fold: string; homograph: string; upos: string; gloss: string; count: number }>(
        corpusDb,
        "SELECT id, lemma, fold, homograph, upos, gloss, count FROM lemmas WHERE id = ?",
        [lemmaId],
      )
      : queryRows<{ id: number; lemma: string; fold: string; homograph: string; upos: string; gloss: string; count: number }>(
        corpusDb,
        "SELECT id, lemma, fold, homograph, upos, gloss, count FROM lemmas WHERE count > 0 ORDER BY count DESC",
      );

    const prioritized = rawLemmas.map((l) => {
      const uv = userVocab.get(`${l.lemma}\0${l.homograph}`);
      const status: VocabStatus = uv?.status ?? VOCAB_NEW;
      const lookups = uv?.lookups ?? 0;
      const tier = paradigmDrillTier(
        status,
        lookups,
        vocabFocus,
        savedLemmaKeys.has(`${l.lemma}\0${l.homograph}`),
        lookedUpLemmas.has(l.lemma),
      );
      // Higher frequency ranks earlier within a tier, with mild jitter so sessions rotate.
      const rankScore = Math.log1p(l.count) + rng() * 1.5;
      return { ...l, status, tier, rankScore };
    });
    prioritized.sort((a, b) => a.tier - b.tier || b.rankScore - a.rankScore);

    const preferredKindsForUpos = (upos: string): readonly string[] => {
      if (upos === "VERB" || upos === "AUX") return ["verb", "adj"];
      if (upos === "NOUN" || upos === "PROPN") return ["noun"];
      if (upos === "ADJ") return ["adj"];
      if (upos === "PRON" || upos === "DET") return ["personal", "pron"];
      return [];
    };

    const items: ParadigmDrillItem[] = [];
    const maxScan = lemmaId !== undefined ? 1 : Math.min(prioritized.length, Math.max(limit * 20, 120));
    for (let i = 0; i < maxScan && items.length < limit; i++) {
      const l = prioritized[i]!;
      const paras = await lookupMergedParadigms(corpusFile, langFile, l.fold);
      if (!paras.length) continue;
      const filtered = kind ? paras.filter((p) => p.kind === kind) : paras;
      if (!filtered.length) continue;

      const wantedKinds = preferredKindsForUpos(l.upos);
      const paradigm =
        filtered.find((p) => p.lemma === l.lemma && (!wantedKinds.length || wantedKinds.includes(p.kind)))
        ?? filtered.find((p) => !wantedKinds.length || wantedKinds.includes(p.kind))
        ?? filtered.find((p) => p.lemma === l.lemma)
        ?? filtered[0]!;

      const targets = buildParadigmDrill(paradigm, {
        maxTargets: cellsPerParadigm,
        distractorCount: 3,
        rng,
        priorityForms: priorityFormsByLemma.get(l.lemma),
      });
      if (!targets.length) continue;

      items.push({
        lemmaId: l.id,
        lemma: l.lemma,
        homograph: l.homograph,
        gloss: l.gloss,
        upos: l.upos,
        vocabStatus: l.status,
        paradigm,
        targets,
      });
    }
    return items;
  },

  exportUserDb(): Uint8Array {
    if (poolUtil) {
      return poolUtil.exportFile("/user.db");
    }
    return sqlite3.capi.sqlite3_js_db_export(userDb);
  },

  async importUserDb({ bytes }): Promise<BootInfo> {
    // 1. Validate candidate bytes in memory BEFORE touching the live user.db.
    const SQLITE_HEADER = "SQLite format 3\0";
    if (bytes.byteLength < 100 || textDecoder.decode(bytes.subarray(0, 16)) !== SQLITE_HEADER) {
      throw new Error("Selected file is not a valid SQLite database");
    }
    let validatedBytes: Uint8Array;
    const probe = openMemoryDbFromBytes(bytes, true);
    try {
      const check = queryOne<{ quick_check: string }>(probe, "PRAGMA quick_check");
      if (check?.quick_check !== "ok") {
        throw new Error(`SQLite integrity check failed: ${check?.quick_check ?? "unknown error"}`);
      }
      const tables = new Set(
        queryRows<{ name: string }>(probe, "SELECT name FROM sqlite_master WHERE type = 'table'").map((r) => r.name),
      );
      if (tables.has("meta")) {
        const kind = queryOne<{ v: string }>(probe, "SELECT v FROM meta WHERE k = 'kind'")?.v;
        if (kind === "corpus" || kind === "lang") {
          throw new Error("Selected file is a reader pack, not a user.db backup");
        }
      }
      const hasUserTable = ["vocab", "cards", "progress", "bookmarks", "installed_packs"].some((t) => tables.has(t));
      if (!hasUserTable) {
        throw new Error("Selected database does not contain Glossa learner tables");
      }

      // Apply migrations on the staged copy, then reconcile installed_packs with this device's local packs
      // so importing a backup from another device never orphans OPFS files or drops installed packs.
      initUserDbSchema(probe);
      const localInstalled = listInstalledPacks();
      probe.exec("BEGIN");
      try {
        probe.exec("DELETE FROM installed_packs");
        for (const p of localInstalled) {
          execSql(
            probe,
            "INSERT INTO installed_packs (file, kind, pack_id, sha256, bytes, installed_at) VALUES (?, ?, ?, ?, ?, ?)",
            [p.file, p.kind, p.packId, p.sha256, p.bytes, p.installedAt],
          );
        }
        probe.exec("COMMIT");
      } catch (err) {
        probe.exec("ROLLBACK");
        throw err;
      }
      pruneLookupLog(probe);
      validatedBytes = sqlite3.capi.sqlite3_js_db_export(probe);
    } finally {
      probe.close();
    }

    // 2. Replace live user.db only after validation and reconciliation succeed.
    if (poolUtil) {
      userDb.close();
      await poolUtil.importDb("/user.db", validatedBytes);
      cachedOpfsFiles = null;
      userDb = new poolUtil.OpfsSAHPoolDb("/user.db");
    } else {
      userDb.close();
      userDb = openMemoryDbFromBytes(validatedBytes, true);
    }
    const recentProgress = getRecentProgress();
    return {
      storageMode,
      ...(storageReason ? { storageReason } : {}),
      sqliteVersion: sqlite3.version.libVersion,
      installed: listInstalledPacks(),
      dueReviewCount: getDueReviewCount(),
      latestProgress: recentProgress[0] ?? null,
      recentProgress,
    };
  },
};

// Serialize storage-mutating critical sections (boot, removeReader, removeCollection, importUserDb, pack swap)
// against active queries without blocking reads during long network downloads inside installReader/installCollection.
const EXCLUSIVE_METHODS = new Set<WorkerMethodName>(["boot", "removeReader", "removeCollection", "importUserDb"]);
let exclusiveTail: Promise<void> = Promise.resolve();
let activeShared = 0;
let sharedDrainedResolve: (() => void) | null = null;

async function runExclusive<T>(work: () => Promise<T> | T): Promise<T> {
  const prev = exclusiveTail;
  let release!: () => void;
  exclusiveTail = new Promise<void>((r) => { release = r; });
  await prev;
  if (activeShared > 0) {
    await new Promise<void>((r) => { sharedDrainedResolve = r; });
  }
  try {
    return await work();
  } finally {
    release();
  }
}

async function runWithGate<T>(method: WorkerMethodName, work: () => Promise<T> | T): Promise<T> {
  if (EXCLUSIVE_METHODS.has(method)) return runExclusive(work);
  if (method === "installReader" || method === "installCollection") return work();
  await exclusiveTail;
  activeShared++;
  try {
    return await work();
  } finally {
    activeShared--;
    if (activeShared === 0 && sharedDrainedResolve) {
      const resolve = sharedDrainedResolve;
      sharedDrainedResolve = null;
      resolve();
    }
  }
}

self.onmessage = async (event: MessageEvent<RpcRequest>) => {
  const { id, method, args } = event.data;
  try {
    const fn = handlers[method] as (arg: unknown) => Promise<unknown> | unknown;
    const result = await runWithGate(method, () => fn(args));
    self.postMessage({ id, ok: true, result } satisfies RpcResponse);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    self.postMessage({ id, ok: false, error: message } satisfies RpcResponse);
  }
};
