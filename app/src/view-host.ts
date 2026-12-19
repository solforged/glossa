// How a route view puts its markup on screen.
//
// The outgoing view stays exactly as it is (DOM, body classes, manuscript attributes, scroll position) while the
// incoming one loads its data. Once its HTML is ready the view calls `commit`, which swaps all of that in a single
// synchronous step, so no frame ever shows the outgoing page in a half-reset state.

/** The manuscript theme and section a page wears: see `applyManuscriptAttrs`. */
export interface ManuscriptSpec {
  readerId: string;
  collectionId?: string;
  workSlug?: string;
}

export interface CommitOptions {
  /** Overrides the route's default manuscript attributes (e.g. the work's own collection once its metadata is known). */
  manuscript?: ManuscriptSpec;
  /** Space-separated `<body>` classes the new page starts with. */
  bodyClass?: string;
}

export interface ViewHost {
  readonly root: HTMLElement;
  /**
   * Replaces the page with `html`. The first call of a route also swaps body classes, manuscript attributes and scroll
   * position; later calls only replace the markup. Throws `StaleRoute` when a newer navigation has already started,
   * so a superseded view stops before it wires anything to the page.
   */
  commit(html: string, options?: CommitOptions): void;
}

/** Thrown by `commit` for a route that was superseded before it had anything to show. */
export class StaleRoute extends Error {
  constructor() {
    super("Route superseded");
  }
}
