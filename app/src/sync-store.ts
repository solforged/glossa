// The device's side of sync: which rows of user.db go to the server as items, and how items pulled from it merge back.
// Word statuses, tracked grammar and review cards sync; lookups, reading progress and bookmarks stay on the device.
// Items merge as on the server (server/sync.ts): the later change wins, at equal times the greater value, and a
// deletion counts least.
import { MAX_KEY_CHARS, MAX_VALUE_CHARS, type SyncItem } from "../../src/lib/sync-wire";
import { nextSyncTimestamp, VOCAB_LABELS, type VocabStatus } from "./study";

/** The user.db access sync needs: the worker's SQLite in the app, bun:sqlite in tests. */
export interface SyncSql {
  rows<T extends Record<string, unknown>>(sql: string, bind?: unknown[]): T[];
  exec(sql: string, bind?: unknown[]): void;
}

/** The columns that make a card the same card on every device: one token of one passage, saved as one kind. */
export type CardIdentity = {
  lang: string;
  lemma: string;
  homograph: string;
  corpus_id: string;
  work_slug: string;
  cite: string;
  tok_idx: number;
  kind: string;
};

/** What a card holds beyond its identity: the part that syncs as its value. */
type CardState = {
  morph_ud: string | null;
  user_note: string | null;
  due_at: number | null;
  stability: number | null;
  difficulty: number | null;
  reviewed_at: number | null;
  created_at: number;
};

export type StoredCard = CardIdentity & CardState & { id: number };

type Change =
  | { kind: "vocab"; lang: string; lemma: string; homograph: string; status: VocabStatus; at: number }
  | { kind: "grammar"; lang: string; feat: string; status: VocabStatus; at: number }
  | { kind: "card"; key: string; card: CardIdentity; state: CardState | null; at: number };

const CURSOR = "sync_cursor";
const PUSHED_THROUGH = "sync_pushed_through";
const CARD_WHERE = "lang = ? AND lemma = ? AND homograph = ? AND corpus_id = ? AND work_slug = ? AND cite = ? AND tok_idx = ? AND kind = ?";
const CARD_STATE_COLUMNS = "morph_ud, user_note, due_at, stability, difficulty, reviewed_at, created_at";

export function cardKey(c: CardIdentity): string {
  return JSON.stringify([c.lang, c.lemma, c.homograph, c.corpus_id, c.work_slug, c.cite, c.tok_idx, c.kind]);
}

const identityBind = (c: CardIdentity) => [c.lang, c.lemma, c.homograph, c.corpus_id, c.work_slug, c.cite, c.tok_idx, c.kind];
const stateBind = (s: CardState) => [s.morph_ud, s.user_note, s.due_at, s.stability, s.difficulty, s.reviewed_at, s.created_at];

/** Field order is fixed, so every device writes a card's state as the same text and ties compare alike. */
function cardValue(s: CardState): string {
  return JSON.stringify({
    morphUd: s.morph_ud,
    note: s.user_note,
    dueAt: s.due_at,
    stability: s.stability,
    difficulty: s.difficulty,
    reviewedAt: s.reviewed_at,
    createdAt: s.created_at,
  });
}

/** Deletes a card and retains both a sync tombstone and the complete state needed by Undo. */
export function deleteCard(sql: SyncSql, cardId: number, now: number): { card: StoredCard | null; deletedAt: number } {
  return transaction(sql, () => {
    const card = sql.rows<StoredCard & { changed_at: number | null }>("DELETE FROM cards WHERE id = ? RETURNING *", [cardId])[0];
    if (!card) return { card: null, deletedAt: now };
    const deletedAt = nextSyncTimestamp(now, card.changed_at, readMetaNumber(sql, PUSHED_THROUGH));
    sql.exec(
      "INSERT INTO card_tombstones (key, at) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET at = excluded.at",
      [cardKey(card), deletedAt],
    );
    return { card, deletedAt };
  });
}

/** Revives a deleted card with a newer sync timestamp, even if SQLite has already reassigned its numeric id. */
export function restoreCard(sql: SyncSql, card: StoredCard, deletedAt: number, now: number): number {
  return transaction(sql, () => {
    const key = cardKey(card);
    const existing = sql.rows<{ id: number; changed_at: number | null }>(
      `SELECT id, changed_at FROM cards WHERE ${CARD_WHERE} LIMIT 1`, identityBind(card),
    )[0];
    const tombstone = sql.rows<{ at: number }>("SELECT at FROM card_tombstones WHERE key = ?", [key])[0];
    const at = nextSyncTimestamp(now, deletedAt, existing?.changed_at, tombstone?.at, readMetaNumber(sql, PUSHED_THROUGH));
    const free = !existing && !sql.rows("SELECT 1 FROM cards WHERE id = ?", [card.id]).length;
    return writeCard(sql, key, card, card, at, existing?.id, free ? card.id : undefined);
  });
}

