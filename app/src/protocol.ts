// Typed RPC protocol between the main UI thread (app/src/db.client.ts) and the SQLite Web Worker (app/src/db.worker.ts).
import type { SourceUnit, TextUnit } from "../../scripts/core/types";
import type { DictHit } from "../../src/lib/dict";
import type {
  CatalogCollection,
  CatalogLanguage,
  CatalogReader,
  PackedSiteMeta,
  PackedWorkMeta,
  TokenExcerpt,
} from "../../src/lib/pack-codec";
import type { Paradigm } from "../../src/lib/paradigm";
import type { BulkVocabChange, ParadigmClozeCell, ReviewRating, ReviewUpdate, VocabStatus } from "./study";

export interface InstalledPackRecord {
  file: string;
  kind: "corpus" | "lang";
  packId: string;
  sha256: string;
  bytes: number;
  installedAt: number;
  /** Installed collection SHA-256 map (`collectionId -> sha256`) for collection-split corpus packs. */
  collections?: Record<string, string>;
}

export interface BootInfo {
  storageMode: "opfs" | "memory";
  storageReason?: "locked" | "unsupported";
  sqliteVersion: string;
  installed: InstalledPackRecord[];
  dueReviewCount: number;
  latestProgress: ProgressRecord | null;
  recentProgress: ProgressRecord[];
}

export interface InstallProgress {
  file: string;
  phase: "download" | "decompress" | "verify" | "import" | "done";
  loaded: number;
  total: number;
}

export interface ProgressRecord {
  corpusId: string;
  workSlug: string;
  lastCite: string;
  furthestOrd: number;
  updatedAt: number;
}

export interface BookmarkRecord {
  corpusId: string;
  workSlug: string;
  cite: string;
  label: string | null;
  createdAt: number;
}

export interface VocabSummary {
  totalLemmas: number;
  known: number;
  familiar: number;
  learning: number;
}

export interface WorkSummary {
  id: number;
  slug: string;
  meta: PackedWorkMeta;
  rowCount: number;
  progress: ProgressRecord | null;
}

export interface ReaderHomeData {
  readerId: string;
  packId: string;
  langCode: string;
  langName: string;
  langDir?: "rtl";
  ftsIncluded: boolean;
  site: PackedSiteMeta;
  works: WorkSummary[];
  vocab: VocabSummary;
  bookmarks: BookmarkRecord[];
}

export interface OutlineEntry {
  cite: string;
  ord: number;
  num: string;
  text: string;
}

export interface WorkMetaData {
  readerId: string;
  packId: string;
  langCode: string;
  langName: string;
  langDir?: "rtl";
  site: PackedSiteMeta;
  workId: number;
  work: PackedWorkMeta;
  works: { id: number; slug: string; abbr: string; title: string; english: string; collection: string; levels: PackedWorkMeta["levels"] }[];
  rowCount: number;
  activeSideIds: string[];
  outline: OutlineEntry[];
  progress: ProgressRecord | null;
  bookmarkedCites: string[];
  /** Corpus-local lemmaId -> VocabStatus (for non-zero statuses only, keeping payloads tiny). */
  vocabStatuses: Record<number, VocabStatus>;
}

export interface AnalysisSummary {
  id: number;
  lemmaId: number;
  lemma: string;
  homograph: string;
  morph: string;
  src: "e" | "a" | "w" | "n";
  seg: string | null;
  count: number;
}

export interface DecodedRow {
  id: number;
  ord: number;
  cite: string;
  continues: boolean;
  sourceUnits: Omit<SourceUnit, "key">[];
  translationSides: Omit<TextUnit, "key">[][];
}

export interface WorkRowsChunk {
  rows: DecodedRow[];
  /** Corpus-wide analysis records referenced by tokens in this chunk. */
  analyses: Record<number, AnalysisSummary>;
}

export interface VocabStateRecord {
  lang: string;
  lemma: string;
  homograph: string;
  status: VocabStatus;
  lookups: number;
  dueAt: number | null;
  stability: number | null;
  difficulty: number | null;
  updatedAt: number | null;
}

export interface SavedCardRecord {
  id: number;
  lang: string;
  lemma: string;
  homograph: string;
  corpusId: string;
  workSlug: string;
  cite: string;
  tokIdx: number;
  morphUd: string | null;
  userNote: string | null;
  dueAt: number | null;
  stability: number | null;
  difficulty: number | null;
  reviewedAt: number | null;
  createdAt: number;
}

