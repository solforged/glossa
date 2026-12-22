// What a language pack supplies to the shared reader: spelling keys, labels for its morphology, and the dictionaries
// its build writes into the lexicon shards. Build-side parsers (sources, tagset conversion, dictionary structuring)
// live with the pack's build scripts.
import type { Paradigm } from "../lib/paradigm";
import type { DictHit } from "../lib/dict";

export interface MorphLabel {
  /** Word class, e.g. "noun", "personal pronoun". */
  pos: string;
  /** Inflection in reading order, e.g. "accusative plural" or "1st person singular present indicative active". */
  form: string;
  /** Lexical properties: gender of nouns, verb class, case government. */
  props: string[];
}

/** How a dictionary's entries render (see src/lib/entry-html.ts). */
export type DictionaryStyle =
  /** Headword, homograph sections with grammar notes, numbered senses with glosses and examples. */
  | "article"
  /** Headword and running text. */
  | "plain"
  /** One line per section: grammar note, then glosses (headword not shown). */
  | "glosses"
  /** Name and identification, for proper nouns only; entries citing the current work come first. */
  | "names";

export interface Dictionary {
  /** Key under DictHit.entries. */
  id: string;
  /** Heading in the word panel. */
  title: string;
  /** Heading on lemma pages. */
  fullTitle: string;
  style: DictionaryStyle;
  /** Rendered inside a closed <details> whose summary is the title, when an earlier dictionary defines the word. */
  collapsed?: boolean;
  /** Shown only when the dictionary with this id has no entries. */
  fallbackFor?: string;
  /** Entries belong to one corpus rather than the shared language pack (e.g. corpus-specific gloss counts). */
  corpusOnly?: boolean;
  /**
   * The collections this dictionary was written for (Autenrieth: Homer and the epic poets). Elsewhere it is shown, and
   * packed, only for a word that no other dictionary has.
   */
  collections?: readonly string[];
  /**
   * Translations are printed in italics (as are the dictionary's own foreign words, Lewis & Short's "quocum") even
   * though sections carry word classes, which otherwise mark plain glosses.
   */
  italicGlosses?: boolean;
  /**
   * Only some articles carry word classes, and a lemma's record holds more than its own article (Lewis & Short: the
   * long entries have none, and an entry is filed under every form it names). The brief gloss then ranks the articles
   * by headword, class and length instead of reading them in order, and reads one of them before the other
   * dictionaries.
   */
  partialClasses?: boolean;
  /** For `style: "names"`, render even when the corpus tags proper names as common nouns/adjectives (e.g. DCS Sanskrit). */
  anyPos?: boolean;
  /** Abbreviation → expansion, marked up with <abbr> in grammar notes, glosses and examples. */
  abbreviations?: Readonly<Record<string, string>>;
  /** Abbreviations expanded only in grammar notes (where "m." means masculine, not something else). */
  grammarAbbreviations?: Readonly<Record<string, string>>;
  /** Character the dictionary prints in place of the headword in examples (Zoëga's "~"). */
  headwordMark?: string;
  /**
   * Does a homograph section's grammar note (parentheses removed, plain text) fit this analysis? When exactly one
   * section fits, the others are collapsed.
   */
  fits?: (morph: string, grammar: string) => boolean;
}

export interface TableOptions {
  /** Unique within the page, so native radio switches do not affect another table. */
  id: string;
  /** Cells of the clicked reading. */
  highlight?: readonly string[];
  /** Written form of this word, excluding any other words joined to it. */
  form?: string;
  /** Show how often each cell is attested (lemma pages) instead of only whether it is. */
  counts?: boolean;
  /** Preferred dialect/register when a pack offers dialect tabs (e.g. "attic" or "epic"). */
  dialect?: string;
}

/** Compact on-demand grammatical breakdown of an inflected form (word class, formation cue, prose use). */
export interface FormExplanation {
  /** Short classification of the word's inflectional type (e.g. "contract verb (-έω)", "athematic -μι verb"). */
  wordType?: string;
  /** Compact principal parts strip as [label, form] pairs. */
  principalParts?: readonly (readonly [label: string, form: string])[];
  /** Terse formation & recognition cue (stem, tense/mood sign, endings). */
  construction: string;
  /** Brief 1-line cue on what the form typically expresses in prose. */
  use?: string;
}

/** Language-specific rules for tallying per-collection paradigm attestations during packing (`scripts/core/pack.ts`). */
export interface TableAttestation {
  /** Picks the matching cells when an analysis spans several and `ref` has canonical forms. */
  disambiguate?(cells: string[], form: string, ref: Paradigm): string[];
  /** Normalizes a surface form (or `seg`) before tallying; returns null to skip. */
  normalizeForm?(lemma: string, kind: string, surface: string, seg?: string): string | null;
  /** Skips an analysis before tallying (e.g. empty or clitic segments). */
  skip?(morph: string, seg?: string): boolean;
  /** Rewrites resolved cells before disambiguation (e.g. proper-noun definite -> indefinite). */
  mapCells?(cells: string[], lemma: string, kind: string): string[];
  /** Deduplicate `(lemma, kind, cell)` within one written token. */
  dedupePerToken?: boolean;
  /** Shares one attested table across every lemma of this kind. */
  sharedKind?: string;
}

