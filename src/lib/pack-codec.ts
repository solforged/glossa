// Binary and layout codecs shared by the SQLite pack builder (scripts/core/pack.ts) and the offline-first reader.
// Zero Node/Bun dependencies so the exact same module runs in browsers, Web Workers and native JS runtimes.
import type { Analysis, Piece, Row, SourceUnit, TextUnit, UnitKind } from "../../scripts/core/types";
import type { CitationLevel, CollectionInfo, ReaderSite, SideSpec, WorkInfo } from "../sites/types";
import type { CiteSpan } from "./cite";

/** `meta.schema_version` of the local pack databases. Raising it makes every installed text unusable. */
export const PACK_SCHEMA_VERSION = 2;
/**
 * `catalog.schemaVersion`: an app shell that knows only a lower one asks for a reload before it downloads. Raise it with
 * a wire version, which older shells cannot read.
 */
export const CATALOG_SCHEMA_VERSION = 3;

/**
 * Checks a pack DB's `meta.schema_version` against `PACK_SCHEMA_VERSION`, throwing an actionable
 * error when a pack is missing metadata, outdated, or built for a newer app version.
 */
export function assertPackSchemaVersion(file: string, rawVersion: string | undefined): number {
  if (rawVersion === undefined || !/^\d+$/.test(rawVersion)) {
    throw new Error(
      `Pack "${file}" is missing a valid schema version (expected v${PACK_SCHEMA_VERSION}); reinstall this pack or reload the app.`,
    );
  }
  const version = Number(rawVersion);
  if (version > PACK_SCHEMA_VERSION) {
    throw new Error(
      `Pack "${file}" uses schema v${version}, which is newer than this app (v${PACK_SCHEMA_VERSION}); reload the app to update.`,
    );
  }
  if (version !== PACK_SCHEMA_VERSION) {
    throw new Error(
      `Pack "${file}" uses incompatible schema v${version} (expected v${PACK_SCHEMA_VERSION}); update or reinstall this pack.`,
    );
  }
  return version;
}

/** SQLite DDL for a local corpus database (`corpus-<reader>.db`). */
export const CORPUS_DB_SCHEMA = `
CREATE TABLE meta (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
) WITHOUT ROWID;

CREATE TABLE works (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  meta_json TEXT NOT NULL
);

CREATE TABLE morphs (
  id INTEGER PRIMARY KEY,
  ud TEXT NOT NULL
);

CREATE TABLE lemmas (
  id INTEGER PRIMARY KEY,
  lemma TEXT NOT NULL,
  fold TEXT NOT NULL,
  search_key TEXT NOT NULL DEFAULT '',
  homograph TEXT NOT NULL DEFAULT '',
  classes TEXT NOT NULL DEFAULT '',
  upos TEXT NOT NULL,
  morph_id INTEGER NOT NULL,
  gloss TEXT NOT NULL,
  count INTEGER NOT NULL
);

CREATE TABLE analyses (
  id INTEGER PRIMARY KEY,
  lemma_id INTEGER NOT NULL,
  morph_id INTEGER NOT NULL,
  src TEXT NOT NULL,
  seg TEXT
);

CREATE TABLE rows (
  id INTEGER PRIMARY KEY,
  work_id INTEGER NOT NULL,
  ord INTEGER NOT NULL,
  cite TEXT NOT NULL,
  continues INTEGER NOT NULL DEFAULT 0,
  src_text TEXT NOT NULL,
  tr_text TEXT,
  layout_json TEXT,
  tr_layout_json TEXT,
  tok_blob BLOB NOT NULL,
  lemmas_blob BLOB NOT NULL
);

CREATE TABLE lemma_postings (
  lemma_id INTEGER NOT NULL,
  work_id INTEGER NOT NULL,
  count INTEGER NOT NULL,
  postings BLOB NOT NULL,
  PRIMARY KEY (lemma_id, work_id)
) WITHOUT ROWID;

CREATE TABLE notes (
  work_id INTEGER NOT NULL,
  key TEXT NOT NULL,
  html TEXT NOT NULL,
  PRIMARY KEY (work_id, key)
) WITHOUT ROWID;

CREATE TABLE dict_blocks (
  first_fold TEXT PRIMARY KEY,
  body BLOB NOT NULL
);

CREATE TABLE para_blocks (
  first_fold TEXT PRIMARY KEY,
  body BLOB NOT NULL
);

CREATE TABLE collection_extras (
  collection_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  body BLOB NOT NULL,
  PRIMARY KEY (collection_id, kind)
) WITHOUT ROWID;
`;

/** SQLite DDL for a local shared language database (`lang-<pack>.db`).
 *  Uses rowid tables for dict_blocks/para_blocks to avoid WITHOUT ROWID 4 KB overflow-page slack. */
export const LANG_DB_SCHEMA = `
CREATE TABLE meta (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
) WITHOUT ROWID;

CREATE TABLE dict_blocks (
  first_fold TEXT PRIMARY KEY,
  body BLOB NOT NULL
);

CREATE TABLE para_blocks (
  first_fold TEXT PRIMARY KEY,
  body BLOB NOT NULL
);
`;

/**
 * A bookmark is known on every device by when it was made. Its citation only says where this device's text has the
 * passage, and two devices may each have marked the same passage before they synced (listBookmarks in sync-store.ts).
 */
const BOOKMARKS_TABLE = `
CREATE TABLE IF NOT EXISTS bookmarks (
  corpus_id TEXT NOT NULL,
  work_slug TEXT NOT NULL,
  cite TEXT NOT NULL,
  label TEXT,
  created_at INTEGER NOT NULL,
  -- As on progress, for cite.
  quote TEXT,
  placed INTEGER,
  -- When it was made or last labelled. Sync pushes what changed since the last push.
  changed_at INTEGER,
  PRIMARY KEY (corpus_id, work_slug, created_at)
) WITHOUT ROWID;
`;

/**
 * SQLite DDL for the local learner database (`user.db`, in OPFS on web or app data dir on native).
 * Joins against any installed corpus/language pack by stable natural keys `(lang, lemma, homograph)`
 * and `(corpus_id, work_slug, cite)`. Idempotent so the app shell can run it safely on every boot.
 */
