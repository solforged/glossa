// Typed RPC protocol between the main UI thread (app/src/db.client.ts) and the SQLite Web Worker (app/src/db.worker.ts).
import type { SourceUnit, TextUnit } from "../../scripts/core/types";
import type { DictHit } from "../../src/lib/dict";
import type {
  CatalogCollection,
  CatalogLanguage,
  CatalogReader,
  PackedSiteMeta,
  PackedWorkMeta,
  SpanExcerpt,
  TokenExcerpt,
} from "../../src/lib/pack-codec";
import type { Paradigm } from "../../src/lib/paradigm";
import type { SyncItem } from "../../src/lib/sync-wire";
import type { TextQuote } from "./anchors";
import type { HighlightReviewState, SpanTokenInput } from "./highlights";
import type { BulkVocabChange, ParadigmClozeCell, ReviewItemKind, ReviewRating, ReviewUpdate, TypedTerm, UpcomingReviews, VocabStatus } from "./study";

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

/**
 * Why the worker runs from memory: another tab holds offline storage, the browser has none, or it has storage but the
 * saved progress in it could not be opened.
 */
export type StorageReason = "locked" | "unsupported" | "unreadable";

export interface BootInfo {
  storageMode: "opfs" | "memory";
  storageReason?: StorageReason;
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

/** A work with a saved place, as the home page lists it. */
export interface ReadingRecord extends ProgressRecord {
  /** Rows in the work, so furthestOrd reads as a share of it; null while the work is not on this device. */
  rows: number | null;
  finished: boolean;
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
  /** How many headings stand over this one; absent at the top. */
  depth?: number;
  /** In a work with headings, a division without one of its own, listed by its opening words. */
  plain?: true;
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
  works: {
    id: number; slug: string; abbr: string; title: string; english: string; collection: string; group: string;
    levels: PackedWorkMeta["levels"];
  }[];
  rowCount: number;
  activeSideIds: string[];
  outline: OutlineEntry[];
  progress: ProgressRecord | null;
  bookmarkedCites: string[];
  /** Corpus-local lemmaId -> VocabStatus (for non-zero statuses only, keeping payloads tiny). */
  vocabStatuses: Record<number, VocabStatus>;
  /** Grammar feature key (study.ts `grammarFeaturesOf`) -> status, for the features the learner tracks. */
  grammar: Record<string, VocabStatus>;
  /** Saved phrase/passage highlights in this work with resolved row ordinals. */
  highlights: WorkHighlightRecord[];
  /** Distinct highlight tags already used in this language, for datalist autocomplete. */
  highlightTags: string[];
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
  /** Optional citation reading (e.g. Classical Chinese pinyin prefix from `lemmas.gloss`). */
  reading?: string;
  /** The word in its own script, where the line prints it in another (an Akkadian word's cuneiform). */
  signs?: string;
}

export interface DecodedRow {
  id: number;
  ord: number;
  cite: string;
  continues: boolean;
  sourceUnits: Omit<SourceUnit, "key">[];
  translationSides: Omit<TextUnit, "key">[][];
}

/** A passage as another edition has it: its row's original text, line by line. */
export interface EditionPassage {
  cite: string;
  lines: string[];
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
  quote: TextQuote | null;
  /** False when the text on this device no longer has the quoted words, so `cite` and `tokIdx` point at nothing. */
  placed: boolean;
}

export interface HighlightRecord {
  id: string;
  lang: string;
  corpusId: string;
  workSlug: string;
  startCite: string;
  startTok: number;
  endCite: string;
  endTok: number;
  note: string | null;
  tags: string[];
  reviewState: HighlightReviewState;
  dueAt: number | null;
  stability: number | null;
  difficulty: number | null;
  reviewedAt: number | null;
  createdAt: number;
  quote: TextQuote | null;
  /** As on SavedCardRecord, for the start and end anchors. */
  placed: boolean;
  /** The translation side the phrase is on, or null for the original. There `startTok` and `endTok` number its words. */
  side: string | null;
}

/** A highlight enriched with resolved row ordinals inside its work for O(1) reader rendering. */
export interface WorkHighlightRecord extends HighlightRecord {
  startOrd: number;
  endOrd: number;
}

export interface SpanBreakdownData {
  excerpt: SpanExcerpt;
  translation: string | null;
  /** The passage the row-level `translation` covers ("Il. 1.1–32"), absent when there is no translation. */
  translationRef?: string;
  tokens: SpanTokenInput[];
  /** Lemma statuses for tokens in the span (`lemmaId -> VocabStatus`). */
  vocabStatuses: Record<number, VocabStatus>;
  startOrd: number;
  endOrd: number;
}

/** Something the learner saved at a passage, with where it is: a phrase, the note on a word card, or a bookmark. */
export type NoteEntry = {
  readerId: string;
  lang: string;
  workSlug: string;
  /** The slug, with no `workLevels`, when the edition is not on this device. */
  workTitle: string;
  workAbbr: string;
  workLevels: PackedWorkMeta["levels"];
  cite: string;
  endCite: string;
  /** The words it was saved on; for a bookmark the opening of its passage. */
  quote: string | null;
  /** A phrase's or card's note, or a bookmark's label. */
  note: string | null;
  tags: string[];
  /** "source", or the translation side a phrase was saved on. */
  side: string;
  /** False when the text on this device no longer has the quoted words. */
  placed: boolean;
  createdAt: number;
} & (
  | {
    kind: "highlight";
    highlightId: string;
    highlight: HighlightRecord;
    /** The words of the original in their line; null for a phrase on a translation. */
    excerpt: SpanExcerpt | null;
    translation: string | null;
    translationRef?: string;
  }
  | { kind: "card"; highlightId?: undefined; cardId: number; lemma: string }
  | { kind: "bookmark"; highlightId?: undefined }
);

/** Where in a text a word was met: a review card for it shows this line. */
export interface WordPlace {
  corpusId: string;
  workSlug: string;
  cite: string;
  tokIdx: number;
  morphUd: string | null;
}

/** A word's review begun while reading: when its first card is due (a later day once the daily cap is reached). */
export interface StartedReview {
  dueAt: number;
  dueReviewCount: number;
  /** The cards this lookup created, for Undo. */
  cardIds: number[];
}

export interface WordLookupResult {
  analyses: AnalysisSummary[];
  /** Keyed by lemma text. */
  dicts: Record<string, DictHit | null>;
  /** Compound part dictionaries keyed by part text. */
  partDicts: Record<string, DictHit | null>;
  /** Keyed by lemma text. */
  paradigms: Record<string, Paradigm[]>;
  /** Keyed by `${lemma}\0${homograph}`, after this lookup (a second lookup of an untouched word makes it Learning when `learnOnRepeat`). */
  vocab: Record<string, VocabStateRecord>;
  /** Cards for the shown lemmas across the language, including any created by this lookup. */
  cards: SavedCardRecord[];
  /** Present when this lookup started a Learning word's review, with a card at this passage. */
  review?: StartedReview;
}

export interface ReferenceScope {
  /** Anchor edition; numeric lemma IDs in the request belong to this reader. */
  readerId: string;
  /** For language-wide results, all installed editions in display order. */
  readerIds?: string[];
  /** A collection in the anchor edition, or "all" for whole editions. */
  collection: string;
}

export interface LexiconRow {
  readerId: string;
  id: number;
  lemma: string;
  homograph: string;
  upos: string;
  morph: string;
  gloss: string;
  count: number;
  status: VocabStatus;
  /** The word has a review card, so its status control cannot return it to New. */
  hasCards: boolean;
  lookups: number;
}

export interface LexiconPage {
  total: number;
  filtered: number;
  totalOccurrences: number;
  rows: LexiconRow[];
}

export interface ConcordanceHit {
  readerId: string;
  workSlug: string;
  workTitle: string;
  workAbbr: string;
  workLevels: PackedWorkMeta["levels"];
  rowCite: string;
  tokIdx: number;
  morph: string;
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
  byWork: { readerId: string; slug: string; title: string; count: number }[];
  totalPostings: number;
  concordance: ConcordanceHit[];
  cards: SavedCardRecord[];
}

/** One search of one edition: all of it, or one of its collections. */
export interface SearchArgs {
  readerId: string;
  /** A collection, or "all" for the whole edition. */
  collection: string;
  /** As typed: each edition folds it with its own language's spelling. */
  query: string;
  side: "all" | "src" | "tr";
}

/** A work a search found something in. */
export interface SearchWork {
  slug: string;
  title: string;
  collection: string;
  passages: number;
  notes: number;
}

export interface SearchPassageHit {
  /** Citation of the matched word: its line in numbered verse, else its row. */
  cite: string;
  /** That word as printed: in the original, or in the translation where it matched better. */
  word?: string;
  srcText: string;
  trText: string | null;
  /** The words of the original that match, as printed: an edition's segmented readings are known only to its database. */
  marks: string[];
}

export interface SearchNoteHit {
  /** The passage that calls the footnote. */
  cite: string;
  /** `text` is the footnote's words, or of one printed in two languages the paragraph matched, in `lang` if it says. */
  note: { key: string; text: string; lang?: string };
}

/** A page of one work's matches, in reading order. */
export interface SearchWorkHits {
  hits: (SearchPassageHit | SearchNoteHit)[];
  workAbbr: string;
  workLevels: PackedWorkMeta["levels"];
  srcLabel?: string;
  trSide?: PackedSiteMeta["sides"][number];
  /** The query's words, for marking what they find in the translation and the footnotes. */
  typed: TypedTerm[];
}

/** A word the learner has marked or looked up, as it occurs in a language's editions on the device. */
export interface MyWordRow {
  /** The word's glossary entry: in the first edition, in the order asked for, whose texts have it. */
  readerId: string;
  lemmaId: number;
  lemma: string;
  homograph: string;
  upos: string;
  /** The lemma's own analysis, for its word class label. */
  morph: string;
  gloss: string;
  /** Occurrences across the editions. */
  count: number;
  status: VocabStatus;
  lookups: number;
  updatedAt: number;
  /** Works the word occurs in, as `<readerId>/<slug>`. */
  works: string[];
}

export interface MyCardRow {
  card: SavedCardRecord;
  /** Known word cards stay saved for practice but do not come due. */
  inReview: boolean;
  lemmaId: number | null;
  gloss: string;
  workTitle: string;
  workAbbr: string;
  workLevels: PackedWorkMeta["levels"];
  /** Null when the card's passage is not installed. */
  excerpt: TokenExcerpt | null;
}

/** Everything the learner has collected in one language, across its editions: words, tracked grammar and review cards. */
export interface MyWordsData {
  langCode: string;
  langName: string;
  langDir?: "rtl";
  editions: { readerId: string; name: string; works: { slug: string; title: string }[] }[];
  words: MyWordRow[];
  grammar: { feat: string; status: VocabStatus; updatedAt: number }[];
  cards: MyCardRow[];
}

/** A language's share of what the learner has collected, for the Words and Review indexes. Words count without
 *  regard to which editions are on the device; due counts only cards whose passage is. */
export interface LanguageSummary extends UpcomingReviews {
  lang: string;
  learning: number;
  known: number;
  lookedUp: number;
  cards: number;
  highlights: number;
  /** Word and form cards in review plus active phrases, due now: the number the top bar's Review badge adds up. */
  due: number;
  /** Of `due`, the phrases. */
  duePhrases: number;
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
  itemKind: "card";
  card: SavedCardRecord;
  vocab: VocabStateRecord;
  lemmaId: number | null;
  workTitle: string;
  workAbbr: string;
  workLevels: PackedWorkMeta["levels"];
  excerpt: TokenExcerpt;
  translation: string | null;
  translationRef?: string;
  gloss: string;
  langCode: string;
  langName: string;
  langDir?: "rtl";
  packId: string;
  /** Matched morphological segment from `tok.analyses`, when present (e.g. Arabic vocalized `الحَضَرِ`). */
  seg?: string;
  /** True when the token combines multiple distinct edition segments (proclitic/enclitic/sandhi). */
  isCompound?: boolean;
  /** Dictionary reading metadata (e.g. Chinese pinyin/MC, Arabic root). */
  reading?: string;
}

export interface DueHighlightReviewItem {
  itemKind: "highlight";
  highlight: HighlightRecord;
  workTitle: string;
  workAbbr: string;
  workLevels: PackedWorkMeta["levels"];
  excerpt: SpanExcerpt;
  translation: string | null;
  translationRef?: string;
  langCode: string;
  langName: string;
  langDir?: "rtl";
  packId: string;
}

export type ReviewQueueItem = DueReviewItem | DueHighlightReviewItem;

export interface HighlightReviewSnapshot {
  highlightId: string;
  reviewState: HighlightReviewState;
  dueAt: number | null;
  stability: number | null;
  difficulty: number | null;
  reviewedAt: number | null;
  changedAt: number;
}

export interface ReviewTagFacet {
  tag: string;
  due: number;
  total: number;
}

/** Per-reader installed card counts returned by `getDueReviews` for `#/review` filtering. */
export interface ReviewFacet {
  lang: string;
  corpusId: string;
  due: number;
  total: number;
}

/** Previous scheduling and promoted status values returned by `submitReview` for sync-safe undo. */
export interface ReviewSnapshot {
  cardId: number;
  /** Stable across devices, unlike an id that SQLite may reuse after a deletion. */
  cardKey: string;
  dueAt: number | null;
  stability: number | null;
  difficulty: number | null;
  reviewedAt: number | null;
  /** Pre-rating `vocab.status` when a word card changed the lemma's status. */
  vocabStatus?: VocabStatus;
  /** Pre-rating `grammar.status` map for tracked features changed by a form card. */
  grammarStatuses?: Record<string, VocabStatus>;
  /** `changed_at` written by `submitReview`, so `restoreReview` writes strictly later. */
  changedAt: number;
}

/** Cards saved in a work this device has not downloaded, which review cannot show until it is. */
export interface CardsElsewhere {
  corpusId: string;
  workSlug: string;
  count: number;
}

export interface ReviewQueueResult extends UpcomingReviews {
  items: ReviewQueueItem[];
  totalSaved: number;
  dueCount: number;
  /** Installed cards matching the active filter still queued after `items` (excluding `excludeIds`). */
  remaining: number;
  facets: ReviewFacet[];
  availableKinds: ReviewItemKind[];
  availableTags: ReviewTagFacet[];
  elsewhere: CardsElsewhere[];
}

/** One passage recommended from the edition selected in Study. */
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
  translationRef?: string;
  lemmaId: number;
  lemma: string;
  homograph: string;
  gloss: string;
  upos: string;
  morph: string;
  sameLemmaMorphs: string[];
  vocabStatus: VocabStatus;
  /** The grammatical words of a written word joining several (a proclitic, the stem, an enclitic), the drilled one marked. */
  segments: { text: string; target: boolean }[] | null;
}

