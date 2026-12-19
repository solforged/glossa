// Pure learning, search, and i+1 passage scoring logic shared by the SQLite worker, UI, and unit tests.
// Zero DOM or Web Worker dependencies.
import type { LanguagePack } from "../../src/lang/types";
export { isRtlLang } from "../../src/lib/entry-html";
import { formatMorph, parseMorph } from "../../src/lib/morph";
import { decodeIdList, SIDE_SEP, UNIT_SEP } from "../../src/lib/pack-codec";
import type { Paradigm } from "../../src/lib/paradigm";
import { foldTranslation, renderHighlightedSnippet } from "../../src/lib/search-highlight";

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

/** Human-readable interval preview for review rating buttons (e.g. "6h", "3d", "1.4mo"). */
export function formatInterval(days: number): string {
  if (days < 1) return `${Math.max(1, Math.round(days * 24))}h`;
  if (days < 30) return `${Math.round(days)}d`;
  if (days < 365) return `${(days / 30).toFixed(1).replace(/\.0$/, "")}mo`;
  return `${(days / 365).toFixed(1).replace(/\.0$/, "")}y`;
}

// ---------------------------------------------------------------------------------------------------------------
// i+1 comprehensible passage scoring over `rows.lemmas_blob`

export interface PassageCandidate {
  rowId: number;
  workId: number;
  ord: number;
  cite: string;
  lemmasBlob: Uint8Array;
}

export interface ScoredPassage {
  rowId: number;
  workId: number;
  ord: number;
  cite: string;
  totalLemmas: number;
  knownLemmas: number;
  unknownIds: number[];
  coverage: number;
  /** Lower is better: ideal i+1 (1–3 unknown words) ranks ahead of harder passages. */
  score: number;
}

/**
 * Ranks rows by comprehensible-input fit ("i+1"):
 * - When the learner has known lemmas (`knownLemmaIds.size > 0`): prefers passages with 1–3 unknown lemmas
 *   and highest coverage, then gentle step-ups (4+ unknowns), and finally fluent 0-unknown passages.
 * - On cold start (`knownLemmaIds.size === 0`): prefers short-to-medium passages built from the highest-frequency
 *   vocabulary in the corpus (lowest average `lemma_id`, since pack lemmas are ordered by descending frequency).
 */
export function rankPassagesIPlusOne(
  rows: readonly PassageCandidate[],
  knownLemmaIds: ReadonlySet<number>,
  options: { minLemmas?: number; maxUnknownTarget?: number; limit?: number } = {},
): ScoredPassage[] {
  const minLemmas = options.minLemmas ?? 4;
  const maxUnknownTarget = options.maxUnknownTarget ?? 3;
  const limit = options.limit ?? 30;
  const coldStart = knownLemmaIds.size === 0;
  const scored: ScoredPassage[] = [];
  const lemmaSets = new Map<number, Set<number>>();

  for (const row of rows) {
    const ids = decodeIdList(row.lemmasBlob);
    if (ids.length < minLemmas) continue;
    lemmaSets.set(row.rowId, new Set(ids));
    const unknownIds: number[] = [];
    let idSum = 0;
    for (const id of ids) {
      idSum += id;
      if (!knownLemmaIds.has(id)) unknownIds.push(id);
    }
    const totalLemmas = ids.length;
    const unknownCount = unknownIds.length;
    const knownLemmas = totalLemmas - unknownCount;
    const coverage = knownLemmas / totalLemmas;

    let score: number;
    if (coldStart) {
      // Cold start: favour passages with common words (small mean lemma_id) and manageable length (~6–18 lemmas).
      const meanId = idSum / totalLemmas;
      const lengthPenalty = totalLemmas > 20 ? (totalLemmas - 20) * 15 : 0;
      score = meanId + lengthPenalty;
    } else if (unknownCount >= 1 && unknownCount <= maxUnknownTarget) {
      // Sweet spot: 1–3 unknown words, highest coverage first, then closer to 1–2 unknown words.
      score = (1 - coverage) * 100 + unknownCount * 2 - Math.min(totalLemmas, 25) * 0.15;
    } else if (unknownCount === 0) {
      // Already 100% known — great for fluent review, ranked just after i+1 growth passages.
      score = 200 - Math.min(totalLemmas, 30) * 0.2;
    } else {
      // More unknowns than target — sort by highest coverage and fewest extra unknowns.
      score = 300 + (1 - coverage) * 200 + (unknownCount - maxUnknownTarget) * 5;
    }

    scored.push({
      rowId: row.rowId,
      workId: row.workId,
      ord: row.ord,
      cite: row.cite,
      totalLemmas,
      knownLemmas,
      unknownIds,
      coverage,
      score,
    });
  }

  scored.sort((a, b) => a.score - b.score || a.rowId - b.rowId);
  // Formulaic verses recur with nearly the same words ("And the LORD spoke unto Moses, saying", "…unto me, saying",
  // "…unto Moses and unto Aaron, saying"): a passage sharing most of its lemmas with one already picked is skipped.
  const picked: ScoredPassage[] = [];
  const pickedSets: Set<number>[] = [];
  for (const p of scored) {
    if (picked.length >= limit) break;
    const set = lemmaSets.get(p.rowId)!;
    if (pickedSets.some((other) => overlap(set, other) >= FORMULA_OVERLAP)) continue;
    pickedSets.push(set);
    picked.push(p);
  }
  return picked;
}

