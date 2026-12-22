// Dedicated Web Worker hosting SQLite WASM (@sqlite.org/sqlite-wasm).
// Primary storage uses OPFS SAHPool (fast synchronous OPFS with zero COOP/COEP header requirements);
// falls back gracefully to in-memory SQLite when OPFS is unavailable (e.g. private browsing).
import sqlite3InitModule, { type Database, type SAHPoolUtil, type Sqlite3Static } from "@sqlite.org/sqlite-wasm";
import { decompress as zstdDecompress } from "fzstd";
import { fold as foldAkk, searchKey as searchKeyAkk } from "../../packs/akk/spelling";
import { fold as foldAng, searchKey as searchKeyAng } from "../../packs/ang/spelling";
import { fold as foldAra, searchKey as searchKeyAra } from "../../packs/ara/spelling";
import { fold as foldChu, searchKey as searchKeyChu } from "../../packs/chu/spelling";
import { fold as foldDeu, searchKey as searchKeyDeu } from "../../packs/deu/spelling";
import { fold as foldEgy, searchKey as searchKeyEgy } from "../../packs/egy/spelling";
import { fold as foldFas, searchKey as searchKeyFas } from "../../packs/fas/spelling";
import { fold as foldFra, searchKey as searchKeyFra } from "../../packs/fra/spelling";
import { fold as foldFro, searchKey as searchKeyFro } from "../../packs/fro/spelling";
import { fold as foldGmh, searchKey as searchKeyGmh } from "../../packs/gmh/spelling";
import { fold as foldGot, searchKey as searchKeyGot } from "../../packs/got/spelling";
import { fold as foldCop, searchKey as searchKeyCop } from "../../packs/cop/spelling";
import { fold as foldGrc, searchKey as searchKeyGrc } from "../../packs/grc/spelling";
import { fold as foldHbo, searchKey as searchKeyHbo } from "../../packs/hbo/spelling";
import { fold as foldIta, searchKey as searchKeyIta } from "../../packs/ita/spelling";
import { fold as foldLat, searchKey as searchKeyLat } from "../../packs/lat/spelling";
import { fold as foldLzh, searchKey as searchKeyLzh } from "../../packs/lzh/spelling";
import { fold as foldNon, searchKey as searchKeyNon } from "../../packs/non/spelling";
import { fold as foldOsp, searchKey as searchKeyOsp } from "../../packs/osp/spelling";
import { fold as foldPli, searchContext as searchContextPli, searchKey as searchKeyPli } from "../../packs/pli/spelling";
import { fold as foldRus, searchKey as searchKeyRus } from "../../packs/rus/spelling";
import { fold as foldSan, searchContext as searchContextSan, searchKey as searchKeySan } from "../../packs/san/spelling";
import type { DictHit } from "../../src/lib/dict";
import { parseMorph } from "../../src/lib/morph";
import { buildWorkOutline } from "../../src/lib/outline";
import {
  assertPackSchemaVersion,
  decodeIdList,
  decodePostings,
  decodeRowSource,
  decodeRowTranslations,
  decodeTokenStream,
  ensureUserDbSchema,
  extractSpanExcerpt,
  extractTokenExcerpt,
  findBlockKey,
  rowLastLineCite,
  SIDE_SEP,
  UNIT_SEP,
  type CatalogCollection,
  type CompressedPackInfo,
  type PackedSiteMeta,
  type PackedWorkMeta,
  type SpanExcerpt,
  type SpanExcerptRow,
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
import { isParadigmSpellingCompatible, type Paradigm } from "../../src/lib/paradigm";
import { MOVED, PACK_CODES, READERS, resolvePackId, type PackId, type ReaderId } from "../../src/sites/registry";
import {
  encodeQuote,
  findOpening,
  findQuote,
  findSide,
  letterText,
  parseQuote,
  quoteAnchor,
  quoteHolds,
  rowOpening,
  rowOpensWith,
  translationText,
  wordSpans,
  type Anchor,
  type AnchorRow,
  type LetterText,
  type TextQuote,
} from "./anchors";
import {
  formatSpanCite,
  isHighlightReviewState,
  MAX_HIGHLIGHT_ROWS,
  MAX_HIGHLIGHT_TOKENS,
  nextHighlightReviewState,
  normalizeTags,
  parseTagsJson,
  type HighlightReviewState,
  type SpanTokenAnalysisInput,
  type SpanTokenInput,
} from "./highlights";
import {
  glossaryPage, indexGlossary, lemmaConcordance, searchWorkHits, searchWorks, type GlossaryIndex,
  type ReferenceEdition, type SearchNote,
} from "./reference-query";
import { renameSavedWords } from "./renames";
import { createStorageGate } from "./storage-gate";
import {
  applyItems,
  cardKey,
  collectChanges,
  itemWords,
  deleteCard as deleteCardRow,
  deleteHighlight as deleteHighlightRow,
  readSyncMeta,
  repushAll,
  resetSyncMeta,
  restoreCard as restoreCardRow,
  restoreHighlight as restoreHighlightRow,
  type StoredCard as CardRow,
  type StoredHighlight as HighlightRow,
  type SyncSql,
} from "./sync-store";
import type {
  AnalysisSummary,
  BookmarkRecord,
  BootInfo,
  CardsElsewhere,
  DecodedRow,
  DueHighlightReviewItem,
  DueReviewItem,
  EditionPassage,
  FormSearchResponse,
  HighlightRecord,
  HighlightReviewSnapshot,
  InstalledPackRecord,
  InstallProgress,
  LemmaDetailData,
  LexiconPage,
  LexiconRow,
  MorphDrillItem,
  MorphDrillSet,
  MyCardRow,
  NoteEntry,
  LanguageSummary,
  MyWordRow,
  MyWordsData,
  OutlineEntry,
  ParadigmDrillItem,
  ParadigmDrillPassage,
  ProgressRecord,
  ReadingRecord,
  ReaderHomeData,
  ReferenceScope,
  ReviewQueueItem,
  ReviewQueueResult,
  ReviewSnapshot,
  RpcRequest,
  RpcResponse,
  SavedCardRecord,
  SearchWork,
  SearchWorkHits,
  SectionVocab,
  SectionWord,
  SpanBreakdownData,
  StartedReview,
  StorageReason,
  StorageResumeResult,
  StudyPassageHit,
  VocabStateRecord,
  VocabSummary,
  WordLookupResult,
  WorkCoverageStats,
  WorkHighlightRecord,
  WorkMetaData,
  WorkRowsChunk,
  WorkSummary,
  WorkerMethodName,
  WorkerMethods,
} from "./protocol";
import {
  buildParadigmDrill,
  computeWorkCoverage,
  createGrammarMatcher,
  foldGloss,
  grammarFeaturesOf,
  inflectionSignature,
  mergeVocabStatusAfterReview,
  morphDrillTier,
  mulberry32,
  newCardDueAt,
  nextSyncTimestamp,
  noUpcomingReviews,
  paradigmDrillTier,
  planBulkVocabChanges,
  rankPassagesIPlusOne,
  resolveCardSegment,
  scheduleReview,
  shuffleInPlace,
  startOfLocalDay,
  summarizeReviewScope,
  trackUpcoming,
  truncateAtWord,
  VOCAB_KNOWN,
  VOCAB_LEARNING,
  VOCAB_NEW,
  vocabFocusAdmits,
  type DrillSource,
  type NewItemIntro,
  type ReviewScopeRow,
  type TokenAnalysisCandidate,
  type VocabStatus,
} from "./study";

let sqlite3: Sqlite3Static;
let poolUtil: SAHPoolUtil | null = null;
let storageMode: "opfs" | "memory" = "memory";
let storageReason: StorageReason | undefined;
let userDb!: Database;

const glossFoldDbs = new WeakSet<Database>();

function ensureFoldGlossSql(db: Database): void {
  if (glossFoldDbs.has(db)) return;
  db.createFunction("fold_gloss", {
    xFunc: (_ctx, val) => (typeof val === "string" ? foldGloss(val) : ""),
    arity: 1,
    deterministic: true,
  });
  glossFoldDbs.add(db);
}

/** Open pack handles keyed by filename (e.g. "corpus-italian.db", "lang-ita.db"). */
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
  /** Unambiguous grammar feature keys the reader's analyses carry (`getGrammarInventory`). */
  grammarInventory: string[] | null;
  /** Every occurrence the last form search matched, so paging through it does not scan again. */
  formSearch: { key: string; matches: { rowId: number; tokIdx: number; analysisId: number }[] } | null;
  /** The footnotes search looks in, folded once. */
  searchNotes: SearchNote[] | null;
}
/** Cached parsed site/works/schema metadata per open corpus DB handle. */
const corpusHandleCache = new Map<string, CorpusHandleCache>();
/** Keep just the last scoped index; filtering or paging must not re-read every lemma in the language. */
let glossaryCache: { key: string; index: GlossaryIndex } | null = null;

const SPELLING_BY_PACK: Readonly<Record<PackId, HydrationSpelling>> = {
  akk: { fold: foldAkk, searchKey: searchKeyAkk },
  ang: { fold: foldAng, searchKey: searchKeyAng },
  ara: { fold: foldAra, searchKey: searchKeyAra },
  chu: { fold: foldChu, searchKey: searchKeyChu },
  cop: { fold: foldCop, searchKey: searchKeyCop },
  deu: { fold: foldDeu, searchKey: searchKeyDeu },
  egy: { fold: foldEgy, searchKey: searchKeyEgy },
  fas: { fold: foldFas, searchKey: searchKeyFas },
  fra: { fold: foldFra, searchKey: searchKeyFra },
  fro: { fold: foldFro, searchKey: searchKeyFro },
  gmh: { fold: foldGmh, searchKey: searchKeyGmh },
  got: { fold: foldGot, searchKey: searchKeyGot },
  grc: { fold: foldGrc, searchKey: searchKeyGrc },
  hbo: { fold: foldHbo, searchKey: searchKeyHbo },
  ita: { fold: foldIta, searchKey: searchKeyIta },
  lat: { fold: foldLat, searchKey: searchKeyLat },
  lzh: { fold: foldLzh, searchKey: searchKeyLzh },
  non: { fold: foldNon, searchKey: searchKeyNon },
  osp: { fold: foldOsp, searchKey: searchKeyOsp },
  pli: { fold: foldPli, searchKey: searchKeyPli, searchContext: searchContextPli },
  rus: { fold: foldRus, searchKey: searchKeyRus },
  san: { fold: foldSan, searchKey: searchKeySan, searchContext: searchContextSan },
};

const DEFAULT_SPELLING: HydrationSpelling = {
  fold: (text) => text.normalize("NFC").toLowerCase(),
  searchKey: (text) => text.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC").toLowerCase(),
};

function spellingForLang(langCode: string): HydrationSpelling {
  const id = resolvePackId(langCode);
  return id ? SPELLING_BY_PACK[id] : DEFAULT_SPELLING;
}

function foldForLang(langCode: string, text: string): string {
  return spellingForLang(langCode).fold(text);
}

// Small LRU cache for inflated dictionary / paradigm blocks, capped by inflated bytes because
// language blocks (256 KB) are larger than corpus blocks (64 KB).
const BLOCK_CACHE_BYTES = 8 * 1024 * 1024;
const blockCache = new Map<string, { block: Record<string, unknown>; bytes: number }>();
let blockCacheBytes = 0;
const textDecoder = new TextDecoder();

function emitProgress(progress: InstallProgress): void {
  self.postMessage({ event: "progress", progress } satisfies RpcResponse);
}

/**
 * Pipes bytes through a (de)compression stream by writing them straight to it, where a `Blob` source would copy them
 * first. A failure errors the readable side, which `arrayBuffer()` rethrows; the writer's copy of it is dropped.
 */
async function transformBytes(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  writer.write(bytes as Uint8Array<ArrayBuffer>).then(() => writer.close()).catch(() => {});
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

// Compression streams settle on microtasks, so a hydration would otherwise hold the worker's task queue for its whole
// run and stall the next pack's download (installPacks) until it ends. A MessageChannel round trip yields one task
// without setTimeout's nested-timer clamp.
const yieldChannel = new MessageChannel();
const yieldWaiters: (() => void)[] = [];
yieldChannel.port1.onmessage = () => yieldWaiters.shift()?.();

/** Compresses one dictionary/paradigm block during an install, first letting queued tasks (download reads) run. */
async function deflateRaw(raw: Uint8Array): Promise<Uint8Array> {
  const { promise, resolve } = Promise.withResolvers<void>();
  yieldWaiters.push(resolve);
  yieldChannel.port2.postMessage(null);
  await promise;
  return transformBytes(raw, new CompressionStream("deflate-raw"));
}

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  return transformBytes(compressed, new DecompressionStream("deflate-raw"));
}