export const USER_DB_SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS installed_packs (
  file TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  pack_id TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  installed_at INTEGER NOT NULL
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS vocab (
  lang TEXT NOT NULL,
  lemma TEXT NOT NULL,
  homograph TEXT NOT NULL DEFAULT '',
  status INTEGER NOT NULL DEFAULT 0,
  lookups INTEGER NOT NULL DEFAULT 0,
  due_at INTEGER,
  stability REAL,
  difficulty REAL,
  updated_at INTEGER NOT NULL,
  -- When the learner (or a review) last chose status; NULL while only lookups touched the row. Sync merges status by it.
  status_at INTEGER,
  PRIMARY KEY (lang, lemma, homograph)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS cards (
  id INTEGER PRIMARY KEY,
  lang TEXT NOT NULL,
  lemma TEXT NOT NULL,
  homograph TEXT NOT NULL DEFAULT '',
  corpus_id TEXT NOT NULL,
  work_slug TEXT NOT NULL,
  cite TEXT NOT NULL,
  tok_idx INTEGER NOT NULL,
  kind TEXT NOT NULL DEFAULT 'word',
  morph_ud TEXT,
  user_note TEXT,
  due_at INTEGER,
  stability REAL,
  difficulty REAL,
  reviewed_at INTEGER,
  created_at INTEGER NOT NULL,
  -- When the card first became due, which day's allowance of new cards it took. Stays on this device: NULL for older
  -- cards and ones from another device, which derive it from due_at, reviewed_at and created_at.
  introduced_at INTEGER,
  -- When the card was last saved, reviewed or annotated. Sync pushes what changed since the last push.
  changed_at INTEGER,
  -- When its note was last written (0 while it never had one) and its place in review last changed. Sync merges a card
  -- two devices changed by them (app/src/sync-store.ts).
  edited_at INTEGER,
  scheduled_at INTEGER,
  -- The word and the text around it (app/src/anchors.ts), by which it is found again in a rebuilt text.
  quote TEXT,
  -- cite and tok_idx say where the word is in the text on this device. When a rebuild moved it, origin keeps the
  -- [cite, tok_idx] it was saved with, which is still its identity in sync. Stays on this device.
  origin TEXT,
  -- Whether quote was found at cite and tok_idx: NULL not checked yet, 0 not found. Stays on this device.
  placed INTEGER,
  -- lemma and homograph name the entry as the texts on this device spell it. When a rebuild respelled it, these keep the
  -- name the card was saved with, which is still its identity in sync (app/src/renames.ts).
  saved_lemma TEXT,
  saved_homograph TEXT
);
CREATE INDEX IF NOT EXISTS idx_cards_lemma ON cards(lang, lemma, homograph);

-- A deleted card's sync key (app/src/sync-store.ts) and when it was deleted, so the deletion reaches other devices.
CREATE TABLE IF NOT EXISTS card_tombstones (
  key TEXT PRIMARY KEY,
  at INTEGER NOT NULL
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS highlights (
  id TEXT PRIMARY KEY,
  lang TEXT NOT NULL,
  corpus_id TEXT NOT NULL,
  work_slug TEXT NOT NULL,
  start_cite TEXT NOT NULL,
  start_tok INTEGER NOT NULL,
  end_cite TEXT NOT NULL,
  end_tok INTEGER NOT NULL,
  note TEXT,
  tags_json TEXT NOT NULL DEFAULT '[]',
  review_state TEXT NOT NULL DEFAULT 'active',
  due_at INTEGER,
  stability REAL,
  difficulty REAL,
  reviewed_at INTEGER,
  created_at INTEGER NOT NULL,
  -- As cards.introduced_at; NULL too while the highlight has never been active.
  introduced_at INTEGER,
  changed_at INTEGER NOT NULL,
  -- As on cards; origin is [start_cite, start_tok, end_cite, end_tok].
  quote TEXT,
  origin TEXT,
  placed INTEGER,
  -- The translation the phrase was saved on, by side id; NULL for the original. There start_tok and end_tok number that
  -- side's words (app/src/anchors.ts).
  side TEXT,
  -- As on cards; the words are the note, the tags and the passage marked.
  edited_at INTEGER,
  scheduled_at INTEGER
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS idx_highlights_work ON highlights(corpus_id, work_slug);
CREATE INDEX IF NOT EXISTS idx_highlights_lang_due ON highlights(lang, review_state, due_at);

CREATE TABLE IF NOT EXISTS highlight_tombstones (
  id TEXT PRIMARY KEY,
  at INTEGER NOT NULL
) WITHOUT ROWID;

-- A reset to New stays as a status-0 row, so its updated_at can win over an older status from another device.
CREATE TABLE IF NOT EXISTS grammar (
  lang TEXT NOT NULL,
  feat TEXT NOT NULL,
  status INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (lang, feat)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS progress (
  corpus_id TEXT NOT NULL,
  work_slug TEXT NOT NULL,
  last_cite TEXT NOT NULL,
  furthest_ord INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  -- The opening words of the row last_cite names, by which it is found again in a rebuilt text.
  quote TEXT,
  -- NULL until last_cite has been checked against the text on this device. Stays on this device.
  placed INTEGER,
  -- The reader reached the last row, or marked the work finished by hand; finished_at is when that last changed.
  finished INTEGER NOT NULL DEFAULT 0,
  finished_at INTEGER,
  PRIMARY KEY (corpus_id, work_slug)
) WITHOUT ROWID;
${BOOKMARKS_TABLE}
-- As card_tombstones.
CREATE TABLE IF NOT EXISTS bookmark_tombstones (
  key TEXT PRIMARY KEY,
  at INTEGER NOT NULL
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS lookup_log (
  ts INTEGER NOT NULL,
  lang TEXT NOT NULL,
  lemma TEXT NOT NULL,
  corpus_id TEXT NOT NULL,
  work_slug TEXT NOT NULL,
  cite TEXT NOT NULL,
  tok_idx INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_lookup_log_lang_lemma ON lookup_log(lang, lemma);
CREATE INDEX IF NOT EXISTS idx_lookup_log_corpus_ts ON lookup_log(corpus_id, ts DESC);
`;

export interface UserDbSqlAdapter {
  exec: (sql: string, bind?: unknown[]) => void;
  tableColumns: (table: string) => readonly string[];
}

/**
 * Re-keys user progress, bookmarks, saved cards, and lookup logs when a standalone reader merges
 * into a multi-collection reader (e.g. `homer`/`pindar` -> `greek`). Idempotent and safe when both
 * old and new `corpus_id` rows already exist.
 */
export function migrateMovedCorpora(
  adapter: Pick<UserDbSqlAdapter, "exec">,
  moved: Readonly<Record<string, { reader: string }>>,
): void {
  const entries = Object.entries(moved);
  if (!entries.length) return;
  adapter.exec("BEGIN");
  try {
    for (const [oldId, { reader: newId }] of entries) {
      if (!oldId || !newId || oldId === newId) continue;
      adapter.exec("UPDATE cards SET corpus_id = ? WHERE corpus_id = ?", [newId, oldId]);
      adapter.exec("UPDATE highlights SET corpus_id = ? WHERE corpus_id = ?", [newId, oldId]);
      adapter.exec("UPDATE lookup_log SET corpus_id = ? WHERE corpus_id = ?", [newId, oldId]);
      adapter.exec(
        "INSERT INTO progress (corpus_id, work_slug, last_cite, furthest_ord, updated_at, quote, finished, finished_at) "
        + "SELECT ?, work_slug, last_cite, furthest_ord, updated_at, quote, finished, finished_at FROM progress WHERE corpus_id = ? "
        + "ON CONFLICT(corpus_id, work_slug) DO UPDATE SET "
        + "furthest_ord = MAX(progress.furthest_ord, excluded.furthest_ord), "
        + "finished = MAX(progress.finished, excluded.finished), "
        + "finished_at = COALESCE(MAX(progress.finished_at, excluded.finished_at), progress.finished_at, excluded.finished_at), "
        + "placed = NULL, "
        + "last_cite = CASE WHEN excluded.updated_at > progress.updated_at THEN excluded.last_cite ELSE progress.last_cite END, "
        + "quote = CASE WHEN excluded.updated_at > progress.updated_at THEN excluded.quote ELSE progress.quote END, "
        + "updated_at = MAX(progress.updated_at, excluded.updated_at)",
        [newId, oldId],
      );
      adapter.exec("DELETE FROM progress WHERE corpus_id = ?", [oldId]);
      adapter.exec(
        "INSERT OR IGNORE INTO bookmarks (corpus_id, work_slug, cite, label, created_at, quote, changed_at) "
        + "SELECT ?, work_slug, cite, label, created_at, quote, changed_at FROM bookmarks WHERE corpus_id = ?",
        [newId, oldId],
      );
      adapter.exec("DELETE FROM bookmarks WHERE corpus_id = ?", [oldId]);
    }
    adapter.exec("COMMIT");
  } catch (err) {
    adapter.exec("ROLLBACK");
    throw err;
  }
}

/**
 * Applies `USER_DB_SCHEMA`, idempotently migrates legacy `user.db` databases whose `cards` table
 * predates per-card FSRS columns (`due_at`, `stability`, `difficulty`, `reviewed_at`) or card kinds
 * (`kind`, word or form), adds any missing `vocab` schedule columns, `vocab.status_at`, `cards.changed_at`,
 * `introduced_at` on cards and highlights and the quotes saved items are found again by, folds the retired Familiar
 * word status (2) into Known (3), and optionally migrates `corpus_id` references for moved readers.
 */
export function ensureUserDbSchema(
  adapter: UserDbSqlAdapter,
  moved?: Readonly<Record<string, { reader: string }>>,
): void {
  adapter.exec(USER_DB_SCHEMA);
  const cardCols = new Set(adapter.tableColumns("cards"));
  const vocabCols = new Set(adapter.tableColumns("vocab"));
  const highlightCols = new Set(adapter.tableColumns("highlights"));
  const addedDueAt = !cardCols.has("due_at");
  const addedStatusAt = !vocabCols.has("status_at");
  const addedPlaceSync = !adapter.tableColumns("progress").includes("finished_at");
  adapter.exec("BEGIN");
  try {
    // A vocab table without its schedule columns (seen in a user.db written by an uncommitted build) would
    // otherwise fail the cards backfill below and every later vocab query.
    if (!vocabCols.has("due_at")) adapter.exec("ALTER TABLE vocab ADD COLUMN due_at INTEGER");
    if (!vocabCols.has("stability")) adapter.exec("ALTER TABLE vocab ADD COLUMN stability REAL");
    if (!vocabCols.has("difficulty")) adapter.exec("ALTER TABLE vocab ADD COLUMN difficulty REAL");
    if (addedDueAt) adapter.exec("ALTER TABLE cards ADD COLUMN due_at INTEGER");
    if (!cardCols.has("stability")) adapter.exec("ALTER TABLE cards ADD COLUMN stability REAL");
    if (!cardCols.has("difficulty")) adapter.exec("ALTER TABLE cards ADD COLUMN difficulty REAL");
    if (!cardCols.has("reviewed_at")) adapter.exec("ALTER TABLE cards ADD COLUMN reviewed_at INTEGER");
    if (!cardCols.has("kind")) adapter.exec("ALTER TABLE cards ADD COLUMN kind TEXT NOT NULL DEFAULT 'word'");
    if (!cardCols.has("changed_at")) adapter.exec("ALTER TABLE cards ADD COLUMN changed_at INTEGER");
    // Left NULL: the daily allowance derives an older card's introduction from its due, review and creation times.
    if (!cardCols.has("introduced_at")) adapter.exec("ALTER TABLE cards ADD COLUMN introduced_at INTEGER");
    if (!highlightCols.has("introduced_at")) adapter.exec("ALTER TABLE highlights ADD COLUMN introduced_at INTEGER");
    // Left NULL: the worker fills them in from the installed texts (placeSavedItems in db.worker.ts).
    for (const [table, columns] of [
      ["cards", ["quote TEXT", "origin TEXT", "placed INTEGER", "saved_lemma TEXT", "saved_homograph TEXT"]],
      ["highlights", ["quote TEXT", "origin TEXT", "placed INTEGER"]],
      ["progress", ["quote TEXT", "finished INTEGER NOT NULL DEFAULT 0", "finished_at INTEGER", "placed INTEGER"]],
      ["bookmarks", ["quote TEXT"]],
    ] as const) {
      const present = new Set(adapter.tableColumns(table));
      for (const column of columns) {
        if (!present.has(column.split(" ")[0]!)) adapter.exec(`ALTER TABLE ${table} ADD COLUMN ${column}`);
      }
    }
    if (addedPlaceSync) {
      adapter.exec("UPDATE progress SET finished_at = updated_at WHERE finished = 1");
      adapter.exec("ALTER TABLE bookmarks RENAME TO bookmarks_by_cite");
      adapter.exec(BOOKMARKS_TABLE);
      adapter.exec(
        "INSERT OR IGNORE INTO bookmarks (corpus_id, work_slug, cite, label, created_at, quote, changed_at) "
        + "SELECT corpus_id, work_slug, cite, label, created_at, quote, created_at FROM bookmarks_by_cite",
      );
      adapter.exec("DROP TABLE bookmarks_by_cite");
      // Neither synced before: push the ones here, and pull any that came while this device did not keep them.
      adapter.exec("DELETE FROM meta WHERE k IN ('sync_cursor', 'sync_pushed_through')");
    }
    if (!highlightCols.has("side")) {
      adapter.exec("ALTER TABLE highlights ADD COLUMN side TEXT");
      // An older build kept a phrase from a translation without its side. Pulling everything again restores it, and the
      // worker looks once more for the words of any phrase it could not find.
      adapter.exec("DELETE FROM meta WHERE k = 'sync_cursor'");
      adapter.exec("UPDATE highlights SET placed = NULL WHERE placed = 0");
    }
    if (addedDueAt) {
      adapter.exec(
        "UPDATE cards SET "
        + "due_at = COALESCE((SELECT v.due_at FROM vocab v WHERE v.lang = cards.lang AND v.lemma = cards.lemma AND v.homograph = cards.homograph), cards.created_at), "
        + "stability = (SELECT v.stability FROM vocab v WHERE v.lang = cards.lang AND v.lemma = cards.lemma AND v.homograph = cards.homograph), "
        + "difficulty = (SELECT v.difficulty FROM vocab v WHERE v.lang = cards.lang AND v.lemma = cards.lemma AND v.homograph = cards.homograph), "
        + "reviewed_at = CASE WHEN (SELECT v.stability FROM vocab v WHERE v.lang = cards.lang AND v.lemma = cards.lemma AND v.homograph = cards.homograph) IS NOT NULL "
        + "THEN (SELECT v.updated_at FROM vocab v WHERE v.lang = cards.lang AND v.lemma = cards.lemma AND v.homograph = cards.homograph) ELSE NULL END "
        + "WHERE due_at IS NULL",
      );
    }
    // The last review is the latest change a card without changed_at shows; the backfill above may have just set it.
    if (!cardCols.has("changed_at")) adapter.exec("UPDATE cards SET changed_at = COALESCE(reviewed_at, created_at)");
    // Times for rows from before them, read from changed_at as sync reads an older app's (timed in sync-store.ts).
    for (const [table, blank] of [["cards", "user_note IS NULL"], ["highlights", "note IS NULL AND tags_json = '[]'"]] as const) {
      if (new Set(adapter.tableColumns(table)).has("edited_at")) continue;
      adapter.exec(`ALTER TABLE ${table} ADD COLUMN edited_at INTEGER`);
      adapter.exec(`ALTER TABLE ${table} ADD COLUMN scheduled_at INTEGER`);
      adapter.exec(
        `UPDATE ${table} SET edited_at = CASE WHEN ${blank} THEN 0 WHEN reviewed_at >= changed_at THEN created_at ELSE changed_at END, `
        + "scheduled_at = CASE WHEN reviewed_at >= changed_at THEN changed_at ELSE COALESCE(reviewed_at, created_at) END",
      );
    }
    if (addedStatusAt) {
      adapter.exec("ALTER TABLE vocab ADD COLUMN status_at INTEGER");
      // updated_at is the best surviving guess, late when lookups followed the choice. A status-0 row without lookups
      // was written only by choosing New; one with lookups may never have had a status chosen, so it stays unset.
      adapter.exec("UPDATE vocab SET status_at = updated_at WHERE status <> 0 OR lookups = 0");
    }
    adapter.exec("UPDATE vocab SET status = 3 WHERE status = 2");
    adapter.exec("COMMIT");
  } catch (err) {
    adapter.exec("ROLLBACK");
    throw err;
  }
  if (moved) migrateMovedCorpora(adapter, moved);
}

export interface CompressedPackInfo {
  file: string;
  zstFile: string;
  bytes: number;
  zstBytes: number;
  sha256: string;
  zstSha256: string;
}

export interface CatalogLanguage extends CompressedPackInfo {
  id: string;
  code: string;
  name: string;
  dir?: "rtl";
  dictEntries: number;
  paradigmKeys: number;
}

export interface CatalogWork {
  slug: string;
  abbr: string;
  title: string;
  english: string;
  levels: readonly CitationLevel[];
  /** The work's heading on its reader's contents page; given for a collection's works, so the page groups them before download. */
  group?: string;
  /** What the work holds, for the palette before any download (src/lib/cite.ts). */
  span?: CiteSpan;
}

/** A heading within a catalogue section; one without a title shows its readers without a heading. */
export interface CatalogShelf {
  id: string;
  title?: string;
  subtitle?: string;
}

export interface CatalogSection {
  id: string;
  title: string;
  subtitle?: string;
  /** In order; absent from catalogues packed before shelves, which list a section's readers under no heading. */
  shelves?: CatalogShelf[];
}

export interface CatalogCollection extends CompressedPackInfo {
  id: string;
  title: string;
  subtitle?: string;
  /** Heading on the reader's index of collections: CollectionInfo.group. */
  group?: string;
  rows: number;
  tokens: number;
  lemmas: number;
  works: CatalogWork[];
}

export interface CatalogReader extends CompressedPackInfo {
  id: string;
  pack: string;
  section?: string;
  shelf?: string;
  name: string;
  shortName: string;
  language: string;
  eyebrow: string;
  ftsIncluded: boolean;
  rows: number;
  tokens: number;
  lemmas: number;
  works: CatalogWork[];
  /** Present when this reader is split into per-collection wire packs instead of one monolithic pack. */
  collections?: CatalogCollection[];
  /** Content-addressed `site-<id>.<hash>.json` holding full reader-level `PackedSiteMeta` for split readers. */
  siteFile?: string;
  siteSha256?: string;
}

/** Populates `reader.works` from `reader.collections` when omitted on disk to avoid duplicating work lists in `catalog.json`. */
export function hydrateCatalogWorks(catalog: PackCatalog): PackCatalog {
  for (const reader of catalog.readers) {
    if (reader.collections?.length && (!reader.works || !reader.works.length)) {
      reader.works = reader.collections.flatMap((c) => c.works);
    }
  }
  return catalog;
}

export interface PackCatalog {
  schemaVersion: number;
  sections?: CatalogSection[];
  languages: Record<string, CatalogLanguage>;
  readers: CatalogReader[];
}

/** Site metadata stored in `corpus-<id>.db`'s `meta['site_json']`. */
export interface PackedSiteMeta {
  id: string;
  name: string;
  shortName: string;
  eyebrow: string;
  lede: string;
  credits: string;
  corpus: string;
  searchHint: string;
  searchPlaceholder: string;
  countNote: string;
  sides: readonly SideSpec[];
  collections: readonly CollectionInfo[];
  groups: readonly string[];
  sourceNotes: Readonly<Record<string, string>>;
  notes?: ReaderSite["notes"];
}

/** Precomputed work outline entry stored in `works.meta_json` so opening a work needs zero row scans. */
export interface PackedOutlineEntry {
  cite: string;
  ord: number;
  num: string;
  text: string;
  depth?: number;
  plain?: true;
}

/** Work metadata stored in `corpus-<id>.db`'s `works.meta_json`. */
export interface PackedWorkMeta extends WorkInfo {
  intro?: readonly string[];
  outline?: readonly PackedOutlineEntry[];
  activeSideIds?: readonly string[];
  /** Verses that stand in another verse's row, by citation: "6.7" → "6.6". */
  joined?: Readonly<Record<string, string>>;
}

/** ASCII record separator between units within a row's plain text. */
export const UNIT_SEP = "\x1e";
/** ASCII group separator between multiple translation sides in Row.tr_text. */
export const SIDE_SEP = "\x1d";

const KIND_TO_CODE: Readonly<Record<UnitKind, number>> = { prose: 0, stanza: 1, head: 2, figure: 3 };
const CODE_TO_KIND: readonly UnitKind[] = ["prose", "stanza", "head", "figure"];

// ---------------------------------------------------------------------------------------------------------------
// UTF-8 / Unicode code-point order (matches SQLite BINARY collation across the entire Unicode range)

/** Compares two strings by Unicode code point (identical to UTF-8 byte order and SQLite BINARY collation). */
export function compareCodePoints(a: string, b: string): number {
  let ia = 0;
  let ib = 0;
  while (ia < a.length && ib < b.length) {
    const ca = a.codePointAt(ia)!;
    const cb = b.codePointAt(ib)!;
    if (ca !== cb) return ca < cb ? -1 : 1;
    ia += ca > 0xffff ? 2 : 1;
    ib += cb > 0xffff ? 2 : 1;
  }
  return a.length - b.length;
}

/**
 * Binary-searches a code-point-sorted `first_fold[]` boundary list for the block containing `foldKey`
 * (identical to SQLite `WHERE first_fold <= ? ORDER BY first_fold DESC LIMIT 1`).
 */
export function findBlockKey(firstFolds: readonly string[], foldKey: string): string | null {
  let lo = 0;
  let hi = firstFolds.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (compareCodePoints(firstFolds[mid]!, foldKey) <= 0) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found >= 0 ? firstFolds[found]! : null;
}

// ---------------------------------------------------------------------------------------------------------------
// ULEB128 varints (safe up to Number.MAX_SAFE_INTEGER)

/** Multiplier for the 8th varint byte (bit 49): safe 53-bit integers fit in at most 8 bytes with low <= 0x0f. */
const MAX_VARINT_MUL = 2 ** 49;

export function pushVarint(out: number[], value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`varint requires a non-negative safe integer, got ${value}`);
  }
  let n = value;
  while (n >= 0x80) {
    out.push((n % 0x80) | 0x80);
    n = Math.floor(n / 0x80);
  }
  out.push(n);
}

export function readVarint(data: Uint8Array, offset: number): [value: number, next: number] {
  let value = 0;
  let mul = 1;
  let pos = offset;
  while (true) {
    if (pos >= data.length) throw new RangeError("truncated varint");
    const byte = data[pos++]!;
    const low = byte & 0x7f;
    if (mul === MAX_VARINT_MUL && (low > 0x0f || (byte & 0x80) !== 0)) {
      throw new RangeError("varint overflow");
    }
    value += low * mul;
    if ((byte & 0x80) === 0) return [value, pos];
    mul *= 128;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Token spans (rows.tok_blob)

/** One clickable word span over a row's plain source text. */
export interface TokenSpan {
  /** UTF-16 start offset in `rows.src_text`. */
  start: number;
  /** UTF-16 length in `rows.src_text`. */
  length: number;
  /** Corpus-wide analysis ids (into `analyses.id`), in display order. */
  analyses: number[];
  /** Bit flags matching WordPiece[2] (1 = editorially supplied text). */
  flags: number;
}

/**
 * Encodes non-overlapping, ascending token spans as ULEB128 varints:
 *   count, then per token: deltaStart (= start - prevEnd), length, tag.
 * Common case (flags === 0, single analysis): tag = analysisId * 2 (even).
 * General case (multi-word clitic/sandhi, candidates, empty, or flags !== 0):
 *   tag = flags * 2 + 1 (odd), analysisCount, analysisId...
 */
export function encodeTokenStream(tokens: readonly TokenSpan[]): Uint8Array {
  const out: number[] = [];
  pushVarint(out, tokens.length);
  let prevEnd = 0;
  for (const tok of tokens) {
    if (tok.start < prevEnd) throw new RangeError(`overlapping token at ${tok.start} < ${prevEnd}`);
    pushVarint(out, tok.start - prevEnd);
    pushVarint(out, tok.length);
    if (tok.flags === 0 && tok.analyses.length === 1) {
      pushVarint(out, tok.analyses[0]! * 2);
    } else {
      pushVarint(out, tok.flags * 2 + 1);
      pushVarint(out, tok.analyses.length);
      for (const id of tok.analyses) pushVarint(out, id);
    }
    prevEnd = tok.start + tok.length;
  }
  return Uint8Array.from(out);
}

export function decodeTokenStream(blob: Uint8Array): TokenSpan[] {
  if (!blob.length) return [];
  const [count, startPos] = readVarint(blob, 0);
  const tokens: TokenSpan[] = [];
  let pos = startPos;
  let prevEnd = 0;
  for (let i = 0; i < count; i++) {
    let delta: number;
    let length: number;
    let tag: number;
    [delta, pos] = readVarint(blob, pos);
    [length, pos] = readVarint(blob, pos);
    [tag, pos] = readVarint(blob, pos);
    const start = prevEnd + delta;
    let flags: number;
    let analyses: number[];
    if (tag % 2 === 0) {
      flags = 0;
      analyses = [Math.floor(tag / 2)];
    } else {
      flags = Math.floor(tag / 2);
      let k: number;
      [k, pos] = readVarint(blob, pos);
      analyses = [];
      for (let j = 0; j < k; j++) {
        let aid: number;
        [aid, pos] = readVarint(blob, pos);
        analyses.push(aid);
      }
    }
    tokens.push({ start, length, analyses, flags });
    prevEnd = start + length;
  }
  return tokens;
}

// ---------------------------------------------------------------------------------------------------------------
// Concordance postings (lemma_postings.postings) and per-row lemma sets (rows.lemmas_blob)

export interface Posting {
  rowId: number;
  tokIdx: number;
  probable: boolean;
}

/** Encodes postings ordered by non-decreasing `rowId` as delta-varints. */
export function encodePostings(postings: readonly Posting[]): Uint8Array {
  const out: number[] = [];
  let prevRow = 0;
  for (const p of postings) {
    if (p.rowId < prevRow) throw new RangeError(`unsorted postings: ${p.rowId} < ${prevRow}`);
    pushVarint(out, p.rowId - prevRow);
    pushVarint(out, p.tokIdx * 2 + (p.probable ? 1 : 0));
    prevRow = p.rowId;
  }
  return Uint8Array.from(out);
}

export function decodePostings(blob: Uint8Array, limit = Infinity): Posting[] {
  const out: Posting[] = [];
  let pos = 0;
  let rowId = 0;
  while (pos < blob.length && out.length < limit) {
    let dRow: number;
    let packed: number;
    [dRow, pos] = readVarint(blob, pos);
    [packed, pos] = readVarint(blob, pos);
    rowId += dRow;
    out.push({ rowId, tokIdx: Math.floor(packed / 2), probable: (packed & 1) === 1 });
  }
  return out;
}

/** Encodes a strictly ascending list of non-negative integer ids (e.g. unique lemma_ids in a row). */
export function encodeIdList(sortedIds: readonly number[]): Uint8Array {
  const out: number[] = [];
  let prev = 0;
  for (const id of sortedIds) {
    if (id < prev) throw new RangeError(`unsorted id list: ${id} < ${prev}`);
    pushVarint(out, id - prev);
    prev = id;
  }
  return Uint8Array.from(out);
}

export function decodeIdList(blob: Uint8Array): number[] {
  const out: number[] = [];
  let pos = 0;
  let cur = 0;
  while (pos < blob.length) {
    let delta: number;
    [delta, pos] = readVarint(blob, pos);
    cur += delta;
    out.push(cur);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Row source & translation layouts (lossless round-trip of SourceUnit[] / TextUnit[])

/**
 * Compact unit descriptor stored in `rows.layout_json` only when a row departs from the default
 * (a single plain prose unit with lines split on "\n").
 *
 * Tuple shape: [kindCode, lineCount, label?, firstLine?, speaker?, flags?, glosses?, figure?]
 *   kindCode: 0=prose, 1=stanza, 2=head, 3=figure
 *   flags: bit 0 = hemistichs (source)
 *   glosses: sparse [0-based unit-local token index, English gloss] pairs
 *   figure: [src, alt] of a figure unit
 */
export type SourceUnitLayout = [
  kind: number,
  lineCount: number,
  label?: string,
  firstLine?: number,
  speaker?: string,
  flags?: number,
  glosses?: [number, string][],
  figure?: [src: string, alt: string],
];

/**
 * Compact translation unit descriptor stored in `rows.tr_layout_json` only when non-default.
 *
 * Tuple shape: [kindCode, lineCount, label?, speaker?, flags?, notes?, figure?]
 *   kindCode: 0=prose, 1=stanza, 2=head, 3=figure
 *   flags: bit 0 = stichic
 *   figure: [src, alt] of a figure unit
 */
export type TextUnitLayout = [
  kind: number,
  lineCount: number,
  label?: string,
  speaker?: string,
  flags?: number,
  notes?: string[],
  figure?: [src: string, alt: string],
];

function trimTuple<T extends unknown[]>(tuple: T): T {
  while (tuple.length > 2 && tuple.at(-1) === undefined) tuple.pop();
  return tuple;
}

export interface EncodedSourceRow {
  text: string;
  /** Compact JSON array of SourceUnitLayout, or null when the row is a single plain prose unit. */
  layoutJson: string | null;
  tokens: TokenSpan[];
  tokBlob: Uint8Array;
}

/**
 * Encodes a row's source units into plain text + token spans + optional layout JSON.
 * `mapAnalysisId` translates work-local analysis indices (Piece[1]) into corpus-wide `analyses.id`.
 */
export function encodeRowSource(
  units: readonly SourceUnit[],
  mapAnalysisId: (workLocalId: number) => number,
): EncodedSourceRow {
  const unitTexts: string[] = [];
  const layouts: SourceUnitLayout[] = [];
  const tokens: TokenSpan[] = [];
  let offset = 0;

  for (let u = 0; u < units.length; u++) {
    if (u > 0) offset += 1; // UNIT_SEP
    const unit = units[u]!;
    const unitStart = tokens.length;
    let glosses: SourceUnitLayout[6];
    const lineTexts: string[] = [];
    for (let l = 0; l < unit.lines.length; l++) {
      if (l > 0) offset += 1; // "\n"
      const pieces = unit.lines[l]!;
      let line = "";
      for (const piece of pieces) {
        if (typeof piece === "string") {
          if (piece.includes("\n") || piece.includes(UNIT_SEP)) {
            throw new Error(`source text contains reserved separator in unit ${unit.key}`);
          }
          line += piece;
          offset += piece.length;
        } else {
          const surface = piece[0];
          if (surface.includes("\n") || surface.includes(UNIT_SEP)) {
            throw new Error(`source token contains reserved separator in unit ${unit.key}`);
          }
          if (piece[3] !== undefined) (glosses ??= []).push([tokens.length - unitStart, piece[3]]);
          tokens.push({
            start: offset,
            length: surface.length,
            analyses: piece[1].map(mapAnalysisId),
            flags: piece[2] ?? 0,
          });
          line += surface;
          offset += surface.length;
        }
      }
      lineTexts.push(line);
    }
    unitTexts.push(lineTexts.join("\n"));
    const flags = unit.hemistichs ? 1 : undefined;
    layouts.push(trimTuple([
      KIND_TO_CODE[unit.kind],
      unit.lines.length,
      unit.label,
      unit.firstLine,
      unit.speaker,
      flags,
      glosses,
      unit.figure && [unit.figure.src, unit.figure.alt],
    ] as SourceUnitLayout));
  }

  const text = unitTexts.join(UNIT_SEP);
  const isDefault = units.length === 1
    && layouts[0]!.length === 2
    && layouts[0]![0] === 0
    && layouts[0]![1] > 0;

  return {
    text,
    layoutJson: isDefault ? null : JSON.stringify(layouts),
    tokens,
    tokBlob: encodeTokenStream(tokens),
  };
}

/** Reconstructs `SourceUnit[]` (without build-only `key`) from stored row columns. */
export function decodeRowSource(
  text: string,
  tokBlob: Uint8Array,
  layoutJson: string | null,
): Omit<SourceUnit, "key">[] {
  const layouts: SourceUnitLayout[] = layoutJson === null
    ? [[0, text.split("\n").length]]
    : (JSON.parse(layoutJson) as SourceUnitLayout[]);
  if (!layouts.length) return [];

  const tokens = decodeTokenStream(tokBlob);
  const unitStrings = text.split(UNIT_SEP);
  const units: Omit<SourceUnit, "key">[] = [];
  let tokCursor = 0;
  let offset = 0;

  for (let u = 0; u < layouts.length; u++) {
    if (u > 0) offset += 1; // UNIT_SEP
    const [kindCode, lineCount, label, firstLine, speaker, flags, glosses, figure] = layouts[u]!;
    const unitStart = tokCursor;
    const glossByToken = glosses && new Map(glosses);
    const unitStr = unitStrings[u] ?? "";
    const rawLines = lineCount === 0 ? [] : unitStr.split("\n");
    const lines: Piece[][] = [];
    for (let l = 0; l < rawLines.length; l++) {
      if (l > 0) offset += 1; // "\n"
      const lineStr = rawLines[l]!;
      const lineStart = offset;
      const lineEnd = lineStart + lineStr.length;
      const pieces: Piece[] = [];
      let cur = lineStart;
      while (tokCursor < tokens.length && tokens[tokCursor]!.start < lineEnd) {
        const gloss = glossByToken?.get(tokCursor - unitStart);
        const tok = tokens[tokCursor++]!;
        if (tok.start > cur) pieces.push(text.slice(cur, tok.start));
        const surface = text.slice(tok.start, tok.start + tok.length);
        const piece: Piece = [surface, tok.analyses];
        if (tok.flags || gloss !== undefined) piece[2] = tok.flags;
        if (gloss !== undefined) piece[3] = gloss;
        pieces.push(piece);
        cur = tok.start + tok.length;
      }
      if (cur < lineEnd) pieces.push(text.slice(cur, lineEnd));
      lines.push(pieces);
      offset = lineEnd;
    }
    const unit: Omit<SourceUnit, "key"> = { kind: CODE_TO_KIND[kindCode]!, lines };
    if (label != null) unit.label = label;
    if (firstLine != null) unit.firstLine = firstLine;
    if (speaker != null) unit.speaker = speaker;
    if (flags && (flags & 1)) unit.hemistichs = true;
    if (figure) unit.figure = { src: figure[0], alt: figure[1] };
    units.push(unit);
  }
  return units;
}

export interface EncodedTranslationSides {
  /** Plain UTF-8 text (single side) or SIDE_SEP-joined sides; null when no translation side has units. */
  trText: string | null;
  /** Compact JSON (array of TextUnitLayout for 1 side, or array of arrays for >1 sides); null when default. */
  trLayoutJson: string | null;
}

function encodeOneTranslationSide(units: readonly TextUnit[]): { text: string; layouts: TextUnitLayout[]; isDefault: boolean } {
  const unitTexts: string[] = [];
  const layouts: TextUnitLayout[] = [];
  for (const unit of units) {
    const cleanLines = unit.lines.map((line) => {
      if (line.includes(UNIT_SEP) || line.includes(SIDE_SEP)) {
        throw new Error(`translation text contains reserved separator in unit ${unit.key}`);
      }
      // HTML collapses intra-line newlines to spaces (e.g. Brodeur's Prose Edda stanzas).
      return line.includes("\n") || line.includes("\r") ? line.replace(/\r?\n/g, " ") : line;
    });
    unitTexts.push(cleanLines.join("\n"));
    const flags = unit.stichic ? 1 : undefined;
    layouts.push(trimTuple([
      KIND_TO_CODE[unit.kind],
      unit.lines.length,
      unit.label,
      unit.speaker,
      flags,
      unit.notes?.length ? unit.notes : undefined,
      unit.figure && [unit.figure.src, unit.figure.alt],
    ] as TextUnitLayout));
  }
  const isDefault = units.length === 1
    && layouts[0]!.length === 2
    && layouts[0]![0] === 0
    && layouts[0]![1] > 0;
  return { text: unitTexts.join(UNIT_SEP), layouts, isDefault };
}

/** Encodes `0..N` translation sides of a row into `tr_text` and sparse `tr_layout_json`. */
export function encodeRowTranslations(sides: readonly (readonly TextUnit[])[]): EncodedTranslationSides {
  if (!sides.length || sides.every((units) => !units.length)) {
    return { trText: null, trLayoutJson: null };
  }
  if (sides.length === 1) {
    const one = encodeOneTranslationSide(sides[0]!);
    return { trText: one.text, trLayoutJson: one.isDefault ? null : JSON.stringify(one.layouts) };
  }
  const encoded = sides.map(encodeOneTranslationSide);
  const allDefault = encoded.every((side) => side.isDefault);
  return {
    trText: encoded.map((side) => side.text).join(SIDE_SEP),
    trLayoutJson: allDefault ? null : JSON.stringify(encoded.map((side) => side.layouts)),
  };
}

function decodeOneTranslationSide(text: string, layouts: TextUnitLayout[] | null): Omit<TextUnit, "key">[] {
  const list: TextUnitLayout[] = layouts ?? [[0, text.split("\n").length]];
  if (!list.length) return [];
  const unitStrings = text.split(UNIT_SEP);
  return list.map(([kindCode, lineCount, label, speaker, flags, notes, figure], u) => {
    const raw = unitStrings[u] ?? "";
    const unit: Omit<TextUnit, "key"> = {
      kind: CODE_TO_KIND[kindCode]!,
      lines: lineCount === 0 ? [] : raw.split("\n"),
    };
    if (label != null) unit.label = label;
    if (speaker != null) unit.speaker = speaker;
    if (flags && (flags & 1)) unit.stichic = true;
    if (notes?.length) unit.notes = notes;
    if (figure) unit.figure = { src: figure[0], alt: figure[1] };
    return unit;
  });
}

/** Reconstructs translation `TextUnit[]` per translation side (`sideCount` from `site.sides`). */
export function decodeRowTranslations(
  trText: string | null,
  trLayoutJson: string | null,
  sideCount: number,
): Omit<TextUnit, "key">[][] {
  if (sideCount === 0) return [];
  if (trText === null) return Array.from({ length: sideCount }, () => []);
  if (sideCount === 1) {
    const layouts = trLayoutJson === null ? null : (JSON.parse(trLayoutJson) as TextUnitLayout[]);
    return [decodeOneTranslationSide(trText, layouts)];
  }
  const parts = trText.split(SIDE_SEP);
  const allLayouts = trLayoutJson === null ? null : (JSON.parse(trLayoutJson) as TextUnitLayout[][]);
  return Array.from({ length: sideCount }, (_, i) => decodeOneTranslationSide(parts[i] ?? "", allLayouts?.[i] ?? null));
}

// ---------------------------------------------------------------------------------------------------------------
// Concordance helpers (line citations + highlighted excerpts computed directly from rows.src_text + tok_blob)

export interface TokenExcerpt {
  /** Citation for this occurrence (line number in numbered stichic verse, else row.cite). */
  cite: string;
  /** Text before the matched word (possibly prefixed with "… "). */
  before: string;
  /** The exact surface token as printed. */
  match: string;
  /** Text after the matched word (possibly suffixed with " …"). */
  after: string;
}

export interface SpanExcerpt extends TokenExcerpt {
  /** Line citation of the span's final token when it differs from `cite`. */
  endCite?: string;
}

export interface SpanExcerptRow {
  cite: string;
  continues?: boolean;
  srcText: string;
  layoutJson: string | null;
  tokens: readonly TokenSpan[];
}

function locateLine(
  rowCite: string,
  srcText: string,
  layoutJson: string | null,
  startOffset: number,
  endOffset: number,
): { cite: string; lineStart: number; lineEnd: number } {
  let unitIdx = 0;
  let lineInUnit = 0;
  let lineStart = 0;
  for (let i = 0; i < startOffset; i++) {
    const ch = srcText[i];
    if (ch === UNIT_SEP) {
      unitIdx++;
      lineInUnit = 0;
      lineStart = i + 1;
    } else if (ch === "\n") {
      lineInUnit++;
      lineStart = i + 1;
    }
  }
  let lineEnd = srcText.length;
  for (let i = endOffset; i < srcText.length; i++) {
    const ch = srcText[i];
    if (ch === "\n" || ch === UNIT_SEP) {
      lineEnd = i;
      break;
    }
  }
  let cite = rowCite;
  if (layoutJson !== null) {
    const layouts = JSON.parse(layoutJson) as SourceUnitLayout[];
    const firstLine = layouts[unitIdx]?.[3];
    if (firstLine != null) {
      const prefix = rowCite.split(".").slice(0, -1);
      cite = [...prefix, String(firstLine + lineInUnit)].join(".");
    }
  }
  return { cite, lineStart, lineEnd };
}

/**
 * The citation of a row's last numbered line ("1.32" for the Iliad row "1.1"), or the row's own citation when its
 * lines are not numbered from that citation (a stanza "5", a Bekker page "1270a"). With the row's citation it bounds
 * the passage that a row-level translation covers.
 */
export function rowLastLineCite(rowCite: string, layoutJson: string | null): string {
  if (layoutJson === null) return rowCite;
  const numbered = (JSON.parse(layoutJson) as SourceUnitLayout[]).filter((u) => u[3] != null && u[1] > 0);
  const first = numbered[0]?.[3];
  const last = numbered.at(-1);
  if (first == null || !last || rowCite.slice(rowCite.lastIndexOf(".") + 1) !== String(first)) return rowCite;
  return [...rowCite.split(".").slice(0, -1), String(last[3]! + last[1] - 1)].join(".");
}

function trimContextBefore(text: string, contextChars?: number): string {
  if (contextChars === undefined || text.length <= contextChars) return text;
  const tail = text.slice(text.length - contextChars);
  const space = tail.indexOf(" ");
  return `… ${space >= 0 ? tail.slice(space + 1) : tail}`;
}

function trimContextAfter(text: string, contextChars?: number): string {
  if (contextChars === undefined || text.length <= contextChars) return text;
  const head = text.slice(0, contextChars);
  const cut = head.lastIndexOf(" ");
  return `${cut > 0 ? head.slice(0, cut) : head} …`;
}

/**
 * Computes the citation and highlighted excerpt for token `tokIdx` inside a row without storing
 * duplicated concordance strings. Matches `scripts/core/outputs.ts` line-citation and context rules.
 */
export function extractTokenExcerpt(
  rowCite: string,
  srcText: string,
  layoutJson: string | null,
  tok: Pick<TokenSpan, "start" | "length">,
  contextChars?: number,
): TokenExcerpt {
  const endOffset = tok.start + tok.length;
  const { cite, lineStart, lineEnd } = locateLine(rowCite, srcText, layoutJson, tok.start, endOffset);
  return {
    cite,
    before: trimContextBefore(srcText.slice(lineStart, tok.start), contextChars),
    match: srcText.slice(tok.start, endOffset),
    after: trimContextAfter(srcText.slice(endOffset, lineEnd), contextChars),
  };
}

/**
 * Computes the citation range and highlighted excerpt for a contiguous token span across one or more
 * consecutive rows (`rows[0]` at `startTok` through `rows[rows.length - 1]` at `endTok`).
 * Returns `null` when the span bounds do not resolve to valid tokens.
 */
export function extractSpanExcerpt(
  rows: readonly SpanExcerptRow[],
  startTok: number,
  endTok: number,
  contextChars?: number,
): SpanExcerpt | null {
  if (!rows.length) return null;
  const firstRow = rows[0]!;
  const lastRow = rows[rows.length - 1]!;
  if (rows.length === 1 && startTok > endTok) return null;
  const first = firstRow.tokens[startTok];
  const last = lastRow.tokens[endTok];
  if (!first || !last) return null;

  const firstEnd = first.start + first.length;
  const lastEnd = last.start + last.length;
  const startLoc = locateLine(firstRow.cite, firstRow.srcText, firstRow.layoutJson, first.start, firstEnd);
  const endLoc = locateLine(lastRow.cite, lastRow.srcText, lastRow.layoutJson, last.start, lastEnd);

  const before = trimContextBefore(firstRow.srcText.slice(startLoc.lineStart, first.start), contextChars);
  const after = trimContextAfter(lastRow.srcText.slice(lastEnd, endLoc.lineEnd), contextChars);

  let rawMatch: string;
  if (rows.length === 1) {
    rawMatch = firstRow.srcText.slice(first.start, lastEnd);
  } else {
    const parts: string[] = [firstRow.srcText.slice(first.start).trimEnd()];
    for (let i = 1; i < rows.length - 1; i++) {
      const r = rows[i]!;
      const sep = r.continues ? " " : "\n";
      const text = r.srcText.trim();
      if (text) parts.push(sep + text);
    }
    const tailSep = lastRow.continues ? " " : "\n";
    const tail = lastRow.srcText.slice(0, lastEnd).trimStart();
    if (tail) parts.push(tailSep + tail);
    rawMatch = parts.join("");
  }
  const match = rawMatch.replaceAll(UNIT_SEP, "\n").replace(/\n{2,}/g, "\n");
  return {
    cite: startLoc.cite,
    ...(endLoc.cite !== startLoc.cite ? { endCite: endLoc.cite } : {}),
    before,
    match,
    after,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Sorted compressed dictionary / paradigm blocks (dict_blocks & para_blocks)

export interface CompressedBlock {
  firstFold: string;
  body: Uint8Array;
  entryCount: number;
  rawBytes: number;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export interface RawBlockChunk {
  firstFold: string;
  raw: Uint8Array;
  entryCount: number;
}

/** Groups pre-sorted `[foldKey, value]` pairs (in UTF-8 code-point order) into raw JSON blocks near `targetRawBytes`. */
export function chunkSortedBlocks<T>(
  sorted: readonly (readonly [string, T])[],
  targetRawBytes = 16_384,
): RawBlockChunk[] {
  const blocks: RawBlockChunk[] = [];
  let firstFold = "";
  /** The block's `"key":value` members, each encoded once. */
  let members: Uint8Array[] = [];
  let approxBytes = 2; // "{}"

  const flush = () => {
    if (!members.length) return;
    // "{", then every member followed by "," or "}".
    const raw = new Uint8Array(approxBytes - 1);
    raw[0] = 0x7b;
    let pos = 1;
    for (const member of members) {
      raw.set(member, pos);
      pos += member.length;
      raw[pos++] = 0x2c;
    }
    raw[pos - 1] = 0x7d;
    blocks.push({ firstFold, raw, entryCount: members.length });
    members = [];
    approxBytes = 2;
  };

  for (const [key, value] of sorted) {
    const member = textEncoder.encode(`${JSON.stringify(key)}:${JSON.stringify(value)}`);
    if (members.length > 0 && approxBytes + member.length + 1 > targetRawBytes) flush();
    if (members.length === 0) firstFold = key;
    members.push(member);
    approxBytes += member.length + 1;
  }
  flush();
  return blocks;
}

/**
 * Packs `[foldKey, value]` records into sorted blocks compressed with `compress` (typically raw deflate,
 * which browsers decompress natively via `DecompressionStream("deflate-raw")`).
 * Sorted in UTF-8 / Unicode code-point order so SQLite `WHERE first_fold <= ? ORDER BY first_fold DESC LIMIT 1`
 * always finds the exact block containing `foldKey`.
 */
export function buildCompressedBlocks<T>(
  records: Iterable<readonly [string, T]>,
  compress: (raw: Uint8Array) => Uint8Array,
  targetRawBytes = 16_384,
): CompressedBlock[] {
  const sorted = [...records].sort(([a], [b]) => compareCodePoints(a, b));
  return chunkSortedBlocks(sorted, targetRawBytes).map(({ firstFold, raw, entryCount }) => ({
    firstFold,
    body: compress(raw),
    entryCount,
    rawBytes: raw.length,
  }));
}

/** Decodes a block produced by `buildCompressedBlocks` using a matching `decompress` function. */
export function decodeCompressedBlock<T>(
  body: Uint8Array,
  decompress: (compressed: Uint8Array) => Uint8Array,
): Record<string, T> {
  return JSON.parse(textDecoder.decode(decompress(body))) as Record<string, T>;
}

// ---------------------------------------------------------------------------------------------------------------
// Search-text helpers (used by pack builder for FTS5 and reusable by client-side FTS5 hydration)

/** True when text uses CJK characters without spaces (e.g. Classical Chinese), where FTS5 unicode61 needs char breaks. */
const CJK_RUN = /\p{Script=Han}/gu;

/** Produces the folded search string for a row's source text plus any segmented/unsandhied forms. */
export function rowSearchSource(
  row: Row,
  sourceSideIds: readonly string[],
  analyses: readonly Analysis[],
  searchKey: (text: string) => string,
  searchContext?: (key: string) => string,
): string {
  const aSrc = analyses.map((a) => a[2]);
  const aSeg = analyses.map((a) => a[3] ?? null);
  const parts: string[] = [];
  for (const sideId of sourceSideIds) {
    const units = (row.sides[sideId] ?? []) as SourceUnit[];
    if (!units.length) continue;
    const enc = encodeRowSource(units, (id) => id);
    const fts = rowSearchSourceFromSpans(enc.text, enc.tokens, aSrc, aSeg, searchKey, searchContext);
    if (fts) parts.push(fts);
  }
  return parts.join(" ").replace(/\s+/gu, " ").trim();
}

/**
 * Computes the exact same folded FTS5 source string as `rowSearchSource`, directly from a row's
 * stored `src_text`, decoded `TokenSpan[]`, and parallel analysis arrays (without allocating `SourceUnit[]`).
 */
export function rowSearchSourceFromSpans(
  srcText: string,
  tokens: readonly TokenSpan[],
  analysisSrc: readonly string[],
  analysisSeg: readonly (string | null)[],
  searchKey: (text: string) => string,
  searchContext?: (key: string) => string,
): string {
  if (!srcText) return "";
  const applyKey = (s: string) => {
    const k = searchKey(s);
    const out = searchContext ? searchContext(k) : k;
    return out.replace(CJK_RUN, " $& ").replace(/\s+/gu, " ").trim();
  };
  const parts: string[] = [];
  let tokCursor = 0;
  let lineStart = 0;
  const n = srcText.length;

  while (lineStart <= n) {
    let lineEnd = lineStart;
    while (lineEnd < n) {
      const ch = srcText[lineEnd];
      if (ch === "\n" || ch === UNIT_SEP) break;
      lineEnd++;
    }

    // Collect tokens belonging to this line [lineStart, lineEnd).
    const firstTok = tokCursor;
    let lineHasSeg = false;
    while (tokCursor < tokens.length && tokens[tokCursor]!.start < lineEnd) {
      const aids = tokens[tokCursor]!.analyses;
      if (!lineHasSeg) {
        for (let j = 0; j < aids.length; j++) {
          const aid = aids[j]!;
          if (analysisSrc[aid] === "e" && analysisSeg[aid]) {
            lineHasSeg = true;
            break;
          }
        }
      }
      tokCursor++;
    }

    if (lineEnd > lineStart) {
      const surfaceLine = srcText.slice(lineStart, lineEnd);
      const surfKey = applyKey(surfaceLine);
      if (surfKey) parts.push(surfKey);

      if (lineHasSeg) {
        let segLine = "";
        let cur = lineStart;
        let hasUsefulSeg = false;
        for (let t = firstTok; t < tokCursor; t++) {
          const tok = tokens[t]!;
          if (tok.start > cur) segLine += srcText.slice(cur, tok.start);
          const surface = srcText.slice(tok.start, tok.start + tok.length);
          let words = "";
          for (let j = 0; j < tok.analyses.length; j++) {
            const aid = tok.analyses[j]!;
            if (analysisSrc[aid] === "e") {
              const seg = analysisSeg[aid];
              if (seg) words = words ? `${words} ${seg}` : seg;
            }
          }
          if (words && words !== surface && applyKey(words) !== applyKey(surface)) {
            segLine += words;
            hasUsefulSeg = true;
          } else {
            segLine += surface;
          }
          cur = tok.start + tok.length;
        }
        if (cur < lineEnd) segLine += srcText.slice(cur, lineEnd);
        if (hasUsefulSeg) {
          const segKey = applyKey(segLine);
          if (segKey && segKey !== surfKey) parts.push(segKey);
        }
      }
    }

    if (lineEnd >= n) break;
    lineStart = lineEnd + 1;
  }

  return parts.join(" ").replace(/\s+/gu, " ").trim();
}