/** Every change made after `after` (ms), as items for the server. */
export function collectChanges(sql: SyncSql, after: number): SyncItem[] {
  const items: SyncItem[] = [];
  for (const r of sql.rows<{ lang: string; lemma: string; homograph: string; status: number; status_at: number }>(
    "SELECT lang, lemma, homograph, status, status_at FROM vocab WHERE status_at > ?",
    [after],
  )) {
    items.push({ kind: "vocab", key: JSON.stringify([r.lang, r.lemma, r.homograph]), value: String(r.status), at: r.status_at });
  }
  for (const r of sql.rows<{ lang: string; feat: string; status: number; updated_at: number }>(
    "SELECT lang, feat, status, updated_at FROM grammar WHERE updated_at > ?",
    [after],
  )) {
    items.push({ kind: "grammar", key: JSON.stringify([r.lang, r.feat]), value: String(r.status), at: r.updated_at });
  }
  for (const r of sql.rows<CardIdentity & CardState & { changed_at: number }>(
    `SELECT lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, kind, ${CARD_STATE_COLUMNS}, changed_at
     FROM cards WHERE changed_at > ?`,
    [after],
  )) {
    items.push({ kind: "card", key: cardKey(r), value: cardValue(r), at: r.changed_at });
  }
  for (const r of sql.rows<{ key: string; at: number }>("SELECT key, at FROM card_tombstones WHERE at > ?", [after])) {
    items.push({ kind: "card", key: r.key, value: null, at: r.at });
  }
  // An item the server would refuse (a note longer than it keeps) stays on this device instead of failing every sync.
  return items.filter((i) => i.key.length <= MAX_KEY_CHARS && (i.value === null || i.value.length <= MAX_VALUE_CHARS));
}

const isStatus = (v: unknown): v is VocabStatus => typeof v === "number" && Object.hasOwn(VOCAB_LABELS, v);
const isNumberOrNull = (v: unknown): v is number | null => v === null || (typeof v === "number" && Number.isFinite(v));
const isStringOrNull = (v: unknown): v is string | null => v === null || typeof v === "string";

