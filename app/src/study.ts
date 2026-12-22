// Pure learning, search, and i+1 passage scoring logic shared by the SQLite worker, UI, and unit tests.
// Zero DOM or Web Worker dependencies.
import type { LanguagePack, Tables } from "../../src/lang/types";
export { isRtlLang } from "../../src/lib/entry-html";
import { formatMorph, parseMorph } from "../../src/lib/morph";
import { decodeIdList, SIDE_SEP, UNIT_SEP } from "../../src/lib/pack-codec";
import type { Paradigm } from "../../src/lib/paradigm";
import { foldTranslation, queryTerm, renderHighlightedSnippet, searchFold } from "../../src/lib/search-highlight";

/**
 * Learner state of a word stored in `user.db` `vocab.status` (and of a grammar feature in `grammar.status`).
 * Known keeps the value 3 that stored databases already use; the former Familiar (2) migrates to Known.
 */
export const VOCAB_NEW = 0;
export const VOCAB_LEARNING = 1;
export const VOCAB_KNOWN = 3;

export type VocabStatus = typeof VOCAB_NEW | typeof VOCAB_LEARNING | typeof VOCAB_KNOWN;

export const VOCAB_LABELS: Readonly<Record<VocabStatus, string>> = {
  0: "New",
  1: "Learning",
  3: "Known",
};

export interface BulkVocabChange {
  lemmaId: number;
  prevStatus: VocabStatus;
  status: VocabStatus;
}

/**
 * Computes exact vocabulary status transitions for bulk mark/undo operations.
 * When `onlyNew` is true, only untouched (`VOCAB_NEW`) lemmas change so `Learning` words are preserved.
 */
export function planBulkVocabChanges(
  targets: readonly { lemmaId: number; status: VocabStatus }[],
  currentStatusOf: (lemmaId: number) => VocabStatus,
  onlyNew = false,
): BulkVocabChange[] {
  const seen = new Set<number>();
  const changes: BulkVocabChange[] = [];
  for (const t of targets) {
    if (seen.has(t.lemmaId)) continue;
    seen.add(t.lemmaId);
    const prevStatus = currentStatusOf(t.lemmaId);
    if (onlyNew && prevStatus !== VOCAB_NEW) continue;
    if (prevStatus === t.status) continue;
    changes.push({ lemmaId: t.lemmaId, prevStatus, status: t.status });
  }
  return changes;
}

/** 1 = Again, 2 = Hard, 3 = Good, 4 = Easy. */
export type ReviewRating = 1 | 2 | 3 | 4;

export interface ReviewState {
  stability: number | null;
  difficulty: number | null;
  dueAt: number | null;
  updatedAt: number | null;
  status: VocabStatus;
}

export interface ReviewUpdate {
  stability: number;
  difficulty: number;
  dueAt: number;
  intervalDays: number;
  status: VocabStatus;
}

const DAY_MS = 86_400_000;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * Lightweight FSRS-inspired interval scheduler mapping directly onto `user.db` `vocab` columns
 * (`stability`, `difficulty`, `due_at`, `status`). Deterministic and pure for unit testing.
 */
export function scheduleReview(prev: ReviewState, rating: ReviewRating, nowMs = Date.now()): ReviewUpdate {
  const prevS = prev.stability;
  const prevD = prev.difficulty;

  let stability: number;
  let difficulty: number;

  if (prevS === null || prevS <= 0 || prevD === null) {
    // First review of this lemma.
    const initS: Record<ReviewRating, number> = { 1: 0.25, 2: 1, 3: 3, 4: 7 };
    const initD: Record<ReviewRating, number> = { 1: 7.5, 2: 6.2, 3: 5.0, 4: 3.5 };
    stability = initS[rating];
    difficulty = initD[rating];
  } else {
    const elapsedDays = prev.updatedAt ? Math.max(0, (nowMs - prev.updatedAt) / DAY_MS) : prevS;
    // FSRS power forgetting curve: R(t, S) = (1 + t / (9 * S))^-1
    const retrievability = 1 / (1 + elapsedDays / (9 * Math.max(0.1, prevS)));
    if (rating === 1) {
      difficulty = clamp(prevD + 1.1, 1, 10);
      stability = clamp(prevS * 0.35, 0.25, 3);
    } else {
      // Scale stability growth by elapsed fraction of the current interval so early cramming
      // ("Practice saved") cannot multiply stability or promote cards to Known in seconds.
      const elapsedFactor = Math.min(1, elapsedDays / Math.max(0.25, prevS));
      difficulty = clamp(prevD + (3 - rating) * 0.55 * elapsedFactor, 1, 10);
      const difficultyFactor = 11 - difficulty;
      const recallBoost = Math.exp(0.9 * (1 - retrievability)) - 1;
      const ratingScale = rating === 2 ? 0.72 : rating === 3 ? 1.0 : 1.35;
      const fullGrowth = 1 + Math.max(0.2, 0.22 * difficultyFactor * (0.6 + recallBoost)) * ratingScale;
      const growth = 1 + (fullGrowth - 1) * elapsedFactor;
      const fullMinNext = rating === 2 ? Math.max(prevS * 1.1, 0.5) : prevS + 0.5;
      const minNext = prevS + Math.max(0, fullMinNext - prevS) * elapsedFactor;
      stability = clamp(Math.max(minNext, prevS * growth), 0.25, 3650);
    }
  }

  const intervalDays = Math.round(stability * 100) / 100;
  const dueAt = Math.round(nowMs + intervalDays * DAY_MS);
  const status: VocabStatus = rating !== 1 && stability >= 21 ? VOCAB_KNOWN : VOCAB_LEARNING;

  return {
    stability: Math.round(stability * 1000) / 1000,
    difficulty: Math.round(difficulty * 1000) / 1000,
    dueAt,
    intervalDays,
    status,
  };
}

/**
 * Merges a card's reviewed mastery state into the lemma's vocabulary status without ever demoting a
 * `Known` lemma (so drilling an archaic or irregular form of a known word never drags the lemma back
 * into `Learning`).
 */
export function mergeVocabStatusAfterReview(current: VocabStatus, reviewed: VocabStatus): VocabStatus {
  return (reviewed > current ? reviewed : current) as VocabStatus;
}

/** New items (word cards, form cards, phrases) a day lets into review, across all languages; the rest wait for the next day with room. */
export const NEW_CARDS_PER_DAY = 20;

/** A new item that entered review: when it first became due, and whether it has been reviewed since. */
export interface NewItemIntro {
  introducedAt: number;
  reviewed: boolean;
}

