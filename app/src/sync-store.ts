// The device's side of sync: which rows of user.db go to the server as items, and how items pulled from it merge back.
// Word statuses, tracked grammar and review cards sync; lookups, reading progress and bookmarks stay on the device.
// Items merge as on the server (server/sync.ts): the later change wins, at equal times the greater value, and a
// deletion counts least.
import { MAX_KEY_CHARS, MAX_VALUE_CHARS, type SyncItem } from "../../src/lib/sync-wire";
import { parseQuote } from "./anchors";
import { isHighlightReviewState, normalizeTags, parseTagsJson, type HighlightReviewState } from "./highlights";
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
  quote: string | null;
};

/** Where this device's text has an item whose words moved since it was saved (see USER_DB_SCHEMA); never synced. */
type Placement = { origin: string | null; placed: number | null };

export type StoredCard = CardIdentity & CardState & Placement & { id: number };

/** What a highlight holds beyond its stable id: the part that syncs as its value. */
export type HighlightState = {
  lang: string;
  corpus_id: string;
  work_slug: string;
  start_cite: string;
  start_tok: number;
  end_cite: string;
  end_tok: number;
  note: string | null;
  tags_json: string;
  review_state: HighlightReviewState;
  due_at: number | null;
  stability: number | null;
  difficulty: number | null;
  reviewed_at: number | null;
  created_at: number;
  quote: string | null;
  side: string | null;
};

export type StoredHighlight = HighlightState & Placement & { id: string };

type Change =
  | { kind: "vocab"; lang: string; lemma: string; homograph: string; status: VocabStatus; at: number }
  | { kind: "grammar"; lang: string; feat: string; status: VocabStatus; at: number }
  | { kind: "card"; key: string; card: CardIdentity; state: CardState | null; at: number }
  | { kind: "highlight"; id: string; state: HighlightState | null; at: number };

const CURSOR = "sync_cursor";
const PUSHED_THROUGH = "sync_pushed_through";
const CARD_WHERE = "lang = ? AND lemma = ? AND homograph = ? AND corpus_id = ? AND work_slug = ? AND kind = ? "
  + "AND (origin = ? OR (origin IS NULL AND cite = ? AND tok_idx = ?))";
const CARD_STATE_COLUMNS = "morph_ud, user_note, due_at, stability, difficulty, reviewed_at, created_at, quote";
const HIGHLIGHT_STATE_COLUMNS = "lang, corpus_id, work_slug, start_cite, start_tok, end_cite, end_tok, note, tags_json, review_state, due_at, stability, difficulty, reviewed_at, created_at, quote, side";

/** The card with the anchor it was saved with, by which every device knows it. */
function savedCard<T extends CardIdentity & { origin: string | null }>(c: T): T {
  if (c.origin === null) return c;
  const [cite, tok_idx] = JSON.parse(c.origin) as [string, number];
  return { ...c, cite, tok_idx };
}

/** The highlight with the anchor it was saved with, by which every device knows it. */
function savedHighlight<T extends HighlightState & { origin: string | null }>(h: T): T {
  if (h.origin === null) return h;
  const [start_cite, start_tok, end_cite, end_tok] = JSON.parse(h.origin) as [string, number, string, number];
  return { ...h, start_cite, start_tok, end_cite, end_tok };
}

export function cardKey(c: CardIdentity): string {
  return JSON.stringify([c.lang, c.lemma, c.homograph, c.corpus_id, c.work_slug, c.cite, c.tok_idx, c.kind]);
}

const whereBind = (c: CardIdentity) => [
  c.lang, c.lemma, c.homograph, c.corpus_id, c.work_slug, c.kind, JSON.stringify([c.cite, c.tok_idx]), c.cite, c.tok_idx,
];
const highlightBind = (s: HighlightState) => [
  s.lang, s.corpus_id, s.work_slug, s.start_cite, s.start_tok, s.end_cite, s.end_tok,
  s.note, s.tags_json, s.review_state, s.due_at, s.stability, s.difficulty, s.reviewed_at, s.created_at, s.quote, s.side,
];