async function sha256Hex(data: Uint8Array): Promise<string | null> {
  if (!globalThis.crypto?.subtle) return null;
  const digest = await crypto.subtle.digest("SHA-256", data as Uint8Array<ArrayBuffer>);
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

/** A database as sync-store.ts reads and writes it. */
function syncSqlOf(db: Database): SyncSql {
  return { rows: (sql, bind) => queryRows(db, sql, bind), exec: (sql, bind) => execSql(db, sql, bind) };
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
  glossaryCache = null;
  packMetaCache.delete(file);
  corpusHandleCache.delete(file);
  paraCellKeysCache.delete(file);
  blockBoundariesCache.delete(`${file}:dict_blocks`);
  blockBoundariesCache.delete(`${file}:para_blocks`);
  for (const [key, entry] of blockCache) {
    if (key.startsWith(`${file}:`)) {
      blockCache.delete(key);
      blockCacheBytes -= entry.bytes;
    }
  }
}

function invalidateFormSearchCache(langCode?: string): void {
  for (const ctx of corpusHandleCache.values()) {
    if (!langCode || ctx.meta.lang_code === langCode) ctx.formSearch = null;
  }
}

function validateOpenPack(file: string, db: Database): Record<string, string> {
  let meta: Record<string, string>;
  try {
    meta = readMetaMap(db);
  } catch {
    assertPackSchemaVersion(file, undefined);
    throw new Error(`Pack "${file}" is missing metadata`);
  }
  assertPackSchemaVersion(file, meta.schema_version);
  return meta;
}

/** A corpus DB being created has no meta table yet; an existing one must carry a schema this build understands. */
function validateExistingCorpusPack(file: string, db: Database): void {
  const hasMeta = queryOne<{ name: string }>(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'meta'");
  if (!hasMeta) return;
  validateOpenPack(file, db);
}

function ensureJournaled(db: Database): void {
  db.exec("PRAGMA journal_mode = DELETE");
  db.exec("PRAGMA synchronous = NORMAL");
}

function getPackDb(file: string): Database {
  const cached = openPacks.get(file);
  if (cached) return cached;
  if (!hasPackFile(file)) throw new Error(`Pack "${file}" is not installed`);
  const db = poolUtil
    ? new poolUtil.OpfsSAHPoolDb(`/${file}`)
    : openMemoryDbFromBytes(memoryPackBytes.get(file)!);
  try {
    packMetaCache.set(file, validateOpenPack(file, db));
  } catch (err) {
    db.close();
    throw err;
  }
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
  cached = { meta, site, worksList, worksById, worksBySlug, hasSearchKey, lexiconTotals: null, grammarInventory: null, formSearch: null, searchNotes: null };
  corpusHandleCache.set(file, cached);
  return cached;
}

function referenceEdition(readerId: string): ReferenceEdition {
  const file = `corpus-${readerId}.db`;
  const cache = getCorpusCache(file);
  const { meta, site, worksById, hasSearchKey } = cache;
  return {
    readerId, sql: wasmSqlTarget(getPackDb(file)), worksById, sides: site.sides,
    hasFts: meta.fts_included === "1", hasSearchKey, spelling: spellingForLang(meta.lang_code!), cache,
  };
}

const referenceEditions = ({ readerId, readerIds }: ReferenceScope): ReferenceEdition[] =>
  (readerIds ?? [readerId]).map(referenceEdition);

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
  if (existing && (poolUtil || !memoryPackBytes.has(file))) {
    validateExistingCorpusPack(file, existing);
    ensureJournaled(existing);
    return existing;
  }

  let db: Database;
  if (poolUtil) {
    if (!getOpfsFiles().has(`/${file}`)) {
      const needed = Number(poolUtil.getFileCount()) + 6;
      if (Number(poolUtil.getCapacity()) < needed) {
        await poolUtil.reserveMinimumCapacity(needed);
      }
    }
    db = new poolUtil.OpfsSAHPoolDb(`/${file}`);
    cachedOpfsFiles = null;
  } else if (memoryPackBytes.has(file)) {
    // In memory mode, openMemoryDbFromBytes(readonly) cannot be mutated: reopen resizeable.
    db = openMemoryDbFromBytes(memoryPackBytes.get(file)!, true);
  } else {
    db = new sqlite3.oo1.DB(":memory:", "ct");
  }

  try {
    validateExistingCorpusPack(file, db);
    ensureJournaled(db);
  } catch (err) {
    db.close();
    throw err;
  }
  existing?.close();
  memoryPackBytes.delete(file);
  openPacks.set(file, db);
  return db;
}

async function storePackBytes(file: string, bytes: Uint8Array): Promise<number> {
  const probe = openMemoryDbFromBytes(bytes);
  try {
    validateOpenPack(file, probe);
  } finally {
    probe.close();
  }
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

/** Hydrates a `CRPK` wire pack directly into a local OPFS (or in-memory) SQLite DB and returns its byte size. */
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
      // The new copy is written in place: unlist the pack first, so an update killed midway is offered and retried.
      execSql(userDb, "DELETE FROM installed_packs WHERE file = ?", [file]);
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
          const db = getPackDb(row.file);
          const meta = getPackMeta(row.file, db);
          // Site metadata sync can grow the database after the installer records its size.
          if (meta.site_sha256) row.bytes = dbByteSize(db);
          const rawCols = meta.installed_collections;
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

function isWorkInPacks(corpusId: string, workSlug: string): boolean {
  const corpusFile = `corpus-${corpusId}.db`;
  if (!hasPackFile(corpusFile)) return false;
  try {
    return getCorpusCache(corpusFile).worksBySlug.has(workSlug);
  } catch {
    return false;
  }
}

/** Rows in a work whose pack is installed. */
function rowCountOf(corpusId: string, workSlug: string): number {
  const corpusFile = `corpus-${corpusId}.db`;
  const { id } = getCorpusCache(corpusFile).worksBySlug.get(workSlug)!;
  return queryOne<{ n: number }>(getPackDb(corpusFile), "SELECT COUNT(*) AS n FROM rows WHERE work_id = ?", [id])!.n;
}

/** SQL condition on cards `c`: a word card leaves review while its word is Known, and comes back if the word does. */
const IN_REVIEW = `NOT (c.kind = 'word' AND EXISTS (SELECT 1 FROM vocab kv WHERE kv.lang = c.lang AND kv.lemma = c.lemma `
  + `AND kv.homograph = c.homograph AND kv.status = ${VOCAB_KNOWN}))`;

function getDueReviewCount(): number {
  const now = Date.now();
  const cardRows = queryRows<{ corpus_id: string; work_slug: string }>(
    userDb,
    `SELECT c.corpus_id, c.work_slug FROM cards c WHERE (c.due_at IS NULL OR c.due_at <= ?) AND c.placed IS NOT 0 AND ${IN_REVIEW}`,
    [now],
  );
  const hlRows = queryRows<{ corpus_id: string; work_slug: string }>(
    userDb,
    "SELECT corpus_id, work_slug FROM highlights WHERE review_state = 'active' AND placed IS NOT 0 AND (due_at IS NULL OR due_at <= ?)",
    [now],
  );
  return cardRows.filter((r) => isWorkInPacks(r.corpus_id, r.work_slug)).length
    + hlRows.filter((r) => isWorkInPacks(r.corpus_id, r.work_slug)).length;
}

/**
 * SQL for when a card or highlight first became due, the day whose allowance of new cards it took. `introduced_at`
 * is NULL for rows from before it existed and for ones synced from another device; those derive it: an unreviewed row
 * is still due as it began, a reviewed one counts from its creation.
 */
const INTRODUCED_AT = "COALESCE(introduced_at, CASE WHEN reviewed_at IS NULL THEN due_at ELSE created_at END)";

/** SQL assignment for a card or highlight's UPDATE on review: its first review pins the introduction the new due time replaces. */
const KEEP_INTRODUCED_AT = "introduced_at = COALESCE(introduced_at, CASE WHEN reviewed_at IS NULL THEN due_at END)";

/**
 * What takes part in the daily allowance of new cards, across languages: cards still in review and active phrases not
 * yet reviewed, and any card or phrase, reviewed or not, introduced since today began. Items reviewed on earlier days
 * no longer count.
 */
function newItemIntros(now: number): NewItemIntro[] {
  const dayStart = startOfLocalDay(now);
  const cards = queryRows<{ intro: number; reviewed: number }>(
    userDb,
    `SELECT ${INTRODUCED_AT} AS intro, reviewed_at IS NOT NULL AS reviewed FROM cards c `
    + `WHERE (reviewed_at IS NULL AND placed IS NOT 0 AND ${INTRODUCED_AT} IS NOT NULL AND ${IN_REVIEW}) `
    + `OR (reviewed_at IS NOT NULL AND ${INTRODUCED_AT} >= ?)`,
    [dayStart],
  );
  const highlights = queryRows<{ intro: number; reviewed: number }>(
    userDb,
    `SELECT ${INTRODUCED_AT} AS intro, reviewed_at IS NOT NULL AS reviewed FROM highlights `
    + `WHERE (reviewed_at IS NULL AND placed IS NOT 0 AND review_state = 'active' AND ${INTRODUCED_AT} IS NOT NULL) `
    + `OR (reviewed_at IS NOT NULL AND ${INTRODUCED_AT} >= ?)`,
    [dayStart],
  );
  return [...cards, ...highlights].map((r) => ({ introducedAt: r.intro, reviewed: r.reviewed === 1 }));
}

/** Both automatic and explicit saves share the daily allowance and revive the exact token's sync identity. */
function createCard(input: Parameters<WorkerMethods["saveCard"]>[0], now: number): SavedCardRecord {
  const { lang, lemma, homograph, corpusId, workSlug, cite, tokIdx, kind, morphUd, userNote } = input;
  const dueAt = newCardDueAt(now, newItemIntros(now));
  const key = cardKey({ lang, lemma, homograph, corpus_id: corpusId, work_slug: workSlug, cite, tok_idx: tokIdx, kind });
  const tombstone = queryOne<{ at: number }>(userDb, "SELECT at FROM card_tombstones WHERE key = ?", [key]);
  const changedAt = nextSyncTimestamp(now, tombstone?.at);
  const quote = quoteInWork(corpusId, workSlug, null, { startCite: cite, startTok: tokIdx, endCite: cite, endTok: tokIdx });
  const row = queryOne<CardRow>(
    userDb,
    "INSERT INTO cards (lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, kind, morph_ud, user_note, due_at, introduced_at, created_at, changed_at, quote, edited_at, scheduled_at, placed) "
    + `VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1) RETURNING ${CARD_COLUMNS}`,
    [
      lang, lemma, homograph, corpusId, workSlug, cite, tokIdx, kind, morphUd, userNote?.trim() || null, dueAt, dueAt, now, changedAt,
      quote && encodeQuote(quote), userNote?.trim() ? changedAt : 0, changedAt,
    ],
  )!;
  if (tombstone) execSql(userDb, "DELETE FROM card_tombstones WHERE key = ?", [key]);
  return cardRecord(row);
}

// ---------------------------------------------------------------------------------------------------------------
// Keeping saved items on their words when a text is rebuilt (anchors.ts)

/** A work's rows as quotes see them: the original, or the translation `side` names (none when the edition has dropped it). */
function anchorRows(
  corpusFile: string, workId: number, side: string | null, fromOrd = 0, toOrd = Number.MAX_SAFE_INTEGER,
): AnchorRow[] {
  const corpusDb = getPackDb(corpusFile);
  const range = "FROM rows WHERE work_id = ? AND ord BETWEEN ? AND ? ORDER BY ord";
  if (side === null) {
    return queryRows<{ cite: string; src_text: string; tok_blob: Uint8Array }>(
      corpusDb, `SELECT cite, src_text, tok_blob ${range}`, [workId, fromOrd, toOrd],
    ).map((r) => ({ cite: r.cite, text: r.src_text, tokBlob: asBytes(r.tok_blob) }));
  }
  const index = getCorpusCache(corpusFile).site.sides.filter((s) => s.role === "translation").findIndex((s) => s.id === side);
  if (index < 0) return [];
  return queryRows<{ cite: string; tr_text: string | null }>(
    corpusDb, `SELECT cite, tr_text ${range}`, [workId, fromOrd, toOrd],
  ).map((r) => ({ cite: r.cite, text: translationText(r.tr_text?.split(SIDE_SEP)[index] ?? "") }));
}

function rowOrd(corpusDb: Database, workId: number, cite: string): number | undefined {
  return queryOne<{ ord: number }>(corpusDb, "SELECT ord FROM rows WHERE work_id = ? AND cite = ?", [workId, cite])?.ord;
}

/** The rows an anchor spans with one more on each side for context, or none when it names no rows of the work. */
function rowsAround(corpusFile: string, workId: number, side: string | null, anchor: Anchor): AnchorRow[] {
  const corpusDb = getPackDb(corpusFile);
  const start = rowOrd(corpusDb, workId, anchor.startCite);
  const end = rowOrd(corpusDb, workId, anchor.endCite);
  if (start === undefined || end === undefined || end < start || end - start >= MAX_HIGHLIGHT_ROWS) return [];
  return anchorRows(corpusFile, workId, side, start - 1, end + 1);
}

/** The quote for words being saved now. */
function quoteInWork(corpusId: string, workSlug: string, side: string | null, anchor: Anchor): TextQuote | null {
  const corpusFile = `corpus-${corpusId}.db`;
  const work = getCorpusCache(corpusFile).worksBySlug.get(workSlug);
  return work ? quoteAnchor(rowsAround(corpusFile, work.id, side, anchor), anchor) : null;
}

/** The stored opening words of a row being bookmarked or read now. */
function openingInWork(corpusId: string, workSlug: string, cite: string): string | null {
  // A removed bookmark can be restored while its edition is off the device.
  if (!isWorkInPacks(corpusId, workSlug)) return null;
  const corpusFile = `corpus-${corpusId}.db`;
  const work = getCorpusCache(corpusFile).worksBySlug.get(workSlug);
  const row = work && queryOne<{ src_text: string }>(
    getPackDb(corpusFile), "SELECT src_text FROM rows WHERE work_id = ? AND cite = ?", [work.id, cite],
  );
  return (row && rowOpening(row.src_text)) || null;
}

/**
 * Finds the words of every saved item not yet checked against the texts on this device, moving the ones a rebuild
 * moved and marking the ones it no longer has. Items saved before quotes were kept get theirs from the text they
 * point into, so this must run on the installed texts before any of them is replaced.
 */
function placeSavedItems(): void {
  type Item = { corpus_id: string; work_slug: string; quote: string | null };
  type CardItem = Item & { id: number; cite: string; tok_idx: number; origin: string | null };
  type HighlightItem = Item & {
    id: string; start_cite: string; start_tok: number; end_cite: string; end_tok: number; origin: string | null;
    side: string | null;
  };
  type PlaceItem = Item & { cite: string };
  const cards = queryRows<CardItem>(userDb, "SELECT id, corpus_id, work_slug, cite, tok_idx, quote, origin FROM cards WHERE placed IS NULL");
  const highlights = queryRows<HighlightItem>(
    userDb,
    "SELECT id, corpus_id, work_slug, start_cite, start_tok, end_cite, end_tok, quote, origin, side FROM highlights WHERE placed IS NULL",
  );
  const bookmarks = queryRows<PlaceItem>(userDb, "SELECT corpus_id, work_slug, cite, quote FROM bookmarks WHERE quote IS NULL");
  const progress = queryRows<PlaceItem>(userDb, "SELECT corpus_id, work_slug, last_cite AS cite, quote FROM progress WHERE quote IS NULL");
  if (!cards.length && !highlights.length && !bookmarks.length && !progress.length) return;

  const texts = new Map<string, LetterText>();
  // An older app rewrites a phrase on a translation without its side; the quoted words still tell which it was.
  const lostSide = (item: Item, at: Anchor) => {
    const quote = parseQuote(item.quote);
    if (!quote) return null;
    const corpusFile = `corpus-${item.corpus_id}.db`;
    const { site, worksBySlug } = getCorpusCache(corpusFile);
    const workId = worksBySlug.get(item.work_slug)!.id;
    return findSide(site.sides.filter((s) => s.role === "translation").map(({ id }) => ({
      id,
      around: rowsAround(corpusFile, workId, id, at),
      whole: () => letterText(anchorRows(corpusFile, workId, id)),
    })), at, quote);
  };
  const place = (item: Item, at: Anchor, side: string | null = null): { quote: string | null; at: Anchor | null } | null => {
    if (!isWorkInPacks(item.corpus_id, item.work_slug)) return null;
    const corpusFile = `corpus-${item.corpus_id}.db`;
    const workId = getCorpusCache(corpusFile).worksBySlug.get(item.work_slug)!.id;
    const around = rowsAround(corpusFile, workId, side, at);
    const quote = parseQuote(item.quote);
    if (!quote) {
      const found = quoteAnchor(around, at);
      return { quote: found && encodeQuote(found), at: found && at };
    }
    // The same words, as this text prints them: lists show the quote.
    if (quoteHolds(around, at, quote)) return { quote: encodeQuote(quoteAnchor(around, at)!), at };
    const key = `${item.corpus_id}\0${workId}\0${side ?? ""}`;
    let text = texts.get(key);
    if (!text) texts.set(key, text = letterText(anchorRows(corpusFile, workId, side)));
    return { quote: item.quote, at: findQuote(text, quote) };
  };

  let quoted = false;
  userDb.exec("BEGIN");
  try {
    for (const c of cards) {
      const res = place(c, { startCite: c.cite, startTok: c.tok_idx, endCite: c.cite, endTok: c.tok_idx });
      if (!res) continue;
      quoted ||= c.quote === null && res.quote !== null;
      const origin = c.origin ?? JSON.stringify([c.cite, c.tok_idx]);
      const cite = res.at?.startCite ?? c.cite;
      const tokIdx = res.at?.startTok ?? c.tok_idx;
      execSql(
        userDb,
        "UPDATE cards SET cite = ?, tok_idx = ?, quote = ?, origin = ?, placed = ? WHERE id = ?",
        [cite, tokIdx, res.quote, origin === JSON.stringify([cite, tokIdx]) ? null : origin, res.at ? 1 : 0, c.id],
      );
    }
    for (const h of highlights) {
      const was: Anchor = { startCite: h.start_cite, startTok: h.start_tok, endCite: h.end_cite, endTok: h.end_tok };
      const res = place(h, was, h.side);
      if (!res) continue;
      const translated = !res.at && h.side === null ? lostSide(h, was) : null;
      if (translated) {
        execSql(userDb, "UPDATE highlights SET side = ?, review_state = 'paused' WHERE id = ?", [translated.side, h.id]);
      }
      quoted ||= translated !== null || (h.quote === null && res.quote !== null);
      const found = translated?.at ?? res.at;
      const origin = h.origin ?? JSON.stringify([was.startCite, was.startTok, was.endCite, was.endTok]);
      const at = found ?? was;
      const here = [at.startCite, at.startTok, at.endCite, at.endTok];
      execSql(
        userDb,
        "UPDATE highlights SET start_cite = ?, start_tok = ?, end_cite = ?, end_tok = ?, quote = ?, origin = ?, placed = ? WHERE id = ?",
        [...here, res.quote, origin === JSON.stringify(here) ? null : origin, found ? 1 : 0, h.id],
      );
    }
    for (const b of bookmarks) {
      if (!isWorkInPacks(b.corpus_id, b.work_slug)) continue;
      execSql(
        userDb,
        "UPDATE bookmarks SET quote = ? WHERE corpus_id = ? AND work_slug = ? AND cite = ?",
        [openingInWork(b.corpus_id, b.work_slug, b.cite), b.corpus_id, b.work_slug, b.cite],
      );
    }
    for (const p of progress) {
      if (!isWorkInPacks(p.corpus_id, p.work_slug)) continue;
      execSql(
        userDb,
        "UPDATE progress SET quote = ? WHERE corpus_id = ? AND work_slug = ?",
        [openingInWork(p.corpus_id, p.work_slug, p.cite), p.corpus_id, p.work_slug],
      );
    }
    userDb.exec("COMMIT");
  } catch (err) {
    userDb.exec("ROLLBACK");
    throw err;
  }
  if (quoted) repushAll(syncSqlOf(userDb));
}

/** The installed corpus packs and their versions, as of the last time saved words were moved to their entries. */
const WORDS_CHECKED = "words_checked";
const corpusVersions = (): string[] =>
  queryRows<{ file: string; sha256: string }>(userDb, "SELECT file, sha256 FROM installed_packs WHERE kind = 'corpus'")
    .map((p) => `${p.file}:${p.sha256}`);
const markWordsChecked = (): void =>
  execSql(userDb, "INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", [WORDS_CHECKED, corpusVersions().join(" ")]);
/** Whether a corpus has been installed or replaced since, by this app or an older one. */
function wordsUnchecked(): boolean {
  const checked = new Set(queryOne<{ v: string }>(userDb, "SELECT v FROM meta WHERE k = ?", [WORDS_CHECKED])?.v.split(" "));
  return corpusVersions().some((version) => !checked.has(version));
}

/** Moves saved words whose entries the installed texts now spell differently (renames.ts); `pulled` limits to those. */
function moveSavedWords(pulled?: ReadonlySet<string>): void {
  const editions = queryRows<{ file: string; pack_id: string }>(userDb, "SELECT file, pack_id FROM installed_packs WHERE kind = 'corpus'")
    .filter((p) => hasPackFile(p.file))
    .map((p) => ({ reader: p.pack_id, lang: getPackMeta(p.file).lang_code!, db: syncSqlOf(getPackDb(p.file)) }));
  const { moved, unresolved } = renameSavedWords(syncSqlOf(userDb), editions, spellingForLang, pulled);
  if (unresolved) console.warn(`[glossa] ${unresolved} saved words have no single entry in these texts and were left as they were`);
  if (moved) invalidateFormSearchCache();
  if (!pulled) markWordsChecked();
}

/** Checks a reader's saved items against the text just installed for it. */
function replaceSavedItems(corpusId: string): void {
  execSql(userDb, "UPDATE cards SET placed = NULL WHERE corpus_id = ?", [corpusId]);
  execSql(userDb, "UPDATE highlights SET placed = NULL WHERE corpus_id = ?", [corpusId]);
  placeSavedItems();

  const corpusFile = `corpus-${corpusId}.db`;
  const corpusDb = getPackDb(corpusFile);
  const texts = new Map<number, LetterText>();
  // The row a bookmark or reading place now belongs to, when it is another than the one it names.
  const movedTo = (workSlug: string, cite: string, quote: string): { cite: string; ord: number } | null => {
    const work = getCorpusCache(corpusFile).worksBySlug.get(workSlug);
    if (!work) return null;
    const here = queryOne<{ src_text: string }>(corpusDb, "SELECT src_text FROM rows WHERE work_id = ? AND cite = ?", [work.id, cite]);
    if (here && rowOpensWith(here.src_text, quote)) return null;
    let text = texts.get(work.id);
    if (!text) texts.set(work.id, text = letterText(anchorRows(corpusFile, work.id, null)));
    const row = findOpening(text, quote);
    return row && row.cite !== cite ? { cite: row.cite, ord: rowOrd(corpusDb, work.id, row.cite)! } : null;
  };
  for (const b of queryRows<{ work_slug: string; cite: string; quote: string }>(
    userDb, "SELECT work_slug, cite, quote FROM bookmarks WHERE corpus_id = ? AND quote IS NOT NULL", [corpusId],
  )) {
    const to = movedTo(b.work_slug, b.cite, b.quote);
    if (to) execSql(userDb, "UPDATE OR REPLACE bookmarks SET cite = ? WHERE corpus_id = ? AND work_slug = ? AND cite = ?", [to.cite, corpusId, b.work_slug, b.cite]);
  }
  for (const p of queryRows<{ work_slug: string; last_cite: string; quote: string }>(
    userDb, "SELECT work_slug, last_cite, quote FROM progress WHERE corpus_id = ? AND quote IS NOT NULL", [corpusId],
  )) {
    const to = movedTo(p.work_slug, p.last_cite, p.quote);
    // Row numbers changed with the rows, so how far the reader got is known only as far as this place.
    if (to) execSql(userDb, "UPDATE progress SET last_cite = ?, furthest_ord = ? WHERE corpus_id = ? AND work_slug = ?", [to.cite, to.ord, corpusId, p.work_slug]);
  }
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
  let entry = blockCache.get(cacheKey);
  if (!entry) {
    const hit = queryOne<{ body: Uint8Array }>(db, `SELECT body FROM ${table} WHERE first_fold = ?`, [firstFold]);
    if (!hit) return null;
    const raw = await inflateRaw(asBytes(hit.body));
    // A concurrent lookup may have filled this key while we inflated; keep the byte count exact.
    entry = blockCache.get(cacheKey)
      ?? { block: JSON.parse(textDecoder.decode(raw)) as Record<string, unknown>, bytes: raw.byteLength };
    if (!blockCache.has(cacheKey)) {
      for (const [oldKey, old] of blockCache) {
        if (blockCacheBytes + entry.bytes <= BLOCK_CACHE_BYTES) break;
        blockCache.delete(oldKey);
        blockCacheBytes -= old.bytes;
      }
      blockCache.set(cacheKey, entry);
      blockCacheBytes += entry.bytes;
    }
  } else {
    // Refresh LRU recency — zero SQL queries or WASM blob copies on warm hits.
    blockCache.delete(cacheKey);
    blockCache.set(cacheKey, entry);
  }
  const block = entry.block;
  if (!Object.hasOwn(block, foldKey)) return null;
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
    try {
      if (getPackMeta(file).code === langCode) return file;
    } catch {
      // Ignore incompatible/unreadable unrelated language packs while searching for a match.
    }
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

/** `lemma\0homograph` of every word with a review card (either kind, at any passage); such a word is never New. */
function loadCardLemmaKeys(langCode: string): Set<string> {
  return new Set(
    queryRows<{ lemma: string; homograph: string }>(
      userDb, "SELECT DISTINCT lemma, homograph FROM cards WHERE lang = ?", [langCode],
    ).map((r) => `${r.lemma}\0${r.homograph}`),
  );
}

/** Grammar feature key -> status for the features a learner tracks in this language (status-0 rows record a reset). */
function loadGrammarStatuses(langCode: string): Record<string, VocabStatus> {
  const out: Record<string, VocabStatus> = {};
  for (const r of queryRows<{ feat: string; status: number }>(userDb, "SELECT feat, status FROM grammar WHERE lang = ? AND status <> 0", [langCode])) {
    out[r.feat] = r.status as VocabStatus;
  }
  return out;
}

function firstTranslationText(trText: string | null): string | null {
  if (!trText) return null;
  return trText.split(SIDE_SEP).find(Boolean)?.replaceAll(UNIT_SEP, " ").replace(/\n+/g, " ").trim() ?? null;
}

/** A row's translation (its first side) with its breaks kept: each unit and verse line on a line of its own. */
function rowTranslationText(trText: string | null): string | null {
  const side = trText?.split(SIDE_SEP).find(Boolean);
  return side?.replaceAll(UNIT_SEP, "\n").replace(/[^\S\n]*\n[^\S\n]*/g, "\n").replace(/\n{2,}/g, "\n").trim() || null;
}

/**
 * The passage a row-level translation covers, as a learner reads a citation ("Il. 1.1–32"): from the row's citation
 * to its last numbered line. A row is the finest unit the corpus translates.
 */
function rowPassageRef(meta: PackedWorkMeta, rowCite: string, layoutJson: string | null): string {
  return formatSpanCite(meta, rowCite, rowLastLineCite(rowCite, layoutJson));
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

const CARD_COLUMNS = "id, lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, kind, morph_ud, user_note, "
  + "due_at, stability, difficulty, reviewed_at, created_at, quote, origin, placed, edited_at, scheduled_at";

const HIGHLIGHT_COLUMNS = "id, lang, corpus_id, work_slug, start_cite, start_tok, end_cite, end_tok, note, tags_json, "
  + "review_state, due_at, stability, difficulty, reviewed_at, created_at, quote, origin, placed, side, edited_at, scheduled_at";

function highlightRecord(h: HighlightRow): HighlightRecord {
  return {
    id: h.id,
    lang: h.lang,
    corpusId: h.corpus_id,
    workSlug: h.work_slug,
    startCite: h.start_cite,
    startTok: h.start_tok,
    endCite: h.end_cite,
    endTok: h.end_tok,
    note: h.note,
    tags: parseTagsJson(h.tags_json),
    reviewState: isHighlightReviewState(h.review_state) ? h.review_state : "active",
    dueAt: h.due_at,
    stability: h.stability,
    difficulty: h.difficulty,
    reviewedAt: h.reviewed_at,
    createdAt: h.created_at,
    quote: parseQuote(h.quote),
    placed: h.placed !== 0,
    side: h.side,
  };
}

function glossReadingFor(langCode: string | undefined, gloss: string | null | undefined): string | undefined {
  if (!gloss || !(langCode === "lzh" || langCode?.startsWith("lzh-"))) return undefined;
  const sep = gloss.indexOf(" · ");
  const candidate = sep > 0 ? gloss.slice(0, sep).trim() : gloss.trim();
  if (candidate && (sep > 0 || (!/\s/.test(candidate) && /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹḿ]/u.test(candidate)))) {
    return candidate;
  }
  return undefined;
}

interface LoadedSpanRows {
  startOrd: number;
  endOrd: number;
  rows: (SpanExcerptRow & { ord: number; trText: string | null; tokBlob: Uint8Array })[];
  translation: string | null;
  /** First citation and last line citation of the rows `translation` came from, when it exists. */
  translationCites: { from: string; to: string } | null;
}

function loadSpanRows(
  corpusDb: Database,
  workId: number,
  startCite: string,
  endCite: string,
): LoadedSpanRows | null {
  const startRow = queryOne<{ ord: number }>(corpusDb, "SELECT ord FROM rows WHERE work_id = ? AND cite = ?", [workId, startCite]);
  if (!startRow) return null;
  const endRow = endCite === startCite
    ? startRow
    : queryOne<{ ord: number }>(corpusDb, "SELECT ord FROM rows WHERE work_id = ? AND cite = ?", [workId, endCite]);
  if (!endRow || endRow.ord < startRow.ord || endRow.ord - startRow.ord >= MAX_HIGHLIGHT_ROWS) return null;

  const raw = queryRows<{
    ord: number;
    cite: string;
    continues: number;
    src_text: string;
    tr_text: string | null;
    layout_json: string | null;
    tok_blob: Uint8Array;
  }>(
    corpusDb,
    "SELECT ord, cite, continues, src_text, tr_text, layout_json, tok_blob "
    + "FROM rows WHERE work_id = ? AND ord BETWEEN ? AND ? ORDER BY ord",
    [workId, startRow.ord, endRow.ord],
  );
  if (!raw.length) return null;
  const rows = raw.map((r) => {
    const tokBlob = asBytes(r.tok_blob);
    return {
      ord: r.ord,
      cite: r.cite,
      continues: r.continues === 1,
      srcText: r.src_text,
      trText: r.tr_text,
      layoutJson: r.layout_json,
      tokBlob,
      tokens: decodeTokenStream(tokBlob),
    };
  });
  const trParts: string[] = [];
  let translationCites = null as LoadedSpanRows["translationCites"];
  for (const r of rows) {
    const tr = rowTranslationText(r.trText);
    if (!tr) continue;
    if (!trParts.length) trParts.push(tr);
    else trParts.push((r.continues ? " " : "\n") + tr);
    translationCites = { from: translationCites?.from ?? r.cite, to: rowLastLineCite(r.cite, r.layoutJson) };
  }
  return {
    startOrd: startRow.ord,
    endOrd: endRow.ord,
    rows,
    translation: trParts.length ? trParts.join("") : null,
    translationCites,
  };
}

/** The `translationRef` field a span's consumers carry beside its translation text. */
function spanTranslationRef(meta: PackedWorkMeta, span: LoadedSpanRows): { translationRef?: string } {
  return span.translationCites ? { translationRef: formatSpanCite(meta, span.translationCites.from, span.translationCites.to) } : {};
}

function resolveWorkHighlights(
  corpusDb: Database,
  workId: number,
  corpusId: string,
  workSlug: string,
): WorkHighlightRecord[] {
  const raw = queryRows<HighlightRow>(
    userDb,
    `SELECT ${HIGHLIGHT_COLUMNS} FROM highlights WHERE corpus_id = ? AND work_slug = ? AND placed IS NOT 0 ORDER BY created_at`,
    [corpusId, workSlug],
  );
  if (!raw.length) return [];
  const cites = [...new Set(raw.flatMap((h) => [h.start_cite, h.end_cite]))];
  const ordByCite = new Map<string, number>();
  for (let i = 0; i < cites.length; i += 400) {
    const slice = cites.slice(i, i + 400);
    for (const r of queryRows<{ cite: string; ord: number }>(
      corpusDb,
      `SELECT cite, ord FROM rows WHERE work_id = ? AND cite IN (${slice.map(() => "?").join(",")})`,
      [workId, ...slice],
    )) {
      ordByCite.set(r.cite, r.ord);
    }
  }
  const out: WorkHighlightRecord[] = [];
  for (const h of raw) {
    const startOrd = ordByCite.get(h.start_cite);
    const endOrd = ordByCite.get(h.end_cite);
    if (startOrd === undefined || endOrd === undefined || endOrd < startOrd) continue;
    out.push({ ...highlightRecord(h), startOrd, endOrd });
  }
  return out;
}

function attachHighlightOrds(rec: HighlightRecord): WorkHighlightRecord {
  const corpusFile = `corpus-${rec.corpusId}.db`;
  if (hasPackFile(corpusFile)) {
    const corpusDb = getPackDb(corpusFile);
    const work = getCorpusCache(corpusFile).worksBySlug.get(rec.workSlug);
    if (work) {
      const startOrd = queryOne<{ ord: number }>(corpusDb, "SELECT ord FROM rows WHERE work_id = ? AND cite = ?", [work.id, rec.startCite])?.ord ?? 0;
      const endOrd = rec.endCite === rec.startCite
        ? startOrd
        : (queryOne<{ ord: number }>(corpusDb, "SELECT ord FROM rows WHERE work_id = ? AND cite = ?", [work.id, rec.endCite])?.ord ?? startOrd);
      return { ...rec, startOrd, endOrd };
    }
  }
  return { ...rec, startOrd: 0, endOrd: 0 };
}

function countSpanTokens(rows: readonly SpanExcerptRow[], startTok: number, endTok: number): number {
  if (!rows.length) return 0;
  if (rows.length === 1) return endTok >= startTok ? endTok - startTok + 1 : 0;
  let total = Math.max(0, rows[0]!.tokens.length - startTok);
  for (let i = 1; i < rows.length - 1; i++) total += rows[i]!.tokens.length;
  total += Math.min(rows[rows.length - 1]!.tokens.length, endTok + 1);
  return total;
}

function validateSpanBounds(span: LoadedSpanRows | null, startTok: number, endTok: number): asserts span is LoadedSpanRows {
  if (!span || !extractSpanExcerpt(span.rows, startTok, endTok)) {
    throw new Error("Invalid highlight span bounds");
  }
  const tokCount = countSpanTokens(span.rows, startTok, endTok);
  if (tokCount < 1 || tokCount > MAX_HIGHLIGHT_TOKENS) {
    throw new Error(`Highlight spans can cover at most ${MAX_HIGHLIGHT_TOKENS} words`);
  }
}

function generateHighlightId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `hl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function cardRecord(c: CardRow): SavedCardRecord {
  return {
    id: c.id,
    lang: c.lang,
    lemma: c.lemma,
    homograph: c.homograph,
    corpusId: c.corpus_id,
    workSlug: c.work_slug,
    cite: c.cite,
    tokIdx: c.tok_idx,
    kind: c.kind === "form" ? "form" : "word",
    morphUd: c.morph_ud,
    userNote: c.user_note,
    dueAt: c.due_at,
    stability: c.stability,
    difficulty: c.difficulty,
    reviewedAt: c.reviewed_at,
    createdAt: c.created_at,
    quote: parseQuote(c.quote),
    placed: c.placed !== 0,
  };
}

function getLemmaCards(lang: string, lemma: string, homograph: string): SavedCardRecord[] {
  return queryRows<CardRow>(
    userDb,
    `SELECT ${CARD_COLUMNS} FROM cards WHERE lang = ? AND lemma = ? AND homograph = ? ORDER BY created_at DESC`,
    [lang, lemma, homograph],
  ).map(cardRecord);
}

/** Upserts even New, so a reset keeps the time it happened and can win over an older status from another device. */
function writeGrammarStatus(lang: string, feat: string, status: VocabStatus, at = Date.now()): void {
  execSql(
    userDb,
    "INSERT INTO grammar (lang, feat, status, updated_at) VALUES (?, ?, ?, ?) "
    + "ON CONFLICT(lang, feat) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at",
    [lang, feat, status, at],
  );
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

type StepProgress = (phase: InstallProgress["phase"], loaded: number, total: number) => void;

/** Reads a response straight into a buffer sized from the catalog, growing it only if the server sends more. */
async function fetchWithProgress(url: string, expectedTotal: number, signal: AbortSignal, report: StepProgress): Promise<Uint8Array> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new PackHttpError(res.status, url);
  const total = expectedTotal || Number(res.headers.get("content-length")) || 0;
  if (!res.body) {
    const buf = new Uint8Array(await res.arrayBuffer());
    report("download", buf.byteLength, buf.byteLength);
    return buf;
  }
  const reader = res.body.getReader();
  let out = new Uint8Array(total);
  let loaded = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (loaded + value.byteLength > out.byteLength) {
      const grown = new Uint8Array(Math.max(out.byteLength * 2, loaded + value.byteLength));
      grown.set(out.subarray(0, loaded));
      out = grown;
    }
    out.set(value, loaded);
    loaded += value.byteLength;
    report("download", loaded, total);
  }
  return loaded === out.byteLength ? out : out.subarray(0, loaded);
}

async function downloadPackBytes(
  info: CompressedPackInfo,
  packsBaseUrl: string,
  progressLabel: string,
  signal: AbortSignal,
  report: StepProgress,
): Promise<Uint8Array> {
  const base = packsBaseUrl.replace(/\/?$/, "/");
  const zstHash = info.zstSha256?.slice(0, 12) ?? "";
  // Skip redundant `?v=` query parameter when the wire filename is already content-addressed.
  const zstQuery = zstHash && !info.zstFile.includes(zstHash) ? `?v=${zstHash}` : "";
  const rawQuery = info.sha256 ? `?v=${info.sha256.slice(0, 12)}` : "";
  let rawBytes: Uint8Array;
  let zstBytes: Uint8Array | null = null;
  try {
    zstBytes = await fetchWithProgress(`${base}${info.zstFile}${zstQuery}`, info.zstBytes, signal, report);
  } catch (err) {
    // Only fall back to uncompressed .db when the host specifically lacks .zst (404/405/501);
    // surface network errors and 5xx directly instead of masking them with a second 404.
    if (info.file && err instanceof PackHttpError && (err.status === 404 || err.status === 405 || err.status === 501)) {
      rawBytes = await fetchWithProgress(`${base}${info.file}${rawQuery}`, info.bytes, signal, report);
    } else {
      throw err;
    }
  }
  if (zstBytes) {
    let verifiedWire = false;
    if (info.zstSha256) {
      report("verify", zstBytes.byteLength, zstBytes.byteLength);
      const zstDigest = await sha256Hex(zstBytes);
      if (zstDigest && zstDigest !== info.zstSha256) {
        throw new Error(`Integrity check failed for ${info.zstFile} (expected ${info.zstSha256.slice(0, 12)}, got ${zstDigest.slice(0, 12)})`);
      }
      verifiedWire = Boolean(zstDigest);
    }
    report("decompress", info.zstBytes, info.zstBytes);
    rawBytes = zstdDecompress(zstBytes);
    zstBytes = null;
    if (!verifiedWire && info.sha256) {
      report("verify", rawBytes.byteLength, rawBytes.byteLength);
      const digest = await sha256Hex(rawBytes);
      if (digest && digest !== info.sha256) {
        throw new Error(`Integrity check failed for ${progressLabel} (expected ${info.sha256.slice(0, 12)}, got ${digest.slice(0, 12)})`);
      }
    }
  } else if (info.sha256) {
    report("verify", rawBytes!.byteLength, rawBytes!.byteLength);
    const digest = await sha256Hex(rawBytes!);
    if (!digest) {
      console.warn(`[glossa] crypto.subtle unavailable; skipping SHA-256 verification for ${progressLabel}`);
    } else if (digest !== info.sha256) {
      throw new Error(`Integrity check failed for ${progressLabel} (expected ${info.sha256.slice(0, 12)}, got ${digest.slice(0, 12)})`);
    }
  }
  return rawBytes!;
}

/** One pack to install: its download, and the step that writes the downloaded wire bytes to storage. */
interface PackStep {
  file: string;
  download: (signal: AbortSignal, report: StepProgress) => Promise<Uint8Array>;
  install: (wireBytes: Uint8Array, report: StepProgress) => Promise<void>;
}

/**
 * Installs packs in order, downloading the next one while the current one is written to storage (one ahead, so at
 * most two packs' bytes are held at once). The first failure cancels the download still in flight.
 */
async function installPacks(steps: readonly (PackStep | null)[]): Promise<void> {
  const todo = steps.filter((s): s is PackStep => s !== null);
  const packCount = todo.length;
  const abort = new AbortController();
  const reportFor = (index: number): StepProgress => {
    const file = todo[index]!.file;
    const packIndex = index + 1;
    return (phase, loaded, total) => emitProgress({ file, phase, loaded, total, packIndex, packCount });
  };
  const start = (index: number): Promise<Uint8Array> | undefined => {
    const step = todo[index];
    if (!step) return undefined;
    const pending = step.download(abort.signal, reportFor(index));
    // Awaited in order below; until then, a failed prefetch must not surface as an unhandled rejection.
    pending.catch(() => {});
    return pending;
  };
  try {
    let next = start(0);
    for (let i = 0; i < todo.length; i++) {
      const wireBytes = await next!;
      next = start(i + 1);
      await todo[i]!.install(wireBytes, reportFor(i));
    }
  } catch (err) {
    abort.abort();
    throw err;
  }
}

/** Installs a standalone lang or corpus pack; null when the installed copy is current. */
function packStep(
  kind: "corpus" | "lang",
  packId: string,
  info: CompressedPackInfo,
  packsBaseUrl: string,
  langCode?: string,
): PackStep | null {
  const existing = queryOne<{ sha256: string }>(userDb, "SELECT sha256 FROM installed_packs WHERE file = ?", [info.file]);
  if (existing?.sha256 === info.sha256 && hasPackFile(info.file)) return null;
  return {
    file: info.file,
    download: (signal, report) => downloadPackBytes(info, packsBaseUrl, info.file, signal, report),
    async install(rawBytes, report) {
      report("import", rawBytes.byteLength, rawBytes.byteLength);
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
        if (kind === "corpus") replaceSavedItems(packId);
        return dbBytes;
      });
      report("done", installedBytes, installedBytes);
    },
  };
}

/** Ingests one collection into its reader's corpus DB; null when that version is installed. */
function collectionStep(
  readerId: string,
  collection: CatalogCollection,
  packsBaseUrl: string,
  langCode: string,
): PackStep | null {
  const corpusFile = `corpus-${readerId}.db`;
  const progressLabel = collection.title || `${readerId}/${collection.id}`;
  const isListed = (): boolean =>
    queryOne(userDb, "SELECT 1 AS n FROM installed_packs WHERE file = ?", [corpusFile]) !== undefined;
  // An unlisted file may be what a killed first install left behind, whose `meta` can already claim this collection.
  if (isListed() && hasPackFile(corpusFile)) {
    try {
      const rawCols = getPackMeta(corpusFile).installed_collections;
      const installedCols = rawCols ? (JSON.parse(rawCols) as Record<string, string>) : null;
      if (installedCols && Object.hasOwn(installedCols, collection.id) && installedCols[collection.id] === collection.sha256) {
        return null;
      }
    } catch {
      // Proceed with ingest if metadata cannot be read.
    }
  }

  return {
    file: progressLabel,
    download: (signal, report) => downloadPackBytes(collection, packsBaseUrl, progressLabel, signal, report),
    async install(rawBytes, report) {
      report("import", rawBytes.byteLength, rawBytes.byteLength);
      const installedBytes = await runExclusive(async () => {
        // A tab killed during the first install leaves a file that is unreadable or only partly written, and no later
        // step repairs it. Hydration runs unjournaled and builds this index only after its commit, so the index tells
        // a whole database apart; an unlisted whole one (say user.db was lost) is kept and listed again below.
        if (poolUtil && hasPackFile(corpusFile) && !isListed()) {
          closePackDb(corpusFile);
          const leftover = new poolUtil.OpfsSAHPoolDb(`/${corpusFile}`);
          let whole = false;
          try {
            whole = queryOne(leftover, "SELECT 1 AS n FROM sqlite_master WHERE name = 'idx_lemmas_lemma'") !== undefined;
          } catch {
            // A file cut off midway can be too damaged to read.
          }
          leftover.close();
          if (!whole) removePackFile(corpusFile);
        }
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
          replaceSavedItems(readerId);
          return dbBytes;
        } catch (err) {
          // If initial creation failed before metadata was committed, remove the empty OPFS file cleanly.
          const hasMeta = queryOne<{ name: string }>(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'meta'");
          const hasMetaRow = hasMeta ? queryOne<{ n: number }>(db, "SELECT 1 AS n FROM meta LIMIT 1") : undefined;
          if (!hasMetaRow) removePackFile(corpusFile);
          throw err;
        }
      });
      report("done", installedBytes, installedBytes);
    },
  };
}

async function syncReaderSiteMeta(
  readerId: string,
  siteFile: string | undefined,
  siteSha256: string | undefined,
  packsBaseUrl: string,
): Promise<void> {
  if (!siteFile || !siteSha256) return;
  const corpusFile = `corpus-${readerId}.db`;
  const needsSync = await runExclusive(() => hasPackFile(corpusFile) && getPackMeta(corpusFile).site_sha256 !== siteSha256);
  if (!needsSync) return;
  const url = `${packsBaseUrl.replace(/\/?$/, "/")}${encodeURIComponent(siteFile)}`;
  const res = await fetch(url);
  if (!res.ok) throw new PackHttpError(res.status, url);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const digest = await sha256Hex(bytes);
  if (digest && digest !== siteSha256) throw new Error(`Checksum mismatch for ${siteFile}`);
  const text = new TextDecoder().decode(bytes);
  await runExclusive(async () => {
    const db = await ensureWritableCorpusDb(corpusFile);
    execSql(db, "INSERT INTO meta (k, v) VALUES ('site_json', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", [text]);
    execSql(db, "INSERT INTO meta (k, v) VALUES ('site_sha256', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", [siteSha256]);
    invalidatePackCache(corpusFile);
  });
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
  let langCode: string;
  try {
    langCode = getPackMeta(langFile).code ?? "";
  } catch {
    return;
  }
  if (!langCode) return;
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
  ).map(({ id, ...entry }) => ({ cite: id, ...entry }));
}

// ---------------------------------------------------------------------------------------------------------------
// OPFS acquisition

const OPFS_POOL_OPTIONS = {
  name: "opfs-sahpool",
  directory: "/glossa-v1",
  initialCapacity: 12,
  // A failed init (handles still held by another page) must neither delete the pool's files nor stay cached, so
  // acquisition can be retried. `forceReinitIfPreviouslyFailed` is missing from the library's typings.
  preserveOnInitFailure: true,
  forceReinitIfPreviouslyFailed: true,
};

/** Waits between acquisition attempts (~2.85 s total) for another tab/page to release OPFS sync access handles. */
const OPFS_LOCK_BACKOFF_MS = [25, 75, 150, 300, 500, 800, 1000];

/** Chromium and Firefox report a held handle as NoModificationAllowedError, WebKit as InvalidStateError. */
function isOpfsLockError(err: unknown): boolean {
  const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  return /InvalidStateError|NoModificationAllowedError|AccessHandle|lock|already open|in use/i.test(msg);
}

async function withLockRetry<T>(
  acquire: () => Promise<T>,
  backoffMs: readonly number[],
  shouldStop?: () => boolean,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await acquire();
    } catch (err) {
      const delay = backoffMs[attempt];
      if (delay === undefined || !isOpfsLockError(err) || shouldStop?.()) throw err;
      await new Promise((resolve) => setTimeout(resolve, delay));
      if (shouldStop?.()) throw err;
    }
  }
}

const isPoolPaused = (): boolean => Boolean(poolUtil?.isPaused());

function closeUserDb(): void {
  if (userDb?.pointer) userDb.close();
}

function buildBootInfo(): BootInfo {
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
}

/** Acquires or unpauses OPFS SAHPool and opens `/user.db`. Returns false when a newer pause superseded opening. */
async function openOpfsStorage(waitForLock: boolean, abortOnPause = false): Promise<boolean> {
  const backoff = waitForLock ? OPFS_LOCK_BACKOFF_MS : [];
  const shouldStop = () => gate.pauseRequested;
  const freshPool = !poolUtil;
  if (poolUtil) {
    if (!poolUtil.isPaused()) return true;
    await withLockRetry(() => poolUtil!.unpauseVfs(), backoff, shouldStop);
  } else {
    poolUtil = await withLockRetry(() => sqlite3.installOpfsSAHPoolVfs(OPFS_POOL_OPTIONS), backoff, shouldStop);
    for (const file of [...openPacks.keys()]) closePackDb(file);
    memoryPackBytes.clear();
    closeUserDb();
  }
  cachedOpfsFiles = null;
  if (abortOnPause && gate.pauseRequested) return false;
  userDb = new poolUtil.OpfsSAHPoolDb("/user.db");
  initUserDbSchema(userDb);
  if (freshPool) pruneLookupLog(userDb);
  try {
    placeSavedItems();
    if (wordsUnchecked()) moveSavedWords();
  } catch (err) {
    // A damaged text must not lock the learner out of user.db; its items stay unchecked and are tried again next time.
    console.warn("[glossa] could not check saved items against their texts:", err);
  }
  storageMode = "opfs";
  storageReason = undefined;
  return true;
}

// ---------------------------------------------------------------------------------------------------------------
// RPC handlers

const handlers: { [K in WorkerMethodName]: (args: Parameters<WorkerMethods[K]>[0]) => Promise<ReturnType<WorkerMethods[K]>> | ReturnType<WorkerMethods[K]> } = {
  async boot({ waitForLock }): Promise<BootInfo> {
    if (!sqlite3) {
      sqlite3 = await sqlite3InitModule();
      try {
        await openOpfsStorage(waitForLock && !gate.pauseRequested);
      } catch (err) {
        // The pool exists only once OPFS itself opened, so a failure after that is user.db's, not the browser's.
        storageReason = isOpfsLockError(err) ? "locked" : poolUtil ? "unreadable" : "unsupported";
        console.warn(`[glossa] offline storage ${storageReason}, using in-memory storage:`, err);
        // Opening or migrating user.db can fail after the pool took every file's handle; release them so another
        // tab, or this one after a reload, can still open the pool.
        closeUserDb();
        poolUtil?.pauseVfs();
        poolUtil = null;
        cachedOpfsFiles = null;
        userDb = new sqlite3.oo1.DB(":memory:", "ct");
        storageMode = "memory";
        initUserDbSchema(userDb);
        pruneLookupLog(userDb);
      }
    }
    if (!gate.pauseRequested) gate.open();
    return buildBootInfo();
  },

  /** Close every DB and release OPFS handles so another tab or page can take them; returns whether OPFS was released. */
  pauseStorage(): boolean {
    if (!poolUtil) {
      gate.cancelPause();
      return false;
    }
    const wasHeld = !poolUtil.isPaused();
    for (const file of [...openPacks.keys()]) closePackDb(file);
    closeUserDb();
    cachedOpfsFiles = null;
    if (wasHeld) {
      try {
        poolUtil.pauseVfs();
      } catch (err) {
        console.warn("[glossa] could not release OPFS handles:", err);
        return false;
      }
    }
    return wasHeld;
  },

  /** Reacquire paused OPFS handles or upgrade from a locked in-memory boot without reloading the worker. */
  async resumeStorage({ waitForLock }): Promise<StorageResumeResult> {
    if (!sqlite3 || gate.pauseRequested) return { status: "paused" };
    if (!poolUtil && storageReason !== "locked") {
      gate.open();
      return { status: "ready", boot: buildBootInfo() };
    }
    try {
      const opened = await openOpfsStorage(waitForLock, true);
      if (!opened || gate.pauseRequested) return { status: "paused" };
      gate.open();
      return { status: "ready", boot: buildBootInfo() };
    } catch (err) {
      if (gate.pauseRequested) return { status: "paused" };
      if (isOpfsLockError(err)) {
        if (poolUtil) gate.failParked(new Error("Offline storage is in use by another tab."));
        else gate.open();
        return { status: "locked" };
      }
      if (poolUtil) gate.failParked(err instanceof Error ? err : new Error(String(err)));
      throw err;
    }
  },

  async installReader({ reader, language, packsBaseUrl, onlyInstalled }): Promise<InstalledPackRecord[]> {
    const steps = await runExclusive(() => {
      const planned = [packStep("lang", language.id, language, packsBaseUrl, language.code)];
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
          planned.push(collectionStep(reader.id, col, packsBaseUrl, language.code));
        }
      } else {
        planned.push(packStep("corpus", reader.id, reader, packsBaseUrl, language.code));
      }
      return planned;
    });
    await installPacks(steps);
    await syncReaderSiteMeta(reader.id, reader.siteFile, reader.siteSha256, packsBaseUrl);
    return runExclusive(() => {
      cleanupMovedStandalonePacks(reader.id);
      if (wordsUnchecked()) moveSavedWords();
      return listInstalledPacks();
    });
  },

  async installCollection({ readerId, collection, language, packsBaseUrl, siteFile, siteSha256 }): Promise<InstalledPackRecord[]> {
    const steps = await runExclusive(() => [
      packStep("lang", language.id, language, packsBaseUrl, language.code),
      collectionStep(readerId, collection, packsBaseUrl, language.code),
    ]);
    await installPacks(steps);
    await syncReaderSiteMeta(readerId, siteFile, siteSha256, packsBaseUrl);
    return runExclusive(() => {
      cleanupMovedStandalonePacks(readerId);
      if (wordsUnchecked()) moveSavedWords();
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
      // Taking a collection away respells nothing.
      markWordsChecked();
    }
    return listInstalledPacks();
  },

  getReaderHome({ readerId, packId }): ReaderHomeData {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const ctx = getCorpusCache(corpusFile);
    const { meta, site, worksList } = ctx;
    const langCode = meta.lang_code!;
    const rowStats = new Map(
      queryRows<{ work_id: number; n: number; annotated: number }>(
        corpusDb,
        "SELECT work_id, COUNT(*) AS n, SUM(length(lemmas_blob) > 0) AS annotated FROM rows GROUP BY work_id",
      ).map((r) => [r.work_id, { n: Number(r.n), annotated: Number(r.annotated) }]),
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
        rowCount: rowStats.get(w.id)?.n ?? 0,
        hasWordHelp: (rowStats.get(w.id)?.annotated ?? 0) > 0,
        progress: p
          ? { corpusId: readerId, workSlug: w.slug, lastCite: p.last_cite, furthestOrd: p.furthest_ord, updatedAt: p.updated_at }
          : null,
      };
    });

    const userVocab = loadUserVocabMap(langCode);
    const vocab: VocabSummary = {
      totalLemmas: getCorpusLexiconTotals(corpusFile).total,
      known: 0,
      learning: 0,
    };
    if (userVocab.size > 0) {
      const corpusLemmas = queryRows<{ lemma: string; homograph: string }>(corpusDb, "SELECT lemma, homograph FROM lemmas WHERE count > 0");
      for (const l of corpusLemmas) {
        const st = userVocab.get(`${l.lemma}\0${l.homograph}`)?.status ?? VOCAB_NEW;
        if (st === VOCAB_KNOWN) vocab.known++;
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
    // A word with a review card (a form card leaves its status alone) is being learned, whatever its own status says.
    const cardLemmas = loadCardLemmaKeys(langCode);
    const vocabStatuses: Record<number, VocabStatus> = {};
    if (userVocab.size > 0 || cardLemmas.size > 0) {
      for (const l of queryRows<{ id: number; lemma: string; homograph: string }>(corpusDb, "SELECT id, lemma, homograph FROM lemmas")) {
        const key = `${l.lemma}\0${l.homograph}`;
        const st = userVocab.get(key)?.status;
        if (st) vocabStatuses[l.id] = st;
        else if (cardLemmas.has(key)) vocabStatuses[l.id] = VOCAB_LEARNING;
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
        group: w.meta.group,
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
      grammar: loadGrammarStatuses(langCode),
      highlights: resolveWorkHighlights(corpusDb, target.id, readerId, slug),
      highlightTags: [...new Set(
        queryRows<{ tags_json: string }>(userDb, "SELECT DISTINCT tags_json FROM highlights WHERE lang = ? AND tags_json <> '[]'", [langCode])
          .flatMap((r) => parseTagsJson(r.tags_json)),
      )].sort((a, b) => a.localeCompare(b, "en")),
    };
  },

  getWorkRows({ readerId, slug, startOrd, limit }): WorkRowsChunk {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, site, worksBySlug } = getCorpusCache(corpusFile);
    const includeGlossReading = meta.lang_code === "lzh" || Boolean(meta.lang_code?.startsWith("lzh-"));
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
        gloss?: string | null;
      }>(
        corpusDb,
        `SELECT a.id, a.lemma_id, l.lemma, l.homograph, m.ud AS morph, a.src, a.seg, l.count${includeGlossReading ? ", l.gloss" : ""}
         FROM analyses a
         JOIN lemmas l ON l.id = a.lemma_id
         JOIN morphs m ON m.id = a.morph_id
         WHERE a.id IN (${placeholders})`,
        slice,
      );
      for (const a of found) {
        const summary: AnalysisSummary = {
          id: a.id,
          lemmaId: a.lemma_id,
          lemma: a.lemma,
          homograph: a.homograph,
          morph: a.morph,
          src: a.src,
          seg: a.seg,
          count: a.count,
        };
        // A reading the occurrence's morphology gives (說 yuè; an Egyptian word's hieroglyphs) wins over the lemma's.
        const { Pinyin, Writing, Signs } = parseMorph(a.morph).feats;
        const reading = Pinyin?.[0] ?? Writing?.[0] ?? glossReadingFor(meta.lang_code, a.gloss);
        if (reading) summary.reading = reading;
        if (Signs) summary.signs = Signs[0]!;
        analyses[a.id] = summary;
      }
    }

    return { rows, analyses };
  },

  getSectionVocab({ readerId, slug, fromOrd, toOrd }): SectionVocab {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, worksBySlug } = getCorpusCache(corpusFile);
    const workRow = worksBySlug.get(slug);
    if (!workRow) return { tokens: 0, words: [] };

    // Count each word once per token; a written form that joins several words (a compound, an enclitic) counts for each.
    const countByAnalysisSet = new Map<string, number>();
    let tokens = 0;
    for (const r of queryRows<{ tok_blob: Uint8Array }>(
      corpusDb,
      "SELECT tok_blob FROM rows WHERE work_id = ? AND ord >= ? AND ord < ?",
      [workRow.id, fromOrd, toOrd],
    )) {
      for (const tok of decodeTokenStream(asBytes(r.tok_blob))) {
        if (!tok.analyses.length) continue;
        tokens++;
        const key = tok.analyses.join(" ");
        countByAnalysisSet.set(key, (countByAnalysisSet.get(key) ?? 0) + 1);
      }
    }
    const analysisIds = [...new Set([...countByAnalysisSet.keys()].flatMap((key) => key.split(" ").map(Number)))];
    const lemmaOfAnalysis = new Map<number, number>();
    for (let i = 0; i < analysisIds.length; i += 400) {
      const slice = analysisIds.slice(i, i + 400);
      for (const a of queryRows<{ id: number; lemma_id: number }>(
        corpusDb,
        `SELECT id, lemma_id FROM analyses WHERE id IN (${slice.map(() => "?").join(",")})`,
        slice,
      )) lemmaOfAnalysis.set(a.id, a.lemma_id);
    }
    const sectionCount = new Map<number, number>();
    for (const [key, n] of countByAnalysisSet) {
      const lemmaIds = new Set(key.split(" ").map((id) => lemmaOfAnalysis.get(Number(id))).filter((id) => id !== undefined));
      for (const id of lemmaIds) sectionCount.set(id, (sectionCount.get(id) ?? 0) + n);
    }

    const lemmaIds = [...sectionCount.keys()];
    const words: SectionWord[] = [];
    for (let i = 0; i < lemmaIds.length; i += 400) {
      const slice = lemmaIds.slice(i, i + 400);
      for (const l of queryRows<{ id: number; lemma: string; homograph: string; morph: string; gloss: string; count: number }>(
        corpusDb,
        `SELECT l.id, l.lemma, l.homograph, m.ud AS morph, l.gloss, l.count FROM lemmas l JOIN morphs m ON m.id = l.morph_id
         WHERE l.id IN (${slice.map(() => "?").join(",")})`,
        slice,
      )) {
        words.push({
          lemmaId: l.id,
          lemma: l.lemma,
          homograph: l.homograph,
          morph: l.morph,
          gloss: l.gloss,
          sectionCount: sectionCount.get(l.id)!,
          count: l.count,
        });
      }
    }
    const locale = meta.lang_code === "hbo" ? "he" : meta.lang_code!;
    const compare = new Intl.Collator(locale).compare;
    words.sort((a, b) => b.sectionCount - a.sectionCount || b.count - a.count || compare(a.lemma, b.lemma));
    return { tokens, words };
  },

  hasWork({ readerId, slug }): boolean {
    return isWorkInPacks(readerId, slug);
  },

  findRowOrd({ readerId, slug, cite }): { ord: number; cite: string; line?: number } | null {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const work = getCorpusCache(corpusFile).worksBySlug.get(slug);
    if (!work) return null;
    const firstRow = (condition: string, value: string) => queryOne<{ ord: number; cite: string }>(
      corpusDb,
      `SELECT ord, cite FROM rows WHERE work_id = ? AND ${condition} ORDER BY ord LIMIT 1`,
      [work.id, value],
    );

    // 1. Exact row citation, or the row holding a verse numbered inside it.
    const exact = firstRow("cite = ?", work.meta.joined?.[cite] ?? cite);
    if (exact) return exact;

    // 2. Prefix match for outer divisions (e.g. "3" -> "3.1", "1.11" -> "1.11.1"); escape GLOB wildcards.
    const escaped = cite.replace(/[*?[]/g, "[$&]");
    const prefix = firstRow("cite GLOB ?", `${escaped}.*`);
    if (prefix) return prefix;

    const book = cite.slice(0, cite.lastIndexOf(".") + 1);
    // A work printed a chapter to a row, every row its chapter's section 1, keeps the later sections there too.
    if (book && work.meta.levels.at(-1)!.name === "Section" && !firstRow("cite NOT GLOB ?", "*.1")) {
      const chapter = firstRow("cite = ?", `${book}1`);
      if (chapter) return chapter;
    }

    // 3. Numbered stichic lines (1.23); the same scan finds stanza and chapter labels.
    const lineNum = Number(cite.slice(book.length));
    const numbered = Number.isInteger(lineNum) && lineNum > 0;
    const candidates = queryRows<{ ord: number; cite: string; layout_json: string }>(
      corpusDb,
      "SELECT ord, cite, layout_json FROM rows WHERE work_id = ? AND layout_json IS NOT NULL ORDER BY ord",
      [work.id],
    );
    type LineHit = { ord: number; cite: string; line: number };
    let labelHit: { ord: number; cite: string } | null = null;
    let lineHit: LineHit | undefined;
    // The nearest numbered lines on either side, for a number the text skips where it runs two lines into one.
    let before: LineHit | undefined;
    let after: LineHit | undefined;
    // A number without its book is a line only in a work of one book.
    let onlyBook: string | undefined;
    let severalBooks = false;
    for (const row of candidates) {
      const layouts = JSON.parse(row.layout_json) as [number, number, string?, number?][];
      if (!labelHit && layouts.some((u) => u[2] === cite)) {
        labelHit = { ord: row.ord, cite: row.cite };
      }
      const rowBook = row.cite.slice(0, row.cite.lastIndexOf(".") + 1);
      if (!numbered || (book && rowBook !== book)) continue;
      for (const [, lineCount, , firstLine] of layouts) {
        if (firstLine == null) continue;
        if (!book) severalBooks ||= rowBook !== (onlyBook ??= rowBook);
        const last = firstLine + lineCount - 1;
        if (lineNum >= firstLine && lineNum <= last) lineHit ??= { ord: row.ord, cite: row.cite, line: lineNum };
        else if (firstLine > lineNum) {
          if (!after || firstLine < after.line) after = { ord: row.ord, cite: row.cite, line: firstLine };
        } else if (!before || last > before.line) before = { ord: row.ord, cite: row.cite, line: last };
      }
    }
    if (!severalBooks) {
      if (lineHit) return lineHit;
      // "Antigone 332" stands in the line numbered 333; other skipped numbers in the line before.
      if (before && after) {
        if (after.line === lineNum + 1) return after;
        if (lineNum - before.line <= 3) return before;
      }
    }

    // 4. A page or poem divided by letters: Stephanus "614" begins at 614a, Propertius "1.8" at 1.8a.
    const lettered = /\d$/.test(cite) ? firstRow("cite GLOB ?", `${escaped}[a-z]*`) : undefined;
    return lettered ?? labelHit;
  },

  async lookupWord({ readerId, packId, workSlug, cite, tokIdx, analysisIds, recordLookup, learnOnRepeat }): Promise<WordLookupResult> {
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
    const lemmaKeys = new Map<string, { lemma: string; homograph: string; morph: string }>();
    for (const a of ordered) {
      lemmaFold.set(a.lemma, a.fold);
      const key = `${a.lemma}\0${a.homograph}`;
      if (!lemmaKeys.has(key)) lemmaKeys.set(key, { lemma: a.lemma, homograph: a.homograph, morph: a.morph });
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

    // Record the lookup. With `learnOnRepeat`, a second lookup of a word whose status was never chosen makes it Learning,
    // and a Learning word without a review card starts its review here, at the line where it was met. Otherwise a lookup
    // only counts.
    const now = Date.now();
    const vocab: Record<string, VocabStateRecord> = {};
    const cards: SavedCardRecord[] = [];
    let review: StartedReview | undefined;
    let statusChanged = false;
    const promote = `status = ${VOCAB_NEW} AND status_at IS NULL AND lookups >= 1`;
    for (const [key, { lemma, homograph, morph }] of lemmaKeys) {
      const before = recordLookup ? getVocabState(langCode, lemma, homograph).status : undefined;
      if (recordLookup) {
        execSql(
          userDb,
          "INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at) VALUES (?, ?, ?, 0, 1, ?) "
          + "ON CONFLICT(lang, lemma, homograph) DO UPDATE SET lookups = lookups + 1, updated_at = excluded.updated_at"
          + (learnOnRepeat
            ? `, status = CASE WHEN ${promote} THEN ${VOCAB_LEARNING} ELSE status END, `
              + `status_at = CASE WHEN ${promote} THEN excluded.updated_at ELSE status_at END`
            : ""),
          [langCode, lemma, homograph, now],
        );
        execSql(
          userDb,
          "INSERT INTO lookup_log (ts, lang, lemma, corpus_id, work_slug, cite, tok_idx) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [now, langCode, lemma, readerId, workSlug, cite, tokIdx],
        );
      }
      vocab[key] = getVocabState(langCode, lemma, homograph);
      if (before !== undefined && before !== vocab[key].status) statusChanged = true;
      const saved = getLemmaCards(langCode, lemma, homograph);
      if (recordLookup && learnOnRepeat && vocab[key].status === VOCAB_LEARNING && !saved.some((c) => c.kind === "word")) {
        const card = createCard({ lang: langCode, lemma, homograph, corpusId: readerId, workSlug, cite, tokIdx, morphUd: morph, kind: "word" }, now);
        cards.push(card);
        const dueAt = card.dueAt!;
        review = { dueAt: Math.min(dueAt, review?.dueAt ?? dueAt), dueReviewCount: 0, cardIds: [...(review?.cardIds ?? []), card.id] };
      }
      cards.push(...saved);
    }
    if (statusChanged) invalidateFormSearchCache(langCode);
    if (review) review.dueReviewCount = getDueReviewCount();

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
      ...(review ? { review } : {}),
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

  getLexicon(args): LexiconPage {
    const { readerId, query, queryKey, queryFold, sort, statusFilter, offset, limit } = args;
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, hasSearchKey } = getCorpusCache(corpusFile);
    const langCode = meta.lang_code!;
    const userVocab = loadUserVocabMap(langCode);
    const cardLemmas = loadCardLemmaKeys(langCode);
    const wholeEdition = args.collection === "all" && (args.readerIds?.length ?? 1) === 1;
    const totals = wholeEdition ? getCorpusLexiconTotals(corpusFile) : null;

    // Fast short-circuit when filtering for non-new status with an empty user vocab table.
    if (totals && userVocab.size === 0 && (statusFilter === "learning" || statusFilter === "known")) {
      return { total: totals.total, filtered: 0, totalOccurrences: totals.totalOccurrences, rows: [] };
    }

    const q = query.trim().toLowerCase();
    const qGloss = q ? foldGloss(q) : "";
    const qKey = queryKey?.trim() ?? "";
    const qFold = queryFold?.trim() ?? (q ? foldForLang(langCode, q) : "");
    const escapeLike = (s: string) => `%${s.replace(/[\\_%]/g, "\\$&")}%`;

    // SQL-backed fast path for frequency-sorted unfiltered or ASCII/folded queries (reads only `limit` rows, not 25k).
    const statusFast = statusFilter === "all" || (userVocab.size === 0 && statusFilter === "new");
    const asciiQuery = /^[\x00-\x7f]*$/.test(q);
    if (totals && sort === "freq" && statusFast && (!q || asciiQuery)) {
      let whereSql = "l.count > 0";
      const bind: unknown[] = [];
      if (q) {
        const likeQ = escapeLike(q);
        const conds = ["LOWER(l.lemma) LIKE ? ESCAPE '\\'", "l.fold LIKE ? ESCAPE '\\'", "LOWER(l.gloss) LIKE ? ESCAPE '\\'"];
        bind.push(likeQ, likeQ, likeQ);
        if (qGloss) {
          ensureFoldGlossSql(corpusDb);
          conds.push("(l.gloss GLOB '*[^ -~]*' AND fold_gloss(l.gloss) LIKE ? ESCAPE '\\')");
          bind.push(escapeLike(qGloss));
        }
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
            readerId,
            id: r.id,
            lemma: r.lemma,
            homograph: r.homograph,
            upos: r.upos,
            morph: r.morph,
            gloss: r.gloss,
            count: r.count,
            status: uv?.status ?? VOCAB_NEW,
            hasCards: cardLemmas.has(`${r.lemma}\0${r.homograph}`),
            lookups: uv?.lookups ?? 0,
          };
        }),
      };
    }

    const key = JSON.stringify([args.readerIds ?? readerId, args.collection]);
    if (glossaryCache?.key !== key) {
      glossaryCache = { key, index: indexGlossary(referenceEditions(args), args.collection) };
    }
    return glossaryPage(glossaryCache.index, langCode, userVocab, { ...args, queryFold: qFold }, cardLemmas);
  },

  async getLemmaDetail(args): Promise<LemmaDetailData> {
    const { readerId, packId, lemmaId } = args;
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, site } = getCorpusCache(corpusFile);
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

    const { byWork, totalPostings, concordance } = lemmaConcordance(referenceEditions(args), args, l);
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
        count: totalPostings,
      },
      vocab,
      dict,
      partDicts,
      paradigms: paras.filter((p) => isParadigmSpellingCompatible(p, l.lemma)),
      byWork,
      totalPostings,
      concordance,
      cards,
    };
  },

  searchCorpus(args): SearchWork[] {
    return searchWorks(referenceEdition(args.readerId), args);
  },

  searchWork(args): SearchWorkHits {
    return searchWorkHits(referenceEdition(args.readerId), args);
  },

  setVocabStatus({ lang, lemma, homograph, status, place }) {
    const now = Date.now();
    execSql(
      userDb,
      "INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at, status_at) VALUES (?, ?, ?, ?, 0, ?, ?) "
      + "ON CONFLICT(lang, lemma, homograph) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at, "
      + "status_at = excluded.status_at",
      [lang, lemma, homograph, status, now, now],
    );
    invalidateFormSearchCache(lang);
    const reviewCard = status === VOCAB_LEARNING && place && !queryOne(
      userDb, "SELECT 1 FROM cards WHERE lang = ? AND lemma = ? AND homograph = ? AND kind = 'word' LIMIT 1", [lang, lemma, homograph],
    ) ? createCard({ lang, lemma, homograph, ...place, kind: "word" }, now) : null;
    // Known takes a word's cards out of review and New or Learning brings them back, so the due count moves either way.
    return { ...getVocabState(lang, lemma, homograph), reviewCard, reviewDueAt: reviewCard?.dueAt ?? null, dueReviewCount: getDueReviewCount() };
  },

  getGrammarStatuses({ lang }): Record<string, VocabStatus> {
    return loadGrammarStatuses(lang);
  },

  setGrammarStatus({ lang, feat, status }): void {
    writeGrammarStatus(lang, feat, status);
  },

  bulkSetVocabStatus({ readerId, status = VOCAB_KNOWN, onlyNew = false, lemmaIds, workSlug, cite, restore }) {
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
      if (!workRow) return { changes: [], skipped: 0, dueReviewCount: getDueReviewCount() };
      if (cite !== undefined) {
        const row = queryOne<{ lemmas_blob: Uint8Array }>(
          corpusDb,
          "SELECT lemmas_blob FROM rows WHERE work_id = ? AND cite = ?",
          [workRow.id, cite],
        );
        if (!row) return { changes: [], skipped: 0, dueReviewCount: getDueReviewCount() };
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
    if (!targets.length) return { changes: [], skipped: 0, dueReviewCount: getDueReviewCount() };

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
    const keyOf = (id: number) => {
      const l = lemmaById.get(id)!;
      return `${l.lemma}\0${l.homograph}`;
    };
    // A word with review cards is never New: a reset (or an undo back to New) leaves it as it is.
    const cardLemmas = status === VOCAB_NEW || restore ? loadCardLemmaKeys(langCode) : null;
    const skippedIds = new Set<number>();
    const validTargets = targets.filter((t) => {
      if (!lemmaById.has(t.lemmaId)) return false;
      if (t.status !== VOCAB_NEW || !cardLemmas?.has(keyOf(t.lemmaId))) return true;
      if ((userVocab.get(keyOf(t.lemmaId))?.status ?? VOCAB_NEW) !== VOCAB_NEW) skippedIds.add(t.lemmaId);
      return false;
    });
    const changes = planBulkVocabChanges(
      validTargets,
      (id) => userVocab.get(keyOf(id))?.status ?? VOCAB_NEW,
      onlyNew && !restore,
    );
    const skipped = skippedIds.size;
    if (!changes.length) return { changes: [], skipped, dueReviewCount: getDueReviewCount() };

    const now = Date.now();
    userDb.exec("BEGIN");
    try {
      for (const ch of changes) {
        const l = lemmaById.get(ch.lemmaId)!;
        execSql(
          userDb,
          "INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at, status_at) VALUES (?, ?, ?, ?, 0, ?, ?) "
          + "ON CONFLICT(lang, lemma, homograph) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at, "
          + "status_at = excluded.status_at",
          [langCode, l.lemma, l.homograph, ch.status, now, now],
        );
      }
      userDb.exec("COMMIT");
    } catch (err) {
      userDb.exec("ROLLBACK");
      throw err;
    }
    invalidateFormSearchCache(langCode);
    return { changes, skipped, dueReviewCount: getDueReviewCount() };
  },

  getPassages({ readerId, slug, cites }): (EditionPassage | null)[] {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const work = getCorpusCache(corpusFile).worksBySlug.get(slug);
    if (!work) throw new Error(`Work "${slug}" not found`);
    const rowCites = cites.map((cite) => work.meta.joined?.[cite] ?? cite);
    const texts = new Map<string, string>();
    const wanted = [...new Set(rowCites)];
    for (let i = 0; i < wanted.length; i += 400) {
      const slice = wanted.slice(i, i + 400);
      for (const r of queryRows<{ cite: string; src_text: string }>(
        corpusDb,
        `SELECT cite, src_text FROM rows WHERE work_id = ? AND cite IN (${slice.map(() => "?").join(",")})`,
        [work.id, ...slice],
      )) texts.set(r.cite, r.src_text);
    }
    return rowCites.map((cite) => {
      const text = texts.get(cite);
      return text ? { cite, lines: text.split(UNIT_SEP).flatMap((unit) => unit.split("\n")).filter(Boolean) } : null;
    });
  },

  saveProgress({ corpusId, workSlug, cite, ord }): void {
    execSql(
      userDb,
      "INSERT INTO progress (corpus_id, work_slug, last_cite, furthest_ord, updated_at, quote, finished) VALUES (?, ?, ?, ?, ?, ?, ?) "
      + "ON CONFLICT(corpus_id, work_slug) DO UPDATE SET last_cite = excluded.last_cite, quote = excluded.quote, "
      + "furthest_ord = MAX(progress.furthest_ord, excluded.furthest_ord), updated_at = excluded.updated_at, "
      + "finished = MAX(progress.finished, excluded.finished)",
      [corpusId, workSlug, cite, ord, Date.now(), openingInWork(corpusId, workSlug, cite), ord >= rowCountOf(corpusId, workSlug) - 1 ? 1 : 0],
    );
  },

  getReadingList(): ReadingRecord[] {
    return queryRows<{ corpus_id: string; work_slug: string; last_cite: string; furthest_ord: number; updated_at: number; finished: number }>(
      userDb, "SELECT corpus_id, work_slug, last_cite, furthest_ord, updated_at, finished FROM progress ORDER BY updated_at DESC",
    ).filter((p) => isWorkInPacks(p.corpus_id, p.work_slug)).map((p) => ({
      corpusId: p.corpus_id,
      workSlug: p.work_slug,
      lastCite: p.last_cite,
      furthestOrd: p.furthest_ord,
      updatedAt: p.updated_at,
      rows: rowCountOf(p.corpus_id, p.work_slug),
      finished: p.finished === 1,
    }));
  },

  setFinished({ corpusId, workSlug, finished, cite, ord }): void {
    execSql(
      userDb,
      "INSERT INTO progress (corpus_id, work_slug, last_cite, furthest_ord, updated_at, quote, finished) VALUES (?, ?, ?, ?, ?, ?, ?) "
      + "ON CONFLICT(corpus_id, work_slug) DO UPDATE SET finished = excluded.finished",
      [corpusId, workSlug, cite, ord, Date.now(), openingInWork(corpusId, workSlug, cite), finished ? 1 : 0],
    );
  },

  getBookmarks(): BookmarkRecord[] {
    return queryRows<{ corpus_id: string; work_slug: string; cite: string; label: string | null; created_at: number }>(
      userDb, "SELECT corpus_id, work_slug, cite, label, created_at FROM bookmarks ORDER BY created_at DESC",
    ).filter((b) => isWorkInPacks(b.corpus_id, b.work_slug)).map((b) => ({
      corpusId: b.corpus_id, workSlug: b.work_slug, cite: b.cite, label: b.label, createdAt: b.created_at,
    }));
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
      "INSERT INTO bookmarks (corpus_id, work_slug, cite, label, created_at, quote) VALUES (?, ?, ?, ?, ?, ?)",
      [corpusId, workSlug, cite, label ?? null, Date.now(), openingInWork(corpusId, workSlug, cite)],
    );
    return true;
  },

  setBookmarkLabel({ corpusId, workSlug, cite, label }): void {
    execSql(
      userDb,
      "UPDATE bookmarks SET label = ? WHERE corpus_id = ? AND work_slug = ? AND cite = ?",
      [label.trim() || null, corpusId, workSlug, cite],
    );
  },

  saveCard(input) {
    const { lang, lemma, homograph, corpusId, workSlug, cite, tokIdx, kind } = input;
    const now = Date.now();
    // A form drills grammar. A word save promotes only New, never demoting Known.
    if (kind === "word") {
      const changed = queryOne(
        userDb,
        `INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at, status_at) VALUES (?, ?, ?, ${VOCAB_LEARNING}, 0, ?, ?) `
        + "ON CONFLICT(lang, lemma, homograph) DO UPDATE SET status = excluded.status, "
        + `status_at = excluded.status_at, updated_at = excluded.updated_at WHERE vocab.status = ${VOCAB_NEW} RETURNING 1`,
        [lang, lemma, homograph, now, now],
      );
      if (changed) invalidateFormSearchCache(lang);
    }
    const existing = queryOne<CardRow>(
      userDb,
      `SELECT ${CARD_COLUMNS} FROM cards WHERE lang = ? AND lemma = ? AND homograph = ? AND corpus_id = ? `
      + "AND work_slug = ? AND cite = ? AND tok_idx = ? AND kind = ? AND placed IS NOT 0 LIMIT 1",
      [lang, lemma, homograph, corpusId, workSlug, cite, tokIdx, kind],
    );
    return { card: existing ? cardRecord(existing) : createCard(input, now), dueReviewCount: getDueReviewCount() };
  },

  deleteCard({ cardId }) {
    const { card, deletedAt } = deleteCardRow(syncSqlOf(userDb), cardId, Date.now());
    return { card: card ? cardRecord(card) : null, deletedAt, dueReviewCount: getDueReviewCount() };
  },

  restoreCard({ card, deletedAt }) {
    const id = restoreCardRow(syncSqlOf(userDb), {
      id: card.id,
      lang: card.lang,
      lemma: card.lemma,
      homograph: card.homograph,
      corpus_id: card.corpusId,
      work_slug: card.workSlug,
      cite: card.cite,
      tok_idx: card.tokIdx,
      kind: card.kind,
      morph_ud: card.morphUd,
      user_note: card.userNote,
      due_at: card.dueAt,
      stability: card.stability,
      difficulty: card.difficulty,
      reviewed_at: card.reviewedAt,
      created_at: card.createdAt,
      quote: card.quote && encodeQuote(card.quote),
      origin: null,
      placed: null,
      edited_at: null,
      scheduled_at: null,
      saved_lemma: null,
      saved_homograph: null,
    }, deletedAt, Date.now());
    placeSavedItems();
    const row = queryOne<CardRow>(userDb, `SELECT ${CARD_COLUMNS} FROM cards WHERE id = ?`, [id])!;
    return { card: cardRecord(row), dueReviewCount: getDueReviewCount() };
  },

  setCardNote({ cardId, note }): void {
    const now = Date.now();
    execSql(userDb, "UPDATE cards SET user_note = ?, changed_at = ?, edited_at = ? WHERE id = ?", [note.trim() || null, now, now, cardId]);
  },

  saveHighlight(input) {
    const { lang, corpusId, workSlug, startCite, startTok, endCite, endTok, side = null } = input;
    const corpusFile = `corpus-${corpusId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const work = getCorpusCache(corpusFile).worksBySlug.get(workSlug);
    if (!work) throw new Error(`Work "${workSlug}" not found`);
    const span = loadSpanRows(corpusDb, work.id, startCite, endCite);
    const quote = quoteInWork(corpusId, workSlug, side, { startCite, startTok, endCite, endTok });
    if (side === null) validateSpanBounds(span, startTok, endTok);
    else {
      if (!span || !quote) throw new Error("Invalid highlight span bounds");
      if (wordSpans(quote.exact).length > MAX_HIGHLIGHT_TOKENS) {
        throw new Error(`Highlight spans can cover at most ${MAX_HIGHLIGHT_TOKENS} words`);
      }
    }
    const existing = queryOne<HighlightRow>(
      userDb,
      `SELECT ${HIGHLIGHT_COLUMNS} FROM highlights WHERE corpus_id = ? AND work_slug = ? AND start_cite = ? AND start_tok = ? `
      + "AND end_cite = ? AND end_tok = ? AND side IS ? AND placed IS NOT 0 LIMIT 1",
      [corpusId, workSlug, startCite, startTok, endCite, endTok, side],
    );
    if (existing) {
      return {
        highlight: { ...highlightRecord(existing), startOrd: span.startOrd, endOrd: span.endOrd },
        created: false,
        dueReviewCount: getDueReviewCount(),
      };
    }

    const now = Date.now();
    const id = generateHighlightId();
    // A phrase on a translation is a note, never reviewed.
    const reviewState: HighlightReviewState = side !== null ? "paused"
      : input.reviewState && isHighlightReviewState(input.reviewState) ? input.reviewState : "active";
    const dueAt = reviewState === "active" ? newCardDueAt(now, newItemIntros(now)) : null;
    const tagsJson = JSON.stringify(normalizeTags(input.tags ?? []));
    const note = input.note?.trim() || null;
    const changedAt = nextSyncTimestamp(now, readSyncMeta(syncSqlOf(userDb)).pushedThrough);
    const row = queryOne<HighlightRow>(
      userDb,
      "INSERT INTO highlights (id, lang, corpus_id, work_slug, start_cite, start_tok, end_cite, end_tok, note, tags_json, review_state, due_at, introduced_at, created_at, changed_at, quote, side, edited_at, scheduled_at, placed) "
      + `VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1) RETURNING ${HIGHLIGHT_COLUMNS}`,
      [
        id, lang, corpusId, workSlug, startCite, startTok, endCite, endTok, note, tagsJson, reviewState, dueAt, dueAt, now, changedAt,
        quote && encodeQuote(quote), side, note !== null || tagsJson !== "[]" ? changedAt : 0, changedAt,
      ],
    )!;
    return {
      highlight: { ...highlightRecord(row), startOrd: span.startOrd, endOrd: span.endOrd },
      created: true,
      dueReviewCount: getDueReviewCount(),
    };
  },

  updateHighlight(input) {
    const prev = queryOne<HighlightRow & { changed_at: number | null }>(
      userDb,
      `SELECT ${HIGHLIGHT_COLUMNS}, changed_at FROM highlights WHERE id = ?`,
      [input.id],
    );
    if (!prev) throw new Error(`Highlight "${input.id}" not found`);

    const startCite = input.startCite ?? prev.start_cite;
    const startTok = input.startTok ?? prev.start_tok;
    const endCite = input.endCite ?? prev.end_cite;
    const endTok = input.endTok ?? prev.end_tok;
    const spanChanged = startCite !== prev.start_cite || startTok !== prev.start_tok
      || endCite !== prev.end_cite || endTok !== prev.end_tok;

    let resolvedOrds: { startOrd: number; endOrd: number } | null = null;
    if (spanChanged) {
      const corpusFile = `corpus-${prev.corpus_id}.db`;
      const corpusDb = getPackDb(corpusFile);
      const work = getCorpusCache(corpusFile).worksBySlug.get(prev.work_slug);
      if (!work) throw new Error(`Work "${prev.work_slug}" not found`);
      const span = loadSpanRows(corpusDb, work.id, startCite, endCite);
      validateSpanBounds(span, startTok, endTok);
      const dup = queryOne<{ id: string }>(
        userDb,
        "SELECT id FROM highlights WHERE id <> ? AND corpus_id = ? AND work_slug = ? AND start_cite = ? AND start_tok = ? AND end_cite = ? AND end_tok = ? AND placed IS NOT 0 LIMIT 1",
        [input.id, prev.corpus_id, prev.work_slug, startCite, startTok, endCite, endTok],
      );
      if (dup) throw new Error("Another highlight already covers this exact span");
      resolvedOrds = { startOrd: span.startOrd, endOrd: span.endOrd };
    }

    const note = input.note === undefined ? prev.note : (input.note?.trim() || null);
    const tagsJson = input.tags === undefined ? prev.tags_json : JSON.stringify(normalizeTags(input.tags));
    const reviewState: HighlightReviewState = prev.side === null && input.reviewState && isHighlightReviewState(input.reviewState)
      ? input.reviewState
      : prev.review_state;

    const now = Date.now();
    let dueAt = prev.due_at;
    // A phrase made active for the first time is introduced now; resuming one introduced before keeps its day.
    let introducedAt: number | null = null;
    if (reviewState === "active" && prev.review_state !== "active") {
      if (dueAt === null) {
        dueAt = newCardDueAt(now, newItemIntros(now));
        introducedAt = dueAt;
      } else if (prev.review_state === "mastered") dueAt = Math.min(dueAt, now);
    }

    const changedAt = nextSyncTimestamp(now, prev.changed_at, readSyncMeta(syncSqlOf(userDb)).pushedThrough);
    // Other words are saved afresh, with their own quote and anchor.
    // The words and the review each keep their own time, by which sync merges two devices' changes.
    const editedAt = spanChanged || note !== prev.note || tagsJson !== prev.tags_json ? changedAt : prev.edited_at;
    const scheduledAt = reviewState !== prev.review_state ? changedAt : prev.scheduled_at;
    let { quote, origin, placed } = prev;
    if (spanChanged) {
      const words = quoteInWork(prev.corpus_id, prev.work_slug, prev.side, { startCite, startTok, endCite, endTok });
      [quote, origin, placed] = [words && encodeQuote(words), null, 1];
    }
    const row = queryOne<HighlightRow>(
      userDb,
      "UPDATE highlights SET start_cite = ?, start_tok = ?, end_cite = ?, end_tok = ?, note = ?, tags_json = ?, "
      + "review_state = ?, due_at = ?, introduced_at = COALESCE(introduced_at, ?), changed_at = ?, quote = ?, origin = ?, placed = ?, "
      + `edited_at = ?, scheduled_at = ? WHERE id = ? RETURNING ${HIGHLIGHT_COLUMNS}`,
      [
        startCite, startTok, endCite, endTok, note, tagsJson, reviewState, dueAt, introducedAt, changedAt, quote, origin, placed,
        editedAt, scheduledAt, input.id,
      ],
    )!;
    const rec = highlightRecord(row);
    return {
      highlight: resolvedOrds ? { ...rec, ...resolvedOrds } : attachHighlightOrds(rec),
      dueReviewCount: getDueReviewCount(),
    };
  },

  deleteHighlight({ id }) {
    const { highlight, deletedAt } = deleteHighlightRow(syncSqlOf(userDb), id, Date.now());
    return {
      highlight: highlight ? highlightRecord(highlight) : null,
      deletedAt,
      dueReviewCount: getDueReviewCount(),
    };
  },

  restoreHighlight({ highlight, deletedAt }) {
    const id = restoreHighlightRow(syncSqlOf(userDb), {
      id: highlight.id,
      lang: highlight.lang,
      corpus_id: highlight.corpusId,
      work_slug: highlight.workSlug,
      start_cite: highlight.startCite,
      start_tok: highlight.startTok,
      end_cite: highlight.endCite,
      end_tok: highlight.endTok,
      note: highlight.note,
      tags_json: JSON.stringify(normalizeTags(highlight.tags)),
      review_state: highlight.reviewState,
      due_at: highlight.dueAt,
      stability: highlight.stability,
      difficulty: highlight.difficulty,
      reviewed_at: highlight.reviewedAt,
      created_at: highlight.createdAt,
      quote: highlight.quote && encodeQuote(highlight.quote),
      side: highlight.side,
      origin: null,
      placed: null,
      edited_at: null,
      scheduled_at: null,
    }, deletedAt, Date.now());
    placeSavedItems();
    const row = queryOne<HighlightRow>(userDb, `SELECT ${HIGHLIGHT_COLUMNS} FROM highlights WHERE id = ?`, [id])!;
    return { highlight: attachHighlightOrds(highlightRecord(row)), dueReviewCount: getDueReviewCount() };
  },

  getSpanBreakdown({ readerId, workSlug, startCite, startTok, endCite, endTok }): SpanBreakdownData {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, worksBySlug } = getCorpusCache(corpusFile);
    const work = worksBySlug.get(workSlug);
    if (!work) throw new Error(`Work "${workSlug}" not found`);
    const span = loadSpanRows(corpusDb, work.id, startCite, endCite);
    if (!span) throw new Error("Passage not found for span");
    const excerpt = extractSpanExcerpt(span.rows, startTok, endTok, 70);
    if (!excerpt) throw new Error("Invalid span token range");

    // Collect ordered tokens in the span along with any per-occurrence contextGloss from layout_json.
    const rawTokens: { cite: string; tokIdx: number; surface: string; analysisIds: number[]; contextGloss?: string }[] = [];
    const analysisIds = new Set<number>();
    for (let rIdx = 0; rIdx < span.rows.length; rIdx++) {
      const r = span.rows[rIdx]!;
      const fromTok = rIdx === 0 ? startTok : 0;
      const toTok = rIdx === span.rows.length - 1 ? endTok : r.tokens.length - 1;
      const glossByTok = new Map<number, string>();
      if (r.layoutJson) {
        const layouts = JSON.parse(r.layoutJson) as unknown[];
        if (Array.isArray(layouts) && layouts.some((u) => Array.isArray(u) && Array.isArray(u[6]) && u[6].length > 0)) {
          const units = decodeRowSource(r.srcText, r.tokBlob, r.layoutJson);
          let cursor = 0;
          for (const u of units) {
            for (const line of u.lines) {
              for (const piece of line) {
                if (typeof piece === "string") continue;
                if (piece[3]) glossByTok.set(cursor, piece[3]);
                cursor++;
              }
            }
          }
        }
      }
      for (let t = fromTok; t <= toTok && t < r.tokens.length; t++) {
        if (rawTokens.length >= MAX_HIGHLIGHT_TOKENS) break;
        const tok = r.tokens[t]!;
        for (const aid of tok.analyses) analysisIds.add(aid);
        const cg = glossByTok.get(t);
        rawTokens.push({
          cite: r.cite,
          tokIdx: t,
          surface: r.srcText.slice(tok.start, tok.start + tok.length),
          analysisIds: tok.analyses,
          ...(cg ? { contextGloss: cg } : {}),
        });
      }
    }

    const analysisById = new Map<number, SpanTokenAnalysisInput>();
    const idList = [...analysisIds];
    for (let i = 0; i < idList.length; i += 400) {
      const slice = idList.slice(i, i + 400);
      for (const a of queryRows<{
        id: number;
        lemma_id: number;
        lemma: string;
        homograph: string;
        morph: string;
        src: "e" | "a" | "w" | "n";
        seg: string | null;
        gloss: string;
      }>(
        corpusDb,
        `SELECT a.id, a.lemma_id, l.lemma, l.homograph, m.ud AS morph, a.src, a.seg, l.gloss
         FROM analyses a JOIN lemmas l ON l.id = a.lemma_id JOIN morphs m ON m.id = a.morph_id
         WHERE a.id IN (${slice.map(() => "?").join(",")})`,
        slice,
      )) {
        analysisById.set(a.id, {
          lemmaId: a.lemma_id,
          lemma: a.lemma,
          homograph: a.homograph,
          morph: a.morph,
          src: a.src,
          seg: a.seg,
          gloss: a.gloss,
        });
      }
    }

    const vocabStatuses: Record<number, VocabStatus> = {};
    const lemmaIdsByKey = new Map<string, number[]>();
    const uniqueLemmas = new Set<string>();
    for (const a of analysisById.values()) {
      uniqueLemmas.add(a.lemma);
      const key = `${a.lemma}\0${a.homograph}`;
      const list = lemmaIdsByKey.get(key);
      if (list) list.push(a.lemmaId);
      else lemmaIdsByKey.set(key, [a.lemmaId]);
    }
    const lemmaList = [...uniqueLemmas];
    for (let i = 0; i < lemmaList.length; i += 400) {
      const slice = lemmaList.slice(i, i + 400);
      for (const v of queryRows<{ lemma: string; homograph: string; status: number }>(
        userDb,
        `SELECT lemma, homograph, status FROM vocab WHERE lang = ? AND status > 0 AND lemma IN (${slice.map(() => "?").join(",")})`,
        [meta.lang_code!, ...slice],
      )) {
        const ids = lemmaIdsByKey.get(`${v.lemma}\0${v.homograph}`);
        if (ids) {
          for (const lid of ids) vocabStatuses[lid] = v.status as VocabStatus;
        }
      }
    }

    const tokens: SpanTokenInput[] = rawTokens.map((rt) => ({
      cite: rt.cite,
      tokIdx: rt.tokIdx,
      surface: rt.surface,
      analysisIds: rt.analysisIds,
      ...(rt.contextGloss ? { contextGloss: rt.contextGloss } : {}),
      analyses: rt.analysisIds
        .map((id) => analysisById.get(id))
        .filter((a): a is SpanTokenAnalysisInput => Boolean(a)),
    }));

    return {
      excerpt,
      translation: span.translation,
      ...spanTranslationRef(work.meta, span),
      tokens,
      vocabStatuses,
      startOrd: span.startOrd,
      endOrd: span.endOrd,
    };
  },

  getNotes({ readerIds }): NoteEntry[] {
    const wanted = readerIds && new Set(readerIds);
    const workOf = (corpusId: string, slug: string) =>
      isWorkInPacks(corpusId, slug) ? getCorpusCache(`corpus-${corpusId}.db`).worksBySlug.get(slug) : undefined;
    // Each entry with where it stands in its work, by which the list is set in reading order.
    const found: { entry: NoteEntry; work: number; row: number; tok: number }[] = [];
    const add = (entry: NoteEntry, row: number, tok: number) => {
      if (wanted && !wanted.has(entry.readerId)) return;
      found.push({ entry, work: workOf(entry.readerId, entry.workSlug)?.id ?? Infinity, row, tok });
    };
    const place = (corpusId: string, workSlug: string, lang: string) => {
      const work = workOf(corpusId, workSlug);
      return {
        readerId: corpusId,
        lang,
        workSlug,
        workTitle: work?.meta.title ?? workSlug,
        workAbbr: work?.meta.abbr ?? workSlug,
        workLevels: work?.meta.levels ?? [],
      };
    };

    for (const h of queryRows<HighlightRow>(userDb, `SELECT ${HIGHLIGHT_COLUMNS} FROM highlights`)) {
      if (wanted && !wanted.has(h.corpus_id)) continue;
      const rec = highlightRecord(h);
      const work = workOf(rec.corpusId, rec.workSlug);
      let { startCite: cite, endCite } = rec;
      let excerpt: SpanExcerpt | null = null;
      let translation: string | null = null;
      let ref: { translationRef?: string } = {};
      let ord = 0;
      if (work && rec.placed) {
        const span = loadSpanRows(getPackDb(`corpus-${rec.corpusId}.db`), work.id, rec.startCite, rec.endCite);
        if (span) {
          ord = span.startOrd;
          if (rec.side === null) {
            excerpt = extractSpanExcerpt(span.rows, rec.startTok, rec.endTok, 70);
            if (excerpt) [cite, endCite] = [excerpt.cite, excerpt.endCite ?? excerpt.cite];
            translation = span.translation;
            ref = spanTranslationRef(work.meta, span);
          } else {
            // A translation covers its whole passage, to the last line of the original.
            const last = span.rows.at(-1)!;
            endCite = rowLastLineCite(last.cite, last.layoutJson);
          }
        }
      }
      add({
        kind: "highlight",
        ...place(rec.corpusId, rec.workSlug, rec.lang),
        cite,
        endCite,
        quote: excerpt?.match ?? rec.quote?.exact ?? null,
        note: rec.note,
        tags: rec.tags,
        side: rec.side ?? "source",
        placed: rec.placed,
        createdAt: rec.createdAt,
        highlightId: rec.id,
        highlight: rec,
        excerpt,
        translation,
        ...ref,
      }, ord, rec.startTok);
    }

    for (const c of queryRows<CardRow>(userDb, `SELECT ${CARD_COLUMNS} FROM cards WHERE user_note <> ''`)) {
      const work = workOf(c.corpus_id, c.work_slug);
      const card = cardRecord(c);
      let cite = card.cite;
      let ord = 0;
      if (work && card.placed) {
        const row = queryOne<{ ord: number; cite: string; src_text: string; layout_json: string | null; tok_blob: Uint8Array }>(
          getPackDb(`corpus-${card.corpusId}.db`),
          "SELECT ord, cite, src_text, layout_json, tok_blob FROM rows WHERE work_id = ? AND cite = ?",
          [work.id, card.cite],
        );
        const tok = row && decodeTokenStream(asBytes(row.tok_blob))[card.tokIdx];
        if (row && tok) {
          ord = row.ord;
          cite = extractTokenExcerpt(row.cite, row.src_text, row.layout_json, tok).cite;
        }
      }
      add({
        kind: "card",
        ...place(card.corpusId, card.workSlug, card.lang),
        cite,
        endCite: cite,
        quote: card.quote?.exact ?? card.lemma,
        note: card.userNote,
        tags: [],
        side: "source",
        placed: card.placed,
        createdAt: card.createdAt,
        cardId: card.id,
        lemma: card.lemma,
      }, ord, card.tokIdx);
    }

    for (const b of queryRows<{ corpus_id: string; work_slug: string; cite: string; label: string | null; created_at: number; quote: string | null }>(
      userDb, "SELECT corpus_id, work_slug, cite, label, created_at, quote FROM bookmarks",
    )) {
      const work = workOf(b.corpus_id, b.work_slug);
      const pack = READERS[b.corpus_id as ReaderId]?.pack;
      add({
        kind: "bookmark",
        ...place(b.corpus_id, b.work_slug, pack ? PACK_CODES[pack] : ""),
        cite: b.cite,
        endCite: b.cite,
        // The stored opening stops wherever its length ran out.
        quote: b.quote && truncateAtWord(b.quote, 80, 2).text,
        note: b.label,
        tags: [],
        side: "source",
        placed: true,
        createdAt: b.created_at,
      }, (work && rowOrd(getPackDb(`corpus-${b.corpus_id}.db`), work.id, b.cite)) || 0, -1);
    }

    return found.sort((a, b) =>
      a.entry.lang.localeCompare(b.entry.lang, "en")
      || a.entry.readerId.localeCompare(b.entry.readerId, "en")
      || (a.work === b.work ? 0 : a.work - b.work)
      || a.entry.workSlug.localeCompare(b.entry.workSlug, "en")
      || a.row - b.row
      || a.entry.cite.localeCompare(b.entry.cite, "en", { numeric: true })
      || a.tok - b.tok
    ).map((f) => f.entry);
  },

  getGrammarInventory({ readerId }): string[] {
    const corpusFile = `corpus-${readerId}.db`;
    const ctx = getCorpusCache(corpusFile);
    if (!ctx.grammarInventory) {
      const keys = new Set<string>();
      for (const m of queryRows<{ ud: string }>(getPackDb(corpusFile), "SELECT ud FROM morphs")) {
        for (const key of grammarFeaturesOf(m.ud)) if (!key.includes(",")) keys.add(key);
      }
      ctx.grammarInventory = [...keys];
    }
    return ctx.grammarInventory;
  },

  searchForms({ readerId, feats, workSlug, upos, wordStatus = "any", offset, limit }): FormSearchResponse {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const ctx = getCorpusCache(corpusFile);
    const workId = workSlug ? ctx.worksBySlug.get(workSlug)?.id : undefined;
    if (!feats.length || (workSlug && workId === undefined)) return { total: 0, hits: [] };
    const inList = (n: number) => Array.from({ length: n }, () => "?").join(",");

    const key = JSON.stringify([feats, workId ?? null, upos ?? null, wordStatus]);
    let matches = ctx.formSearch?.key === key ? ctx.formSearch.matches : null;
    if (!matches) {
      // 1. Analyses whose morphology carries every feature, of the wanted word class and word status.
      const hasFeats = createGrammarMatcher(feats, true);
      const allowedUpos = upos?.length ? new Set(upos) : null;
      const morphIds = queryRows<{ id: number; ud: string }>(corpusDb, "SELECT id, ud FROM morphs")
        .filter((m) => hasFeats(m.ud) && (!allowedUpos || allowedUpos.has(parseMorph(m.ud).upos)))
        .map((m) => m.id);
      const lemmaOfAnalysis = new Map<number, number>();
      for (let i = 0; i < morphIds.length; i += 400) {
        const slice = morphIds.slice(i, i + 400);
        for (const a of queryRows<{ id: number; lemma_id: number }>(
          corpusDb,
          `SELECT id, lemma_id FROM analyses WHERE morph_id IN (${inList(slice.length)})`,
          slice,
        )) lemmaOfAnalysis.set(a.id, a.lemma_id);
      }
      let lemmaIds = [...new Set(lemmaOfAnalysis.values())];
      if (wordStatus !== "any") {
        const want = wordStatus === "known" ? VOCAB_KNOWN : wordStatus === "learning" ? VOCAB_LEARNING : VOCAB_NEW;
        const userVocab = loadUserVocabMap(ctx.meta.lang_code!);
        const keep = new Set<number>();
        for (let i = 0; i < lemmaIds.length; i += 400) {
          const slice = lemmaIds.slice(i, i + 400);
          for (const l of queryRows<{ id: number; lemma: string; homograph: string }>(
            corpusDb,
            `SELECT id, lemma, homograph FROM lemmas WHERE id IN (${inList(slice.length)})`,
            slice,
          )) {
            if ((userVocab.get(`${l.lemma}\0${l.homograph}`)?.status ?? VOCAB_NEW) === want) keep.add(l.id);
          }
        }
        lemmaIds = lemmaIds.filter((id) => keep.has(id));
        for (const [aid, lid] of lemmaOfAnalysis) if (!keep.has(lid)) lemmaOfAnalysis.delete(aid);
      }

      // 2. Their lemmas' occurrences, in text order.
      const positions: { rowId: number; tokIdx: number }[] = [];
      for (let i = 0; i < lemmaIds.length; i += 400) {
        const slice = lemmaIds.slice(i, i + 400);
        for (const pr of queryRows<{ postings: Uint8Array }>(
          corpusDb,
          `SELECT postings FROM lemma_postings WHERE lemma_id IN (${inList(slice.length)})${workId !== undefined ? " AND work_id = ?" : ""}`,
          workId !== undefined ? [...slice, workId] : slice,
        )) {
          for (const p of decodePostings(asBytes(pr.postings))) positions.push({ rowId: p.rowId, tokIdx: p.tokIdx });
        }
      }
      positions.sort((a, b) => a.rowId - b.rowId || a.tokIdx - b.tokIdx);

      // 3. Keep the occurrences whose own reading is one of those analyses (the lemma has other forms too).
      matches = [];
      for (let i = 0; i < positions.length;) {
        const rowIds: number[] = [];
        let j = i;
        while (j < positions.length && (rowIds.length < 400 || positions[j]!.rowId === rowIds.at(-1))) {
          if (positions[j]!.rowId !== rowIds.at(-1)) rowIds.push(positions[j]!.rowId);
          j++;
        }
        const toksByRow = new Map(queryRows<{ id: number; tok_blob: Uint8Array }>(
          corpusDb,
          `SELECT id, tok_blob FROM rows WHERE id IN (${inList(rowIds.length)})`,
          rowIds,
        ).map((r) => [r.id, decodeTokenStream(asBytes(r.tok_blob))]));
        let last = "";
        for (; i < j; i++) {
          const p = positions[i]!;
          const here = `${p.rowId}:${p.tokIdx}`;
          if (here === last) continue;
          last = here;
          const analysisId = toksByRow.get(p.rowId)?.[p.tokIdx]?.analyses.find((a) => lemmaOfAnalysis.has(a));
          if (analysisId !== undefined) matches.push({ ...p, analysisId });
        }
      }
      ctx.formSearch = { key, matches };
    }

    const page = matches.slice(offset, offset + limit);
    if (!page.length) return { total: matches.length, hits: [] };
    const rowIds = [...new Set(page.map((m) => m.rowId))];
    const rows = new Map(queryRows<{ id: number; work_id: number; cite: string; src_text: string; layout_json: string | null; tok_blob: Uint8Array }>(
      corpusDb,
      `SELECT id, work_id, cite, src_text, layout_json, tok_blob FROM rows WHERE id IN (${inList(rowIds.length)})`,
      rowIds,
    ).map((r) => [r.id, r]));
    const analysisIds = [...new Set(page.map((m) => m.analysisId))];
    const analyses = new Map(queryRows<{ id: number; lemma_id: number; lemma: string; gloss: string; ud: string }>(
      corpusDb,
      `SELECT a.id, a.lemma_id, l.lemma, l.gloss, m.ud FROM analyses a JOIN lemmas l ON l.id = a.lemma_id JOIN morphs m ON m.id = a.morph_id
       WHERE a.id IN (${inList(analysisIds.length)})`,
      analysisIds,
    ).map((a) => [a.id, a]));
    const hits = page.flatMap((m) => {
      const row = rows.get(m.rowId);
      const an = analyses.get(m.analysisId);
      const work = row && ctx.worksById.get(row.work_id);
      const tok = row && decodeTokenStream(asBytes(row.tok_blob))[m.tokIdx];
      if (!row || !an || !work || !tok) return [];
      return [{
        workSlug: work.slug,
        workTitle: work.meta.title,
        workAbbr: work.meta.abbr,
        workLevels: work.meta.levels,
        rowCite: row.cite,
        excerpt: extractTokenExcerpt(row.cite, row.src_text, row.layout_json, tok, 70),
        lemmaId: an.lemma_id,
        lemma: an.lemma,
        gloss: an.gloss,
        morph: an.ud,
      }];
    });
    return { total: matches.length, hits };
  },

  getMyWords({ lang, readerIds }): MyWordsData {
    const editions = readerIds.filter((id) => hasPackFile(`corpus-${id}.db`)).map((readerId) => {
      const file = `corpus-${readerId}.db`;
      return { readerId, db: getPackDb(file), ...getCorpusCache(file) };
    });
    const first = editions[0]?.meta;

    // Words the learner marked or looked up, as far as the editions' texts contain them: one row per word, its
    // occurrences summed, its glossary link in the first edition that has it and its gloss from the first that glosses it.
    const touched = new Map(queryRows<{ lemma: string; homograph: string; status: number; lookups: number; updated_at: number }>(
      userDb,
      "SELECT lemma, homograph, status, lookups, updated_at FROM vocab WHERE lang = ? AND (status <> 0 OR lookups > 0)",
      [lang],
    ).map((v) => [`${v.lemma}\0${v.homograph}`, v]));
    const byKey = new Map<string, MyWordRow>();
    if (touched.size) {
      for (const ed of editions) {
        const byId = new Map<number, MyWordRow>();
        for (const l of queryRows<{ id: number; lemma: string; homograph: string; upos: string; morph: string; gloss: string; count: number }>(
          ed.db,
          "SELECT l.id, l.lemma, l.homograph, l.upos, m.ud AS morph, l.gloss, l.count FROM lemmas l JOIN morphs m ON m.id = l.morph_id WHERE l.count > 0",
        )) {
          const key = `${l.lemma}\0${l.homograph}`;
          const v = touched.get(key);
          if (!v) continue;
          let word = byKey.get(key);
          if (word) {
            word.count += l.count;
            word.gloss ||= l.gloss;
          } else {
            word = {
              readerId: ed.readerId,
              lemmaId: l.id,
              lemma: l.lemma,
              homograph: l.homograph,
              upos: l.upos,
              morph: l.morph,
              gloss: l.gloss,
              count: l.count,
              status: v.status as VocabStatus,
              lookups: v.lookups,
              updatedAt: v.updated_at,
              works: [],
            };
            byKey.set(key, word);
          }
          byId.set(l.id, word);
        }
        const ids = [...byId.keys()];
        for (let i = 0; i < ids.length; i += 400) {
          const slice = ids.slice(i, i + 400);
          for (const p of queryRows<{ lemma_id: number; work_id: number }>(
            ed.db,
            `SELECT lemma_id, work_id FROM lemma_postings WHERE lemma_id IN (${slice.map(() => "?").join(",")})`,
            slice,
          )) {
            const slug = ed.worksById.get(p.work_id)?.slug;
            if (slug) byId.get(p.lemma_id)!.works.push(`${ed.readerId}/${slug}`);
          }
        }
      }
    }
    const words = [...byKey.values()].sort((a, b) => b.updatedAt - a.updatedAt);

    // Cards of the language, each read from its own edition; a card whose edition is not on the device keeps its
    // place without a passage.
    type ExcerptRow = { cite: string; src_text: string; layout_json: string | null; tok_blob: Uint8Array };
    const rowCache = new Map<string, ExcerptRow | undefined>();
    const editionById = new Map(editions.map((ed) => [ed.readerId, ed]));
    const cards = queryRows<CardRow>(
      userDb,
      `SELECT ${CARD_COLUMNS} FROM cards WHERE lang = ? ORDER BY created_at DESC`,
      [lang],
    ).map((c): MyCardRow => {
      const ed = editionById.get(c.corpus_id);
      const work = ed?.worksBySlug.get(c.work_slug);
      const lemmaRow = ed && queryOne<{ id: number; gloss: string }>(
        ed.db,
        "SELECT id, gloss FROM lemmas WHERE lemma = ? AND homograph = ? LIMIT 1",
        [c.lemma, c.homograph],
      );
      let excerpt: MyCardRow["excerpt"] = null;
      if (ed && work && c.placed !== 0) {
        const key = `${c.corpus_id}\0${work.id}\0${c.cite}`;
        if (!rowCache.has(key)) {
          rowCache.set(key, queryOne<ExcerptRow>(
            ed.db,
            "SELECT cite, src_text, layout_json, tok_blob FROM rows WHERE work_id = ? AND cite = ?",
            [work.id, c.cite],
          ));
        }
        const row = rowCache.get(key);
        const tok = row ? decodeTokenStream(asBytes(row.tok_blob))[c.tok_idx] : undefined;
        if (row && tok) excerpt = extractTokenExcerpt(row.cite, row.src_text, row.layout_json, tok, 70);
      }
      return {
        card: cardRecord(c),
        inReview: c.kind !== "word" || touched.get(`${c.lemma}\0${c.homograph}`)?.status !== VOCAB_KNOWN,
        lemmaId: lemmaRow?.id ?? null,
        gloss: lemmaRow?.gloss ?? "",
        workTitle: work?.meta.title ?? c.work_slug,
        workAbbr: work?.meta.abbr ?? c.work_slug,
        workLevels: work?.meta.levels ?? [],
        excerpt,
      };
    });

    return {
      langCode: lang,
      langName: first?.lang_name ?? lang,
      ...(first?.lang_dir === "rtl" ? { langDir: "rtl" as const } : {}),
      editions: editions.map((ed) => ({
        readerId: ed.readerId,
        name: ed.site.shortName,
        works: ed.worksList.map((w) => ({ slug: w.slug, title: w.meta.title })),
      })),
      words,
      grammar: queryRows<{ feat: string; status: number; updated_at: number }>(
        userDb,
        "SELECT feat, status, updated_at FROM grammar WHERE lang = ? AND status <> 0 ORDER BY updated_at DESC",
        [lang],
      ).map((g) => ({ feat: g.feat, status: g.status as VocabStatus, updatedAt: g.updated_at })),
      cards,
    };
  },

  getLanguageSummary(): LanguageSummary[] {
    const byLang = new Map<string, LanguageSummary>();
    const entry = (lang: string) => {
      let e = byLang.get(lang);
      if (!e) byLang.set(lang, e = { lang, learning: 0, known: 0, lookedUp: 0, cards: 0, highlights: 0, due: 0, duePhrases: 0, ...noUpcomingReviews() });
      return e;
    };
    for (const v of queryRows<{ lang: string; status: number; n: number }>(
      userDb,
      "SELECT lang, status, COUNT(*) AS n FROM vocab WHERE status <> 0 OR lookups > 0 GROUP BY lang, status",
    )) {
      const e = entry(v.lang);
      if (v.status === VOCAB_LEARNING) e.learning += v.n;
      else if (v.status === VOCAB_KNOWN) e.known += v.n;
      else e.lookedUp += v.n;
    }
    const now = Date.now();
    // The same "in review, installed, due now" test as getDueReviewCount, so a language's number is a share of the badge.
    for (const c of queryRows<{
      lang: string; corpus_id: string; work_slug: string; due_at: number | null; reviewed_at: number | null; in_review: number;
    }>(
      userDb,
      `SELECT c.lang, c.corpus_id, c.work_slug, c.due_at, c.reviewed_at, c.placed IS NOT 0 AND ${IN_REVIEW} AS in_review FROM cards c`,
    )) {
      const e = entry(c.lang);
      e.cards++;
      if (!c.in_review || !isWorkInPacks(c.corpus_id, c.work_slug)) continue;
      if (c.due_at === null || c.due_at <= now) e.due++;
      else trackUpcoming(e, c.due_at, c.reviewed_at !== null, now);
    }
    for (const h of queryRows<{
      lang: string; corpus_id: string; work_slug: string; in_review: number; due_at: number | null; reviewed_at: number | null;
    }>(
      userDb,
      "SELECT lang, corpus_id, work_slug, review_state = 'active' AND placed IS NOT 0 AS in_review, due_at, reviewed_at FROM highlights",
    )) {
      const e = entry(h.lang);
      e.highlights++;
      if (!h.in_review || !isWorkInPacks(h.corpus_id, h.work_slug)) continue;
      if (h.due_at === null || h.due_at <= now) {
        e.due++;
        e.duePhrases++;
      } else trackUpcoming(e, h.due_at, h.reviewed_at !== null, now);
    }
    return [...byLang.values()];
  },

  async getDueReviews({ lang, corpusId, kind, tag, excludeIds, limit = 25, includeAll = false }): Promise<ReviewQueueResult> {
    const now = Date.now();
    const elsewhere = new Map<string, CardsElsewhere>();
    const excluded = excludeIds?.length ? new Set<number | string>(excludeIds) : null;
    const scopeRows: ReviewScopeRow[] = [];
    type QueuedEntry =
      | { itemKind: "card"; id: number; dueSort: number; createdAt: number }
      | { itemKind: "highlight"; id: string; dueSort: number; createdAt: number };
    const queued: QueuedEntry[] = [];
    const normalizedTag = tag ? (normalizeTags([tag])[0] ?? "") : "";

    // Keep all saved cards for practice, even Known words. The due queue and badges agree on what is in review.
    for (const r of queryRows<{
      id: number; lang: string; corpus_id: string; work_slug: string; kind: "word" | "form"; due_at: number | null; created_at: number;
      reviewed_at: number | null; in_review: number;
    }>(
      userDb,
      `SELECT c.id, c.lang, c.corpus_id, c.work_slug, c.kind, c.due_at, c.created_at, c.reviewed_at, ${IN_REVIEW} AS in_review FROM cards c`
      + ` WHERE c.placed IS NOT 0${lang ? " AND c.lang = ?" : ""}`,
      lang ? [lang] : undefined,
    )) {
      const matches = !normalizedTag && (!corpusId || r.corpus_id === corpusId) && (!kind || r.kind === kind);
      if (!isWorkInPacks(r.corpus_id, r.work_slug)) {
        if (matches) {
          const key = `${r.corpus_id}\0${r.work_slug}`;
          const work = elsewhere.get(key);
          if (work) work.count++;
          else elsewhere.set(key, { corpusId: r.corpus_id, workSlug: r.work_slug, count: 1 });
        }
        continue;
      }
      scopeRows.push({
        lang: r.lang, corpusId: r.corpus_id, kind: r.kind, dueAt: r.due_at, inReview: Boolean(r.in_review), unreviewed: r.reviewed_at === null,
      });
      if (!matches || excluded?.has(r.id)) continue;
      if (includeAll || (r.in_review && (r.due_at === null || r.due_at <= now))) {
        queued.push({ itemKind: "card", id: r.id, dueSort: r.due_at ?? 0, createdAt: r.created_at });
      }
    }

    for (const h of queryRows<{
      id: string; lang: string; corpus_id: string; work_slug: string; tags_json: string; review_state: string; due_at: number | null; created_at: number;
      reviewed_at: number | null;
    }>(
      userDb,
      "SELECT id, lang, corpus_id, work_slug, tags_json, review_state, due_at, created_at, reviewed_at FROM highlights"
      // Phrases on a translation are notes: review and practice leave them out.
      + ` WHERE placed IS NOT 0 AND side IS NULL${lang ? " AND lang = ?" : ""}`,
      lang ? [lang] : undefined,
    )) {
      const inReview = h.review_state === "active";
      const due = inReview && (h.due_at === null || h.due_at <= now);
      const tags = parseTagsJson(h.tags_json);
      const matchesTag = !normalizedTag || tags.includes(normalizedTag);
      const matches = (!corpusId || h.corpus_id === corpusId) && (!kind || kind === "highlight") && matchesTag;
      if (!isWorkInPacks(h.corpus_id, h.work_slug)) {
        if (matches) {
          const key = `${h.corpus_id}\0${h.work_slug}`;
          const work = elsewhere.get(key);
          if (work) work.count++;
          else elsewhere.set(key, { corpusId: h.corpus_id, workSlug: h.work_slug, count: 1 });
        }
        continue;
      }
      scopeRows.push({ lang: h.lang, corpusId: h.corpus_id, kind: "highlight", dueAt: h.due_at, inReview, unreviewed: h.reviewed_at === null, tags });
      if (!matches || excluded?.has(h.id)) continue;
      if (includeAll || due) {
        queued.push({ itemKind: "highlight", id: h.id, dueSort: h.due_at ?? 0, createdAt: h.created_at });
      }
    }

    queued.sort((a, b) => a.dueSort - b.dueSort || a.createdAt - b.createdAt);
    const summary = summarizeReviewScope(scopeRows, now, { corpusId, kind, tag: normalizedTag || undefined });

    const corpusCtxCache = new Map<string, {
      db: Database;
      corpusFile: string;
      langFile: string;
      meta: Record<string, string>;
      worksBySlug: Map<string, { id: number; meta: PackedWorkMeta }>;
      resolvedPackId: string;
      analysisCache: Map<number, TokenAnalysisCandidate>;
    }>();
    const getCorpusCtx = (id: string) => {
      const cached = corpusCtxCache.get(id);
      if (cached) return cached;
      const corpusFile = `corpus-${id}.db`;
      if (!hasPackFile(corpusFile)) return null;
      const corpusDb = getPackDb(corpusFile);
      const { meta, worksBySlug } = getCorpusCache(corpusFile);
      const langFile = resolveLangFile("", meta.lang_code!);
      const resolvedPackId = /^lang-(.+)\.db$/.exec(langFile)?.[1] ?? meta.lang_code!;
      const ctx = { db: corpusDb, corpusFile, langFile, meta, worksBySlug, resolvedPackId, analysisCache: new Map<number, TokenAnalysisCandidate>() };
      corpusCtxCache.set(id, ctx);
      return ctx;
    };

    const items: ReviewQueueItem[] = [];
    const dictJobs: { item: DueReviewItem; promise: Promise<DictHit | null> }[] = [];
    const dictPromises = new Map<string, Promise<DictHit | null>>();
    let remaining = queued.length;
    for (const entry of queued) {
      if (items.length >= limit) break;
      remaining--;
      if (entry.itemKind === "highlight") {
        const h = queryOne<HighlightRow>(userDb, `SELECT ${HIGHLIGHT_COLUMNS} FROM highlights WHERE id = ?`, [entry.id]);
        if (!h) continue;
        const ctx = getCorpusCtx(h.corpus_id);
        if (!ctx) continue;
        const work = ctx.worksBySlug.get(h.work_slug);
        if (!work) continue;
        const span = loadSpanRows(ctx.db, work.id, h.start_cite, h.end_cite);
        if (!span) continue;
        const excerpt = extractSpanExcerpt(span.rows, h.start_tok, h.end_tok, 90);
        if (!excerpt) continue;
        const item: DueHighlightReviewItem = {
          itemKind: "highlight",
          highlight: highlightRecord(h),
          workTitle: work.meta.title,
          workAbbr: work.meta.abbr,
          workLevels: work.meta.levels,
          excerpt,
          translation: span.translation,
          ...spanTranslationRef(work.meta, span),
          langCode: ctx.meta.lang_code!,
          langName: ctx.meta.lang_name!,
          ...(ctx.meta.lang_dir === "rtl" ? { langDir: "rtl" as const } : {}),
          packId: ctx.resolvedPackId,
        };
        items.push(item);
        continue;
      }

      // Fetch the passage and scheduling state only for the current batch.
      const c = queryOne<CardRow>(userDb, `SELECT ${CARD_COLUMNS} FROM cards WHERE id = ?`, [entry.id])!;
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
      const lemmaRow = queryOne<{ id: number; gloss: string; fold: string }>(
        ctx.db,
        "SELECT id, gloss, fold FROM lemmas WHERE lemma = ? AND homograph = ? LIMIT 1",
        [c.lemma, c.homograph],
      );
      let seg: string | undefined;
      let isCompound = false;
      if (tok.analyses.length) {
        const missing = tok.analyses.filter((aid) => !ctx.analysisCache.has(aid));
        for (let i = 0; i < missing.length; i += 400) {
          const slice = missing.slice(i, i + 400);
          for (const a of queryRows<{ id: number; lemma: string; homograph: string; morph: string; src: string; seg: string | null }>(
            ctx.db,
            `SELECT a.id, l.lemma, l.homograph, m.ud AS morph, a.src, a.seg
             FROM analyses a JOIN lemmas l ON l.id = a.lemma_id JOIN morphs m ON m.id = a.morph_id
             WHERE a.id IN (${slice.map(() => "?").join(",")})`,
            slice,
          )) {
            ctx.analysisCache.set(a.id, a);
          }
        }
        const candidates = tok.analyses.flatMap((aid) => {
          const an = ctx.analysisCache.get(aid);
          return an ? [an] : [];
        });
        const resolved = resolveCardSegment(candidates, { lemma: c.lemma, homograph: c.homograph, morphUd: c.morph_ud });
        seg = resolved.seg;
        isCompound = resolved.isCompound;
      }
      const cardTranslation = rowTranslationText(row.tr_text);
      const item: DueReviewItem = {
        itemKind: "card",
        card: cardRecord(c),
        vocab: getVocabState(c.lang, c.lemma, c.homograph),
        lemmaId: lemmaRow?.id ?? null,
        workTitle: work.meta.title,
        workAbbr: work.meta.abbr,
        workLevels: work.meta.levels,
        excerpt,
        translation: cardTranslation,
        ...(cardTranslation ? { translationRef: rowPassageRef(work.meta, row.cite, row.layout_json) } : {}),
        gloss: lemmaRow?.gloss ?? "",
        langCode: ctx.meta.lang_code!,
        langName: ctx.meta.lang_name!,
        ...(ctx.meta.lang_dir === "rtl" ? { langDir: "rtl" as const } : {}),
        packId: ctx.resolvedPackId,
        ...(seg ? { seg } : {}),
        ...(isCompound ? { isCompound: true } : {}),
      };
      items.push(item);
      if (lemmaRow?.fold) {
        const dKey = `${ctx.corpusFile}\0${ctx.langFile}\0${lemmaRow.fold}`;
        let promise = dictPromises.get(dKey);
        if (!promise) {
          promise = lookupMergedDict(ctx.corpusFile, ctx.langFile, lemmaRow.fold);
          dictPromises.set(dKey, promise);
        }
        dictJobs.push({ item, promise });
      }
    }
    if (dictJobs.length) {
      const hits = await Promise.all(dictJobs.map((j) => j.promise));
      for (let i = 0; i < dictJobs.length; i++) {
        const reading = hits[i]?.reading;
        if (reading) dictJobs[i]!.item.reading = reading;
      }
    }
    return {
      items,
      facets: summary.facets,
      availableKinds: summary.availableKinds,
      availableTags: summary.availableTags,
      totalSaved: summary.totalSaved,
      dueCount: summary.dueCount,
      nextDueAt: summary.nextDueAt,
      heldNew: summary.heldNew,
      heldNewAt: summary.heldNewAt,
      remaining,
      elsewhere: [...elsewhere.values()],
    };
  },

  submitReview({ cardId, rating }) {
    const now = Date.now();
    const card = queryOne<CardRow>(userDb, `SELECT ${CARD_COLUMNS} FROM cards WHERE id = ?`, [cardId]);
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
    const snapshot: ReviewSnapshot = {
      cardId: card.id,
      cardKey: cardKey(card),
      dueAt: card.due_at,
      stability: card.stability,
      difficulty: card.difficulty,
      reviewedAt: card.reviewed_at,
      changedAt: now,
    };
    let promoted = false;
    let vocabChanged = false;

    userDb.exec("BEGIN");
    try {
      execSql(
        userDb,
        `UPDATE cards SET ${KEEP_INTRODUCED_AT}, due_at = ?, stability = ?, difficulty = ?, reviewed_at = ?, changed_at = ?, scheduled_at = ? WHERE id = ?`,
        [update.dueAt, update.stability, update.difficulty, now, now, now, cardId],
      );

      if (card.kind === "form") {
        // A form card trains the tracked grammar it carries (the optative, the dative), never the word.
        const tracked = loadGrammarStatuses(card.lang);
        const prevGrammar: Record<string, VocabStatus> = {};
        for (const feat of grammarFeaturesOf(card.morph_ud ?? "")) {
          const current = tracked[feat];
          if (current === undefined) continue;
          const next = mergeVocabStatusAfterReview(current, update.status);
          if (next !== current) {
            if (!Object.hasOwn(prevGrammar, feat)) prevGrammar[feat] = current;
            tracked[feat] = next;
            writeGrammarStatus(card.lang, feat, next, now);
            if (current !== VOCAB_KNOWN && next === VOCAB_KNOWN) promoted = true;
          }
        }
        if (Object.keys(prevGrammar).length) snapshot.grammarStatuses = prevGrammar;
      } else {
        const nextVocabStatus = mergeVocabStatusAfterReview(prevVocab.status, update.status);
        if (nextVocabStatus !== prevVocab.status) {
          snapshot.vocabStatus = prevVocab.status;
          vocabChanged = true;
          if (prevVocab.status !== VOCAB_KNOWN && nextVocabStatus === VOCAB_KNOWN) promoted = true;
          execSql(
            userDb,
            "INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at, status_at) VALUES (?, ?, ?, ?, 0, ?, ?) "
            + "ON CONFLICT(lang, lemma, homograph) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at, "
            + "status_at = excluded.status_at",
            [card.lang, card.lemma, card.homograph, nextVocabStatus, now, now],
          );
        }
      }
      userDb.exec("COMMIT");
    } catch (err) {
      userDb.exec("ROLLBACK");
      throw err;
    }
    if (vocabChanged) invalidateFormSearchCache(card.lang);
    return { ...update, dueReviewCount: getDueReviewCount(), snapshot, promoted };
  },

  restoreReview({ snapshot }) {
    const row = queryOne<CardRow & { changed_at: number | null }>(
      userDb,
      `SELECT ${CARD_COLUMNS}, changed_at FROM cards WHERE id = ?`,
      [snapshot.cardId],
    );
    if (!row || cardKey(row) !== snapshot.cardKey) return { card: null, vocabStatus: null, dueReviewCount: getDueReviewCount() };

    const { pushedThrough } = readSyncMeta(syncSqlOf(userDb));
    const prevTimes: (number | null | undefined)[] = [snapshot.changedAt, row.changed_at, pushedThrough];
    if (snapshot.vocabStatus !== undefined) {
      const v = queryOne<{ status_at: number | null }>(
        userDb,
        "SELECT status_at FROM vocab WHERE lang = ? AND lemma = ? AND homograph = ?",
        [row.lang, row.lemma, row.homograph],
      );
      prevTimes.push(v?.status_at);
    }
    if (snapshot.grammarStatuses) {
      for (const feat of Object.keys(snapshot.grammarStatuses)) {
        const g = queryOne<{ updated_at: number }>(
          userDb,
          "SELECT updated_at FROM grammar WHERE lang = ? AND feat = ?",
          [row.lang, feat],
        );
        prevTimes.push(g?.updated_at);
      }
    }
    const restoreAt = nextSyncTimestamp(Date.now(), ...prevTimes);

    userDb.exec("BEGIN");
    try {
      execSql(
        userDb,
        "UPDATE cards SET due_at = ?, stability = ?, difficulty = ?, reviewed_at = ?, changed_at = ?, scheduled_at = ? WHERE id = ?",
        [snapshot.dueAt, snapshot.stability, snapshot.difficulty, snapshot.reviewedAt, restoreAt, restoreAt, snapshot.cardId],
      );
      if (snapshot.vocabStatus !== undefined) {
        execSql(
          userDb,
          "INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at, status_at) VALUES (?, ?, ?, ?, 0, ?, ?) "
          + "ON CONFLICT(lang, lemma, homograph) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at, "
          + "status_at = excluded.status_at",
          [row.lang, row.lemma, row.homograph, snapshot.vocabStatus, restoreAt, restoreAt],
        );
      }
      if (snapshot.grammarStatuses) {
        for (const [feat, prevStatus] of Object.entries(snapshot.grammarStatuses)) {
          writeGrammarStatus(row.lang, feat, prevStatus, restoreAt);
        }
      }
      userDb.exec("COMMIT");
    } catch (err) {
      userDb.exec("ROLLBACK");
      throw err;
    }
    if (snapshot.vocabStatus !== undefined) invalidateFormSearchCache(row.lang);
    const updated = queryOne<CardRow>(userDb, `SELECT ${CARD_COLUMNS} FROM cards WHERE id = ?`, [snapshot.cardId])!;
    const vocabStatus = getVocabState(row.lang, row.lemma, row.homograph).status;
    return { card: cardRecord(updated), vocabStatus, dueReviewCount: getDueReviewCount() };
  },

  submitHighlightReview({ highlightId, rating }) {
    const now = Date.now();
    const row = queryOne<HighlightRow & { changed_at: number | null }>(
      userDb,
      `SELECT ${HIGHLIGHT_COLUMNS}, changed_at FROM highlights WHERE id = ?`,
      [highlightId],
    );
    if (!row) throw new Error(`Highlight "${highlightId}" not found`);

    const prevState: HighlightReviewState = isHighlightReviewState(row.review_state) ? row.review_state : "active";
    const update = scheduleReview(
      {
        stability: row.stability,
        difficulty: row.difficulty,
        dueAt: row.due_at,
        updatedAt: row.reviewed_at,
        status: prevState === "mastered" ? VOCAB_KNOWN : VOCAB_LEARNING,
      },
      rating,
      now,
    );
    const nextState = nextHighlightReviewState(prevState, update.status);
    const promoted = prevState !== "mastered" && nextState === "mastered";
    const changedAt = nextSyncTimestamp(now, row.changed_at, readSyncMeta(syncSqlOf(userDb)).pushedThrough);
    const snapshot: HighlightReviewSnapshot = {
      highlightId: row.id,
      reviewState: prevState,
      dueAt: row.due_at,
      stability: row.stability,
      difficulty: row.difficulty,
      reviewedAt: row.reviewed_at,
      changedAt,
    };
    execSql(
      userDb,
      `UPDATE highlights SET ${KEEP_INTRODUCED_AT}, review_state = ?, due_at = ?, stability = ?, difficulty = ?, reviewed_at = ?, changed_at = ?, scheduled_at = ? WHERE id = ?`,
      [nextState, update.dueAt, update.stability, update.difficulty, now, changedAt, changedAt, highlightId],
    );
    return { ...update, reviewState: nextState, dueReviewCount: getDueReviewCount(), snapshot, promoted };
  },

  restoreHighlightReview({ snapshot }) {
    const row = queryOne<HighlightRow & { changed_at: number | null }>(
      userDb,
      `SELECT ${HIGHLIGHT_COLUMNS}, changed_at FROM highlights WHERE id = ?`,
      [snapshot.highlightId],
    );
    if (!row) return { highlight: null, dueReviewCount: getDueReviewCount() };
    const { pushedThrough } = readSyncMeta(syncSqlOf(userDb));
    const restoreAt = nextSyncTimestamp(Date.now(), snapshot.changedAt, row.changed_at, pushedThrough);
    const updated = queryOne<HighlightRow>(
      userDb,
      "UPDATE highlights SET review_state = ?, due_at = ?, stability = ?, difficulty = ?, reviewed_at = ?, changed_at = ?, scheduled_at = ? "
      + `WHERE id = ? RETURNING ${HIGHLIGHT_COLUMNS}`,
      [
        snapshot.reviewState, snapshot.dueAt, snapshot.stability, snapshot.difficulty, snapshot.reviewedAt, restoreAt, restoreAt,
        snapshot.highlightId,
      ],
    )!;
    return { highlight: highlightRecord(updated), dueReviewCount: getDueReviewCount() };
  },

  getStudyPassages({ readerId, workSlug, limit = 25 }): StudyPassageHit[] {
    const file = `corpus-${readerId}.db`;
    const db = getPackDb(file);
    const { meta, worksBySlug, worksById } = getCorpusCache(file);
    const workId = workSlug ? worksBySlug.get(workSlug)?.id : undefined;
    if (workSlug && workId === undefined) return [];
    const known = new Set(queryRows<{ lemma: string; homograph: string }>(
      userDb, "SELECT lemma, homograph FROM vocab WHERE lang = ? AND status = ?", [meta.lang_code, VOCAB_KNOWN],
    ).map((r) => `${r.lemma}\0${r.homograph}`));
    const knownIds = new Set<number>();
    if (known.size) {
      for (const l of queryRows<{ id: number; lemma: string; homograph: string }>(db, "SELECT id, lemma, homograph FROM lemmas")) {
        if (known.has(`${l.lemma}\0${l.homograph}`)) knownIds.add(l.id);
      }
    }
    // Rank compact lemma lists before reading texts or glosses for the winning passages.
    const rows = queryRows<{ rowId: number; workId: number; ord: number; cite: string; lemmasBlob: Uint8Array }>(
      db, "SELECT id AS rowId, work_id AS workId, ord, cite, lemmas_blob AS lemmasBlob FROM rows"
      + (workId === undefined ? "" : " WHERE work_id = ?"),
      workId === undefined ? undefined : [workId],
    );
    const ranked = rankPassagesIPlusOne(rows, knownIds, { limit });
    const unknown = new Set<number>();
    for (const p of ranked) for (const id of p.unknownIds.slice(0, 8)) unknown.add(id);
    const lemmas = new Map<number, { id: number; lemma: string; gloss: string }>();
    if (unknown.size) {
      for (const l of queryRows<{ id: number; lemma: string; gloss: string }>(
        db, `SELECT id, lemma, gloss FROM lemmas WHERE id IN (${Array(unknown.size).fill("?").join(",")})`, [...unknown],
      )) lemmas.set(l.id, l);
    }
    const preview = (text: string) => {
      const cut = truncateAtWord(text, 220);
      return cut.truncated ? `${cut.text} …` : cut.text;
    };
    return ranked.map((p) => {
      const w = worksById.get(p.workId)!;
      const row = queryOne<{ src_text: string; tr_text: string | null }>(db, "SELECT src_text, tr_text FROM rows WHERE id = ?", [p.rowId])!;
      const tr = firstTranslationText(row.tr_text);
      return {
        workSlug: w.slug,
        workTitle: w.meta.title,
        workAbbr: w.meta.abbr,
        workLevels: w.meta.levels,
        cite: p.cite,
        ord: p.ord,
        srcPreview: preview(row.src_text.replaceAll(UNIT_SEP, " ").replace(/\n+/g, " ").trim()),
        trPreview: tr ? preview(tr) : null,
        totalLemmas: p.totalLemmas,
        knownLemmas: p.knownLemmas,
        coverage: p.coverage,
        unknownLemmas: p.unknownIds.slice(0, 8).map((id) => lemmas.get(id)!),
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

  getMorphDrills({ readerId, workSlug, upos, vocabFocus = "all", grammar, grammarAll = false, limit = 10, seed }): MorphDrillSet {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, worksById: worksMap, worksBySlug } = getCorpusCache(corpusFile);
    const langCode = meta.lang_code!;
    const rng = mulberry32(seed ?? Date.now());
    const allowedUpos = upos?.length ? new Set(upos) : null;
    const grammarMatch = grammar?.length ? createGrammarMatcher(grammar, grammarAll) : null;
    /** Morphs a prompt may test when a grammar filter is set; every morph still serves as a distractor. */
    const targetMorphIds = grammarMatch ? new Set<number>() : null;

    const morphById = new Map<number, { ud: string; upos: string }>();
    const morphsByUpos = new Map<string, string[]>();
    const classMorphs = new Map<string, string[]>();
    for (const m of queryRows<{ id: number; ud: string }>(corpusDb, "SELECT id, ud FROM morphs")) {
      const sig = inflectionSignature(m.ud);
      if (!sig) continue;
      const inClass = classMorphs.get(sig.upos);
      if (inClass) inClass.push(m.ud);
      else classMorphs.set(sig.upos, [m.ud]);
      if (allowedUpos && !allowedUpos.has(sig.upos)) continue;
      morphById.set(m.id, { ud: m.ud, upos: sig.upos });
      if (grammarMatch?.(m.ud)) targetMorphIds!.add(m.id);
      const list = morphsByUpos.get(sig.upos);
      if (list) list.push(m.ud);
      else morphsByUpos.set(sig.upos, [m.ud]);
    }
    const classes: Record<string, string[]> = {};
    for (const [u, morphs] of classMorphs) if (morphs.length >= 2) classes[u] = morphs;
    const empty: MorphDrillSet = { items: [], morphsByUpos: {}, classes };
    if (!morphById.size || targetMorphIds?.size === 0) return empty;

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
    /** The written piece of each edition analysis that is one grammatical word of a longer written word. */
    const segOf = new Map<number, string>();
    for (const a of queryRows<{ id: number; lemma_id: number; morph_id: number; seg: string | null }>(
      corpusDb,
      "SELECT id, lemma_id, morph_id, seg FROM analyses WHERE src = 'e'",
    )) {
      if (a.seg) segOf.set(a.id, a.seg);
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
      tok: { start: number; length: number; analyses: number[] };
      /** Which of the written word's grammatical words is drilled. */
      segIdx: number;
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
    // A written word joining several grammatical words (a Hebrew or Arabic proclitic, the stem, an enclitic; Latin -que;
    // a Sanskrit compound) offers each of them to parse. A word the edition leaves ambiguous offers none.
    const addCandidate = (row: DrillRow, tokIdx: number, source: DrillSource): void => {
      const tok = tokensOf(row)[tokIdx];
      if (!tok || (tok.analyses.length > 1 && !tok.analyses.every((id) => segOf.has(id)))) return;
      tok.analyses.forEach((analysisId, segIdx) => {
        const analysis = analysisById.get(analysisId);
        if (!analysis || (targetMorphIds && !targetMorphIds.has(analysis.morphId))) return;
        const pairKey = `${analysis.lemmaId}:${analysis.morphId}`;
        if (seenPairs.has(pairKey)) return;
        seenPairs.add(pairKey);
        const status = lemmaById.get(analysis.lemmaId)!.status;
        if (!vocabFocusAdmits(status, vocabFocus)) return;
        const tier = morphDrillTier(status, vocabFocus, source);
        candidates.push({ row, tokIdx, tok, segIdx, lemmaId: analysis.lemmaId, morphId: analysis.morphId, tier, rand: rng() });
      });
    };

    const cardLocs = queryRows<{ work_slug: string; cite: string; tok_idx: number }>(
      userDb,
      workSlug
        ? "SELECT work_slug, cite, tok_idx FROM cards WHERE placed IS NOT 0 AND corpus_id = ? AND work_slug = ?"
        : "SELECT work_slug, cite, tok_idx FROM cards WHERE placed IS NOT 0 AND corpus_id = ?",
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

    if (candidates.length < maxCandidates && targetMorphIds) {
      // A wanted form may be rare (the optative): walk only occurrences of lemmas that have it, a batch of rows at a time.
      const lemmaIds = [...new Set([...analysisById.values()].filter((a) => targetMorphIds.has(a.morphId)).map((a) => a.lemmaId))];
      const positions: { rowId: number; tokIdx: number }[] = [];
      for (let i = 0; i < lemmaIds.length; i += 400) {
        const slice = lemmaIds.slice(i, i + 400);
        const postingRows = queryRows<{ postings: Uint8Array }>(
          corpusDb,
          `SELECT postings FROM lemma_postings WHERE lemma_id IN (${slice.map(() => "?").join(",")})`
          + (targetWorkId !== undefined ? " AND work_id = ?" : ""),
          targetWorkId !== undefined ? [...slice, targetWorkId] : slice,
        );
        for (const pr of postingRows) {
          for (const p of decodePostings(asBytes(pr.postings))) positions.push({ rowId: p.rowId, tokIdx: p.tokIdx });
        }
      }
      shuffleInPlace(positions, rng);
      for (let i = 0; i < positions.length && candidates.length < maxCandidates; i += 400) {
        const batch = positions.slice(i, i + 400);
        const rowIds = [...new Set(batch.map((p) => p.rowId))];
        const rowMap = new Map(queryRows<DrillRow>(
          corpusDb,
          `SELECT id, work_id, ord, cite, src_text, tr_text, layout_json, tok_blob FROM rows WHERE id IN (${rowIds.map(() => "?").join(",")})`,
          rowIds,
        ).map((r) => [r.id, r]));
        for (const p of batch) {
          const row = rowMap.get(p.rowId);
          if (row) addCandidate(row, p.tokIdx, "sample");
          if (candidates.length >= maxCandidates) break;
        }
      }
    } else if (candidates.length < maxCandidates) {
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
      const translation = rowTranslationText(c.row.tr_text);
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
        ...(translation ? { translationRef: rowPassageRef(w.meta, c.row.cite, c.row.layout_json) } : {}),
        lemmaId: c.lemmaId,
        lemma: lemmaInfo.lemma,
        homograph: lemmaInfo.homograph,
        gloss: lemmaInfo.gloss,
        upos: morphInfo.upos,
        morph: morphInfo.ud,
        sameLemmaMorphs,
        vocabStatus: lemmaInfo.status,
        segments: c.tok.analyses.length > 1
          ? c.tok.analyses.map((id, i) => ({ text: segOf.get(id)!, target: i === c.segIdx }))
          : null,
      });
    }
    const poolRecord: Record<string, string[]> = {};
    for (const u of usedUpos) poolRecord[u] = morphsByUpos.get(u) ?? [];
    return { items, morphsByUpos: poolRecord, classes };
  },

  getMatchingMorphs({ readerId, grammar, grammarAll }): string[] {
    if (!grammar.length) return [];
    const corpusDb = getPackDb(`corpus-${readerId}.db`);
    const match = createGrammarMatcher(grammar, grammarAll);
    return queryRows<{ ud: string }>(corpusDb, "SELECT ud FROM morphs")
      .map((r) => r.ud)
      .filter(match);
  },

  async getParadigmDrills({
    readerId,
    packId,
    lemmaId,
    kind,
    vocabFocus = "all",
    grammar,
    grammarAll,
    allowedCells,
    sharedKind,
    cellsPerParadigm = 3,
    limit = 10,
    seed,
  }): Promise<ParadigmDrillItem[]> {
    const corpusFile = `corpus-${readerId}.db`;
    const corpusDb = getPackDb(corpusFile);
    const { meta, worksBySlug, worksById } = getCorpusCache(corpusFile);
    const langCode = meta.lang_code!;
    const langFile = resolveLangFile(packId, langCode);
    const hasLangPara = hasPackFile(langFile) && getBlockBoundaries(langFile, getPackDb(langFile), "para_blocks").length > 0;
    const hasCorpusPara = getBlockBoundaries(corpusFile, corpusDb, "para_blocks").length > 0;
    if (!hasLangPara && !hasCorpusPara) return [];
    const allowedSet = allowedCells ? new Set(allowedCells) : undefined;
    if (allowedSet && !allowedSet.size) return [];

    const rng = mulberry32(seed ?? Date.now());
    const userVocab = loadUserVocabMap(langCode);
    const { fold } = spellingForLang(langCode);

    // When filtering by grammar (e.g. Mood=Opt), identify lemmas attested with matching morphs so rare forms surface first.
    let grammarLemmaIds: Set<number> | null = null;
    if (grammar?.length) {
      const match = createGrammarMatcher(grammar, grammarAll);
      const morphIds = queryRows<{ id: number; ud: string }>(corpusDb, "SELECT id, ud FROM morphs")
        .filter((m) => match(m.ud))
        .map((m) => m.id);
      if (morphIds.length) {
        grammarLemmaIds = new Set<number>();
        for (let i = 0; i < morphIds.length; i += 400) {
          const slice = morphIds.slice(i, i + 400);
          for (const a of queryRows<{ lemma_id: number }>(
            corpusDb,
            `SELECT DISTINCT lemma_id FROM analyses WHERE morph_id IN (${slice.map(() => "?").join(",")})`,
            slice,
          )) grammarLemmaIds.add(a.lemma_id);
        }
      }
    }

    // Collect saved cards and recent lookups in this corpus so paradigms and cells that tripped the reader surface first.
    const savedCards = queryRows<{ lemma: string; homograph: string; work_slug: string; cite: string; tok_idx: number }>(
      userDb,
      "SELECT lemma, homograph, work_slug, cite, tok_idx FROM cards WHERE placed IS NOT 0 AND corpus_id = ?",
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
        const form = fold(entry.src.slice(tok.start, tok.start + tok.length).trim());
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
      const grammarPriority = grammarLemmaIds ? (grammarLemmaIds.has(l.id) ? 0 : 1) : 0;
      return { ...l, status, tier, rankScore, grammarPriority };
    }).filter((l) => vocabFocusAdmits(l.status, vocabFocus));
    prioritized.sort((a, b) => a.grammarPriority - b.grammarPriority || a.tier - b.tier || b.rankScore - a.rankScore);

    const preferredKindsForUpos = (upos: string): readonly string[] => {
      if (upos === "VERB" || upos === "AUX") return ["verb", "adj"];
      if (upos === "NOUN" || upos === "PROPN") return ["noun"];
      if (upos === "ADJ") return ["adj"];
      if (upos === "PRON" || upos === "DET") return ["personal", "pron"];
      return [];
    };

    const findPassagesForLemma = (
      targetLemmaId: number,
      targets: readonly { cellKey: string; acceptedForms: readonly string[] }[],
    ): Record<string, ParadigmDrillPassage> | undefined => {
      const postings: { rowId: number; tokIdx: number }[] = [];
      for (const pr of queryRows<{ postings: Uint8Array }>(
        corpusDb,
        "SELECT postings FROM lemma_postings WHERE lemma_id = ? LIMIT 8",
        [targetLemmaId],
      )) {
        const decoded = decodePostings(asBytes(pr.postings));
        const step = Math.max(1, Math.floor(decoded.length / 12));
        for (let idx = 0; idx < decoded.length && postings.length < 64; idx += step) postings.push(decoded[idx]!);
        if (postings.length >= 64) break;
      }
      if (!postings.length) return undefined;
      const rowIds = [...new Set(postings.map((p) => p.rowId))];
      const rowMap = new Map(
        queryRows<{ id: number; work_id: number; cite: string; src_text: string; tok_blob: Uint8Array }>(
          corpusDb,
          `SELECT id, work_id, cite, src_text, tok_blob FROM rows WHERE id IN (${rowIds.map(() => "?").join(",")})`,
          rowIds,
        ).map((r) => [r.id, r]),
      );
      const targetFormSets = targets.map((t) => ({ cellKey: t.cellKey, forms: new Set(t.acceptedForms.map(fold)) }));
      const passages: Record<string, ParadigmDrillPassage> = {};
      let fallback: ParadigmDrillPassage | undefined;
      for (const p of postings) {
        const row = rowMap.get(p.rowId);
        const work = row ? worksById.get(row.work_id) : undefined;
        const tok = row && work ? decodeTokenStream(asBytes(row.tok_blob))[p.tokIdx] : undefined;
        const match = tok ? row!.src_text.slice(tok.start, tok.start + tok.length).trim() : "";
        if (!match) continue;
        const hit: ParadigmDrillPassage = {
          workSlug: work!.slug,
          workAbbr: work!.meta.abbr,
          workLevels: work!.meta.levels,
          rowCite: row!.cite,
          match,
        };
        fallback ??= hit;
        const folded = fold(match);
        for (const tf of targetFormSets) if (!passages[tf.cellKey] && tf.forms.has(folded)) passages[tf.cellKey] = hit;
        if (Object.keys(passages).length === targetFormSets.length) break;
      }
      if (!fallback) return undefined;
      for (const tf of targetFormSets) passages[tf.cellKey] ??= fallback;
      return passages;
    };

    const items: ParadigmDrillItem[] = [];
    const maxScan = lemmaId !== undefined ? 1 : Math.min(prioritized.length, Math.max(limit * 30, 180));
    for (let i = 0; i < maxScan && items.length < limit; i++) {
      const l = prioritized[i]!;
      const paras = await lookupMergedParadigms(corpusFile, langFile, l.fold);
      const filtered = paras.filter((p) => (!kind || p.kind === kind) && isParadigmSpellingCompatible(p, l.lemma));
      if (!filtered.length) continue;

      const wantedKinds = preferredKindsForUpos(l.upos);
      const paradigm =
        filtered.find((p) => p.lemma === l.lemma && (!wantedKinds.length || wantedKinds.includes(p.kind)))
        ?? filtered.find((p) => !wantedKinds.length || wantedKinds.includes(p.kind))
        ?? filtered.find((p) => p.lemma === l.lemma)
        ?? filtered[0]!;
      // A table of another class than this word's belongs to a word spelled the same (sá "that" beside sá "to sow"):
      // that one presents it, under its own lemma and gloss, so this one never heads a table that is not its own.
      if (wantedKinds.length && !wantedKinds.includes(paradigm.kind)
        && queryRows<{ upos: string }>(corpusDb, "SELECT upos FROM lemmas WHERE fold = ? AND id <> ? AND count > 0", [l.fold, l.id])
          .some((other) => preferredKindsForUpos(other.upos).includes(paradigm.kind))) continue;

      const targets = buildParadigmDrill(paradigm, {
        maxTargets: cellsPerParadigm,
        distractorCount: 3,
        rng,
        priorityForms: priorityFormsByLemma.get(l.lemma),
        allowedCells: allowedSet,
        fold,
        // The drill header prints the lemma, so a blank that accepts it would be given away.
        shownLemma: l.lemma,
      });
      if (!targets.length) continue;

      const passages = findPassagesForLemma(l.id, targets);
      // A table shared by several lemmas lists forms that are not this lemma's: the caller blanks only its own readings' cells.
      const morphs = sharedKind && paradigm.kind === sharedKind
        ? queryRows<{ ud: string }>(
          corpusDb,
          "SELECT DISTINCT m.ud FROM analyses a JOIN morphs m ON m.id = a.morph_id WHERE a.lemma_id = ? AND a.src = 'e'",
          [l.id],
        ).map((r) => r.ud)
        : undefined;
      items.push({
        lemmaId: l.id,
        lemma: l.lemma,
        homograph: l.homograph,
        gloss: l.gloss,
        upos: l.upos,
        vocabStatus: l.status,
        paradigm,
        targets,
        ...(passages ? { passages } : {}),
        ...(morphs ? { morphs } : {}),
      });
    }
    return items;
  },

  getSyncChanges() {
    // A change made once this returns is at least as late as `through`, so the next push still finds it.
    const through = Date.now() - 1;
    const sql = syncSqlOf(userDb);
    const { cursor, pushedThrough } = readSyncMeta(sql);
    return { cursor, through, items: collectChanges(sql, pushedThrough) };
  },

  applySyncItems({ items, cursor, pushedThrough }) {
    const sql = syncSqlOf(userDb);
    const changed = applyItems(sql, items, { cursor, pushedThrough });
    if (changed > 0) {
      // Pulled word statuses change which forms a status-filtered form search returns.
      invalidateFormSearchCache();
      // A pulled card or phrase was saved in the other device's text, which may be cut differently from this one's.
      placeSavedItems();
      // And its word may be spelled as that device's text has it.
      moveSavedWords(itemWords(items));
    }
    // A merge the server lacks, or a repaired phrase, lowered what counts as pushed.
    const resend = pushedThrough !== undefined && readSyncMeta(sql).pushedThrough < pushedThrough;
    return { changed, resend, dueReviewCount: getDueReviewCount() };
  },

  resetSync(): void {
    resetSyncMeta(syncSqlOf(userDb));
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
      const hasUserTable = ["vocab", "cards", "highlights", "progress", "bookmarks", "installed_packs"].some((t) => tables.has(t));
      if (!hasUserTable) {
        throw new Error("Selected database does not contain Glossa learner tables");
      }

      // Apply migrations on the staged copy, then reconcile installed_packs with this device's local packs
      // so importing a backup from another device never orphans OPFS files or drops installed packs.
      initUserDbSchema(probe);
      probe.exec("UPDATE cards SET placed = NULL; UPDATE highlights SET placed = NULL");
      // Another device's backup carries its sync position; this device starts over and merges it with the account.
      resetSyncMeta(syncSqlOf(probe));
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
      closeUserDb();
      let prevBytes: Uint8Array | null = null;
      try {
        try {
          prevBytes = poolUtil.exportFile("/user.db");
        } catch {
          prevBytes = null;
        }
        await poolUtil.importDb("/user.db", validatedBytes);
      } catch (err) {
        if (prevBytes) {
          try {
            await poolUtil.importDb("/user.db", prevBytes);
          } catch {
            // Best-effort restore of previous bytes before reopening.
          }
        }
        cachedOpfsFiles = null;
        userDb = new poolUtil.OpfsSAHPoolDb("/user.db");
        initUserDbSchema(userDb);
        throw err;
      }
      cachedOpfsFiles = null;
      userDb = new poolUtil.OpfsSAHPoolDb("/user.db");
    } else {
      const next = openMemoryDbFromBytes(validatedBytes, true);
      closeUserDb();
      userDb = next;
    }
    placeSavedItems();
    moveSavedWords();
    invalidateFormSearchCache();
    return buildBootInfo();
  },
};

// Serialize storage-mutating critical sections (removeReader, removeCollection, importUserDb, pack swaps) against
// active queries and OPFS pause/resume without blocking reads during network downloads inside install*.
const EXCLUSIVE_METHODS = new Set<WorkerMethodName>(["removeReader", "removeCollection", "importUserDb"]);
const gate = createStorageGate();
const runExclusive = <T>(work: () => Promise<T> | T): Promise<T> => gate.runExclusive(work, isPoolPaused);

function runWithGate<T>(method: WorkerMethodName, work: () => Promise<T> | T): Promise<T> {
  if (method === "pauseStorage") return gate.pause(work);
  if (method === "resumeStorage" || method === "boot") return gate.resume(work);
  if (EXCLUSIVE_METHODS.has(method)) return runExclusive(work);
  if (method === "installReader" || method === "installCollection") return Promise.resolve().then(work);
  return gate.runShared(work, isPoolPaused);
}

self.onmessage = async (event: MessageEvent<RpcRequest>) => {
  const { id, method, args } = event.data;
  try {
    const fn = handlers[method] as (arg: unknown) => Promise<unknown> | unknown;
    const result = await runWithGate(method, () => fn(args));
    self.postMessage({ id, ok: true, result } satisfies RpcResponse);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const missingPack = err instanceof PackHttpError && err.status === 404;
    self.postMessage({ id, ok: false, error: message, ...(missingPack ? { missingPack: true } : {}) } satisfies RpcResponse);
  }
};