/** Midnight starting the local calendar day that contains `at`. */
export function startOfLocalDay(at: number): number {
  const day = new Date(at);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

/**
 * When an item entering review is first due: now, while fewer than `cap` new items have been introduced today, else the
 * start of the first later day with room. An item takes room on the day it first became due, whether or not it has been
 * reviewed since, so reviewing never frees a slot; one still unreviewed after its day passed takes room today. A
 * reviewed item from an earlier day takes none.
 */
export function newCardDueAt(now: number, introduced: readonly NewItemIntro[], cap = NEW_CARDS_PER_DAY): number {
  const today = new Date(startOfLocalDay(now));
  const perDay = new Map<number, number>();
  for (const { introducedAt, reviewed } of introduced) {
    // Rounded, so a day an hour short or long (daylight saving) still counts as one day.
    let d = Math.round((startOfLocalDay(introducedAt) - today.getTime()) / DAY_MS);
    if (d < 0) {
      if (reviewed) continue;
      d = 0;
    }
    perDay.set(d, (perDay.get(d) ?? 0) + 1);
  }
  let d = 0;
  while ((perDay.get(d) ?? 0) >= cap) d++;
  return d === 0 ? now : new Date(today.getFullYear(), today.getMonth(), today.getDate() + d).getTime();
}

/** Whole local calendar days from the day of `now` to the day of `at` (1 is tomorrow). */
export function daysUntil(at: number, now: number): number {
  // Rounded, so a day an hour short or long (daylight saving) still counts as one day.
  return Math.round((startOfLocalDay(at) - startOfLocalDay(now)) / DAY_MS);
}

/** How far off a due time is, for the empty and end-of-session screens: "in 40 min", "in 3 h", "tomorrow", "in 5 days". */
export function formatTimeUntil(at: number, now: number): string {
  const mins = Math.round((at - now) / 60_000);
  if (mins < 1) return "in under a minute";
  if (mins < 60) return `in ${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `in ${hours} h`;
  const days = daysUntil(at, now);
  return days <= 1 ? "tomorrow" : `in ${days} days`;
}

/** Human-readable interval preview for review rating buttons (e.g. "6h", "3d", "1.4mo"). */
export function formatInterval(days: number): string {
  if (days < 1) return `${Math.max(1, Math.round(days * 24))}h`;
  if (days < 30) return `${Math.round(days)}d`;
  if (days < 365) return `${(days / 30).toFixed(1).replace(/\.0$/, "")}mo`;
  return `${(days / 365).toFixed(1).replace(/\.0$/, "")}y`;
}

/**
 * Returns a fresh monotonic sync timestamp (ms) strictly greater than every supplied prior write timestamp or
 * sync watermark (`pushedThrough`), so undo writes always advance past debounced syncs and LWW tombstones.
 */
export function nextSyncTimestamp(nowMs: number, ...prevTimestamps: (number | null | undefined)[]): number {
  let next = nowMs;
  for (const ts of prevTimestamps) {
    if (typeof ts === "number" && Number.isFinite(ts) && ts + 1 > next) next = ts + 1;
  }
  return next;
}

/** Compact elapsed-time label for a completed review session (e.g. "< 1 min", "4 min", "1h 12m"). */
export function formatSessionDuration(ms: number): string {
  if (ms < 60_000) return "< 1 min";
  const mins = Math.round(ms / 60_000);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem ? `${hours}h ${rem}m` : `${hours}h`;
}

export interface TokenAnalysisCandidate {
  lemma: string;
  homograph: string;
  morph: string;
  src: string;
  seg: string | null;
}

/**
 * Resolves the analysis segment matching a saved card on a token, and reports whether the token combines
 * multiple distinct edition segments (e.g. Arabic proclitic `والحضر`, Hebrew `הָאָרֶץ`, Sanskrit sandhi).
 */
export function resolveCardSegment(
  analyses: readonly TokenAnalysisCandidate[],
  target: { lemma: string; homograph: string; morphUd: string | null },
): { seg?: string; isCompound: boolean } {
  if (!analyses.length) return { isCompound: false };
  const hasCandidates = analyses.some((a) => a.src === "a" || a.src === "w");
  const distinctSegs = new Set<string>();
  for (const a of analyses) {
    if (a.seg) distinctSegs.add(a.seg);
  }
  const isCompound = !hasCandidates && distinctSegs.size > 1;
  const matched =
    analyses.find(
      (a) => a.lemma === target.lemma && a.homograph === target.homograph && (target.morphUd === null || a.morph === target.morphUd),
    )
    ?? analyses.find((a) => a.lemma === target.lemma && a.homograph === target.homograph)
    ?? analyses.find((a) => a.lemma === target.lemma);
  return matched?.seg ? { seg: matched.seg, isCompound } : { isCompound };
}

export type ReviewItemKind = "word" | "form" | "highlight";

/** What review has ahead of the items still in review, once nothing more is due now. */
export interface UpcomingReviews {
  /** When the first item reviewed before falls due next; null when none is scheduled ahead. */
  nextDueAt: number | null;
  /** New items the daily cap holds back for a later day: never reviewed, first due later. */
  heldNew: number;
  /** When the first held new item starts; null when none is held. */
  heldNewAt: number | null;
}

export const noUpcomingReviews = (): UpcomingReviews => ({ nextDueAt: null, heldNew: 0, heldNewAt: null });

/** Folds one item still in review into `upcoming`. An item due now or earlier is in neither count. */
export function trackUpcoming(upcoming: UpcomingReviews, dueAt: number | null, reviewed: boolean, now: number): void {
  if (dueAt === null || dueAt <= now) return;
  if (reviewed) {
    if (upcoming.nextDueAt === null || dueAt < upcoming.nextDueAt) upcoming.nextDueAt = dueAt;
    return;
  }
  upcoming.heldNew++;
  if (upcoming.heldNewAt === null || dueAt < upcoming.heldNewAt) upcoming.heldNewAt = dueAt;
}

export interface ReviewScopeRow {
  lang: string;
  corpusId: string;
  kind: ReviewItemKind;
  dueAt: number | null;
  inReview: boolean;
  /** Never reviewed, so a due time in the future is the daily cap holding the item back. */
  unreviewed?: boolean;
  tags?: readonly string[];
}

export interface ReviewScopeSummary extends UpcomingReviews {
  facets: { lang: string; corpusId: string; due: number; total: number }[];
  availableKinds: ReviewItemKind[];
  availableTags: { tag: string; due: number; total: number }[];
  totalSaved: number;
  dueCount: number;
}

/** Aggregates per-reader facets, available card kinds, highlight tags, and filtered totals for installed review items. */
export function summarizeReviewScope(
  rows: readonly ReviewScopeRow[],
  nowMs: number,
  filter: { corpusId?: string; kind?: ReviewItemKind; tag?: string } = {},
): ReviewScopeSummary {
  const facetMap = new Map<string, { lang: string; corpusId: string; due: number; total: number }>();
  const tagMap = new Map<string, { tag: string; due: number; total: number }>();
  let hasWord = false;
  let hasForm = false;
  let hasHighlight = false;
  let totalSaved = 0;
  let dueCount = 0;
  const upcoming = noUpcomingReviews();

  for (const r of rows) {
    const due = r.inReview && (r.dueAt === null || r.dueAt <= nowMs);
    const key = `${r.lang}\0${r.corpusId}`;
    let facet = facetMap.get(key);
    if (!facet) {
      facet = { lang: r.lang, corpusId: r.corpusId, due: 0, total: 0 };
      facetMap.set(key, facet);
    }
    facet.total++;
    if (due) facet.due++;

    if (filter.corpusId && r.corpusId !== filter.corpusId) continue;
    if (r.kind === "form") hasForm = true;
    else if (r.kind === "highlight") {
      hasHighlight = true;
      if (r.tags?.length) {
        for (const t of r.tags) {
          let tf = tagMap.get(t);
          if (!tf) tagMap.set(t, tf = { tag: t, due: 0, total: 0 });
          tf.total++;
          if (due) tf.due++;
        }
      }
    } else hasWord = true;

    if (filter.kind && r.kind !== filter.kind) continue;
    if (filter.tag && !r.tags?.includes(filter.tag)) continue;
    totalSaved++;
    if (due) dueCount++;
    else if (r.inReview) trackUpcoming(upcoming, r.dueAt, !r.unreviewed, nowMs);
  }

  const facets = [...facetMap.values()].sort(
    (a, b) => b.due - a.due || b.total - a.total || a.corpusId.localeCompare(b.corpusId),
  );
  const availableKinds: ReviewItemKind[] = [];
  if (hasWord) availableKinds.push("word");
  if (hasForm) availableKinds.push("form");
  if (hasHighlight) availableKinds.push("highlight");
  const availableTags = [...tagMap.values()].sort(
    (a, b) => b.due - a.due || b.total - a.total || a.tag.localeCompare(b.tag, "en"),
  );
  return { facets, availableKinds, availableTags, totalSaved, dueCount, ...upcoming };
}

// ---------------------------------------------------------------------------------------------------------------
// FTS5 query parsing & snippet highlighting

const CJK_RUN = /\p{Script=Han}/gu;
const EDGE_PUNCT = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

/** A word or quoted phrase of a query, its `*` taken off: `prefix` when that asked for words beginning with it. */
export interface TypedTerm {
  raw: string;
  prefix: boolean;
}

export interface ParsedSearchQuery {
  typed: TypedTerm[];
  /** Folded source-side terms for highlighting `srcText` (folded via `searchKey`). */
  terms: string[];
  /** Plain translation-side terms for highlighting `trText` (without source-specific folds like Latin v→u). */
  trTerms: string[];
  /** Safe FTS5 MATCH expression (column-filtered when `column` is set), or "" if query has no searchable tokens. */
  ftsQuery: string;
}

/**
 * Converts a user's search string into a safe SQLite FTS5 MATCH expression matching `rows_fts.src`
 * (pack-folded + Han-spaced) and `rows_fts.tr` (unfolded English/translation text).
 * Never throws FTS5 syntax errors on punctuation or keywords.
 *
 * Words match whole; a `*` after a word or phrase lets its last word be only begun. The index ignores accents, so the
 * accents typed are checked against what it finds (src/lib/search-highlight.ts).
 */
export function buildFtsQuery(
  rawQuery: string,
  searchKey: (text: string) => string,
  searchContext?: (key: string) => string,
  column?: "src" | "tr",
): ParsedSearchQuery {
  const applyKey = searchFold({ searchKey, searchContext });
  const makeToken = (text: string, prefix: boolean): string => `"${text.replaceAll('"', '""')}"${prefix ? "*" : ""}`;

  const typed: TypedTerm[] = [];
  const terms: string[] = [];
  const trTerms: string[] = [];
  const clauses: string[] = [];

  for (const m of rawQuery.matchAll(/"([^"]+)"(\**)|“([^”]+)”(\**)|(\S+)/g)) {
    const written = (m[1] ?? m[3] ?? m[5]!).trim();
    const raw = written.replace(/\*+$/, "");
    const prefix = raw !== written || Boolean(m[2] || m[4]);

    const srcFolded = applyKey(raw).replace(EDGE_PUNCT, "");
    const trFolded = foldTranslation(raw).replace(EDGE_PUNCT, "");
    if (srcFolded) terms.push(srcFolded);
    if (trFolded) trTerms.push(trFolded);
    if (srcFolded || trFolded) typed.push({ raw, prefix });

    const srcFts = srcFolded.replace(CJK_RUN, " $& ").replace(/\s+/gu, " ").trim();
    const trFts = trFolded.replace(CJK_RUN, " $& ").replace(/\s+/gu, " ").trim();

    if (column === "src") {
      if (srcFts) clauses.push(`src:${makeToken(srcFts, prefix)}`);
    } else if (column === "tr") {
      if (trFts) clauses.push(`tr:${makeToken(trFts, prefix)}`);
    } else if (srcFts && trFts) {
      const srcTok = makeToken(srcFts, prefix);
      const trTok = makeToken(trFts, prefix);
      clauses.push(srcTok === trTok ? srcTok : `(src:${srcTok} OR tr:${trTok})`);
    } else if (srcFts) {
      clauses.push(`src:${makeToken(srcFts, prefix)}`);
    } else if (trFts) {
      clauses.push(`tr:${makeToken(trFts, prefix)}`);
    }
  }

  // FTS5 does not allow implicit AND next to a parenthesized column alternative.
  return { typed, terms, trTerms, ftsQuery: clauses.join(" AND ") };
}

