// Shared types for edition visuals (plates, historical figures, and subtle section accents).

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

export interface PlateSpec {
  src: string;
  alt: string;
  rubric: string;
  /** Text under the rubric where the plate heads a collection or group (inline HTML: `<i>` and `<em>` only). */
  blurb?: string;
  /** Frame treatment around the monochrome engraving (defaults to "ruled"). */
  frame?: "ruled" | "unframed";
}

export interface HistoricalFigureSpec {
  id: string;
  /** Target work slug (e.g. "arte-della-guerra", "discussion-2", "inferno-11"). */
  workSlug: string;
  /** Optional passage citation to anchor an expandable inline figure below that row. */
  cite?: string;
  /** Also expose this figure in the work colophon header so readers can inspect it upfront. */
  inColophon?: boolean;
  title: string;
  /** Short one-line disclosure label shown when collapsed. */
  summary: string;
  caption: string;
  credit: string;
  src: string;
  alt: string;
  /** "monochrome" applies multiply/invert blend modes; "color" preserves original manuscript pigments. */
  kind: "monochrome" | "color";
  /** Optional 180-degree rotation control (e.g. al-Idrīsī's authentic south-up circular world map). */
  rotatable?: { initialLabel: string; rotatedLabel: string };
}

export interface ContentsGroupSpec {
  id: string;
  title: string;
  /** Optional realm/section token for palette shift (applied via data-<sectionAttr>). */
  section?: string;
  /** Matches works belonging to this group by work slug. */
  match: (slug: string) => boolean;
  /** Optional monochrome engraving plate rendered above this group on #/<reader>. */
  plate?: PlateSpec;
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
  /** A short attribution for the opening. Text sources always provides the full credit. */
  shortCredit?: (role: "source" | "translation", credit: string) => string | undefined;
  plateForWork: (collectionId?: string, workSlug?: string) => PlateSpec | undefined;
  plateForCollection: (collectionId: string) => PlateSpec | undefined;
  /** Optional thematic work groups within a collection on #/<reader> contents pages. */
  groupsForCollection?: (collectionId: string) => readonly ContentsGroupSpec[] | undefined;
  figuresForWork?: (workSlug: string) => readonly HistoricalFigureSpec[];
  renderDivider: (section: string) => string;
  renderTailpiece: (workTitle: string, section: string, collectionId?: string) => string;
  decorateText?: (textEl: HTMLElement, workSlug: string | undefined) => void;
}