function parseKey(key: string): unknown[] | null {
  try {
    const parsed: unknown = JSON.parse(key);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function parseCardState(value: string): CardState | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const { morphUd, note, dueAt, stability, difficulty, reviewedAt, createdAt } = parsed as Record<string, unknown>;
  if (
    !isStringOrNull(morphUd) || !isStringOrNull(note) || !isNumberOrNull(dueAt) || !isNumberOrNull(stability)
    || !isNumberOrNull(difficulty) || !isNumberOrNull(reviewedAt) || typeof createdAt !== "number"
  ) {
    return null;
  }
  return {
    morph_ud: morphUd,
    user_note: note,
    due_at: dueAt,
    stability,
    difficulty,
    reviewed_at: reviewedAt,
    created_at: createdAt,
  };
}

/** A pulled item as a change to user.db, or null when it is malformed or of a kind this version does not keep. */
function parseItem(item: SyncItem): Change | null {
  const key = parseKey(item.key);
  if (!key || !key.every((part) => typeof part === "string" || Number.isSafeInteger(part))) return null;
  const status = item.value === null ? null : Number(item.value);
  if (item.kind === "vocab") {
    const [lang, lemma, homograph] = key;
    if (key.length !== 3 || typeof lang !== "string" || typeof lemma !== "string" || typeof homograph !== "string") return null;
    return isStatus(status) ? { kind: "vocab", lang, lemma, homograph, status, at: item.at } : null;
  }
  if (item.kind === "grammar") {
    const [lang, feat] = key;
    if (key.length !== 2 || typeof lang !== "string" || typeof feat !== "string") return null;
    return isStatus(status) ? { kind: "grammar", lang, feat, status, at: item.at } : null;
  }
  if (item.kind === "card") {
    const [lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, kind] = key;
    if (
      key.length !== 8 || typeof lang !== "string" || typeof lemma !== "string" || typeof homograph !== "string"
      || typeof corpus_id !== "string" || typeof work_slug !== "string" || typeof cite !== "string"
      || typeof tok_idx !== "number" || (kind !== "word" && kind !== "form")
    ) {
      return null;
    }
    const state = item.value === null ? null : parseCardState(item.value);
    if (item.value !== null && !state) return null;
    return { kind: "card", key: item.key, card: { lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, kind }, state, at: item.at };
  }
  return null;
}

/** Whether `next` wins over `current` by the server's rule; SQLite compares the values, as it does there. */
function supersedes(sql: SyncSql, next: { value: string | null; at: number }, current: { value: string | null; at: number }): boolean {
  if (next.at !== current.at) return next.at > current.at;
  return sql.rows<{ gt: number }>("SELECT ? > ? AS gt", [next.value ?? "", current.value ?? ""])[0]!.gt === 1;
}

function writeCard(
  sql: SyncSql, key: string, card: CardIdentity, state: CardState, at: number, existingId?: number, preferredId?: number,
): number {
  sql.exec("DELETE FROM card_tombstones WHERE key = ?", [key]);
  if (existingId !== undefined) {
    sql.exec(
      `UPDATE cards SET morph_ud = ?, user_note = ?, due_at = ?, stability = ?, difficulty = ?, reviewed_at = ?, created_at = ?,
       changed_at = ? WHERE id = ?`,
      [...stateBind(state), at, existingId],
    );
    return existingId;
  }
  return sql.rows<{ id: number }>(
    `INSERT INTO cards (id, lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, kind, ${CARD_STATE_COLUMNS}, changed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    [preferredId ?? null, ...identityBind(card), ...stateBind(state), at],
  )[0]!.id;
}

function applyCard(sql: SyncSql, change: Extract<Change, { kind: "card" }>): boolean {
  const identity = identityBind(change.card);
  const local = sql.rows<CardState & { id: number; changed_at: number | null }>(
    `SELECT id, ${CARD_STATE_COLUMNS}, changed_at FROM cards WHERE ${CARD_WHERE} LIMIT 1`,
    identity,
  )[0];
  const tombstone = local ? undefined : sql.rows<{ at: number }>("SELECT at FROM card_tombstones WHERE key = ?", [change.key])[0];
  const current = local
    ? { value: cardValue(local), at: local.changed_at ?? 0 }
    : tombstone && { value: null, at: tombstone.at };
  const next = { value: change.state && cardValue(change.state), at: change.at };
  if (current && !supersedes(sql, next, current)) return false;

  if (!change.state) {
    sql.exec(`DELETE FROM cards WHERE ${CARD_WHERE}`, identity);
    sql.exec(
      "INSERT INTO card_tombstones (key, at) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET at = excluded.at",
      [change.key, change.at],
    );
    return local !== undefined;
  }
  writeCard(sql, change.key, change.card, change.state, change.at, local?.id);
  return true;
}

/** Whether the change altered user.db. */
function applyChange(sql: SyncSql, change: Change): boolean {
  switch (change.kind) {
    case "vocab":
      // A row only looked up (status_at NULL) has no choice to defend.
      return sql.rows(
        `INSERT INTO vocab (lang, lemma, homograph, status, lookups, updated_at, status_at) VALUES (?1, ?2, ?3, ?4, 0, ?5, ?5)
         ON CONFLICT(lang, lemma, homograph) DO UPDATE SET status = excluded.status, status_at = excluded.status_at,
           updated_at = MAX(vocab.updated_at, excluded.updated_at)
         WHERE vocab.status_at IS NULL OR excluded.status_at > vocab.status_at
           OR (excluded.status_at = vocab.status_at AND excluded.status > vocab.status)
         RETURNING 1 AS changed`,
        [change.lang, change.lemma, change.homograph, change.status, change.at],
      ).length > 0;
    case "grammar":
      return sql.rows(
        `INSERT INTO grammar (lang, feat, status, updated_at) VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT(lang, feat) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at
         WHERE excluded.updated_at > grammar.updated_at
           OR (excluded.updated_at = grammar.updated_at AND excluded.status > grammar.status)
         RETURNING 1 AS changed`,
        [change.lang, change.feat, change.status, change.at],
      ).length > 0;
    case "card":
      return applyCard(sql, change);
  }
}

function readMetaNumber(sql: SyncSql, k: string): number {
  const v = Number(sql.rows<{ v: string }>("SELECT v FROM meta WHERE k = ?", [k])[0]?.v);
  return Number.isSafeInteger(v) && v >= 0 ? v : 0;
}

function writeMetaNumber(sql: SyncSql, k: string, v: number): void {
  sql.exec("INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", [k, String(v)]);
}

/** The server cursor this user.db has pulled to, and the time (ms) up to which its changes have been pushed. */
export function readSyncMeta(sql: SyncSql): { cursor: number; pushedThrough: number } {
  return { cursor: readMetaNumber(sql, CURSOR), pushedThrough: readMetaNumber(sql, PUSHED_THROUGH) };
}

/** Starts over: the next sync pushes every change and pulls every item, as for an account new to this user.db. */
export function resetSyncMeta(sql: SyncSql): void {
  sql.exec("DELETE FROM meta WHERE k IN (?, ?)", [CURSOR, PUSHED_THROUGH]);
}

function transaction<T>(sql: SyncSql, run: () => T): T {
  sql.exec("BEGIN");
  try {
    const result = run();
    sql.exec("COMMIT");
    return result;
  } catch (err) {
    sql.exec("ROLLBACK");
    throw err;
  }
}

/**
 * Merges pulled items into user.db and records the cursor they came with (and, after a sync's last push, the time
 * its changes reach) in the same transaction. Returns how many rows changed.
 */
export function applyItems(sql: SyncSql, items: readonly SyncItem[], meta: { cursor: number; pushedThrough?: number }): number {
  return transaction(sql, () => {
    let changed = 0;
    for (const item of items) {
      const change = parseItem(item);
      if (change && applyChange(sql, change)) changed++;
    }
    writeMetaNumber(sql, CURSOR, meta.cursor);
    if (meta.pushedThrough !== undefined) writeMetaNumber(sql, PUSHED_THROUGH, meta.pushedThrough);
    return changed;
  });
}