/** Jaccard overlap of two passages' lemma sets at which the later one only repeats the earlier formula: "And the LORD
 * spoke unto Moses, saying" against "…unto me, saying" is 5 of 7, and against "And the LORD spake unto me" 5 of 8. */
const FORMULA_OVERLAP = 0.6;

function overlap(a: ReadonlySet<number>, b: ReadonlySet<number>): number {
  let shared = 0;
  for (const id of a) if (b.has(id)) shared++;
  return shared / (a.size + b.size - shared);
}

// ---------------------------------------------------------------------------------------------------------------
// FTS5 query parsing & snippet highlighting

const CJK_RUN = /\p{Script=Han}/gu;
const EDGE_PUNCT = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;
const PLAIN_TOKEN = /^[\p{L}\p{N}]+$/u;

export interface ParsedSearchQuery {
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
 */
export function buildFtsQuery(
  rawQuery: string,
  searchKey: (text: string) => string,
  searchContext?: (key: string) => string,
  column?: "src" | "tr",
): ParsedSearchQuery {
  const applyKey = (s: string) => {
    const k = searchKey(s);
    return searchContext ? searchContext(k) : k;
  };
  const makeToken = (text: string, isPhrase: boolean, isLast: boolean): string => {
    const escaped = text.replaceAll('"', '""');
    const prefix = !isPhrase && isLast && PLAIN_TOKEN.test(text) && text.length >= 2 ? "*" : "";
    return `"${escaped}"${prefix}`;
  };

  const terms: string[] = [];
  const trTerms: string[] = [];
  const clauses: string[] = [];
  const matches = [...rawQuery.matchAll(/"([^"]+)"|“([^”]+)”|(\S+)/g)];

  for (let i = 0; i < matches.length; i++) {
    const m = matches[i]!;
    const isPhrase = m[1] !== undefined || m[2] !== undefined;
    const raw = (m[1] ?? m[2] ?? m[3] ?? "").trim();
    if (!raw) continue;
    const isLast = i === matches.length - 1;

    const srcFolded = applyKey(raw).replace(EDGE_PUNCT, "");
    const trFolded = foldTranslation(raw).replace(EDGE_PUNCT, "");
    if (srcFolded) terms.push(srcFolded);
    if (trFolded) trTerms.push(trFolded);

    const srcFts = srcFolded.replace(CJK_RUN, " $& ").replace(/\s+/gu, " ").trim();
    const trFts = trFolded.replace(CJK_RUN, " $& ").replace(/\s+/gu, " ").trim();

    if (column === "src") {
      if (srcFts) clauses.push(`src:${makeToken(srcFts, isPhrase, isLast)}`);
    } else if (column === "tr") {
      if (trFts) clauses.push(`tr:${makeToken(trFts, isPhrase, isLast)}`);
    } else if (srcFts && trFts) {
      const srcTok = makeToken(srcFts, isPhrase, isLast);
      const trTok = makeToken(trFts, isPhrase, isLast);
      clauses.push(srcTok === trTok ? srcTok : `(src:${srcTok} OR tr:${trTok})`);
    } else if (srcFts) {
      clauses.push(`src:${makeToken(srcFts, isPhrase, isLast)}`);
    } else if (trFts) {
      clauses.push(`tr:${makeToken(trFts, isPhrase, isLast)}`);
    }
  }

  // FTS5 does not allow implicit AND next to a parenthesized column alternative.
  return { terms, trTerms, ftsQuery: clauses.join(" AND ") };
}

/**
 * Produces an HTML snippet with `<mark>` around matched terms, trimmed to ~240 chars around the first hit.
 * Falls back to a plain leading excerpt if FTS matched a segmented/unsandhied form not literally present in `text`.
 */
export function highlightSnippet(
  text: string,
  terms: readonly string[],
  pack?: Pick<LanguagePack, "searchKey" | "searchContext">,
  maxChars = 240,
  wholeWords = false,
): string {
  const clean = text.replaceAll(SIDE_SEP, " ").replaceAll(UNIT_SEP, " ").replace(/\n+/g, " ").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  return renderHighlightedSnippet(clean, terms, {
    foldFn: pack ? pack.searchKey : foldTranslation,
    contextFn: pack?.searchContext,
    maxChars,
    wholeWords,
  });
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

// ---------------------------------------------------------------------------------------------------------------
// In-context morphology parsing drill helpers (language-agnostic over corpus-validated UD `morphs.ud`)

const INFLECTABLE_UPOS = new Set(["NOUN", "PROPN", "ADJ", "VERB", "AUX", "PRON", "DET", "NUM", "ADV"]);
const INFLECTION_FEATS = new Set([
  "Case",
  "Number",
  "Person",
  "Tense",
  "Aspect",
  "Mood",
  "Voice",
  "VerbForm",
  "Definite",
  "Strength",
  "HebBinyan",
  "HebConj",
]);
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
    if (!values.length) continue;
    let include = INFLECTION_FEATS.has(name);
    if (name === "Gender" && !isNoun) include = true;
    if (name === "Degree" && !(values.length === 1 && values[0] === "Pos")) include = true;
    if (!include) continue;

    // Skip pack-ignored or unmarked features so signatures match rendered `describeMorph().form`.
    if (name === "VerbForm" && values.length === 1 && values[0] === "Fin") continue;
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
 */
export function pickMorphDistractors(
  targetUd: string,
  candidates: readonly MorphChoiceCandidate[],
  options: { count?: number; rng?: () => number; labelOf?: (ud: string) => string } = {},
): MorphDrillChoice[] {
  const count = Math.max(1, options.count ?? 3);
  const rng = options.rng ?? Math.random;
  const labelOf = options.labelOf;
  const targetSig = inflectionSignature(targetUd);
  if (!targetSig) return [];
  const targetLabel = labelOf ? labelOf(targetUd) : "";
  if (labelOf && !targetLabel) return [];
  const targetRaw = parseMorph(targetUd).feats;

  // Keep the best representative UD string per distinct rendered label (or inflectional signature when no pack is supplied).
  const bestByKey = new Map<string, { ud: string; score: number }>();
  for (const cand of candidates) {
    const sig = inflectionSignature(cand.ud);
    if (!sig || sig.upos !== targetSig.upos || sig.key === targetSig.key) continue;
    const diff = featureDiffCount(targetSig.feats, sig.feats);
    if (diff === 0) continue;
    const label = labelOf ? labelOf(cand.ud) : "";
    if (labelOf && (!label || label === targetLabel)) continue;
    const candRaw = parseMorph(cand.ud).feats;
    const score =
      Math.abs(diff - 1.3) * 3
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
 * Selects target cells to blank/quiz from a `Paradigm` record, preferring cells containing
 * learner-saved/looked-up `priorityForms` and corpus-attested cells with distinct forms, and
 * populates each target with same-paradigm distractor forms for multiple-choice mode.
 */
export function buildParadigmDrill(
  paradigm: Paradigm,
  options: { maxTargets?: number; distractorCount?: number; rng?: () => number; priorityForms?: ReadonlySet<string> } = {},
): ParadigmClozeCell[] {
  if (paradigm.label?.toLowerCase().includes("indeclinable")) return [];
  const maxTargets = Math.max(1, options.maxTargets ?? 3);
  const distractorCount = Math.max(1, options.distractorCount ?? 3);
  const rng = options.rng ?? Math.random;
  const priorityForms = options.priorityForms;

  const allKeys = [...new Set([...Object.keys(paradigm.cells), ...Object.keys(paradigm.attested)])];
  interface RawCell {
    cellKey: string;
    forms: string[];
    acceptedForms: string[];
    attestedCount: number;
    primaryFold: string;
  }

  const cells: RawCell[] = [];
  const uniqueForms = new Map<string, string>(); // lowercased -> canonical display form

  for (const cellKey of allKeys) {
    const tableForms = (paradigm.cells[cellKey] ?? []).map((f) => f.trim()).filter(Boolean);
    const attestedMap = paradigm.attested[cellKey] ?? {};
    let attestedCount = 0;
    const attestedForms: string[] = [];
    for (const [form, count] of Object.entries(attestedMap)) {
      const clean = form.trim();
      if (!clean || count <= 0) continue;
      attestedCount += count;
      attestedForms.push(clean);
    }
    const forms = [...new Set(tableForms.length ? tableForms : attestedForms)];
    const acceptedForms = [...new Set([...tableForms, ...attestedForms])];
    if (!forms.length) continue;

    for (const f of forms) {
      const k = f.toLowerCase();
      if (!uniqueForms.has(k)) uniqueForms.set(k, f);
    }
    cells.push({
      cellKey,
      forms,
      acceptedForms,
      attestedCount,
      primaryFold: forms[0]!.toLowerCase(),
    });
  }

  // Need at least 2 distinct surface forms in the paradigm for a meaningful drill.
  if (uniqueForms.size < 2) return [];

  // Rank cells: saved/looked-up priority forms first, then attested forms, lightly jittered for variety.
  const ranked = cells
    .map((c) => {
      const hasPriority = Boolean(
        priorityForms?.size && c.acceptedForms.some((f) => priorityForms.has(f.toLowerCase())),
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
    const acceptedLower = new Set(c.acceptedForms.map((f) => f.toLowerCase()));
    const pool = allDistinctForms.filter((f) => !acceptedLower.has(f.toLowerCase()));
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

// ---------------------------------------------------------------------------------------------------------------
// Grammar the learner tracks across all words (`user.db` `grammar`): "the optative", "the dative", "the aorist".
// A feature key is a canonical UD feature subset, e.g. "Mood=Opt", "Voice=Mid,Pass" or "Aspect=|Tense=Past",
// where an empty value means the feature must be absent (the Greek aorist is Tense=Past without Aspect).

/** Inflectional features offered for tracking, in reading order. Aspect travels with Tense: tense names combine both. */
const GRAMMAR_FEATS = [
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
  "Strength",
  "HebBinyan",
  "HebConj",
] as const;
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

/** The heading a key files under in pickers: "Tense" for tense keys (with their Aspect), else the feature name. */
export function grammarDimension(key: string): string {
  const names = Object.keys(parseGrammarKey(key));
  return names.includes("Tense") ? "Tense" : (names[0] ?? "");
}

/**
 * Grammar feature keys a UD analysis carries, one per inflectional dimension. Unmarked values (finite verb form,
 * positive degree) and a noun's own gender are not inflections a learner tracks.
 */
export function grammarFeaturesOf(ud: string): string[] {
  const { upos, feats } = parseMorph(ud);
  if (!INFLECTABLE_UPOS.has(upos)) return [];
  const isNoun = upos === "NOUN" || upos === "PROPN";
  const keys: string[] = [];
  for (const name of GRAMMAR_FEATS) {
    const values = feats[name];
    if (!values?.length) continue;
    if (name === "Aspect" && feats.Tense?.length) continue;
    if (name === "Gender" && isNoun) continue;
    if (name === "VerbForm" && values.length === 1 && values[0] === "Fin") continue;
    if (name === "Degree" && values.length === 1 && values[0] === "Pos") continue;
    keys.push(formatGrammarKey(name === "Tense" ? { Aspect: feats.Aspect ?? [], Tense: values } : { [name]: values }));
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
  // Probe PRON first for bare Number so packs that mark unmarked nominal state (e.g. Hebrew "singular absolute") yield pure number labels.
  const probeClasses = verbal
    ? ["VERB"]
    : Object.keys(pairs).length === 1 && "Number" in pairs
      ? ["PRON", "ADJ", "NOUN"]
      : ["ADJ", "NOUN", "PRON"];
  for (const upos of probeClasses) {
    try {
      const d = describe(formatMorph({ upos, feats }));
      labelled = true;
      const label = [d.form, ...d.props].join(" ").replace(/,/g, "").replace(/\s+/g, " ").trim();
      if (label) return label;
    } catch {
      // The pack does not label this feature on this word class; try the next.
    }
  }
  return labelled ? "" : null;
}

/** Next state of a cycling status control (lexicon rows, grammar chips): new → learning → known → new. */
export function nextVocabStatus(current: VocabStatus): VocabStatus {
  return current === VOCAB_NEW ? VOCAB_LEARNING : current === VOCAB_LEARNING ? VOCAB_KNOWN : VOCAB_NEW;
}

/** The tracked features still being learned, the ones the reader marks in the text. */
export function learningGrammarKeys(statuses: Readonly<Record<string, VocabStatus>>): string[] {
  return Object.keys(statuses).filter((key) => statuses[key] === VOCAB_LEARNING);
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

/** Trims a trailing partial word left behind by a fixed-length `" …"` passage preview slice (e.g. `"shie …"`). */
export function snapPreviewEllipsis(text: string): string {
  if (!text.endsWith(" …")) return text;
  const body = text.slice(0, -2);
  if (body.length < 180) return text;
  const lastSpace = body.lastIndexOf(" ");
  if (lastSpace < Math.floor(body.length * 0.6)) return text;
  const tail = body.slice(lastSpace + 1);
  if (/[.!?؟।,:;]$/.test(tail) || /\p{Script=Han}/u.test(tail)) return text;
  return `${body.slice(0, lastSpace).trimEnd()} …`;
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
