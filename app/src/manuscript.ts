// Edition manuscripts: lazy-loaded historical bookcraft registry, heading notes, real witnesses, and zoom lightbox.
import { READERS, type ReaderId } from "../../src/sites/registry";
import type { WorkInfo } from "../../src/sites/types";
import { renderWitnessHtml } from "./manuscript/helpers";
import type { CollectionContentsSpec, ContentsGroupSpec, EditionVisuals, HeadSpec, ReaderContentsSpec } from "./manuscript/types";
import { esc, escInlineHtml } from "./render";

/** One edition: how it counts a reader's works and, if it has a manuscript look, how its visuals load. */
interface EditionMeta {
  unitLabel: string;
  load?: () => Promise<EditionVisuals>;
}

/**
 * A reader wears one edition on every page, or, with `collections`, one edition for each of its collections (a
 * collection without one has no manuscript look, nor has the reader's own page). One page wears one theme, so such a
 * reader's collections have pages of their own (hasCollectionEditions). `contents` arranges its contents pages.
 */
type ReaderEntryMeta = (EditionMeta | { collections: Readonly<Record<string, EditionMeta>> }) & { contents?: ReaderContentsSpec };

const READER_META: Readonly<Record<string, ReaderEntryMeta>> = {
  italian: {
    collections: {
      dante: {
        unitLabel: "canto",
        load: async () => (await import("./manuscript/dante")).danteEdition,
      },
      machiavelli: {
        unitLabel: "work",
        load: async () => (await import("./manuscript/machiavelli")).machiavelliEdition,
      },
    },
  },
  edda: {
    unitLabel: "text",
    load: async () => (await import("./manuscript/edda")).eddaEdition,
  },
  arabic: {
    collections: {
      muqaddimah: {
        unitLabel: "section",
        load: async () => (await import("./manuscript/muqaddimah")).muqaddimahEdition,
      },
    },
  },
  greek: {
    unitLabel: "work",
    load: async () => (await import("./manuscript/greek")).greekEdition,
    contents: { collections: { homer: { exclusiveGroups: true } } },
  },
  latin: {
    unitLabel: "work",
    load: async () => (await import("./manuscript/latin")).latinEdition,
  },
  sanskrit: {
    collections: {
      rigveda: {
        unitLabel: "book",
        load: async () => (await import("./manuscript/sanskrit")).sanskritEditions.rigveda,
      },
      upanishads: {
        unitLabel: "text",
        load: async () => (await import("./manuscript/sanskrit")).sanskritEditions.upanishads,
      },
      gita: {
        unitLabel: "chapter",
        load: async () => (await import("./manuscript/sanskrit")).sanskritEditions.gita,
      },
    },
  },
  vulgate: {
    unitLabel: "book",
    load: async () => (await import("./manuscript/vulgate")).vulgateEdition,
  },
  tanakh: {
    unitLabel: "book",
    load: async () => (await import("./manuscript/tanakh")).tanakhEdition,
  },
  "greek-bible": {
    unitLabel: "book",
    load: async () => (await import("./manuscript/greek-bible")).greekBibleEdition,
  },
  gothic: {
    unitLabel: "book",
    load: async () => (await import("./manuscript/gothic")).gothicEdition,
  },
  slavonic: {
    unitLabel: "gospel",
    load: async () => (await import("./manuscript/slavonic")).slavonicEdition,
  },
  // Each German Scholarship collection divides a single title into separately addressable sections.
  altertum: {
    unitLabel: "section",
    contents: {
      scholarIndex: true,
      collections: {
        // Droysen names each book "Volume, Erstes Buch" etc. The preface and appendices are not books.
        droysen: { divisions: { kind: "volumes", heading: /^(.+), \S+ Buch$/ } },
        meyer: {
          divisions: { kind: "books", heading: /^Book \d+ · / },
          notice: "Machine-aided drafts: German and English.",
        },
      },
    },
  },
  // These collections group by author, not book.
  gcr: {
    unitLabel: "work",
    contents: { bookTitles: true },
  },
};

let baseCssPromise: Promise<unknown> | undefined;
/** Loaded and loading editions, by the edition that loads them: a reader's collections may share one. */
const loadedEditions = new Map<EditionMeta, EditionVisuals>();
const loadingEditions = new Map<EditionMeta, Promise<EditionVisuals>>();

