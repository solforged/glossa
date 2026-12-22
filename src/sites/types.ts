// A reader site: one corpus in one language. The data build writes generated/<id>/ (scripts/core/outputs.ts);
// `bun run pack` packages it for the offline app (scripts/pack.ts). The site and its language pack are listed
// in src/sites/registry.ts.

/** One level of a work's citations, outermost first: a row id joins one value per level with ".". */
export interface CitationLevel {
  /** What a value of this level is called, e.g. "Book", "Chapter", "Stanza", "Verse". */
  name: string;
  /** List this level's divisions above the text and number their headings, e.g. the chapters of a prose work. */
  list?: boolean;
  /** A listed level's outline entry shows the division's opening words when it has no heading text (chapters without titles). */
  opening?: boolean;
  /** A sample value for the go-to box where values are not plain numbers, e.g. "m1" for a meter of Boethius. */
  example?: string;
}

/** One column of the reader: an annotated source or a plain facing text (translation or parallel witness). */
export interface SideSpec {
  /** Key under Row.sides and WorkInfo.sources, and the column's view value, e.g. "non", "en". */
  id: string;
  /** Source sides hold words with analyses, in the pack's language; translation sides hold plain text and notes. */
  role: "source" | "translation";
  /** Column toggle, search filter and edition label, e.g. "Old Norse", "English". */
  label: string;
  /** BCP 47 tag of a translation side, e.g. "en"; source sides use the pack's code. */
  lang?: string;
  /** Base direction of the facing text; English and other unmarked facing texts read left to right. */
  dir?: "rtl" | "ltr";
}

export interface WorkInfo {
  slug: string;
  /** Citation abbreviation, e.g. "Vsp", "BhG 12". */
  abbr: string;
  /** Title as the reader shows it, e.g. "Völuspá". */
  title: string;
  /** English rendering of the title. */
  english: string;
  summary: string;
  /** Id of the work's collection, one of the site's `collections`. */
  collection: string;
  /** Home-page group, one of the site's `groups`. */
  group: string;
  /** How rows are cited, outermost level first; ["Stanza"] for a poem, ["Book", "Line"] for a long epic. */
  levels: readonly CitationLevel[];
  /** Edition of each side (by side id), shown above the text. */
  sources: Readonly<Record<string, string>>;
  /**
   * The rows are cut from longer paragraphs of the edition, and a row with `Row.continues` carries on the paragraph of the
   * row before it. The reader then opens each prose row that does not carry on with ¶, so the edition's paragraphs show.
   */
  paragraphMarks?: true;
  /** No word of the work carries vowel signs or a vocalized reading, so the reader offers no reading aid. */
  unvocalized?: true;
}

/**
 * A body of works with its own title, e.g. the Poetic Edda. A site with several collections lists each as a section
 * of its contents page and packs it as corpus-<site>-<id>; works are addressed by slug alone (#/<site>/read/<slug>), so a
 * collection's id may also be one of its work's slugs; a site with one collection uses its home page instead.
 */
export interface CollectionInfo {
  /** URL slug, e.g. "poetic-edda". */
  id: string;
  /** Title as the reader shows it, e.g. "Poetic Edda"; also the eyebrow above each work's title. */
  title: string;
  /** Line under the title on the collection page, e.g. "Eddukvæði". */
  subtitle?: string;
  /** Collection-page introduction (HTML). */
  intro?: string;
  /** Translator's notes of this collection's English, in place of the site's (ReaderSite.notes). */
  notes?: NotesInfo;
  /** Badge (HTML) after the lemma of an analysis for this collection, overriding ReaderSite.sourceNotes. */
  sourceNotes?: Readonly<Record<string, string>>;
  /**
   * Heading this collection sits under on the reader's index of collections, e.g. "Drama". A reader's collections all
   * name one or none do.
   */
  group?: string;
}

/** How a translation's notes and work introductions are labelled. */
export interface NotesInfo {
  /** Line under a note in the word panel, naming its author. */
  credit: string;
  /** Summary of a work's introduction; a reader without notes labels it "Introduction". */
  introLabel: string;
}

/**
 * One collection of a reader made of several (corpora/<pack>/<reader>/<collection>/site.ts): its works, its home-page groups
 * and its credits. The reader's site.ts lists them in order and joins their parts.
 */
export interface Collection {
  info: CollectionInfo;
  /** Home-page groups in order; the collection's works name them. */
  groups: readonly string[];
  works: readonly WorkInfo[];
  /** Home-page footer credits for the collection's texts and annotation (HTML). */
  credits: string;
}

export interface ReaderSite {
  /** Directory and storage key, e.g. "edda". */
  id: string;
  /** Full name, e.g. "Dante, Commedia". */
  name: string;
  /** Top-bar link text, e.g. "Dante". */
  shortName: string;
  /** Home-page line above the name, e.g. "Eddukvæði · Snorra Edda". */
  eyebrow: string;
  /** Home-page introduction (HTML). */
  lede: string;
  /** Home-page footer credits (HTML), followed by a link to the sources page. */
  credits: string;
  /** The corpus in running text, e.g. "the Eddas": "Search the Eddas", "12 occurrences in the Eddas". */
  corpus: string;
  /** Search-page help after "Searches the <sides> of every work." (HTML). */
  searchHint: string;
  /** Search box placeholder, e.g. "e.g. Yggdrasill, “ask veit ek”, hammer". */
  searchPlaceholder: string;
  /** Lexicon-page note on what the counts include (HTML). */
  countNote: string;
  /** The reader's columns in display order; at least one source side. */
  sides: readonly SideSpec[];
  /** Collections in order; works name theirs by id. */
  collections: readonly CollectionInfo[];
  /** Home-page groups in order; each group's works belong to one collection. */
  groups: readonly string[];
  works: readonly WorkInfo[];
  /** Badge (HTML) after the lemma of an analysis from each non-edition source (app/src/render.ts). */
  sourceNotes: Readonly<Record<string, string>>;
  /** Translator's notes and introductions, when the translation has them; a collection may name its own. */
  notes?: NotesInfo;
}
