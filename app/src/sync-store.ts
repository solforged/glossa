// The device's side of sync: which rows of user.db go to the server as items, and how items pulled from it merge back.
// Word statuses, tracked grammar, review cards, phrases, bookmarks and reading places sync; lookups stay on the device.
// The server keeps one value per item: the later change, at equal times the greater value, a deletion counting least.
// A card or phrase both sides have is merged here by halves, what the learner wrote and where it stands in review, each
// from the side that wrote it last, and a merge the server does not hold is pushed back to it. A bookmark or reading
// place travels with the opening words of its passage, by which each device finds it in its own text.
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

/**
 * When each half of a card or phrase was last written: the learner's words (note, tags, the passage marked; 0 while
 * there have been none) and its place in review. Null from an older app, and in rows one of its tabs wrote.
 */
type Times = { edited_at: number | null; scheduled_at: number | null };

/** What a card holds beyond its identity: the part that syncs as its value. */
type CardState = Times & {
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

/** The name a card was saved under, when a rebuild has respelled its entry since (renames.ts); never synced apart. */
type Naming = { saved_lemma: string | null; saved_homograph: string | null };

export type StoredCard = CardIdentity & CardState & Placement & Naming & { id: number };

type TimedCard = CardState & { edited_at: number; scheduled_at: number };

/** What a highlight holds beyond its stable id: the part that syncs as its value. */
export type HighlightState = Times & {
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

/** One work of a reader. */
type WorkId = { corpusId: string; workSlug: string };

/** A passage of a work, with its opening words where they are known. */
type Passage = WorkId & { cite: string; quote: string | null };

export type StoredBookmark = {
  corpus_id: string; work_slug: string; cite: string; label: string | null; created_at: number; quote: string | null;
};

type Change =
  | { kind: "bookmark"; key: string; work: WorkId; createdAt: number; state: { cite: string; quote: string | null; label: string | null } | null; at: number }
  | { kind: "place"; place: Passage; furthest: number; at: number }
  | { kind: "finished"; work: WorkId; finished: boolean; at: number }
  | { kind: "vocab"; lang: string; lemma: string; homograph: string; status: VocabStatus; at: number }
  | { kind: "grammar"; lang: string; feat: string; status: VocabStatus; at: number }
  | { kind: "card"; key: string; card: CardIdentity; state: CardState | null; at: number }
  | { kind: "highlight"; id: string; state: HighlightState | null; at: number };

const CURSOR = "sync_cursor";
const PUSHED_THROUGH = "sync_pushed_through";
/** The earliest time of a merged record the server does not hold yet. */
const RESEND = "sync_resend";
const CARD_WHERE = "lang = ? AND COALESCE(saved_lemma, lemma) = ? AND COALESCE(saved_homograph, homograph) = ? "
  + "AND corpus_id = ? AND work_slug = ? AND kind = ? AND (origin = ? OR (origin IS NULL AND cite = ? AND tok_idx = ?))";
const CARD_STATE_COLUMNS = "morph_ud, user_note, due_at, stability, difficulty, reviewed_at, created_at, quote, edited_at, scheduled_at";
const HIGHLIGHT_STATE_COLUMNS = "lang, corpus_id, work_slug, start_cite, start_tok, end_cite, end_tok, note, tags_json, review_state, due_at, stability, difficulty, reviewed_at, created_at, quote, side, edited_at, scheduled_at";

/** The card with the name and anchor it was saved with, by which every device knows it. */
function savedCard<T extends CardIdentity & Naming & { origin: string | null }>(c: T): T {
  const named = c.saved_lemma === null ? c : { ...c, lemma: c.saved_lemma, homograph: c.saved_homograph! };
  if (named.origin === null) return named;
  const [cite, tok_idx] = JSON.parse(named.origin) as [string, number];
  return { ...named, cite, tok_idx };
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
  s.edited_at, s.scheduled_at,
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
    ...timesValue(s),
  });
}

const timesValue = (s: Times) => ({
  ...(s.edited_at !== null ? { editedAt: s.edited_at } : {}),
  ...(s.scheduled_at !== null ? { scheduledAt: s.scheduled_at } : {}),
});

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
    ...timesValue(s),
  });
}