/** The edition a page of the reader's collection wears, if it wears one. */
function editionMeta(readerId: string | undefined, collectionId: string | undefined): EditionMeta | undefined {
  if (!readerId || !Object.hasOwn(READER_META, readerId)) return undefined;
  const entry = READER_META[readerId]!;
  if (!("collections" in entry)) return entry;
  return collectionId !== undefined && Object.hasOwn(entry.collections, collectionId) ? entry.collections[collectionId] : undefined;
}

/** The loaded edition of a page of the reader's collection (ensureManuscriptCss loads it). */
function loadedEdition(readerId: string | undefined, collectionId: string | undefined): EditionVisuals | undefined {
  const meta = editionMeta(readerId, collectionId);
  return meta && loadedEditions.get(meta);
}

/** Whether the reader's collections wear editions of their own, and the reader's own page none. */
export function hasCollectionEditions(readerId: string | undefined): boolean {
  return Boolean(readerId && Object.hasOwn(READER_META, readerId) && "collections" in READER_META[readerId]!);
}

export function hasManuscript(readerId: string | undefined, collectionId?: string): boolean {
  return editionMeta(readerId, collectionId)?.load !== undefined;
}

/** How the reader's contents pages arrange its works. */
export function readerContents(readerId: string): ReaderContentsSpec | undefined {
  return Object.hasOwn(READER_META, readerId) ? READER_META[readerId]!.contents : undefined;
}

/** How the collection's page and its entry on the reader index arrange its works. */
export function collectionContents(readerId: string, collectionId: string): CollectionContentsSpec | undefined {
  const collections = readerContents(readerId)?.collections;
  return collections && Object.hasOwn(collections, collectionId) ? collections[collectionId] : undefined;
}

/** Lazy-loads manuscript-base.css, the tradition's stylesheet, and its edition visual module in parallel. */
export function ensureManuscriptCss(readerId: string | undefined, collectionId?: string): Promise<EditionVisuals> | null {
  const meta = editionMeta(readerId, collectionId);
  if (!meta?.load) return null;
  const cached = loadedEditions.get(meta);
  if (cached) return Promise.resolve(cached);

  let pending = loadingEditions.get(meta);
  if (!pending) {
    baseCssPromise ??= import("./manuscript-base.css").catch((err) => {
      baseCssPromise = undefined;
      throw err;
    });
    pending = Promise.all([baseCssPromise, meta.load()])
      .then(async ([, ed]) => {
        await ed.loadCss();
        loadedEditions.set(meta, ed);
        loadingEditions.delete(meta);
        return ed;
      })
      .catch((err) => {
        loadingEditions.delete(meta);
        throw err;
      });
    loadingEditions.set(meta, pending);
  }
  return pending;
}

/** Collects the witness images a newly installed reader or collection needs offline. */
export async function manuscriptOfflineAssets(
  readerId: string,
  targets: readonly { collectionId?: string; slugs: readonly string[] }[],
): Promise<string[]> {
  const urls = new Set<string>();
  for (const target of targets) {
    const meta = editionMeta(readerId, target.collectionId);
    if (!meta?.load) continue;
    const ed = loadedEditions.get(meta) ?? await meta.load();
    if (!ed.witnessesForWork) continue;
    for (const slug of target.slugs) {
      for (const w of ed.witnessesForWork(slug)) urls.add(w.src);
    }
  }
  return [...urls];
}

export function manuscriptUnitLabel(readerId: string | undefined, collectionId?: string): string {
  return editionMeta(readerId, collectionId)?.unitLabel ?? "work";
}

/** The work's title page and running head where its edition sets them apart from the catalog title. */
export function manuscriptHeading(readerId: string, work: WorkInfo) {
  return loadedEdition(readerId, work.collection)?.headingForWork?.(work.slug, work.title, work.abbr);
}

export function manuscriptSectionAttr(readerId: string | undefined, collectionId: string, sectionOverride?: string): string {
  const ed = loadedEdition(readerId, collectionId);
  if (!ed) return "";
  const val = sectionOverride ?? ed.resolveSection(collectionId, collectionId);
  return ` data-${ed.sectionAttr}="${esc(val)}"`;
}