/** Diacritic- and Latin-ligature-insensitive lowercase folding for gloss/translation matching (`Kṛṣṇa` → `krsna`, `Æneas` → `aeneas`). */
export function foldGloss(text: string): string {
  if (/^[\x00-\x7f]*$/.test(text)) return text.toLowerCase();
  return foldTranslation(text).replace(/æ/g, "ae").replace(/œ/g, "oe");
}

/** Matches a user filter query against text fields without letting an empty folded/search key match every entry. */
export function matchesTextQuery(
  query: string,
  searchKey: (text: string) => string,
  texts: readonly (string | null | undefined)[],
): boolean {
  const trimmed = query.trim();
  if (!trimmed) return true;
  const q = trimmed.toLowerCase();
  const qFold = foldGloss(trimmed);
  const key = searchKey(trimmed);
  return texts.some((t) => Boolean(t) && (
    t!.toLowerCase().includes(q)
    || (Boolean(qFold) && foldGloss(t!).includes(qFold))
    || (Boolean(key) && searchKey(t!).includes(key))
  ));
}

/**
 * An HTML snippet with `<mark>` around what a query's words find (folded as `pack` does, else as a translation is) and
 * around the `surfaces` the database found, trimmed to ~240 chars around the first; a leading excerpt without one.
 */
export function highlightSnippet(
  text: string,
  typed: readonly TypedTerm[],
  pack?: Pick<LanguagePack, "searchKey" | "searchContext">,
  maxChars = 240,
  wholeWords = false,
  surfaces?: ReadonlySet<string>,
): string {
  const clean = text.replaceAll(SIDE_SEP, " ").replaceAll(UNIT_SEP, " ").replace(/\n+/g, " ").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const fold = pack ? searchFold(pack) : foldTranslation;
  return renderHighlightedSnippet(clean, typed.map((t) => queryTerm(t.raw, t.prefix, fold)), { fold, surfaces, maxChars, wholeWords });
}

// ---------------------------------------------------------------------------------------------------------------
// Deterministic PRNG for reproducible drill generation & shuffling