/**
 * The state with both its times. One without them says only that it last changed at `at`: a rating (reviewed by then)
 * changed just the schedule, and so did a change that left the words `unchanged` from ours; otherwise the words are
 * new and the schedule is as of the last review. Words that are `blank` are older than any that were written.
 */
function timed<S extends Times & { reviewed_at: number | null; created_at: number }>(
  s: S, at: number, unchanged: boolean, blank: boolean,
): S & { edited_at: number; scheduled_at: number } {
  const schedule = unchanged || (s.reviewed_at !== null && s.reviewed_at >= at);
  return {
    ...s,
    edited_at: s.edited_at ?? (blank ? 0 : schedule ? s.created_at : at),
    scheduled_at: s.scheduled_at ?? (schedule ? at : s.reviewed_at ?? s.created_at),
  };
}

const timedCard = <S extends CardState>(s: S, at: number, unchanged = false) =>
  timed(s, at, unchanged, s.user_note === null);

const hasNoWords = (h: HighlightState) => h.note === null && h.tags_json === "[]";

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
    return writeCard(sql, key, saved, timedCard(saved, at), at, existing?.id, free ? card.id : undefined);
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
    const saved = savedHighlight(highlight);
    writeHighlight(sql, highlight.id, timed(saved, at, false, hasNoWords(saved)), at);
    return highlight.id;
  });
}

const bookmarkKey = (b: Pick<StoredBookmark, "corpus_id" | "work_slug" | "created_at">) =>
  JSON.stringify([b.corpus_id, b.work_slug, b.created_at]);

const buryBookmark = (sql: SyncSql, key: string, at: number) =>
  sql.exec("INSERT INTO bookmark_tombstones (key, at) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET at = excluded.at", [key, at]);

/**
 * Every bookmark, the latest first and one to a passage: where two devices each made one, the one with a label, else
 * the one changed last.
 */
export function listBookmarks(sql: SyncSql): StoredBookmark[] {
  const seen = new Set<string>();
  return sql.rows<StoredBookmark>(
    "SELECT corpus_id, work_slug, cite, label, created_at, quote FROM bookmarks ORDER BY label IS NULL, changed_at DESC",
  ).filter((b) => {
    const passage = `${b.corpus_id}\0${b.work_slug}\0${b.cite}`;
    return !seen.has(passage) && seen.add(passage);
  }).sort((a, b) => b.created_at - a.created_at);
}

/** Bookmarks a passage, or takes back every bookmark on it. Returns whether it is now bookmarked. */
export function toggleBookmark(sql: SyncSql, at: Passage, label: string | null, now: number): boolean {
  return transaction(sql, () => {
    const pushed = readMetaNumber(sql, PUSHED_THROUGH);
    const removed = sql.rows<StoredBookmark & { changed_at: number | null }>(
      "DELETE FROM bookmarks WHERE corpus_id = ? AND work_slug = ? AND cite = ? RETURNING *", [at.corpusId, at.workSlug, at.cite],
    );
    for (const b of removed) buryBookmark(sql, bookmarkKey(b), nextSyncTimestamp(now, b.changed_at, pushed));
    if (removed.length) return false;
    sql.exec(
      "INSERT INTO bookmarks (corpus_id, work_slug, cite, label, created_at, quote, placed, changed_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
      [at.corpusId, at.workSlug, at.cite, label, now, at.quote, nextSyncTimestamp(now, pushed)],
    );
    return true;
  });
}

export function labelBookmark(sql: SyncSql, at: WorkId & { cite: string }, label: string | null, now: number): void {
  const where = "corpus_id = ? AND work_slug = ? AND cite = ?";
  const bind = [at.corpusId, at.workSlug, at.cite];
  const last = sql.rows<{ at: number | null }>(`SELECT MAX(changed_at) AS at FROM bookmarks WHERE ${where}`, bind)[0]!.at;
  sql.exec(
    `UPDATE bookmarks SET label = ?, changed_at = ? WHERE ${where}`,
    [label, nextSyncTimestamp(now, last, readMetaNumber(sql, PUSHED_THROUGH)), ...bind],
  );
}