/**
 * Field order is fixed, so every device writes a card's state as the same text and ties compare alike. The quote comes
 * first because that text is then the greater one: at equal times a state with a quote wins over the same without.
 */
function cardValue(s: CardState): string {
  return JSON.stringify({
    ...(s.quote !== null ? { quote: s.quote } : {}),
    morphUd: s.morph_ud,
    note: s.user_note,
    dueAt: s.due_at,
    stability: s.stability,
    difficulty: s.difficulty,
    reviewedAt: s.reviewed_at,
    createdAt: s.created_at,
  });
}

/** The side comes first, as the quote does on a card: at equal times a state that names it wins over one without. */
function highlightValue(s: HighlightState): string {
  return JSON.stringify({
    ...(s.side !== null ? { side: s.side } : {}),
    ...(s.quote !== null ? { quote: s.quote } : {}),
    lang: s.lang,
    corpusId: s.corpus_id,
    workSlug: s.work_slug,
    startCite: s.start_cite,
    startTok: s.start_tok,
    endCite: s.end_cite,
    endTok: s.end_tok,
    note: s.note,
    tags: parseTagsJson(s.tags_json),
    reviewState: s.review_state,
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
      [cardKey(savedCard(card)), deletedAt],
    );
    return { card, deletedAt };
  });
}

/** Revives a deleted card with a newer sync timestamp, even if SQLite has already reassigned its numeric id. */
export function restoreCard(sql: SyncSql, card: StoredCard, deletedAt: number, now: number): number {
  return transaction(sql, () => {
    const saved = savedCard(card);
    const key = cardKey(saved);
    const existing = sql.rows<{ id: number; changed_at: number | null }>(
      `SELECT id, changed_at FROM cards WHERE ${CARD_WHERE} LIMIT 1`, whereBind(saved),
    )[0];
    const tombstone = sql.rows<{ at: number }>("SELECT at FROM card_tombstones WHERE key = ?", [key])[0];
    const at = nextSyncTimestamp(now, deletedAt, existing?.changed_at, tombstone?.at, readMetaNumber(sql, PUSHED_THROUGH));
    const free = !existing && !sql.rows("SELECT 1 FROM cards WHERE id = ?", [card.id]).length;
    return writeCard(sql, key, saved, saved, at, existing?.id, free ? card.id : undefined);
  });
}

/** Deletes a highlight and retains both a sync tombstone and the complete state needed by Undo. */
export function deleteHighlight(sql: SyncSql, id: string, now: number): { highlight: StoredHighlight | null; deletedAt: number } {
  return transaction(sql, () => {
    const highlight = sql.rows<StoredHighlight & { changed_at: number | null }>(
      "DELETE FROM highlights WHERE id = ? RETURNING *",
      [id],
    )[0];
    if (!highlight) return { highlight: null, deletedAt: now };
    const deletedAt = nextSyncTimestamp(now, highlight.changed_at, readMetaNumber(sql, PUSHED_THROUGH));
    sql.exec(
      "INSERT INTO highlight_tombstones (id, at) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET at = excluded.at",
      [id, deletedAt],
    );
    return { highlight, deletedAt };
  });
}