/** Small fast deterministic PRNG (Mulberry32) returning values in [0, 1). */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function shuffleInPlace<T>(items: T[], rng: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

// ---------------------------------------------------------------------------------------------------------------
// Per-work vocabulary coverage (token-weighted from `lemma_postings` + passage readiness from `rows.lemmas_blob`)

export interface WorkPostingInput {
  workId: number;
  lemmaId: number;
  count: number;
}

export interface WorkRowLemmasInput {
  workId: number;
  lemmasBlob: Uint8Array;
}

/** A work is readable now when this share of its running words are words the learner knows. */
export const READABLE_NOW_COVERAGE = 0.9;

export interface WorkCoverageMetrics {
  workId: number;
  uniqueLemmas: number;
  knownUnique: number;
  learningUnique: number;
  totalTokens: number;
  knownTokens: number;
  tokenCoverage: number;
  lemmaCoverage: number;
  eligibleRows: number;
  fluentRows: number;
  iPlusOneRows: number;
}

/**
 * Aggregates per-work unique-lemma breakdown, running-token coverage (`status === VOCAB_KNOWN`),
 * and i+1 passage readiness from corpus postings and `rows.lemmas_blob`.
 */
export function computeWorkCoverage(
  workIds: readonly number[],
  postings: readonly WorkPostingInput[],
  rows: readonly WorkRowLemmasInput[],
  lemmaStatusById: ReadonlyMap<number, VocabStatus>,
  options: { minLemmas?: number; maxUnknownTarget?: number } = {},
): WorkCoverageMetrics[] {
  const minLemmas = options.minLemmas ?? 4;
  const maxUnknownTarget = options.maxUnknownTarget ?? 3;
  const byWork = new Map<number, WorkCoverageMetrics>();
  for (const workId of workIds) {
    byWork.set(workId, {
      workId,
      uniqueLemmas: 0,
      knownUnique: 0,
      learningUnique: 0,
      totalTokens: 0,
      knownTokens: 0,
      tokenCoverage: 0,
      lemmaCoverage: 0,
      eligibleRows: 0,
      fluentRows: 0,
      iPlusOneRows: 0,
    });
  }

  for (const p of postings) {
    const m = byWork.get(p.workId);
    if (!m || p.count <= 0) continue;
    const status = lemmaStatusById.get(p.lemmaId) ?? VOCAB_NEW;
    m.uniqueLemmas++;
    m.totalTokens += p.count;
    if (status === VOCAB_KNOWN) {
      m.knownUnique++;
      m.knownTokens += p.count;
    } else if (status === VOCAB_LEARNING) {
      m.learningUnique++;
    }
  }

  for (const row of rows) {
    const m = byWork.get(row.workId);
    if (!m) continue;
    const ids = decodeIdList(row.lemmasBlob);
    if (ids.length < minLemmas) continue;
    m.eligibleRows++;
    let unknown = 0;
    for (const id of ids) {
      if (lemmaStatusById.get(id) !== VOCAB_KNOWN) unknown++;
    }
    if (unknown === 0) m.fluentRows++;
    else if (unknown <= maxUnknownTarget) m.iPlusOneRows++;
  }

  const result: WorkCoverageMetrics[] = [];
  for (const workId of workIds) {
    const m = byWork.get(workId)!;
    m.tokenCoverage = m.totalTokens > 0 ? m.knownTokens / m.totalTokens : 0;
    m.lemmaCoverage = m.uniqueLemmas > 0 ? m.knownUnique / m.uniqueLemmas : 0;
    result.push(m);
  }
  return result;
}

interface PassageCandidate extends WorkRowLemmasInput {
  rowId: number;
  ord: number;
  cite: string;
}

interface ScoredPassage {
  rowId: number;
  workId: number;
  ord: number;
  cite: string;
  totalLemmas: number;
  knownLemmas: number;
  unknownIds: number[];
  coverage: number;
  score: number;
}

/** Prefer growth passages (one to three unfamiliar words), then fluent passages, then the easiest harder ones.
 *  With no known words yet, lower lemma ids indicate more frequent vocabulary in the edition. */
export function rankPassagesIPlusOne(
  rows: readonly PassageCandidate[],
  knownLemmaIds: ReadonlySet<number>,
  options: { minLemmas?: number; maxUnknownTarget?: number; limit?: number } = {},
): ScoredPassage[] {
  const { minLemmas = 4, maxUnknownTarget = 3, limit = 30 } = options;
  const scored: { row: PassageCandidate; score: number }[] = [];
  for (const row of rows) {
    const ids = decodeIdList(row.lemmasBlob);
    const n = ids.length;
    if (n < minLemmas) continue;
    let score: number;
    if (!knownLemmaIds.size) {
      score = ids.reduce((sum, id) => sum + id, 0) / n + Math.max(0, n - 20) * 15;
    } else {
      let unknown = 0;
      for (const id of ids) if (!knownLemmaIds.has(id)) unknown++;
      if (unknown === 0) score = 200 - Math.min(n, 30) * 0.2;
      else if (unknown <= maxUnknownTarget) score = (unknown / n) * 100 + unknown * 2 - Math.min(n, 25) * 0.15;
      else score = 300 + (unknown / n) * 200 + (unknown - maxUnknownTarget) * 5;
    }
    scored.push({ row, score });
  }
  scored.sort((a, b) => a.score - b.score || a.row.rowId - b.row.rowId);

  // Repeated formulas ("And the LORD spoke unto Moses, saying") should only appear once. Retain lemma sets
  // for the few selected rows, not the whole edition, and skip variants with at least 60% Jaccard overlap.
  const picked: ScoredPassage[] = [];
  const pickedSets: Set<number>[] = [];
  for (const { row, score } of scored) {
    if (picked.length >= limit) break;
    const ids = decodeIdList(row.lemmasBlob);
    if (pickedSets.some((other) => {
      let shared = 0;
      for (const id of ids) if (other.has(id)) shared++;
      return shared / (ids.length + other.size - shared) >= 0.6;
    })) continue;
    pickedSets.push(new Set(ids));
    const unknownIds = ids.filter((id) => !knownLemmaIds.has(id));
    const knownLemmas = ids.length - unknownIds.length;
    picked.push({
      rowId: row.rowId, workId: row.workId, ord: row.ord, cite: row.cite, score,
      totalLemmas: ids.length, knownLemmas, unknownIds, coverage: knownLemmas / ids.length,
    });
  }
  return picked;
}

// ---------------------------------------------------------------------------------------------------------------
// In-context morphology parsing drill helpers (language-agnostic over corpus-validated UD `morphs.ud`)

const INFLECTABLE_UPOS = new Set(["NOUN", "PROPN", "ADJ", "VERB", "AUX", "PRON", "DET", "NUM", "ADV"]);
/**
 * Inflectional features, in reading order: what parsing drills test and what learners can track. A noun's own gender
 * and the unmarked values (finite verb form, positive degree) are lexical or default, never inflections.
 * `Definite` is the state of a noun: Arabic and Hebrew construct state, Persian indefinite -ī, the Norse suffixed
 * article.
 */
const INFLECTION_FEATS = [
  "Tense",
  "Aspect",
  "Mood",
  "Voice",
  "VerbForm",
  "Person",
  "Case",
  "Gender",
  "Number",
  "Degree",
  "Definite",
  "Strength",
  "HebBinyan",
  "HebConj",
] as const;
const INFLECTION_FEAT_SET: ReadonlySet<string> = new Set(INFLECTION_FEATS);
const isUnmarked = (name: string, values: readonly string[]) =>
  values.length === 1 && ((name === "VerbForm" && values[0] === "Fin") || (name === "Degree" && values[0] === "Pos"));
/** Token-specific or non-inflectional metadata features that should not appear in morphology drills. */
const EXCLUDED_DRILL_FEATS = ["Ketiv", "Gloss", "Xpos"] as const;

export interface InflectionSignature {
  upos: string;
  feats: Record<string, string>;
  /** Canonical key over inflectional features only, ensuring choices render distinct labels. */
  key: string;
}

/**
 * Extracts a canonical signature of a UD morphology string's inflectional features, or `null` when the
 * analysis is uninflected, ambiguous (multi-value features like `Case=Acc,Dat`), or carries token-specific
 * metadata (`Ketiv`, `Gloss`, `Xpos`).
 */
export function inflectionSignature(ud: string): InflectionSignature | null {
  const { upos, feats } = parseMorph(ud);
  if (!INFLECTABLE_UPOS.has(upos)) return null;
  for (const name of EXCLUDED_DRILL_FEATS) {
    if (name in feats) return null;
  }

  const out: Record<string, string> = {};
  const isImperative = feats.Mood?.includes("Imp") ?? false;
  const isDeponent = Boolean(feats.Deponent?.length);
  const isGerSup = feats.VerbForm?.some((v) => v === "Ger" || v === "Gdv" || v === "Sup") ?? false;
  const isCliticPron = upos === "PRON" && Boolean(feats.Clitic?.length);
  const isNoun = upos === "NOUN" || upos === "PROPN";

  for (const [name, values] of Object.entries(feats)) {
    if (!values.length || !INFLECTION_FEAT_SET.has(name) || (name === "Gender" && isNoun)) continue;

    // Skip pack-ignored or unmarked features so signatures match rendered `describeMorph().form`.
    if (isUnmarked(name, values)) continue;
    if (name === "Aspect" && (isImperative || isGerSup)) continue;
    if (name === "Voice" && (isDeponent || isGerSup)) continue;
    if (name === "Case" && isCliticPron) continue;

    // Ambiguous inflectional values or Sanskrit compound stems do not make crisp single-answer drills.
    if (values.length > 1) return null;
    if (name === "Case" && values[0] === "Cpd") return null;

    out[name] = values[0]!;
  }

  const keys = Object.keys(out).sort();
  if (!keys.length) return null;
  if (upos === "ADV" && !out.Degree) return null;
  if (upos === "DET" && keys.length === 1 && keys[0] === "Definite" && feats.PronType?.includes("Art")) return null;

  return {
    upos,
    feats: out,
    key: `${upos}|${keys.map((k) => `${k}=${out[k]}`).join("|")}`,
  };
}

export interface MorphChoiceCandidate {
  ud: string;
  sameLemma?: boolean;
}

export interface MorphDrillChoice {
  /** Raw UD morph string from corpus `morphs.ud` (guaranteed valid for `pack.describeMorph`). */
  morph: string;
  correct: boolean;
}

function featureDiffCount(a: Readonly<Record<string, string>>, b: Readonly<Record<string, string>>): number {
  let diff = 0;
  for (const k of Object.keys(a)) {
    if (a[k] !== b[k]) diff++;
  }
  for (const k of Object.keys(b)) {
    if (!(k in a)) diff++;
  }
  return diff;
}

/** A signature's features plus the defaults it leaves out (a finite verb, a positive degree), so a participle still contrasts with a finite form. */
function contrastFeatures(sig: InflectionSignature): Record<string, string> {
  const out = { ...sig.feats };
  if ((sig.upos === "VERB" || sig.upos === "AUX") && !out.VerbForm) out.VerbForm = "Fin";
  if ((sig.upos === "ADJ" || sig.upos === "ADV") && !out.Degree) out.Degree = "Pos";
  return out;
}

/**
 * True when every feature two analyses share has the same value in both, so one word can bear both. Such a pair is no
 * choice: "3rd person singular past" describes "3rd person singular past indicative" too, and "3rd person" fits any person-3 form.
 */
function describesSameWord(a: Readonly<Record<string, string>>, b: Readonly<Record<string, string>>): boolean {
  for (const name of Object.keys(a)) {
    if (name in b && a[name] !== b[name]) return false;
  }
  return true;
}

/** Features present in exactly one of two feature sets: options that name different dimensions read at different granularity. */
function dimensionMismatch(a: Readonly<Record<string, string>>, b: Readonly<Record<string, string>>): number {
  let count = 0;
  for (const name of Object.keys(a)) if (!(name in b)) count++;
  for (const name of Object.keys(b)) if (!(name in a)) count++;
  return count;
}

/**
 * Whether a morph belongs to the language's inflection tables: a class without tables passes, and one with tables needs
 * a cell in them. A case the tables never print (the Old English vocative) is not a form worth offering as a choice.
 */
export function morphFillsTable(tables: Pick<Tables, "kind" | "cells"> | undefined, ud: string, lemma = ""): boolean {
  if (!tables || !tables.kind(ud, lemma)) return true;
  return tables.cells(ud, lemma).length > 0;
}

function structuralMismatchPenalty(targetRaw: Readonly<Record<string, string[]>>, candRaw: Readonly<Record<string, string[]>>, upos: string): number {
  let penalty = 0;
  const vfA = targetRaw.VerbForm?.[0] ?? "Fin";
  const vfB = candRaw.VerbForm?.[0] ?? "Fin";
  if ((upos === "VERB" || upos === "AUX") && vfA !== vfB) penalty += 5;
  if (Boolean(targetRaw.Deponent?.length) !== Boolean(candRaw.Deponent?.length)) penalty += 3;
  if (Boolean(targetRaw.Clitic?.length) !== Boolean(candRaw.Clitic?.length)) penalty += 4;
  if ((upos === "PRON" || upos === "DET") && (targetRaw.PronType?.[0] ?? "") !== (candRaw.PronType?.[0] ?? "")) penalty += 2.5;
  if ((targetRaw.HebBinyan?.[0] ?? "") !== (candRaw.HebBinyan?.[0] ?? "")) penalty += 1.5;
  return penalty;
}

/**
 * Selects minimal-pair distractor UD morphology strings from the corpus's own validated `morphs` table,
 * preferring forms attested on the same lemma and differing in 1–2 inflectional features, then shuffles
 * `[correct, ...distractors]`. Returns `[]` if fewer than one distinct distractor exists.
 *
 * Exactly one option is right: a candidate that could describe the same word as the answer (its features are a subset
 * or superset of the answer's, or differ only in features the answer does not name) is never offered, and candidates
 * that name the same dimensions as the answer rank first so the labels read at one granularity.
 * `accept` drops candidates the language does not use (see `morphFillsTable`).
 */
export function pickMorphDistractors(
  targetUd: string,
  candidates: readonly MorphChoiceCandidate[],
  options: { count?: number; rng?: () => number; labelOf?: (ud: string) => string; accept?: (ud: string) => boolean } = {},
): MorphDrillChoice[] {
  const count = Math.max(1, options.count ?? 3);
  const rng = options.rng ?? Math.random;
  const labelOf = options.labelOf;
  const accept = options.accept;
  const targetSig = inflectionSignature(targetUd);
  if (!targetSig) return [];
  const targetLabel = labelOf ? labelOf(targetUd) : "";
  if (labelOf && !targetLabel) return [];
  const targetRaw = parseMorph(targetUd).feats;
  const targetContrast = contrastFeatures(targetSig);

  // Keep the best representative UD string per distinct rendered label (or inflectional signature when no pack is supplied).
  const bestByKey = new Map<string, { ud: string; score: number }>();
  for (const cand of candidates) {
    const sig = inflectionSignature(cand.ud);
    if (!sig || sig.upos !== targetSig.upos || sig.key === targetSig.key) continue;
    const diff = featureDiffCount(targetSig.feats, sig.feats);
    if (diff === 0) continue;
    const candContrast = contrastFeatures(sig);
    if (describesSameWord(targetContrast, candContrast)) continue;
    if (accept && !accept(cand.ud)) continue;
    const label = labelOf ? labelOf(cand.ud) : "";
    if (labelOf && (!label || label === targetLabel)) continue;
    const candRaw = parseMorph(cand.ud).feats;
    const score =
      Math.abs(diff - 1.3) * 3
      + dimensionMismatch(targetContrast, candContrast) * 4
      + (cand.sameLemma ? -3.5 : 0)
      + structuralMismatchPenalty(targetRaw, candRaw, targetSig.upos);
    const dedupKey = labelOf ? label : sig.key;
    const prev = bestByKey.get(dedupKey);
    if (!prev || score < prev.score) bestByKey.set(dedupKey, { ud: cand.ud, score });
  }

  if (!bestByKey.size) return [];
  const ranked = [...bestByKey.values()]
    .map((entry) => ({ ud: entry.ud, sortScore: entry.score + rng() * 0.8 }))
    .sort((a, b) => a.sortScore - b.sortScore);

  const choices: MorphDrillChoice[] = [
    { morph: targetUd, correct: true },
    ...ranked.slice(0, count).map((entry) => ({ morph: entry.ud, correct: false })),
  ];
  return shuffleInPlace(choices, rng);
}

// ---------------------------------------------------------------------------------------------------------------
// Paradigm-cell cloze drill helpers (over `para_blocks` `Paradigm` records)

export interface ParadigmClozeCell {
  /** Pack-defined cell key in `paradigm.cells` / `paradigm.attested`, e.g. `"|gsi"` or `"act|past_ind_3sg"`. */
  cellKey: string;
  /** Primary display forms for this cell (table forms, or attested edition forms when table lacks it). */
  forms: string[];
  /** All accepted answer spellings (union of table forms and edition-attested spellings). */
  acceptedForms: string[];
  /** Number of corpus attestations for this cell (0 when unattested). */
  attestedCount: number;
  /** Distinct distractor forms drawn from other cells of the same paradigm. */
  distractors: string[];
}

export type DrillSource = "card" | "lookup" | "sample";

/**
 * Ranks a morphology parsing candidate by `vocabFocus` and learner history so saved cards and recent
 * lookups surface ahead of random corpus samples within matching vocabulary scopes.
 */
export function morphDrillTier(
  status: VocabStatus,
  vocabFocus: "known" | "learning" | "all",
  source: DrillSource,
): number {
  const boost = source === "card" ? -2 : source === "lookup" ? -1 : 0;
  if (vocabFocus === "known") {
    return status === VOCAB_KNOWN ? boost : status === VOCAB_LEARNING ? 1 : 2;
  }
  if (vocabFocus === "learning") {
    if (status === VOCAB_LEARNING) return boost;
    if (status === VOCAB_NEW) return source === "card" ? -1 : source === "lookup" ? 0 : 1;
    return 2;
  }
  if (source !== "sample") return boost;
  return status === VOCAB_LEARNING ? 0 : 1;
}

/**
 * Ranks a lemma for paradigm-cloze drills so lemmas with saved cards or recent lookups lead their
 * `vocabFocus` cohort while keeping `"frequent"` purely frequency-driven.
 */
export function paradigmDrillTier(
  status: VocabStatus,
  lookups: number,
  vocabFocus: "learning" | "known" | "frequent" | "all",
  hasSavedCard: boolean,
  hasRecentLookup: boolean,
): number {
  if (vocabFocus === "frequent") return 0;
  if (vocabFocus === "known") {
    if (status === VOCAB_KNOWN) return hasSavedCard ? -2 : hasRecentLookup || lookups > 0 ? -1 : 0;
    return 1;
  }
  if (vocabFocus === "learning") {
    if (status === VOCAB_LEARNING) return hasSavedCard ? -1 : 0;
    if (status === VOCAB_NEW) return lookups > 0 || hasRecentLookup ? 1 : 2;
    return 3;
  }
  if (hasSavedCard) return -1;
  return status === VOCAB_LEARNING || lookups > 0 || hasRecentLookup ? 0 : 1;
}

/**
 * Whether a word of `status` belongs to a drill's Vocabulary filter. "Known" keeps only known words and "Learning"
 * every word not yet known (learning, or new); the tiers above only order a cohort, so without this a filter that
 * matches nothing would quietly drill every word. "All" and "frequent" admit every word.
 */
export function vocabFocusAdmits(status: VocabStatus, vocabFocus: "all" | "known" | "learning" | "frequent"): boolean {
  if (vocabFocus === "known") return status === VOCAB_KNOWN;
  if (vocabFocus === "learning") return status !== VOCAB_KNOWN;
  return true;
}

/** Whether a language has no inflection to parse or tabulate (Classical Chinese), so no parsing or paradigm drill exists for it. */
export function isUninflectedLang(packIdOrCode: string | undefined): boolean {
  return packIdOrCode === "lzh" || Boolean(packIdOrCode?.startsWith("lzh-"));
}

/** One entry of a Class filter: the UPOS tags it covers, named as the Class column names its words. */
export interface WordClassOption {
  key: string;
  label: string;
  upos: readonly string[];
}

const WORD_CLASSES: readonly { key: string; upos: readonly string[]; label: string }[] = [
  { key: "verb", upos: ["VERB", "AUX"], label: "Verbs" },
  { key: "noun", upos: ["NOUN"], label: "Nouns" },
  { key: "propn", upos: ["PROPN"], label: "Proper nouns" },
  { key: "adj", upos: ["ADJ"], label: "Adjectives" },
  { key: "adv", upos: ["ADV"], label: "Adverbs" },
  { key: "pron", upos: ["PRON"], label: "Pronouns" },
  { key: "det", upos: ["DET"], label: "Determiners" },
  { key: "num", upos: ["NUM"], label: "Numerals" },
  { key: "adp", upos: ["ADP"], label: "Prepositions" },
  { key: "conj", upos: ["CCONJ", "SCONJ"], label: "Conjunctions" },
  { key: "part", upos: ["PART"], label: "Particles" },
  { key: "intj", upos: ["INTJ"], label: "Interjections" },
  { key: "other", upos: ["SYM", "X", ""], label: "Other" },
];

/**
 * The word classes a Class filter offers for words of the given tags, in a fixed order, those with no words left out.
 * `label` is a word's class as the pack names it ("definite article", "adposition"): a language names its articles
 * and adpositions its own way, so those two groups take the name its words show.
 */
export function wordClassOptions(words: Iterable<{ upos: string; label: string }>): WordClassOption[] {
  const labelsByUpos = new Map<string, Set<string>>();
  for (const { upos, label } of words) {
    const labels = labelsByUpos.get(upos);
    if (labels) labels.add(label);
    else labelsByUpos.set(upos, new Set([label]));
  }
  const out: WordClassOption[] = [];
  for (const cls of WORD_CLASSES) {
    const labels = cls.upos.flatMap((u) => [...(labelsByUpos.get(u) ?? [])]);
    if (!labels.length) continue;
    let label = cls.label;
    if (cls.key === "det") {
      const articles = labels.filter((l) => l.endsWith("article")).length;
      label = articles === labels.length ? "Articles" : articles ? "Articles and determiners" : label;
    } else if (cls.key === "adp" && labels.every((l) => l === "adposition")) label = "Adpositions";
    out.push({ key: cls.key, label, upos: cls.upos });
  }
  return out;
}

/**
 * Selects target cells to blank/quiz from a `Paradigm` record, preferring cells containing
 * learner-saved/looked-up `priorityForms` and corpus-attested cells with distinct forms, and
 * populates each target with same-paradigm distractor forms for multiple-choice mode.
 * When `allowedCells` is supplied, only cells whose key (or bare key after a dialect prefix like `epic:`)
 * appears in `allowedCells` can be blanked, while distractors still draw from the full paradigm.
 * With `shownLemma`, a cell that accepts the lemma is never blanked (the prompt header names the lemma, which would
 * print the answer: a verb's 1st singular present, a noun's nominative singular); the next-best cell is used instead,
 * and a paradigm with no other cell yields no targets.
 */
export function buildParadigmDrill(
  paradigm: Paradigm,
  options: {
    maxTargets?: number;
    distractorCount?: number;
    rng?: () => number;
    /** Learner-saved or looked-up forms, already in `fold`'s spelling. */
    priorityForms?: ReadonlySet<string>;
    /** Restrict blanked target cells to these cell keys (dialect prefixes stripped automatically). */
    allowedCells?: ReadonlySet<string>;
    /** The pack's spelling key, so variant spellings (diacritics, vowel signs) count as one form. Default: lower case. */
    fold?: (text: string) => string;
    /** The lemma as the prompt prints it: no blanked cell may accept it. */
    shownLemma?: string;
  } = {},
): ParadigmClozeCell[] {
  if (paradigm.label?.toLowerCase().includes("indeclinable")) return [];
  const maxTargets = Math.max(1, options.maxTargets ?? 3);
  const distractorCount = Math.max(1, options.distractorCount ?? 3);
  const rng = options.rng ?? Math.random;
  const priorityForms = options.priorityForms;
  const allowedCells = options.allowedCells;
  const fold = options.fold ?? ((text: string) => text.toLowerCase());
  const shownLemmaFold = options.shownLemma?.trim() ? fold(options.shownLemma.trim()) : "";
  const isAllowed = (cellKey: string): boolean => {
    if (!allowedCells) return true;
    if (allowedCells.has(cellKey)) return true;
    const colon = cellKey.indexOf(":");
    return colon >= 0 && allowedCells.has(cellKey.slice(colon + 1));
  };

  const allKeys = [...new Set([...Object.keys(paradigm.cells), ...Object.keys(paradigm.attested)])];
  interface RawCell {
    cellKey: string;
    forms: string[];
    acceptedForms: string[];
    attestedCount: number;
    primaryFold: string;
  }

  const cells: RawCell[] = [];
  const uniqueForms = new Map<string, string>(); // folded -> canonical display form

  // Which cells (by key without a dialect prefix) the table lists each spelling in.
  const bareKey = (cellKey: string): string => cellKey.slice(cellKey.indexOf(":") + 1);
  const tableCellsOf = new Map<string, Set<string>>();
  for (const [cellKey, listed] of Object.entries(paradigm.cells)) {
    for (const form of listed) {
      const key = fold(form.trim());
      const owners = tableCellsOf.get(key);
      if (owners) owners.add(bareKey(cellKey));
      else tableCellsOf.set(key, new Set([bareKey(cellKey)]));
    }
  }

  for (const cellKey of allKeys) {
    const tableForms = (paradigm.cells[cellKey] ?? []).map((f) => f.trim()).filter(Boolean);
    const attestedMap = paradigm.attested[cellKey] ?? {};
    let attestedCount = 0;
    const attestedForms: string[] = [];
    for (const [form, count] of Object.entries(attestedMap)) {
      const clean = form.trim();
      if (!clean || count <= 0) continue;
      // An edition can file a token under the wrong cell (a 3rd plural tagged 3rd singular): beside a table for this
      // cell, a spelling that only other cells' tables list is theirs, not an answer here.
      const owners = tableCellsOf.get(fold(clean));
      if (tableForms.length && owners && !owners.has(bareKey(cellKey))) continue;
      attestedCount += count;
      attestedForms.push(clean);
    }
    const forms = [...new Set(tableForms.length ? tableForms : attestedForms)];
    const acceptedForms = [...new Set([...tableForms, ...attestedForms])];
    if (!forms.length) continue;

    for (const f of forms) {
      const k = fold(f);
      if (!uniqueForms.has(k)) uniqueForms.set(k, f);
    }
    if (!isAllowed(cellKey)) continue;
    if (shownLemmaFold && acceptedForms.some((f) => fold(f) === shownLemmaFold)) continue;
    cells.push({
      cellKey,
      forms,
      acceptedForms,
      attestedCount,
      primaryFold: fold(forms[0]!),
    });
  }

  // Need at least 2 distinct surface forms in the paradigm for a meaningful drill and at least one eligible target cell.
  if (uniqueForms.size < 2 || !cells.length) return [];

  // Rank cells: saved/looked-up priority forms first, then attested forms, lightly jittered for variety.
  const ranked = cells
    .map((c) => {
      const hasPriority = Boolean(
        priorityForms?.size && c.acceptedForms.some((f) => priorityForms.has(fold(f))),
      );
      return {
        cell: c,
        score: (hasPriority ? 50 : 0) + (c.attestedCount > 0 ? 10 + Math.log1p(c.attestedCount) : 0) + rng() * 2.5,
      };
    })
    .sort((a, b) => b.score - a.score);

  const chosen: RawCell[] = [];
  const usedPrimary = new Set<string>();
  for (const { cell } of ranked) {
    if (chosen.length >= maxTargets) break;
    if (usedPrimary.has(cell.primaryFold)) continue;
    usedPrimary.add(cell.primaryFold);
    chosen.push(cell);
  }
  // If syncretism left fewer targets than desired, fill remaining slots with other cells.
  if (chosen.length < maxTargets) {
    for (const { cell } of ranked) {
      if (chosen.length >= maxTargets) break;
      if (chosen.some((c) => c.cellKey === cell.cellKey)) continue;
      chosen.push(cell);
    }
  }

  const allDistinctForms = [...uniqueForms.values()];
  return chosen.map((c): ParadigmClozeCell => {
    const acceptedFolds = new Set(c.acceptedForms.map(fold));
    const pool = allDistinctForms.filter((f) => !acceptedFolds.has(fold(f)));
    shuffleInPlace(pool, rng);
    return {
      cellKey: c.cellKey,
      forms: c.forms,
      acceptedForms: c.acceptedForms,
      attestedCount: c.attestedCount,
      distractors: pool.slice(0, distractorCount),
    };
  });
}

/** Checks a learner's typed inflection against a cell's accepted forms using an optional pack `fold` function. */
export function checkParadigmAnswer(
  input: string,
  acceptedForms: readonly string[],
  fold?: (text: string) => string,
): boolean {
  const clean = input.trim().replace(/\s+/gu, " ");
  if (!clean) return false;
  const norm = (s: string) => (fold ? fold(s) : s.toLowerCase());
  const target = norm(clean);
  return acceptedForms.some((form) => norm(form.trim().replace(/\s+/gu, " ")) === target);
}

/** What stands for a form the learner has to supply. */
export const PARADIGM_BLANK = "_____";

/**
 * Hides every form in `text` that `checkParadigmAnswer` would accept, so a cloze table prints no copy of its answer.
 * `text` is a cell's forms ("il / lo / l'") or a tooltip built from them ("attested 4× in these texts: λέγων, λέγοντος");
 * forms are told apart at `/ , ; :` and line breaks. Neighbouring hidden forms collapse into one blank.
 */
export function blankAnswerForms(
  text: string,
  acceptedForms: readonly string[],
  fold?: (text: string) => string,
): string {
  const norm = (s: string) => (fold ? fold(s) : s.toLowerCase()).trim().replace(/\s+/gu, " ");
  const answers = new Set(acceptedForms.map(norm));
  answers.delete("");
  // The capture group keeps separators at odd positions.
  const blanked = text.split(/(\s*[/,;:\n]\s*)/u).map((piece, i) => {
    const form = piece.trim();
    if (i % 2 === 1 || !form || !answers.has(norm(form))) return piece;
    return piece.slice(0, piece.indexOf(form)) + PARADIGM_BLANK + piece.slice(piece.indexOf(form) + form.length);
  }).join("");
  return blanked.replace(/_{5}(?:\s*[/,]\s*_{5})+/gu, PARADIGM_BLANK);
}

// ---------------------------------------------------------------------------------------------------------------
// Grammar the learner tracks across all words (`user.db` `grammar`): "the optative", "the dative", "the aorist".
// A feature key is a canonical UD feature subset, e.g. "Mood=Opt", "Voice=Mid,Pass" or "Aspect=|Tense=Past",
// where an empty value means the feature must be absent (the Greek aorist is Tense=Past without Aspect).

const VERBAL_FEATS = new Set(["Tense", "Aspect", "Mood", "Voice", "VerbForm", "Person", "HebBinyan", "HebConj"]);

function formatGrammarKey(pairs: Readonly<Record<string, readonly string[]>>): string {
  return Object.keys(pairs)
    .sort()
    .map((name) => `${name}=${[...new Set(pairs[name])].sort().join(",")}`)
    .join("|");
}

/** Feature name → required values (empty: the feature must be absent). */
export function parseGrammarKey(key: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const pair of key.split("|")) {
    const eq = pair.indexOf("=");
    if (eq > 0) out[pair.slice(0, eq)] = pair.slice(eq + 1).split(",").filter(Boolean);
  }
  return out;
}