export function manuscriptGroupsForCollection(
  readerId: string | undefined,
  collectionId: string,
): readonly ContentsGroupSpec[] | undefined {
  return loadedEdition(readerId, collectionId)?.groupsForCollection?.(collectionId);
}

export function applyManuscriptAttrs(readerId: string | undefined, collectionId?: string, workSlug?: string): void {
  const html = document.documentElement;
  const ed = loadedEdition(readerId, collectionId);
  delete html.dataset.cantica;
  delete html.dataset.realm;
  if (ed) {
    html.dataset.manuscript = ed.theme;
    html.dataset[ed.sectionAttr] = ed.resolveSection(collectionId, workSlug);
  } else {
    delete html.dataset.manuscript;
  }
}

export function clearManuscriptAttrs(): void {
  delete document.documentElement.dataset.manuscript;
  delete document.documentElement.dataset.cantica;
  delete document.documentElement.dataset.realm;
}

/** The work's opening image: its first witness, captioned with the shelfmark. A work without one opens on type alone. */
export function renderOpeningWitness(readerId: string | undefined, collectionId: string | undefined, workSlug: string): string {
  const first = loadedEdition(readerId, collectionId)?.witnessesForWork?.(workSlug)[0];
  return first ? renderWitnessHtml(first, "opening") : "";
}

/** A collection's or group's typographic opening on #/<reader>: the rubric, then the intro or the edition's note. */
export function renderHeadNote(
  readerId: string | undefined,
  collectionId: string | undefined,
  head: HeadSpec | undefined,
  section: string,
  intro?: string,
  isGroup = false,
): string {
  const ed = loadedEdition(readerId, collectionId);
  if (!ed || !head) return "";
  const text = intro || head.blurb;
  return `<div class="ms-only ms-head${isGroup ? " is-group" : ""}" data-${ed.sectionAttr}="${esc(section)}">
    <p class="ms-head-rubric">${esc(head.rubric)}</p>
    ${text ? `<p class="ms-head-note">${escInlineHtml(text)}</p>` : ""}
  </div>`;
}

/** The collection's typographic opening on #/<reader>, above its contents. */
export function renderCollectionHead(readerId: string | undefined, collectionId: string, intro: string | undefined): string {
  const ed = loadedEdition(readerId, collectionId);
  if (!ed) return "";
  return renderHeadNote(readerId, collectionId, ed.headForCollection?.(collectionId), ed.resolveSection(collectionId, collectionId), intro);
}

/** Subtle inline SVG folio ornament separating the colophon from the opening text. */
export function renderManuscriptDivider(readerId: string | undefined, collectionId?: string, workSlug?: string): string {
  const ed = loadedEdition(readerId, collectionId);
  if (!ed) return "";
  return ed.renderDivider(ed.resolveSection(collectionId, workSlug));
}

/** The closing mark and label for the work's section. */
export function renderExplicitTailpiece(readerId: string | undefined, collectionId: string | undefined, workTitle: string, workSlug: string): string {
  const ed = loadedEdition(readerId, collectionId);
  return ed ? ed.renderTailpiece(workTitle, ed.resolveSection(collectionId, workSlug), collectionId) : "";
}

