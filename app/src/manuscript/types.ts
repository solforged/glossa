// Shared types for edition visuals (heading notes, witnesses, and subtle section accents).

export type ManuscriptTheme =
  | "dante"
  | "sanskrit"
  | "machiavelli"
  | "edda"
  | "muqaddimah"
  | "greek"
  | "latin"
  | "vulgate"
  | "tanakh"
  | "greek-bible"
  | "gothic"
  | "slavonic";

/** A collection's or group's typographic opening on #/<reader>: a rubric line and a note under it. */
export interface HeadSpec {
  rubric: string;
  /** The note under the rubric (inline HTML: `<i>` and `<em>` only). A collection's own intro replaces it. */
  blurb?: string;
}

/**
 * A real public-domain witness from the work's own history: a manuscript leaf, an early print or an object. A work's
 * first witness is its opening image; a later one stands at the passage it shows.
 */
export interface WitnessSpec {
  id: string;
  /** The work it belongs to (e.g. "arte-della-guerra", "iliad-1"). */
  workSlug: string;
  /** The passage a later witness stands below. The first witness opens the work and has none. */
  cite?: string;
  /** The caption: holder, shelfmark and leaf, and date, as a printed plate gives them. */
  shelfmark: string;
  /** The enlarged view's heading. */
  title: string;
  /** The enlarged view's description. */
  caption: string;
  /** The enlarged view's credit: holder and rights. */
  credit: string;
  src: string;
  alt: string;
  /** "monochrome" blends a print into the paper and inverts it in the dark theme; "color" keeps the pigments. */
  kind: "monochrome" | "color";
  /** A 180-degree turn in the enlarged view (al-Idrīsī's south-up world map). */
  rotatable?: { initialLabel: string; rotatedLabel: string };
}

export interface ContentsGroupSpec {
  id: string;
  title: string;
  /** Optional realm/section token for palette shift (applied via data-<sectionAttr>). */
  section?: string;
  /** Matches works belonging to this group by work slug. */
  match: (slug: string) => boolean;
  /** The rubric and note under this group's heading on #/<reader>. */
  head?: HeadSpec;
}

/** How a collection's contents page and its entry on the reader index arrange its works. */
export interface CollectionContentsSpec {
  /**
   * Each group is one long work in parts (Homer's epics): one group is open at a time, the last-read one first,
   * and the page's facts count the parts too.
   */
  exclusiveGroups?: true;
  /**
   * The divisions the reader index opens, by index heading: books (the first also opens by default on the contents
   * page), or each volume's books, the heading's first capture naming the volume.
   */
  divisions?: { kind: "books" | "volumes"; heading: RegExp };
  /** A line above the contents, e.g. that the texts are drafts. */
  notice?: string;
}

/** How a reader's contents pages arrange its works, whether or not its edition has a look. */
export interface ReaderContentsSpec {
  /** One scholar per collection: index entries give the author's dates, the totals and the first book. */
  scholarIndex?: true;
  /** Work titles name their book before " — ": counts and index openings go book by book. */
  bookTitles?: true;
  collections?: Readonly<Record<string, CollectionContentsSpec>>;
}

export interface EditionVisuals {
  theme: ManuscriptTheme;
  /** HTML data-* attribute used for section-level pigment shifts. */
  sectionAttr: "cantica" | "realm";
  /** No-op when all styling lives in manuscript-base.css. */
  loadCss: () => Promise<unknown>;
  resolveSection: (collectionId?: string, workSlug?: string) => string;
  /** A title page and running head that differ from the catalog title. */
  headingForWork?: (slug: string, title: string, abbr: string) => { kicker: string; title: string; running: string } | undefined;
  /** The rubric and note atop a collection's contents when its edition gives the collection no groups. */
  headForCollection?: (collectionId: string) => HeadSpec | undefined;
  /** Optional thematic work groups within a collection on #/<reader> contents pages. */
  groupsForCollection?: (collectionId: string) => readonly ContentsGroupSpec[] | undefined;
  /** The work's witnesses, the opening one first. */
  witnessesForWork?: (workSlug: string) => readonly WitnessSpec[];
  renderDivider: (section: string) => string;
  renderTailpiece: (workTitle: string, section: string, collectionId?: string) => string;
  decorateText?: (textEl: HTMLElement, workSlug: string | undefined) => void;
}