/** The heading a key files under in pickers: "Tense" for tense keys (with their Aspect), "VerbForm" for state-scoped verb forms, else the feature name. */
export function grammarDimension(key: string): string {
  const names = Object.keys(parseGrammarKey(key));
  if (names.includes("Tense")) return "Tense";
  if (names.includes("VerbForm")) return "VerbForm";
  return names[0] ?? "";
}

/**
 * Grammar feature keys a UD analysis carries, one per inflectional dimension (Aspect travels with Tense: tense names
 * combine both). State is learned on nouns: an article is definiteness itself, and an adjective's state (or, in Old
 * Norse, its weak or strong declension) agrees with its noun.
 */
export function grammarFeaturesOf(ud: string): string[] {
  const { upos, feats } = parseMorph(ud);
  if (!INFLECTABLE_UPOS.has(upos)) return [];
  const isNoun = upos === "NOUN" || upos === "PROPN";
  const isArticle = feats.PronType?.includes("Art") ?? false;
  const isHebrewInf = Boolean(feats.HebBinyan?.length) && feats.VerbForm?.length === 1 && feats.VerbForm[0] === "Inf";
  const keys: string[] = [];
  for (const name of INFLECTION_FEATS) {
    const values = feats[name];
    if (!values?.length || isUnmarked(name, values)) continue;
    if (name === "Aspect" && feats.Tense?.length) continue;
    if (name === "Gender" && isNoun) continue;
    if (name === "Definite" && (isArticle || upos === "ADJ" || isHebrewInf)) continue;
    const key: Record<string, readonly string[]> = name === "Tense"
      ? { Aspect: feats.Aspect ?? [], Tense: values }
      : name === "VerbForm" && isHebrewInf
        ? { Definite: feats.Definite ?? [], VerbForm: values }
        : { [name]: values };
    keys.push(formatGrammarKey(key));
  }
  return keys;
}