export interface WordLookupResult {
  analyses: AnalysisSummary[];
  /** Keyed by lemma text. */
  dicts: Record<string, DictHit | null>;
  /** Compound part dictionaries keyed by part text. */
  partDicts: Record<string, DictHit | null>;
  /** Keyed by lemma text. */
  paradigms: Record<string, Paradigm[]>;
  /** Keyed by `${lemma}\0${homograph}`. */
  vocab: Record<string, VocabStateRecord>;
  /** Existing saved cards for the shown lemmas in this corpus. */
  cards: SavedCardRecord[];
}

export interface LexiconRow {
  id: number;
  lemma: string;
  homograph: string;
  upos: string;
  morph: string;
  gloss: string;
  count: number;
  status: VocabStatus;
  lookups: number;
}

export interface LexiconPage {
  total: number;
  filtered: number;
  totalOccurrences: number;
  rows: LexiconRow[];
}

export interface ConcordanceHit {
  workSlug: string;
  workTitle: string;
  workAbbr: string;
  workLevels: PackedWorkMeta["levels"];
  rowCite: string;
  excerpt: TokenExcerpt;
  probable: boolean;
}

export interface LemmaDetailData {
  readerId: string;
  packId: string;
  langCode: string;
  langName: string;
  langDir?: "rtl";
  site: PackedSiteMeta;
  lemma: {
    id: number;
    lemma: string;
    fold: string;
    homograph: string;
    classes: string[];
    upos: string;
    morph: string;
    gloss: string;
    count: number;
  };
  vocab: VocabStateRecord;
  dict: DictHit | null;
  partDicts: Record<string, DictHit | null>;
  paradigms: Paradigm[];
  byWork: { slug: string; title: string; count: number }[];
  totalPostings: number;
  concordance: ConcordanceHit[];
  cards: SavedCardRecord[];
}

export interface SearchResultHit {
  workSlug: string;
  workTitle: string;
  workAbbr: string;
  collection: string;
  cite: string;
  srcText: string;
  trText: string | null;
}

export interface SearchResponse {
  total: number;
  hits: SearchResultHit[];
  usedFts: boolean;
}

export interface StudyPassageHit {
  workSlug: string;
  workTitle: string;
  workAbbr: string;
  workLevels: PackedWorkMeta["levels"];
  cite: string;
  ord: number;
  srcPreview: string;
  trPreview: string | null;
  totalLemmas: number;
  knownLemmas: number;
  coverage: number;
  unknownLemmas: { id: number; lemma: string; gloss: string }[];
}

export interface DueReviewItem {
  card: SavedCardRecord;
  vocab: VocabStateRecord;
  lemmaId: number | null;
  workTitle: string;
  workAbbr: string;
  workLevels: PackedWorkMeta["levels"];
  excerpt: TokenExcerpt;
  translation: string | null;
  gloss: string;
  langCode: string;
  langName: string;
  langDir?: "rtl";
  packId: string;
}

export interface ReviewQueueResult {
  items: DueReviewItem[];
  totalSaved: number;
  dueCount: number;
}

export interface WorkCoverageStats {
  workId: number;
  workSlug: string;
  workTitle: string;
  workAbbr: string;
  collection: string;
  uniqueLemmas: number;
  knownUnique: number;
  familiarUnique: number;
  learningUnique: number;
  totalTokens: number;
  knownTokens: number;
  tokenCoverage: number;
  lemmaCoverage: number;
  eligibleRows: number;
  fluentRows: number;
  iPlusOneRows: number;
}

export interface MorphDrillItem {
  workSlug: string;
  workTitle: string;
  workAbbr: string;
  workLevels: PackedWorkMeta["levels"];
  rowCite: string;
  ord: number;
  tokIdx: number;
  excerpt: TokenExcerpt;
  translation: string | null;
  lemmaId: number;
  lemma: string;
  homograph: string;
  gloss: string;
  upos: string;
  morph: string;
  sameLemmaMorphs: string[];
  vocabStatus: VocabStatus;
}

export interface MorphDrillSet {
  items: MorphDrillItem[];
  morphsByUpos: Record<string, string[]>;
}

export interface ParadigmDrillItem {
  lemmaId: number;
  lemma: string;
  homograph: string;
  gloss: string;
  upos: string;
  vocabStatus: VocabStatus;
  paradigm: Paradigm;
  targets: ParadigmClozeCell[];
}