export interface MorphDrillSet {
  items: MorphDrillItem[];
  morphsByUpos: Record<string, string[]>;
  /** The inflected analyses of each word class the edition can drill (those with a second analysis to choose between), whatever the filters. */
  classes: Record<string, string[]>;
}

export interface ParadigmDrillPassage {
  workSlug: string;
  workAbbr: string;
  workLevels: PackedWorkMeta["levels"];
  rowCite: string;
  match: string;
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
  /** One attested passage per target cellKey (exact form match, or lemma occurrence fallback). */
  passages?: Record<string, ParadigmDrillPassage>;
  /** The edition's readings of the lemma (UD morphs), for a table of the requested `sharedKind` only. */
  morphs?: string[];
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
  /**
   * The row a citation names, and the numbered line when it names one: a row id, a verse inside another's row, an outer
   * division, a line, a lettered page or poem, or a unit's label. Null when the work does not hold it.
   */
  findRowOrd: (args: { readerId: string; slug: string; cite: string }) => { ord: number; cite: string; line?: number } | null;
  /** Whether the installed copy of a reader holds the work: one older than the catalogue may not. */
  hasWork: (args: { readerId: string; slug: string }) => boolean;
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
    /** A second lookup of an untouched word makes it Learning and starts its review; otherwise a lookup only counts. */
    learnOnRepeat: boolean;
  }) => WordLookupResult;
  getNote: (args: { readerId: string; workSlug: string; key: string }) => string;
  getLexicon: (args: ReferenceScope & {
    packId: string;
    query: string;
    queryKey?: string;
    queryFold?: string;
    sort: "freq" | "alpha";
    statusFilter: "all" | "new" | "learning" | "known";
    offset: number;
    limit: number;
  }) => LexiconPage;
  /** `work` confines the concordance and its total to one work; the counts by work stay whole. */
  getLemmaDetail: (args: ReferenceScope & {
    packId: string;
    lemmaId: number;
    concOffset: number;
    concLimit: number;
    work?: { readerId: string; slug: string };
  }) => LemmaDetailData;
  searchCorpus: (args: SearchArgs) => SearchWork[];
  searchWork: (args: Omit<SearchArgs, "collection"> & { workSlug: string; offset: number; limit: number }) => SearchWorkHits;
  /**
   * Learning with a `place` starts the word's review there unless it has a word card already: `reviewDueAt` is when that
   * new card is due. Known takes the word's cards out of review, so the due count is returned either way.
   */
  setVocabStatus: (args: {
    lang: string;
    lemma: string;
    homograph: string;
    status: VocabStatus;
    place?: WordPlace;
  }) => VocabStateRecord & { reviewCard: SavedCardRecord | null; reviewDueAt: number | null; dueReviewCount: number };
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
  }) => {
    changes: BulkVocabChange[];
    /** Lemmas left alone because a reset to New would strand their review cards. */
    skipped: number;
    dueReviewCount: number;
  };
  /** The rows of an installed work at these citations, in their order; null where the work has no such row. */
  getPassages: (args: { readerId: string; slug: string; cites: readonly string[] }) => (EditionPassage | null)[];
  /** Keeps the reading place; reaching the last row also marks the work finished. */
  saveProgress: (args: { corpusId: string; workSlug: string; cite: string; ord: number }) => void;
  /** Every work with a saved place, the latest read first. */
  getReadingList: () => ReadingRecord[];
  /** Marks a work finished or not; cite and ord make the saved place when there is none yet. */
  setFinished: (args: { corpusId: string; workSlug: string; finished: boolean; cite: string; ord: number }) => void;
  /** Every bookmarked passage, the latest first. */
  getBookmarks: () => BookmarkRecord[];
  toggleBookmark: (args: { corpusId: string; workSlug: string; cite: string; label?: string }) => boolean;
  setBookmarkLabel: (args: { corpusId: string; workSlug: string; cite: string; label: string }) => void;
  /** Explicit saves can add more passages for the same word; an exact token and kind are saved only once. */
  saveCard: (args: WordPlace & {
    lang: string;
    lemma: string;
    homograph: string;
    kind: CardKind;
    userNote?: string | null;
  }) => { card: SavedCardRecord; dueReviewCount: number };
  deleteCard: (args: { cardId: number }) => { card: SavedCardRecord | null; deletedAt: number; dueReviewCount: number };
  /** Re-inserts a deleted card and removes its tombstone with a fresh monotonic `changed_at`. */
  restoreCard: (args: { card: SavedCardRecord; deletedAt: number }) => { card: SavedCardRecord; dueReviewCount: number };
  setCardNote: (args: { cardId: number; note: string }) => void;
  saveHighlight: (args: {
    lang: string;
    corpusId: string;
    workSlug: string;
    startCite: string;
    startTok: number;
    endCite: string;
    endTok: number;
    note?: string | null;
    tags?: string[];
    reviewState?: HighlightReviewState;
    /** A translation side; its phrases are notes and never reviewed. */
    side?: string;
  }) => { highlight: WorkHighlightRecord; created: boolean; dueReviewCount: number };
  updateHighlight: (args: {
    id: string;
    startCite?: string;
    startTok?: number;
    endCite?: string;
    endTok?: number;
    note?: string | null;
    tags?: string[];
    reviewState?: HighlightReviewState;
  }) => { highlight: WorkHighlightRecord; dueReviewCount: number };
  deleteHighlight: (args: { id: string }) => { highlight: HighlightRecord | null; deletedAt: number; dueReviewCount: number };
  restoreHighlight: (args: { highlight: HighlightRecord; deletedAt: number }) => { highlight: WorkHighlightRecord; dueReviewCount: number };
  getSpanBreakdown: (args: {
    readerId: string;
    workSlug: string;
    startCite: string;
    startTok: number;
    endCite: string;
    endTok: number;
  }) => SpanBreakdownData;
  /** Saved phrases, noted cards and bookmarks by language, edition and reading order. */
  getNotes: (args: { readerIds?: string[] }) => NoteEntry[];
  /** `readerIds`: the language's editions on the device, the first one's glossary preferred for links. */
  getMyWords: (args: { lang: string; readerIds: string[] }) => MyWordsData;
  getLanguageSummary: () => LanguageSummary[];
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
  getDueReviews: (args: {
    lang?: string;
    corpusId?: string;
    kind?: ReviewItemKind;
    tag?: string;
    excludeIds?: (number | string)[];
    limit?: number;
    includeAll?: boolean;
  }) => ReviewQueueResult;
  submitReview: (args: { cardId: number; rating: ReviewRating }) => ReviewUpdate & {
    dueReviewCount: number;
    snapshot: ReviewSnapshot;
    promoted: boolean;
  };
  /** Reverts a review rating and any promoted vocab/grammar statuses with a fresh monotonic sync timestamp. */
  restoreReview: (args: { snapshot: ReviewSnapshot }) => {
    card: SavedCardRecord | null;
    vocabStatus: VocabStatus | null;
    dueReviewCount: number;
  };
  submitHighlightReview: (args: { highlightId: string; rating: ReviewRating }) => ReviewUpdate & {
    reviewState: HighlightReviewState;
    dueReviewCount: number;
    snapshot: HighlightReviewSnapshot;
    promoted: boolean;
  };
  restoreHighlightReview: (args: { snapshot: HighlightReviewSnapshot }) => {
    highlight: HighlightRecord | null;
    dueReviewCount: number;
  };
  getStudyPassages: (args: { readerId: string; workSlug?: string; limit?: number }) => StudyPassageHit[];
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
  getMatchingMorphs: (args: {
    readerId: string;
    grammar: string[];
    grammarAll?: boolean;
  }) => string[];
  getParadigmDrills: (args: {
    readerId: string;
    packId: string;
    lemmaId?: number;
    kind?: string;
    vocabFocus?: "learning" | "known" | "frequent" | "all";
    /** Grammar feature keys used to prioritize lemmas attested with matching forms. */
    grammar?: string[];
    grammarAll?: boolean;
    /** Pack-defined cell keys eligible for blanking (computed from matching UD morphs). */
    allowedCells?: string[];
    /** A table kind several lemmas share (`Tables.attestation.sharedKind`): its items carry the lemma's own `morphs`. */
    sharedKind?: string;
    cellsPerParadigm?: number;
    limit?: number;
    seed?: number;
  }) => ParadigmDrillItem[];
  /** What changed since the last push, the server cursor, and the time the next push starts from once this one is through. */
  getSyncChanges: () => { cursor: number; through: number; items: SyncItem[] };
  /** Merges pulled items and records their cursor; after a sync's last push, also how far its changes reached. */
  /** `resend`: the merge left something the server does not hold, so another sync should follow. */
  applySyncItems: (args: { items: SyncItem[]; cursor: number; pushedThrough?: number }) => {
    changed: number;
    resend: boolean;
    dueReviewCount: number;
    recentProgress: ProgressRecord[];
  };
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
  /** `missingPack`: a pack file the request named is not on the server (a newer catalog has replaced it). */
  | { id: number; ok: false; error: string; missingPack?: true }
  | { event: "progress"; progress: InstallProgress };