function featuresMatch(feats: Readonly<Record<string, string[]>>, want: Readonly<Record<string, string[]>>): boolean {
  for (const [name, values] of Object.entries(want)) {
    const have = feats[name] ?? [];
    if (!values.length) {
      if (have.length) return false;
    } else if (!have.some((v) => values.includes(v))) {
      return false;
    }
  }
  return true;
}

/**
 * Memoized test of whether a UD analysis carries any of `keys` (a Mood=Opt,Sub ambiguity matches Mood=Opt).
 * With `all`, the analysis must carry every key, as in a search for aorist passive participles.
 */
export function createGrammarMatcher(keys: Iterable<string>, all = false): (ud: string) => boolean {
  const wanted = [...new Set(keys)].map(parseGrammarKey);
  const memo = new Map<string, boolean>();
  return (ud) => {
    if (!wanted.length) return false;
    let hit = memo.get(ud);
    if (hit === undefined) {
      const { upos, feats } = parseMorph(ud);
      hit = INFLECTABLE_UPOS.has(upos)
        && (all ? wanted.every((w) => featuresMatch(feats, w)) : wanted.some((w) => featuresMatch(feats, w)));
      memo.set(ud, hit);
    }
    return hit;
  };
}

/**
 * English name of a grammar feature key in the pack's own terms ("optative", "aorist", "past perfective"), from the
 * pack's `describeMorph` over a word carrying only that feature. "" when the pack leaves the value unmarked (active
 * voice in most packs); the key itself when the pack cannot label it.
 */