/** Keeps the reading place, later than any it follows even when this clock runs behind the device that wrote that one. */
export function savePlace(sql: SyncSql, place: Passage, ord: number, now: number): void {
  const last = sql.rows<{ at: number }>(
    "SELECT updated_at AS at FROM progress WHERE corpus_id = ? AND work_slug = ?", [place.corpusId, place.workSlug],
  )[0]?.at;
  sql.exec(
    `INSERT INTO progress (corpus_id, work_slug, last_cite, furthest_ord, updated_at, quote, placed) VALUES (?, ?, ?, ?, ?, ?, 1)
     ON CONFLICT(corpus_id, work_slug) DO UPDATE SET last_cite = excluded.last_cite, quote = excluded.quote, placed = 1,
       furthest_ord = MAX(progress.furthest_ord, excluded.furthest_ord), updated_at = excluded.updated_at`,
    [
      place.corpusId, place.workSlug, place.cite, ord,
      nextSyncTimestamp(now, last, readMetaNumber(sql, PUSHED_THROUGH)), place.quote,
    ],
  );
}

/** Marks a work that has a reading place finished or not. */
export function setFinished(sql: SyncSql, work: WorkId, finished: boolean, now: number): void {
  const bind = [work.corpusId, work.workSlug];
  const last = sql.rows<{ at: number | null }>("SELECT finished_at AS at FROM progress WHERE corpus_id = ? AND work_slug = ?", bind)[0]?.at;
  sql.exec(
    "UPDATE progress SET finished = ?1, finished_at = ?2 WHERE corpus_id = ?3 AND work_slug = ?4 AND finished <> ?1",
    [finished ? 1 : 0, nextSyncTimestamp(now, last, readMetaNumber(sql, PUSHED_THROUGH)), ...bind],
  );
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
  for (const r of sql.rows<CardIdentity & CardState & Naming & { origin: string | null; changed_at: number }>(
    `SELECT lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, kind, ${CARD_STATE_COLUMNS}, saved_lemma, saved_homograph,
       origin, changed_at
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
  // A row one of an older app's tabs wrote has no changed_at.
  for (const { at, ...b } of sql.rows<StoredBookmark & { at: number }>(
    `SELECT corpus_id, work_slug, cite, label, created_at, quote, COALESCE(changed_at, created_at) AS at FROM bookmarks
     WHERE COALESCE(changed_at, created_at) > ?`,
    [after],
  )) {
    items.push({ kind: "bookmark", key: bookmarkKey(b), value: JSON.stringify({ cite: b.cite, quote: b.quote, label: b.label }), at });
  }
  for (const r of sql.rows<{ key: string; at: number }>("SELECT key, at FROM bookmark_tombstones WHERE at > ?", [after])) {
    items.push({ kind: "bookmark", key: r.key, value: null, at: r.at });
  }
  for (const r of sql.rows<{ corpus_id: string; work_slug: string; last_cite: string; quote: string | null; furthest_ord: number; updated_at: number }>(
    "SELECT corpus_id, work_slug, last_cite, quote, furthest_ord, updated_at FROM progress WHERE updated_at > ?",
    [after],
  )) {
    items.push({
      kind: "place",
      key: JSON.stringify([r.corpus_id, r.work_slug]),
      value: JSON.stringify({ cite: r.last_cite, quote: r.quote, furthest: r.furthest_ord }),
      at: r.updated_at,
    });
  }
  // After the places: a mark is kept on the row its work's place makes.
  for (const r of sql.rows<{ corpus_id: string; work_slug: string; finished: number; finished_at: number }>(
    "SELECT corpus_id, work_slug, finished, finished_at FROM progress WHERE finished_at > ?",
    [after],
  )) {
    items.push({ kind: "finished", key: JSON.stringify([r.corpus_id, r.work_slug]), value: String(r.finished), at: r.finished_at });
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

function parseFields(value: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === "object" && parsed !== null ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

/** A time a value carries, never later than the change `at` that sent it, so a fast clock cannot outrank the rest. */
const timeOf = (v: unknown, at: number): number | null =>
  Number.isSafeInteger(v) && (v as number) >= 0 ? Math.min(v as number, at) : null;

function parseCardState(value: string, at: number): CardState | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const { morphUd, note, dueAt, stability, difficulty, reviewedAt, createdAt, quote, editedAt, scheduledAt } =
    parsed as Record<string, unknown>;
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
    edited_at: timeOf(editedAt, at),
    scheduled_at: timeOf(scheduledAt, at),
  };
}

function parseHighlightState(value: string, at: number): HighlightState | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const {
    lang, corpusId, workSlug, startCite, startTok, endCite, endTok,
    note, tags, reviewState, dueAt, stability, difficulty, reviewedAt, createdAt, quote, side, editedAt, scheduledAt,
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
    edited_at: timeOf(editedAt, at),
    scheduled_at: timeOf(scheduledAt, at),
  };
}

/** A pulled item as a change to user.db, or null when it is malformed or of a kind this version does not keep. */
function parseItem(item: SyncItem): Change | null {
  if (item.kind === "highlight") {
    if (!item.key || item.key.length > 128) return null;
    const state = item.value === null ? null : parseHighlightState(item.value, item.at);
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
  if (item.kind === "bookmark" || item.kind === "place" || item.kind === "finished") {
    const [corpusId, workSlug, createdAt] = key;
    if (typeof corpusId !== "string" || !corpusId || typeof workSlug !== "string" || !workSlug) return null;
    const work = { corpusId, workSlug };
    if (item.kind === "finished") {
      return key.length === 2 && (status === 0 || status === 1) ? { kind: "finished", work, finished: status === 1, at: item.at } : null;
    }
    const fields = item.value === null ? null : parseFields(item.value);
    const { cite, quote, label, furthest } = fields ?? {};
    const passage = typeof cite === "string" && cite && isStringOrNull(quote) ? { cite, quote } : null;
    if (item.kind === "place") {
      return key.length === 2 && passage && Number.isSafeInteger(furthest) && (furthest as number) >= 0
        ? { kind: "place", place: { ...work, ...passage }, furthest: furthest as number, at: item.at } : null;
    }
    if (key.length !== 3 || typeof createdAt !== "number") return null;
    if (item.value === null) return { kind: "bookmark", key: item.key, work, createdAt, state: null, at: item.at };
    return passage && isStringOrNull(label)
      ? { kind: "bookmark", key: item.key, work, createdAt, state: { ...passage, label }, at: item.at } : null;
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
    const state = item.value === null ? null : parseCardState(item.value, item.at);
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

/** Which half wins: the one written later, at the same time the one in the record the server would keep. */
const later = (next: number, current: number, nextSupersedes: boolean) => next === current ? nextSupersedes : next > current;

/**
 * The time a merged record is stored with. One holding more than `theirs`, the server's copy, is pushed again, dated just
 * past that copy and no later: a deletion made after both edits still wins.
 */
function mergedAt(sql: SyncSql, more: boolean, mine: number, theirs: number): number {
  if (!more) return Math.max(mine, theirs);
  const at = Math.max(mine, theirs + 1);
  sql.exec("INSERT INTO meta (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v = MIN(CAST(v AS INTEGER), ?2)", [RESEND, at]);
  return at;
}

/** Each half of a card from the side that wrote it last; `newer` says whether `theirs` wins a tie. */
function mergedCard(mine: TimedCard, theirs: TimedCard, newer: boolean): CardState {
  const words = later(theirs.edited_at, mine.edited_at, newer) ? theirs : mine;
  const review = later(theirs.scheduled_at, mine.scheduled_at, newer) ? theirs : mine;
  return {
    morph_ud: words.morph_ud,
    user_note: words.user_note,
    created_at: words.created_at,
    quote: words.quote ?? theirs.quote ?? mine.quote,
    edited_at: words.edited_at,
    due_at: review.due_at,
    stability: review.stability,
    difficulty: review.difficulty,
    reviewed_at: review.reviewed_at,
    scheduled_at: review.scheduled_at,
  };
}

/** Folds one card into another on the same word, which a rebuild made one; the dropped name is deleted everywhere. */
export function mergeCards(sql: SyncSql, keepId: number, dropId: number): void {
  const read = (id: number) => sql.rows<StoredCard & { changed_at: number | null }>("SELECT * FROM cards WHERE id = ?", [id])[0]!;
  const keep = read(keepId);
  const drop = read(dropId);
  const [at, dropAt] = [keep.changed_at ?? 0, drop.changed_at ?? 0];
  const mine = timedCard(keep, at);
  const theirs = timedCard(drop, dropAt);
  const newer = supersedes(sql, { value: cardValue(theirs), at: dropAt }, { value: cardValue(mine), at });
  const saved = savedCard(keep);
  writeCard(sql, cardKey(saved), saved, mergedCard(mine, theirs, newer), Math.max(at, dropAt) + 1, keepId);
  sql.exec("UPDATE cards SET placed = ? WHERE id = ?", [keep.placed, keepId]);
  sql.exec("DELETE FROM cards WHERE id = ?", [dropId]);
  // Just past the dropped card as it stands, so a later change made to it elsewhere still brings it back to be folded.
  sql.exec(
    "INSERT INTO card_tombstones (key, at) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET at = excluded.at",
    [cardKey(savedCard(drop)), dropAt + 1],
  );
}

/** Leaves `placed` NULL, for the worker to find the word in this device's text. A state without a quote keeps ours. */
function writeCard(
  sql: SyncSql, key: string, card: CardIdentity, state: CardState, at: number, existingId?: number, preferredId?: number,
): number {
  sql.exec("DELETE FROM card_tombstones WHERE key = ?", [key]);
  const values = [
    state.morph_ud, state.user_note, state.due_at, state.stability, state.difficulty, state.reviewed_at, state.created_at,
    state.quote, state.edited_at, state.scheduled_at, at,
  ];
  if (existingId !== undefined) {
    sql.exec(
      `UPDATE cards SET morph_ud = ?, user_note = ?, due_at = ?, stability = ?, difficulty = ?, reviewed_at = ?, created_at = ?,
       quote = COALESCE(?, quote), edited_at = ?, scheduled_at = ?, changed_at = ?, placed = NULL WHERE id = ?`,
      [...values, existingId],
    );
    return existingId;
  }
  return sql.rows<{ id: number }>(
    `INSERT INTO cards (id, lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, kind, ${CARD_STATE_COLUMNS}, changed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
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
  const at = local?.changed_at ?? 0;
  if (!local || !change.state) {
    // A deletion and a card are not halves of one thing: the later of the two stands.
    const tombstone = local ? undefined : sql.rows<{ at: number }>("SELECT at FROM card_tombstones WHERE key = ?", [change.key])[0];
    const current = local ? { value: cardValue(local), at } : tombstone && { value: null, at: tombstone.at };
    const next = { value: change.state && cardValue(change.state), at: change.at };
    if (current && !supersedes(sql, next, current)) return false;
    if (change.state) {
      writeCard(sql, change.key, change.card, timedCard(change.state, change.at), change.at);
      return true;
    }
    sql.exec(`DELETE FROM cards WHERE ${CARD_WHERE}`, identity);
    sql.exec(
      "INSERT INTO card_tombstones (key, at) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET at = excluded.at",
      [change.key, change.at],
    );
    return local !== undefined;
  }

  const theirs = timedCard(change.state, change.at, change.state.user_note === local.user_note);
  const mine = timedCard(local, at);
  const newer = supersedes(sql, { value: cardValue(theirs), at: change.at }, { value: cardValue(mine), at });
  const merged = mergedCard(mine, theirs, newer);
  const shared = (c: CardState) => cardValue({ ...c, quote: null, edited_at: null, scheduled_at: null });
  const next = mergedAt(sql, shared(merged) !== shared(theirs), at, change.at);
  if (next === at && cardValue(merged) === cardValue(mine)) return false;
  writeCard(sql, change.key, change.card, merged, next, local.id);
  return true;
}

/** As writeCard: back at the anchor it was saved with, until the worker finds its words in this device's text. */
function writeHighlight(sql: SyncSql, id: string, state: HighlightState, at: number): void {
  sql.exec("DELETE FROM highlight_tombstones WHERE id = ?", [id]);
  sql.exec(
    `INSERT INTO highlights (id, ${HIGHLIGHT_STATE_COLUMNS}, changed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       lang = excluded.lang, corpus_id = excluded.corpus_id, work_slug = excluded.work_slug,
       start_cite = excluded.start_cite, start_tok = excluded.start_tok,
       end_cite = excluded.end_cite, end_tok = excluded.end_tok,
       note = excluded.note, tags_json = excluded.tags_json, review_state = excluded.review_state,
       due_at = excluded.due_at, stability = excluded.stability, difficulty = excluded.difficulty,
       reviewed_at = excluded.reviewed_at, created_at = excluded.created_at, changed_at = excluded.changed_at,
       quote = excluded.quote, side = excluded.side, edited_at = excluded.edited_at, scheduled_at = excluded.scheduled_at,
       origin = NULL, placed = NULL`,
    [id, ...highlightBind(state), at],
  );
}

function applyHighlight(sql: SyncSql, change: Extract<Change, { kind: "highlight" }>): boolean {
  const local = sql.rows<HighlightState & { origin: string | null; changed_at: number | null }>(
    `SELECT ${HIGHLIGHT_STATE_COLUMNS}, origin, changed_at FROM highlights WHERE id = ?`,
    [change.id],
  )[0];
  const saved = local && savedHighlight(local);
  const at = local?.changed_at ?? 0;
  if (!saved || !change.state) {
    // As for cards: between a deletion and a phrase, the later stands.
    const tombstone = local ? undefined : sql.rows<{ at: number }>("SELECT at FROM highlight_tombstones WHERE id = ?", [change.id])[0];
    const current = saved ? { value: highlightValue(saved), at } : tombstone && { value: null, at: tombstone.at };
    const next = { value: change.state && highlightValue(change.state), at: change.at };
    if (current && !supersedes(sql, next, current)) return false;
    if (change.state) {
      writeHighlight(sql, change.id, timed(change.state, change.at, false, hasNoWords(change.state)), change.at);
      return true;
    }
    sql.exec("DELETE FROM highlights WHERE id = ?", [change.id]);
    sql.exec(
      "INSERT INTO highlight_tombstones (id, at) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET at = excluded.at",
      [change.id, change.at],
    );
    return local !== undefined;
  }

  const state = change.state;
  const samePassage = saved.start_cite === state.start_cite && saved.start_tok === state.start_tok
    && saved.end_cite === state.end_cite && saved.end_tok === state.end_tok;
  const theirs = timed(
    state, change.at, samePassage && state.note === saved.note && state.tags_json === saved.tags_json,
    samePassage && hasNoWords(state),
  );
  const mine = timed(saved, at, false, hasNoWords(saved));
  const newer = supersedes(sql, { value: highlightValue(theirs), at: change.at }, { value: highlightValue(mine), at });
  const words = later(theirs.edited_at, mine.edited_at, newer) ? theirs : mine;
  const review = later(theirs.scheduled_at, mine.scheduled_at, newer) ? theirs : mine;
  const other = words === theirs ? mine : theirs;
  // An older app drops the side and may drop the quote; both still hold for the same passage.
  const side = words.side ?? (samePassage ? other.side : null);
  const merged: HighlightState = {
    ...words,
    side,
    quote: words.quote ?? (samePassage ? other.quote : null),
    review_state: side === null ? review.review_state : "paused",
    due_at: review.due_at,
    stability: review.stability,
    difficulty: review.difficulty,
    reviewed_at: review.reviewed_at,
    scheduled_at: review.scheduled_at,
  };
  const shared = (h: HighlightState) => highlightValue({ ...h, quote: null, side: null, edited_at: null, scheduled_at: null });
  const next = mergedAt(sql, shared(merged) !== shared(theirs), at, change.at);
  if (next === at && highlightValue(merged) === highlightValue(mine)) return false;
  writeHighlight(sql, change.id, merged, next);
  return true;
}

/** Leaves `placed` NULL, for the worker to find the passage in this device's text. */
function applyBookmark(sql: SyncSql, change: Extract<Change, { kind: "bookmark" }>): boolean {
  const { work, createdAt, state, at } = change;
  const id = [work.corpusId, work.workSlug, createdAt];
  const local = sql.rows<{ at: number }>(
    "SELECT COALESCE(changed_at, created_at) AS at FROM bookmarks WHERE corpus_id = ? AND work_slug = ? AND created_at = ?", id,
  )[0];
  const current = local ?? sql.rows<{ at: number }>("SELECT at FROM bookmark_tombstones WHERE key = ?", [change.key])[0];
  // Two copies of one time are the same change, cited as two texts number it; over a deletion of that time a copy wins.
  if (current && (at < current.at || (at === current.at && (local || !state)))) return false;
  if (!state) {
    sql.exec("DELETE FROM bookmarks WHERE corpus_id = ? AND work_slug = ? AND created_at = ?", id);
    buryBookmark(sql, change.key, at);
    return local !== undefined;
  }
  sql.exec("DELETE FROM bookmark_tombstones WHERE key = ?", [change.key]);
  sql.exec(
    `INSERT INTO bookmarks (corpus_id, work_slug, created_at, cite, quote, label, changed_at) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(corpus_id, work_slug, created_at) DO UPDATE SET cite = excluded.cite, quote = excluded.quote, label = excluded.label,
       changed_at = excluded.changed_at, placed = NULL`,
    [...id, state.cite, state.quote, state.label, at],
  );
  return true;
}

/**
 * The later reading is the place, wherever it left off; how far the work was ever read is kept from both. That is a row
 * number, so between two cuts of a text it is close, not exact.
 */
function applyPlace(sql: SyncSql, { place, furthest, at }: Extract<Change, { kind: "place" }>): boolean {
  const later = "excluded.updated_at > progress.updated_at";
  return sql.rows(
    `INSERT INTO progress (corpus_id, work_slug, last_cite, quote, furthest_ord, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(corpus_id, work_slug) DO UPDATE SET
       last_cite = CASE WHEN ${later} THEN excluded.last_cite ELSE progress.last_cite END,
       quote = CASE WHEN ${later} THEN excluded.quote ELSE progress.quote END,
       placed = CASE WHEN ${later} THEN NULL ELSE progress.placed END,
       furthest_ord = MAX(progress.furthest_ord, excluded.furthest_ord),
       updated_at = MAX(progress.updated_at, excluded.updated_at)
     WHERE ${later} OR excluded.furthest_ord > progress.furthest_ord
     RETURNING 1 AS changed`,
    [place.corpusId, place.workSlug, place.cite, place.quote, furthest, at],
  ).length > 0;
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
    case "bookmark":
      return applyBookmark(sql, change);
    case "place":
      return applyPlace(sql, change);
    case "finished":
      return sql.rows(
        `UPDATE progress SET finished = ?1, finished_at = ?2
         WHERE corpus_id = ?3 AND work_slug = ?4 AND (finished_at IS NULL OR finished_at < ?2) RETURNING 1 AS changed`,
        [change.finished ? 1 : 0, change.at, change.work.corpusId, change.work.workSlug],
      ).length > 0;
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

/**
 * The next sync pushes every item again at the time it changed, so quotes just filled in and words just respelled reach
 * the server. Marked as owed, so that the last page of a sync under way does not count them pushed.
 */
export function repushAll(sql: SyncSql): void {
  writeMetaNumber(sql, PUSHED_THROUGH, 0);
  writeMetaNumber(sql, RESEND, 1);
}

/** The words pulled items name, as `lang\0lemma\0homograph`, for moving those this device's texts spell otherwise. */
export function itemWords(items: readonly SyncItem[]): Set<string> {
  const words = new Set<string>();
  for (const item of items) {
    const change = parseItem(item);
    const word = change?.kind === "vocab" ? change : change?.kind === "card" ? change.card : null;
    if (word) words.add(`${word.lang}\0${word.lemma}\0${word.homograph}`);
  }
  return words;
}

/** Starts over: the next sync pushes every change and pulls every item, as for an account new to this user.db. */
export function resetSyncMeta(sql: SyncSql): void {
  sql.exec("DELETE FROM meta WHERE k IN (?, ?, ?)", [CURSOR, PUSHED_THROUGH, RESEND]);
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
    const finished: Change[] = [];
    const apply = (change: Change) => {
      if (applyChange(sql, change)) changed++;
    };
    for (const item of items) {
      const change = parseItem(item);
      // The server answers in no set order, and a mark needs the row its work's place makes.
      if (change?.kind === "finished") finished.push(change);
      else if (change) apply(change);
    }
    finished.forEach(apply);
    writeMetaNumber(sql, CURSOR, meta.cursor);
    if (meta.pushedThrough !== undefined) {
      // Merged records dated within what was pushed go with the next push.
      const resend = readMetaNumber(sql, RESEND);
      writeMetaNumber(sql, PUSHED_THROUGH, resend ? Math.min(meta.pushedThrough, resend - 1) : meta.pushedThrough);
      sql.exec("DELETE FROM meta WHERE k = ?", [RESEND]);
    }
    return changed;
  });
}