export interface WorkerMethods {
  boot: () => BootInfo;
  installReader: (args: {
    reader: CatalogReader;
    language: CatalogLanguage;
    packsBaseUrl: string;
    /** When true on a collection-split reader, updates only already-installed collections (plus language pack). */
    onlyInstalled?: boolean;
  }) => InstalledPackRecord[];
  installCollection: (args: {
    readerId: string;
    collection: CatalogCollection;
    language: CatalogLanguage;
    packsBaseUrl: string;
  }) => InstalledPackRecord[];
  removeReader: (args: { readerId: string; packId: string }) => InstalledPackRecord[];
  removeCollection: (args: { readerId: string; collectionId: string; packId: string }) => InstalledPackRecord[];
  getReaderHome: (args: { readerId: string; packId: string }) => ReaderHomeData;
  getWorkMeta: (args: { readerId: string; packId: string; slug: string }) => WorkMetaData;
  getWorkRows: (args: { readerId: string; slug: string; startOrd: number; limit: number }) => WorkRowsChunk;
  findRowOrd: (args: { readerId: string; slug: string; cite: string }) => { ord: number; cite: string; line?: number } | null;
  lookupWord: (args: {
    readerId: string;
    packId: string;
    workSlug: string;
    cite: string;
    tokIdx: number;
    analysisIds: number[];
    recordLookup: boolean;
  }) => WordLookupResult;
  getNote: (args: { readerId: string; workSlug: string; key: string }) => string;
  getLexicon: (args: {
    readerId: string;
    packId: string;
    query: string;
    queryKey?: string;
    queryFold?: string;
    sort: "freq" | "alpha";
    statusFilter: "all" | "new" | "learning" | "familiar" | "known";
    offset: number;
    limit: number;
  }) => LexiconPage;
  getLemmaDetail: (args: {
    readerId: string;
    packId: string;
    lemmaId: number;
    concOffset: number;
    concLimit: number;
  }) => LemmaDetailData;
  searchCorpus: (args: {
    readerId: string;
    ftsQuery: string;
    rawTerms: string[];
    trTerms?: string[];
    sideFilter: "all" | "src" | "tr";
    collection: string;
    limit: number;
  }) => SearchResponse;
  setVocabStatus: (args: { lang: string; lemma: string; homograph: string; status: VocabStatus }) => VocabStateRecord;
  bulkSetVocabStatus: (args: {
    readerId: string;
    status?: VocabStatus;
    onlyNew?: boolean;
    lemmaIds?: number[];
    workSlug?: string;
    cite?: string;
    restore?: { lemmaId: number; status: VocabStatus }[];
  }) => { changes: BulkVocabChange[] };
  saveProgress: (args: { corpusId: string; workSlug: string; cite: string; ord: number }) => void;
  toggleBookmark: (args: { corpusId: string; workSlug: string; cite: string; label?: string }) => boolean;
  saveCard: (args: {
    lang: string;
    lemma: string;
    homograph: string;
    corpusId: string;
    workSlug: string;
    cite: string;
    tokIdx: number;
    morphUd: string | null;
    userNote?: string | null;
  }) => { card: SavedCardRecord; dueReviewCount: number };
  deleteCard: (args: { cardId: number }) => { dueReviewCount: number };
  getDueReviews: (args: { lang?: string; limit?: number; includeAll?: boolean }) => ReviewQueueResult;
  submitReview: (args: { cardId: number; rating: ReviewRating }) => ReviewUpdate & { dueReviewCount: number };
  getStudyPassages: (args: { readerId: string; packId: string; workSlug?: string; limit?: number }) => StudyPassageHit[];
  getWorkCoverage: (args: { readerId: string; workSlug?: string; includePassages?: boolean }) => WorkCoverageStats[];
  getMorphDrills: (args: {
    readerId: string;
    workSlug?: string;
    upos?: string[];
    vocabFocus?: "known" | "learning" | "all";
    limit?: number;
    seed?: number;
  }) => MorphDrillSet;
  getParadigmDrills: (args: {
    readerId: string;
    packId: string;
    lemmaId?: number;
    kind?: string;
    vocabFocus?: "learning" | "known" | "frequent" | "all";
    cellsPerParadigm?: number;
    limit?: number;
    seed?: number;
  }) => ParadigmDrillItem[];
  exportUserDb: () => Uint8Array;
  importUserDb: (args: { bytes: Uint8Array }) => BootInfo;
}

export type WorkerMethodName = keyof WorkerMethods;

export interface RpcRequest<K extends WorkerMethodName = WorkerMethodName> {
  id: number;
  method: K;
  args: Parameters<WorkerMethods[K]>[0];
}

export type RpcResponse =
  | { id: number; ok: true; result: unknown }
  | { id: number; ok: false; error: string }
  | { event: "progress"; progress: InstallProgress };