export function grammarFeatureLabel(
  key: string,
  describe: (morph: string) => { form: string; props: readonly string[] },
): string {
  return packGrammarFeatureLabel(key, describe) ?? rawFeatureLabel(key);
}

function rawFeatureLabel(key: string): string {
  return Object.entries(parseGrammarKey(key)).filter(([, values]) => values.length)
    .map(([name, values]) => `${name} ${values.join("/")}`).join(", ");
}

/** Like `grammarFeatureLabel`, but null when the pack cannot label the feature at all ("" still means unmarked). */
export function packGrammarFeatureLabel(
  key: string,
  describe: (morph: string) => { form: string; props: readonly string[] },
): string | null {
  const pairs = parseGrammarKey(key);
  const feats: Record<string, string[]> = {};
  for (const [name, values] of Object.entries(pairs)) if (values.length) feats[name] = values;
  const verbal = Object.keys(pairs).some((name) => VERBAL_FEATS.has(name));
  if (verbal && !feats.VerbForm) feats.VerbForm = ["Fin"];
  let labelled = false;
  // Probe PRON first for bare Number so packs that mark unmarked nominal state (e.g. Hebrew "singular absolute") yield
  // pure number labels, and NOUN first for state, which is learned on nouns.
  const probeClasses = verbal
    ? ["VERB"]
    : Object.keys(pairs).length === 1 && "Number" in pairs
      ? ["PRON", "ADJ", "NOUN"]
      : "Definite" in pairs ? ["NOUN", "ADJ", "PRON"] : ["ADJ", "NOUN", "PRON"];
  for (const upos of probeClasses) {
    try {
      const d = describe(formatMorph({ upos, feats }));
      labelled = true;
      const label = [d.form, ...d.props].join(" ").replace(/,/g, "").replace(/\s+/g, " ").trim();
      if (label) {
        // When a bare VerbForm key omits Definite, strip any unmarked state default (e.g. Hebrew "infinitive absolute" -> "infinitive").
        if (!("Definite" in pairs) && feats.VerbForm?.length) {
          try {
            const cons = describe(formatMorph({ upos, feats: { ...feats, Definite: ["Cons"] } }));
            const consLabel = [cons.form, ...cons.props].join(" ").replace(/,/g, "").replace(/\s+/g, " ").trim();
            if (consLabel && consLabel !== label) {
              const a = label.split(" ");
              const b = consLabel.split(" ");
              let i = 0;
              while (i < a.length && i < b.length && a[i] === b[i]) i++;
              if (i > 0) return a.slice(0, i).join(" ");
            }
          } catch {
            // Pack does not combine Definite=Cons with this verb form.
          }
        }
        return label;
      }
    } catch {
      // The pack does not label this feature on this word class; try the next.
    }
  }
  return labelled ? "" : null;
}

