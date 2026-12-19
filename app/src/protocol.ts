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
import type { SyncItem } from "../../src/lib/sync-wire";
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
  /** 1-based index of this pack within the current install batch. */
  packIndex?: number;
  /** Total number of packs to install in this batch. */
  packCount?: number;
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
  learning: number;
}

export interface WorkSummary {
  id: number;
  slug: string;
  meta: PackedWorkMeta;
  rowCount: number;
  /** Some row has words to click: front matter and untranslated tables have none. */
  hasWordHelp: boolean;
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
  /** Grammar feature key (study.ts `grammarFeaturesOf`) -> status, for the features the learner tracks. */
  grammar: Record<string, VocabStatus>;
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

/** A word of one stretch of a work, for learning before reading it. */
export interface SectionWord {
  lemmaId: number;
  lemma: string;
  homograph: string;
  /** The lemma's own analysis, for its word class label. */
  morph: string;
  gloss: string;
  /** Occurrences in the section. */
  sectionCount: number;
  /** Occurrences in the whole reader. */
  count: number;
}

export interface SectionVocab {
  /** Running words (tokens with an analysis) in the section. */
  tokens: number;
  /** Most frequent in the section first. */
  words: SectionWord[];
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

/** A word card asks what the word means here; a form card asks how to parse this form of it. */
export type CardKind = "word" | "form";

export interface SavedCardRecord {
  id: number;
  lang: string;
  lemma: string;
  homograph: string;
  corpusId: string;
  workSlug: string;
  cite: string;
  tokIdx: number;
  kind: CardKind;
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

/** A word the learner has marked or looked up, as it occurs in one reader. */
export interface MyWordRow {
  lemmaId: number;
  lemma: string;
  homograph: string;
  upos: string;
  /** The lemma's own analysis, for its word class label. */
  morph: string;
  gloss: string;
  count: number;
  status: VocabStatus;
  lookups: number;
  updatedAt: number;
  /** Works of this reader the word occurs in. */
  workSlugs: string[];
}

export interface MyCardRow {
  card: SavedCardRecord;
  lemmaId: number | null;
  gloss: string;
  workTitle: string;
  workAbbr: string;
  workLevels: PackedWorkMeta["levels"];
  /** Null when the card's passage is not installed. */
  excerpt: TokenExcerpt | null;
}

/** Everything the learner has collected in one reader's language: words, tracked grammar and review cards. */
export interface MyWordsData {
  readerId: string;
  langCode: string;
  langName: string;
  langDir?: "rtl";
  site: PackedSiteMeta;
  works: { slug: string; title: string }[];
  words: MyWordRow[];
  grammar: { feat: string; status: VocabStatus; updatedAt: number }[];
  cards: MyCardRow[];
}

/** One occurrence whose reading carries every searched grammar feature. */
export interface FormSearchHit {
  workSlug: string;
  workTitle: string;
  workAbbr: string;
  workLevels: PackedWorkMeta["levels"];
  rowCite: string;
  excerpt: TokenExcerpt;
  lemmaId: number;
  lemma: string;
  gloss: string;
  morph: string;
}

export interface FormSearchResponse {
  total: number;
  hits: FormSearchHit[];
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

/** Cards saved in a work this device has not downloaded, which review cannot show until it is. */
export interface CardsElsewhere {
  corpusId: string;
  workSlug: string;
  count: number;
}

export interface ReviewQueueResult {
  items: DueReviewItem[];
  totalSaved: number;
  dueCount: number;
  elsewhere: CardsElsewhere[];
}

export interface WorkCoverageStats {
  workId: number;
  workSlug: string;
  workTitle: string;
  workAbbr: string;
  collection: string;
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

export type StorageResumeResult =
  | { status: "ready"; boot: BootInfo }
  | { status: "locked" }
  | { status: "paused" };

export interface WorkerMethods {
  boot: (args: { waitForLock: boolean }) => BootInfo;
  /** Close every DB and release OPFS handles so another tab or page can take them; returns whether OPFS was released. */
  pauseStorage: () => boolean;
  /** Reacquire paused OPFS handles or upgrade from a locked in-memory boot without reloading the worker. */
  resumeStorage: (args: { waitForLock: boolean }) => StorageResumeResult;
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
    siteFile?: string;
    siteSha256?: string;
  }) => InstalledPackRecord[];
  removeReader: (args: { readerId: string; packId: string }) => InstalledPackRecord[];
  removeCollection: (args: { readerId: string; collectionId: string; packId: string }) => InstalledPackRecord[];
  getReaderHome: (args: { readerId: string; packId: string }) => ReaderHomeData;
  getWorkMeta: (args: { readerId: string; packId: string; slug: string }) => WorkMetaData;
  getWorkRows: (args: { readerId: string; slug: string; startOrd: number; limit: number }) => WorkRowsChunk;
  findRowOrd: (args: { readerId: string; slug: string; cite: string }) => { ord: number; cite: string; line?: number } | null;
  /** Words of the rows with `fromOrd <= ord < toOrd`. */
  getSectionVocab: (args: { readerId: string; slug: string; fromOrd: number; toOrd: number }) => SectionVocab;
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
    statusFilter: "all" | "new" | "learning" | "known";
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
    /** Rows to skip before the page: the hits already shown. */
    offset?: number;
  }) => SearchResponse;
  setVocabStatus: (args: { lang: string; lemma: string; homograph: string; status: VocabStatus }) => VocabStateRecord;
  getGrammarStatuses: (args: { lang: string }) => Record<string, VocabStatus>;
  /** `VOCAB_NEW` stops tracking the feature. */
  setGrammarStatus: (args: { lang: string; feat: string; status: VocabStatus }) => void;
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
    kind: CardKind;
    morphUd: string | null;
    userNote?: string | null;
  }) => { card: SavedCardRecord; dueReviewCount: number };
  deleteCard: (args: { cardId: number }) => { dueReviewCount: number };
  setCardNote: (args: { cardId: number; note: string }) => void;
  getMyWords: (args: { readerId: string }) => MyWordsData;
  /** Unambiguous grammar feature keys attested in the reader's analyses, for pickers. */
  getGrammarInventory: (args: { readerId: string }) => string[];
  searchForms: (args: {
    readerId: string;
    feats: string[];
    workSlug?: string;
    upos?: string[];
    wordStatus?: "any" | "new" | "learning" | "known";
    offset: number;
    limit: number;
  }) => FormSearchResponse;
  getDueReviews: (args: { lang?: string; limit?: number; includeAll?: boolean }) => ReviewQueueResult;
  submitReview: (args: { cardId: number; rating: ReviewRating }) => ReviewUpdate & { dueReviewCount: number };
  getStudyPassages: (args: { readerId: string; packId: string; workSlug?: string; limit?: number }) => StudyPassageHit[];
  getWorkCoverage: (args: { readerId: string; workSlug?: string; includePassages?: boolean }) => WorkCoverageStats[];
  getMorphDrills: (args: {
    readerId: string;
    workSlug?: string;
    upos?: string[];
    vocabFocus?: "known" | "learning" | "all";
    /** Grammar feature keys; when given, every prompt carries at least one of them (all of them with `grammarAll`). */
    grammar?: string[];
    grammarAll?: boolean;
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
  /** What changed since the last push, the server cursor, and the time the next push starts from once this one is through. */
  getSyncChanges: () => { cursor: number; through: number; items: SyncItem[] };
  /** Merges pulled items and records their cursor; after a sync's last push, also how far its changes reached. */
  applySyncItems: (args: { items: SyncItem[]; cursor: number; pushedThrough?: number }) => { changed: number; dueReviewCount: number };
  /** Forgets the sync position: the next sync pushes every change and pulls every item. */
  resetSync: () => void;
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