/** Revives a deleted highlight with a newer monotonic sync timestamp and clears its tombstone. */
export function restoreHighlight(sql: SyncSql, highlight: StoredHighlight, deletedAt: number, now: number): string {
  return transaction(sql, () => {
    const existing = sql.rows<{ changed_at: number | null }>("SELECT changed_at FROM highlights WHERE id = ?", [highlight.id])[0];
    const tombstone = sql.rows<{ at: number }>("SELECT at FROM highlight_tombstones WHERE id = ?", [highlight.id])[0];
    const at = nextSyncTimestamp(now, deletedAt, existing?.changed_at, tombstone?.at, readMetaNumber(sql, PUSHED_THROUGH));
    writeHighlight(sql, highlight.id, savedHighlight(highlight), at);
    return highlight.id;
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
  for (const r of sql.rows<CardIdentity & CardState & { origin: string | null; changed_at: number }>(
    `SELECT lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, kind, ${CARD_STATE_COLUMNS}, origin, changed_at
     FROM cards WHERE changed_at > ?`,
    [after],
  )) {
    items.push({ kind: "card", key: cardKey(savedCard(r)), value: cardValue(r), at: r.changed_at });
  }
  for (const r of sql.rows<{ key: string; at: number }>("SELECT key, at FROM card_tombstones WHERE at > ?", [after])) {
    items.push({ kind: "card", key: r.key, value: null, at: r.at });
  }
  for (const r of sql.rows<HighlightState & { id: string; origin: string | null; changed_at: number }>(
    `SELECT id, ${HIGHLIGHT_STATE_COLUMNS}, origin, changed_at FROM highlights WHERE changed_at > ?`,
    [after],
  )) {
    items.push({ kind: "highlight", key: r.id, value: highlightValue(savedHighlight(r)), at: r.changed_at });
  }
  for (const r of sql.rows<{ id: string; at: number }>("SELECT id, at FROM highlight_tombstones WHERE at > ?", [after])) {
    items.push({ kind: "highlight", key: r.id, value: null, at: r.at });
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
  const { morphUd, note, dueAt, stability, difficulty, reviewedAt, createdAt, quote } = parsed as Record<string, unknown>;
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
    quote: parseQuote(quote) && (quote as string),
  };
}

function parseHighlightState(value: string): HighlightState | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const {
    lang, corpusId, workSlug, startCite, startTok, endCite, endTok,
    note, tags, reviewState, dueAt, stability, difficulty, reviewedAt, createdAt, quote, side,
  } = parsed as Record<string, unknown>;
  if (
    typeof lang !== "string" || !lang
    || typeof corpusId !== "string" || !corpusId
    || typeof workSlug !== "string" || !workSlug
    || typeof startCite !== "string" || !startCite
    || !Number.isSafeInteger(startTok) || (startTok as number) < 0
    || typeof endCite !== "string" || !endCite
    || !Number.isSafeInteger(endTok) || (endTok as number) < 0
    || !isStringOrNull(note)
    || !Array.isArray(tags) || !tags.every((t) => typeof t === "string")
    || !isHighlightReviewState(reviewState)
    || !isNumberOrNull(dueAt) || !isNumberOrNull(stability)
    || !isNumberOrNull(difficulty) || !isNumberOrNull(reviewedAt) || typeof createdAt !== "number"
    || (side !== undefined && (typeof side !== "string" || !side))
  ) {
    return null;
  }
  return {
    lang,
    corpus_id: corpusId,
    work_slug: workSlug,
    start_cite: startCite,
    start_tok: startTok as number,
    end_cite: endCite,
    end_tok: endTok as number,
    note,
    tags_json: JSON.stringify(normalizeTags(tags)),
    // A phrase on a translation is a note, never reviewed.
    review_state: side ? "paused" : reviewState,
    due_at: dueAt,
    stability,
    difficulty,
    reviewed_at: reviewedAt,
    created_at: createdAt,
    quote: parseQuote(quote) && (quote as string),
    side: side ?? null,
  };
}

/** A pulled item as a change to user.db, or null when it is malformed or of a kind this version does not keep. */
function parseItem(item: SyncItem): Change | null {
  if (item.kind === "highlight") {
    if (!item.key || item.key.length > 128) return null;
    const state = item.value === null ? null : parseHighlightState(item.value);
    if (item.value !== null && !state) return null;
    return { kind: "highlight", id: item.key, state, at: item.at };
  }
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

/** Leaves `placed` NULL, for the worker to find the word in this device's text. A state without a quote keeps ours. */
function writeCard(
  sql: SyncSql, key: string, card: CardIdentity, state: CardState, at: number, existingId?: number, preferredId?: number,
): number {
  sql.exec("DELETE FROM card_tombstones WHERE key = ?", [key]);
  const values = [
    state.morph_ud, state.user_note, state.due_at, state.stability, state.difficulty, state.reviewed_at, state.created_at,
    state.quote, at,
  ];
  if (existingId !== undefined) {
    sql.exec(
      `UPDATE cards SET morph_ud = ?, user_note = ?, due_at = ?, stability = ?, difficulty = ?, reviewed_at = ?, created_at = ?,
       quote = COALESCE(?, quote), changed_at = ?, placed = NULL WHERE id = ?`,
      [...values, existingId],
    );
    return existingId;
  }
  return sql.rows<{ id: number }>(
    `INSERT INTO cards (id, lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, kind, ${CARD_STATE_COLUMNS}, changed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    [
      preferredId ?? null, card.lang, card.lemma, card.homograph, card.corpus_id, card.work_slug, card.cite, card.tok_idx, card.kind,
      ...values,
    ],
  )[0]!.id;
}

function applyCard(sql: SyncSql, change: Extract<Change, { kind: "card" }>): boolean {
  const identity = whereBind(change.card);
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

/** As writeCard: back at the anchor it was saved with, until the worker finds its words in this device's text. */
function writeHighlight(sql: SyncSql, id: string, state: HighlightState, at: number): void {
  sql.exec("DELETE FROM highlight_tombstones WHERE id = ?", [id]);
  sql.exec(
    `INSERT INTO highlights (id, ${HIGHLIGHT_STATE_COLUMNS}, changed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       lang = excluded.lang, corpus_id = excluded.corpus_id, work_slug = excluded.work_slug,
       start_cite = excluded.start_cite, start_tok = excluded.start_tok,
       end_cite = excluded.end_cite, end_tok = excluded.end_tok,
       note = excluded.note, tags_json = excluded.tags_json, review_state = excluded.review_state,
       due_at = excluded.due_at, stability = excluded.stability, difficulty = excluded.difficulty,
       reviewed_at = excluded.reviewed_at, created_at = excluded.created_at, changed_at = excluded.changed_at,
       quote = excluded.quote, side = excluded.side, origin = NULL, placed = NULL`,
    [id, ...highlightBind(state), at],
  );
}

function applyHighlight(sql: SyncSql, change: Extract<Change, { kind: "highlight" }>): boolean {
  const local = sql.rows<HighlightState & { origin: string | null; changed_at: number | null }>(
    `SELECT ${HIGHLIGHT_STATE_COLUMNS}, origin, changed_at FROM highlights WHERE id = ?`,
    [change.id],
  )[0];
  const tombstone = local ? undefined : sql.rows<{ at: number }>("SELECT at FROM highlight_tombstones WHERE id = ?", [change.id])[0];
  const saved = local && savedHighlight(local);
  const current = saved
    ? { value: highlightValue(saved), at: saved.changed_at ?? 0 }
    : tombstone && { value: null, at: tombstone.at };
  const next = { value: change.state && highlightValue(change.state), at: change.at };
  if (current && !supersedes(sql, next, current)) return false;

  if (!change.state) {
    sql.exec("DELETE FROM highlights WHERE id = ?", [change.id]);
    sql.exec(
      "INSERT INTO highlight_tombstones (id, at) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET at = excluded.at",
      [change.id, change.at],
    );
    return local !== undefined;
  }
  // An older client sends no quote or side; ours still hold unless it moved the highlight to other words.
  const sameWords = saved && saved.start_cite === change.state.start_cite && saved.start_tok === change.state.start_tok
    && saved.end_cite === change.state.end_cite && saved.end_tok === change.state.end_tok;
  let state = change.state;
  if (sameWords) {
    const side = state.side ?? saved.side;
    state = { ...state, side, review_state: side === null ? state.review_state : "paused", quote: state.quote ?? saved.quote };
  }
  writeHighlight(sql, change.id, state, change.at);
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
    case "highlight":
      return applyHighlight(sql, change);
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

/** The next sync pushes every item again at the time it changed, so quotes just filled in reach the server. */
export function repushAll(sql: SyncSql): void {
  writeMetaNumber(sql, PUSHED_THROUGH, 0);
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