/**
 * Next state of a cycling status control (lexicon rows, grammar chips): new → learning → known → new.
 * A word with review cards never goes back to New, which would read as untouched beside its cards: it moves between
 * Learning and Known, and leaves review only by removing its cards.
 */
export function nextVocabStatus(current: VocabStatus, hasCards = false): VocabStatus {
  if (hasCards) return current === VOCAB_LEARNING ? VOCAB_KNOWN : VOCAB_LEARNING;
  return current === VOCAB_NEW ? VOCAB_LEARNING : current === VOCAB_LEARNING ? VOCAB_KNOWN : VOCAB_NEW;
}

/** What a click on a word's status control does next, for its title. */
export function vocabCycleHint(current: VocabStatus, hasCards: boolean): string {
  return `Click to mark it ${VOCAB_LABELS[nextVocabStatus(current, hasCards)]}`;
}

/** The tracked features still being learned, the ones the reader marks in the text. */
export function learningGrammarKeys(statuses: Readonly<Record<string, VocabStatus>>): string[] {
  return Object.keys(statuses).filter((key) => statuses[key] === VOCAB_LEARNING);
}

/**
 * Picks the grammar feature(s) that Find / Drill links from a word should target:
 * - whichever chips on this word are marked Learning (so links follow what the learner is actively tracking),
 * - otherwise the single most distinctive feature (non-indicative Mood > HebConj/HebBinyan > VerbForm > non-present
 *   Tense > non-nominative Case > non-active Voice > fallback first chip).
 */
export function selectFocusGrammarFeatures<T extends { key: string; label: string }>(
  chips: readonly T[],
  statuses: Readonly<Record<string, VocabStatus>>,
): T[] {
  const learning = chips.filter((c) => statuses[c.key] === VOCAB_LEARNING);
  if (learning.length) return learning;
  if (!chips.length) return [];

  const rank = (key: string): number => {
    const pairs = parseGrammarKey(key);
    const dim = grammarDimension(key);
    if (dim === "Mood") return pairs.Mood?.length === 1 && pairs.Mood[0] === "Ind" ? 60 : 10;
    if (dim === "HebConj") return 12;
    if (dim === "HebBinyan") return pairs.HebBinyan?.length === 1 && pairs.HebBinyan[0] === "PAAL" ? 35 : 15;
    if (dim === "VerbForm") return 20;
    if (dim === "Tense") return pairs.Tense?.length === 1 && pairs.Tense[0] === "Pres" && !pairs.Aspect?.length ? 55 : 25;
    if (dim === "Case") return pairs.Case?.length === 1 && pairs.Case[0] === "Nom" ? 45 : 30;
    if (dim === "Voice") return pairs.Voice?.length === 1 && pairs.Voice[0] === "Act" ? 65 : 40;
    if (dim === "Aspect") return 32;
    if (dim === "Degree") return 42;
    if (dim === "Definite" || dim === "Strength") return 48;
    return 70;
  };

  let best = chips[0]!;
  let bestRank = rank(best.key);
  for (let i = 1; i < chips.length; i++) {
    const r = rank(chips[i]!.key);
    if (r < bestRank) {
      best = chips[i]!;
      bestRank = r;
    }
  }
  return [best];
}

/** RFC 4180 CSV: CRLF rows, fields quoted when they hold a comma, quote or line break, as spreadsheets and Anki expect. */
export function toCsv(rows: readonly (readonly string[])[]): string {
  return rows
    .map((row) => row.map((field) => (/[",\r\n]/.test(field) ? `"${field.replace(/"/g, '""')}"` : field)).join(","))
    .join("\r\n") + "\r\n";
}

/** BCP-47 lang tag for a title or name carrying a non-Latin script, or "" when purely Latin-script. */
export function scriptLangForText(text: string, hintCode?: string): string {
  if (/\p{Script=Hebrew}/u.test(text)) return "hbo";
  if (/\p{Script=Arabic}/u.test(text)) return hintCode === "fa" ? "fa" : "ar";
  if (/\p{Script=Han}/u.test(text)) return "lzh-Hant";
  if (/\p{Script=Devanagari}/u.test(text)) return "sa-Deva";
  if (/\p{Script=Gothic}/u.test(text)) return "got-Goth";
  if (/\p{Script=Greek}/u.test(text)) return "grc";
  if (/\p{Script=Cyrillic}/u.test(text)) return hintCode === "cu" ? "cu" : "ru";
  return "";
}

/** Truncates text to at most `maxChars` characters and `maxLines` lines, snapping back to a whitespace boundary when available. */
export function truncateAtWord(text: string, maxChars: number, maxLines?: number): { text: string; truncated: boolean } {
  let out = text;
  let truncated = false;
  if (maxLines !== undefined) {
    const lines = out.split(/\r?\n/);
    if (lines.length > maxLines) {
      out = lines.slice(0, maxLines).join("\n");
      truncated = true;
    }
  }
  if (out.length > maxChars) {
    const slice = out.slice(0, maxChars);
    const minBreak = Math.floor(maxChars * 0.5);
    let breakAt = -1;
    for (let i = slice.length - 1; i >= minBreak; i--) {
      if (/\s/.test(slice[i]!)) {
        breakAt = i;
        break;
      }
    }
    out = (breakAt >= minBreak ? slice.slice(0, breakAt) : slice).trimEnd();
    truncated = true;
  } else if (truncated) {
    out = out.trimEnd();
  }
  return { text: out, truncated };
}

/** Re-inserts a lapsed review card `offset` cards ahead of `idx` (or at the end of the queue). */
export function requeueReviewCard<T>(queue: readonly T[], idx: number, offset = 3, replacement?: T): T[] {
  const item = replacement ?? queue[idx];
  if (item === undefined) return [...queue];
  const next = [...queue];
  const insertAt = Math.min(next.length, idx + 1 + Math.max(0, offset));
  next.splice(insertAt, 0, item);
  return next;
}

const PARADIGM_KIND_PROBES: readonly [morph: string, lemma: string][] = [
  ["NOUN Case=Nom|Number=Sing", ""],
  ["VERB VerbForm=Fin", ""],
  ["ADJ Case=Nom|Number=Sing|Gender=Masc", ""],
  ["PRON Case=Nom|Person=1|Number=Sing|PronType=Prs", ""],
  ["PRON Case=Nom|Number=Sing|PronType=Dem", ""],
  ["DET Case=Nom|Number=Sing|PronType=Dem", ""],
];

/** Paradigm kinds declared by a language pack's table mapper, in filter-display order. */
export function availableParadigmKinds(tables: LanguagePack["tables"]): string[] {
  if (!tables) return [];
  const kinds = new Set<string>();
  for (const [morph, lemma] of PARADIGM_KIND_PROBES) {
    try {
      const kind = tables.kind(morph, lemma);
      if (kind) kinds.add(kind);
    } catch {
      // Ignore probe combinations unsupported by this pack.
    }
  }
  const order = ["noun", "verb", "adj", "personal", "pron"];
  return [...kinds].sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    return (ia === -1 ? order.length : ia) - (ib === -1 ? order.length : ib) || a.localeCompare(b);
  });
}