/** Applies opening text ornaments and sets the work's later witnesses below the passages they show. */
export function decorateManuscriptText(readerId: string | undefined, collectionId: string | undefined, textEl: HTMLElement, workSlug?: string): void {
  const ed = loadedEdition(readerId, collectionId);
  if (!ed) return;
  ed.decorateText?.(textEl, workSlug);
  if (!workSlug || !ed.witnessesForWork) return;
  // The first witness opens the work.
  for (const w of ed.witnessesForWork(workSlug).slice(1)) {
    if (!w.cite) continue;
    const rowEl = textEl.querySelector<HTMLElement>(`.row[data-cite="${CSS.escape(w.cite)}"]`);
    if (!rowEl) continue;
    if (rowEl.nextElementSibling?.matches(`.witness[data-witness="${CSS.escape(w.id)}"]`)) continue;
    rowEl.insertAdjacentHTML("afterend", renderWitnessHtml(w, "passage"));
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Witness and facsimile lightbox

function openFigureLightbox(opts: {
  src: string;
  title: string;
  caption?: string;
  credit?: string;
  kind: "monochrome" | "color";
  rotateA?: string;
  rotateB?: string;
}): void {
  document.getElementById("cr-fig-lightbox")?.remove();
  const dlg = document.createElement("dialog");
  dlg.id = "cr-fig-lightbox";
  dlg.className = "fig-lightbox";
  const monoCls = opts.kind === "monochrome" ? " is-mono" : "";
  const rotBtn = opts.rotateA && opts.rotateB
    ? `<button type="button" class="hist-fig-btn" id="fig-lb-rot" aria-pressed="false">${esc(opts.rotateA)}</button>`
    : "";
  dlg.innerHTML = `<div class="fig-lb-wrap">
    <div class="fig-lb-head">
      <h2 class="fig-lb-title">${esc(opts.title)}</h2>
      <div class="fig-lb-controls">
        ${rotBtn}
        <button type="button" class="scholia-close" id="fig-lb-close" aria-label="Close">×</button>
      </div>
    </div>
    <div class="fig-lb-stage">
      <img class="fig-lb-img${monoCls}" id="fig-lb-img" src="${esc(opts.src)}" alt="${esc(opts.caption || opts.title)}" />
    </div>
    ${opts.caption || opts.credit
      ? `<div class="fig-lb-foot">
          ${opts.caption ? `<p>${esc(opts.caption)}</p>` : ""}
          ${opts.credit ? `<p class="hist-fig-credit">${esc(opts.credit)}</p>` : ""}
        </div>`
      : ""}
  </div>`;
  document.body.append(dlg);

  const onRoute = () => dlg.close();
  dlg.addEventListener("close", () => {
    window.removeEventListener("hashchange", onRoute);
    dlg.remove();
  });
  // Back or a link leaves the page the plate belongs to.
  window.addEventListener("hashchange", onRoute);
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.querySelector("#fig-lb-close")?.addEventListener("click", () => dlg.close());
  const lbRot = dlg.querySelector<HTMLButtonElement>("#fig-lb-rot");
  const lbImg = dlg.querySelector<HTMLImageElement>("#fig-lb-img")!;
  lbImg.addEventListener("error", () => {
    lbImg.replaceWith("Image unavailable. Check your connection and reopen the image.");
  });
  // Full-size scans need to be legible even on a narrow screen.
  lbImg.addEventListener("load", () => {
    if (lbImg.naturalWidth <= lbImg.clientWidth) return;
    const zoom = document.createElement("button");
    zoom.type = "button";
    zoom.className = "hist-fig-btn";
    zoom.textContent = "Full size";
    zoom.addEventListener("click", () => {
      const full = lbImg.classList.toggle("is-full-size");
      zoom.textContent = full ? "Fit" : "Full size";
    });
    dlg.querySelector(".fig-lb-controls")!.prepend(zoom);
  });
  lbRot?.addEventListener("click", () => {
    const next = lbImg.classList.toggle("is-rotated");
    lbRot.setAttribute("aria-pressed", String(next));
    lbRot.textContent = next ? (opts.rotateB ?? "") : (opts.rotateA ?? "");
  });
  dlg.showModal();
}

/** Wires click-to-zoom lightboxes on witnesses and facsimiles inside `root`. */
export function wireManuscriptInteractions(root: HTMLElement): () => void {
  const onClick = (e: MouseEvent) => {
    const zoomTarget = (e.target as HTMLElement).closest<HTMLElement>("[data-zoom-src]");
    const src = zoomTarget?.dataset.zoomSrc;
    if (!zoomTarget || !src) return;
    openFigureLightbox({
      src,
      title: zoomTarget.dataset.zoomTitle ?? "",
      caption: zoomTarget.dataset.zoomCaption,
      credit: zoomTarget.dataset.zoomCredit,
      kind: zoomTarget.dataset.zoomKind === "color" ? "color" : "monochrome",
      rotateA: zoomTarget.dataset.zoomRotateA,
      rotateB: zoomTarget.dataset.zoomRotateB,
    });
  };
  root.addEventListener("click", onClick);
  return () => root.removeEventListener("click", onClick);
}