/** Inflection tables (src/lib/paradigm.ts shards) for packs whose build writes them. */
export interface Tables {
  /** Table kind for an analysis, or undefined for classes without tables. */
  kind(morph: string, lemma: string): string | undefined;
  /** Cells an analysis occupies; an ambiguous one occupies several. */
  cells(morph: string, lemma: string): string[];
  /** Heading of the panel's table block, e.g. "Declension". */
  heading(kind: string): string;
  html(paradigm: Paradigm, options: TableOptions): string;
  /** Compact contrastive slice focused on the highlighted reading (e.g. Indicative beside Optative). */
  sliceHtml?(paradigm: Paradigm, options: TableOptions): string;
  /** Preferred dialect/register for a collection (e.g. "epic" for Homer/Hesiod, "attic" for Attic/Koine prose). */
  dialect?(collectionId?: string): string | undefined;
  attestation?: TableAttestation;
}

/** Another writing system the reader can show source-language text in (app/src/packs.ts). */
export interface DisplayScript {
  /** Storage value, e.g. "deva". */
  id: string;
  /** Toggle label, written in the script itself, e.g. "देवनागरी". */
  label: string;
  /** BCP 47 tag for converted text, e.g. "sa-Deva". */
  tag: string;
  /** Converts text from the stored spelling (the pack's `code`). */
  convert(text: string): string;
}

/** Sync-independent inline reading-aid mode rendered over native script (app/src/render.ts). */
export type ReadingAidMode = "off" | "vowels" | "translit" | "signs";

export interface ReadingAidOption {
  id: ReadingAidMode;
  label: string;
  /** Optional quiet caption shown below the Aa toggle while this mode is active. */
  note?: string;
}

/** Optional inline vocalization and/or interlinear transliteration provided lazily by a language pack. */
export interface ReadingAid {
  /** Row label in Aa (e.g. "Reading"). */
  label: string;
  /** Ordered options for the segmented control, beginning with `"off"`. */
  modes: readonly ReadingAidOption[];
  /** The mode shown to a reader who has not chosen one; absent: `"off"`. */
  defaultMode?: ReadingAidMode;
  /** Reconstructs a vocalized surface form from a token's morphological segments, when available. */
  vocalize?(surface: string, segs: readonly string[]): string;
  /** Transliterates vocalized source-script text to Latin, or returns "" when unvocalized. */
  transliterate?(text: string): string;
  /** Returns true when `text` carries explicit vowel marks; gates inline ruby away from unvocalized passages. */
  hasVowels?(text: string): boolean;
  /** Extracts a lemma reading from a dictionary entry when `DictHit.reading` is absent (e.g. Steingass). */
  extractReading?(hit: DictHit, lemma: string): string | undefined;
}

export interface LanguagePack {
  /** BCP 47 tag for lang attributes on source-language text, e.g. "non", "sa-Latn". */
  code: string;
  /** English name, e.g. "Old Norse". */
  name: string;
  /** Direction of the source language's script. Absent: left to right. */
  dir?: "rtl";
  /** Lookup key for lemmas and forms; dictionary and table shards are keyed by it. */
  fold(text: string): string;
  /** Search key: fold() reduced further so a query typed without diacritics matches. */
  searchKey(text: string): string;
  /**
   * Rewrites a search key using neighbouring characters, without changing its length; searchKey() applies it. The
   * search page builds keys a character at a time (to map matches back to the text) and applies it afterwards.
   */
  searchContext?(key: string): string;
  /** English labels for a UD morphology string (src/lib/morph.ts). */
  describeMorph(morph: string, options?: { tableLabel?: string }): MorphLabel;
  /** Dictionaries in display order. */
  dictionaries: readonly Dictionary[];
  /**
   * One-line glosses of the commonest words, keyed "lemma UPOS" ("ὁ DET"), for readings whose dictionaries open with a
   * sense that is wrong or useless in running text. They lead wherever a short gloss is shown (briefGlossFor, and the
   * lexicon at build); the articles themselves are untouched.
   */
  glosses?: Readonly<Record<string, string>>;
  /** Exact-lemma entries for senses that spelling-folded dictionary shards cannot distinguish. */
  dictionaryEntry?(lemma: string): DictHit | undefined;
  /** Inflection tables; absent when the pack has none. */
  tables?: Tables;
  /** Concise formation & usage explanation for an inflected form, optionally refined by its paradigm table. */
  explainForm?(
    morph: string,
    lemma: string,
    options?: { paradigm?: Paradigm; form?: string; dialect?: string },
  ): FormExplanation | null;
  /** Label of the stored spelling in the script toggle, e.g. "IAST"; set together with `scripts`. */
  scriptLabel?: string;
  /** Other scripts the reader can display; absent when text is shown only as stored. */
  scripts?: readonly DisplayScript[];
  /** DisplayScript `id` to activate by default when the reader has no saved script preference. */
  defaultScript?: string;
  /** Optional inline reading aid (vocalization / interlinear ruby) and panel transliteration. */
  readingAid?: ReadingAid;
}
