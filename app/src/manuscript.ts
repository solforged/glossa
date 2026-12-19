// Edition manuscripts: lazy-loaded historical bookcraft registry, monochrome woodblock plates,
// expandable historical figures, and zoom lightbox.
import { READERS, type ReaderId } from "../../src/sites/registry";
import type { WorkInfo } from "../../src/sites/types";
import { renderHistoricalFigureHtml } from "./manuscript/helpers";
import type { CollectionContentsSpec, ContentsGroupSpec, EditionVisuals, PlateSpec, ReaderContentsSpec } from "./manuscript/types";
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

/** Collects manuscript plate and historical figure URLs a newly installed reader or collection needs offline. */
export async function manuscriptOfflineAssets(
  readerId: string,
  targets: readonly { collectionId?: string; slugs: readonly string[] }[],
): Promise<string[]> {
  const urls = new Set<string>();
  for (const target of targets) {
    const meta = editionMeta(readerId, target.collectionId);
    if (!meta?.load) continue;
    const ed = loadedEditions.get(meta) ?? await meta.load();
    const colKey = target.collectionId ?? readerId;
    const colPlate = ed.plateForCollection(colKey);
    if (colPlate?.src) urls.add(colPlate.src);
    for (const g of ed.groupsForCollection?.(colKey) ?? []) {
      if (g.plate?.src) urls.add(g.plate.src);
    }
    for (const slug of target.slugs) {
      const p = ed.plateForWork(target.collectionId, slug);
      if (p?.src) urls.add(p.src);
      for (const fig of ed.figuresForWork?.(slug) ?? []) {
        if (fig.src) urls.add(fig.src);
      }
    }
  }
  return [...urls];
}

export function manuscriptUnitLabel(readerId: string | undefined, collectionId?: string): string {
  return editionMeta(readerId, collectionId)?.unitLabel ?? "work";
}

export function manuscriptColophon(readerId: string, work: WorkInfo) {
  const ed = loadedEdition(readerId, work.collection);
  return {
    heading: ed?.headingForWork?.(work.slug, work.title, work.abbr),
    shortCredit: ed?.shortCredit,
  };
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
  if (readerId && Object.hasOwn(READERS, readerId)) {
    html.dataset.shelf = READERS[readerId as ReaderId].shelf;
  } else {
    delete html.dataset.shelf;
  }
  if (ed) {
    html.dataset.manuscript = ed.theme;
    html.dataset[ed.sectionAttr] = ed.resolveSection(collectionId, workSlug);
  } else {
    delete html.dataset.manuscript;
  }
}

export function clearManuscriptAttrs(): void {
  delete document.documentElement.dataset.shelf;
  delete document.documentElement.dataset.manuscript;
  delete document.documentElement.dataset.cantica;
  delete document.documentElement.dataset.realm;
}

function plateFrameClasses(plate: PlateSpec, extra = ""): string {
  const mod = plate.frame === "unframed" ? " is-unframed" : "";
  return `ms-only ms-woodcut-frame${mod}${extra ? ` ${extra}` : ""}`;
}

/** Framed bookplate vignette for a work colophon. */
export function renderColophonPlate(readerId: string | undefined, collectionId?: string, workSlug?: string): string {
  const art = loadedEdition(readerId, collectionId)?.plateForWork(collectionId, workSlug);
  if (!art) return "";
  return `<figure class="${plateFrameClasses(art)}">
    <button type="button" class="ms-plate-btn" aria-label="Enlarge plate: ${esc(art.rubric)}"
      data-zoom-src="${art.src}" data-zoom-title="${esc(art.rubric)}" data-zoom-caption="${esc(art.alt)}" data-zoom-kind="monochrome">
      <img class="ms-woodcut" src="${art.src}" alt="${esc(art.alt)}" decoding="async" />
    </button>
  </figure>`;
}

/** Expandable historical figures surfaced in the work colophon. */
export function renderColophonFigures(readerId: string | undefined, collectionId: string | undefined, workSlug: string): string {
  const figs = loadedEdition(readerId, collectionId)?.figuresForWork?.(workSlug)
    ?.filter((f) => f.inColophon);
  if (!figs?.length) return "";
  return `<div class="work-colophon-figures no-print">${figs.map((f) => renderHistoricalFigureHtml(f, false)).join("")}</div>`;
}

/** Shared illuminated banner used for collection headers and thematic work groups on #/<reader>. */
export function renderPlateBanner(
  readerId: string | undefined,
  collectionId: string | undefined,
  art: PlateSpec | undefined,
  section: string,
  intro?: string,
  isGroup = false,
): string {
  const ed = loadedEdition(readerId, collectionId);
  if (!ed || !art) return "";
  const text = intro || art.blurb;
  const bodyHtml = text ? escInlineHtml(text) : "";
  return `<div class="ms-only ms-cantica-plate${isGroup ? " is-group" : ""}" data-${ed.sectionAttr}="${esc(section)}">
    <figure class="${plateFrameClasses(art, "ms-cantica-woodcut")}">
      <button type="button" class="ms-plate-btn" aria-label="Enlarge plate: ${esc(art.rubric)}"
        data-zoom-src="${art.src}" data-zoom-title="${esc(art.rubric)}" data-zoom-caption="${esc(art.alt)}" data-zoom-kind="monochrome">
        <img class="ms-woodcut" src="${art.src}" alt="${esc(art.alt)}" loading="lazy" decoding="async" />
      </button>
    </figure>
    <div class="ms-cantica-note">
      <p class="ms-cantica-rubric">${esc(art.rubric)}</p>
      ${bodyHtml ? `<p class="ms-cantica-intro">${bodyHtml}</p>` : ""}
    </div>
  </div>`;
}

/** Illuminated collection plate shown on #/<reader> above a collection's contents. */
export function renderCollectionPlate(readerId: string | undefined, collectionId: string, intro: string | undefined): string {
  const ed = loadedEdition(readerId, collectionId);
  if (!ed) return "";
  return renderPlateBanner(readerId, collectionId, ed.plateForCollection(collectionId), ed.resolveSection(collectionId, collectionId), intro);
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

/** Applies opening text ornaments and injects inline expandable historical figures anchored to rendered citations. */
export function decorateManuscriptText(readerId: string | undefined, collectionId: string | undefined, textEl: HTMLElement, workSlug?: string): void {
  const ed = loadedEdition(readerId, collectionId);
  if (!ed) return;
  ed.decorateText?.(textEl, workSlug);
  if (!workSlug || !ed.figuresForWork) return;
  for (const fig of ed.figuresForWork(workSlug)) {
    if (!fig.cite) continue;
    const rowEl = textEl.querySelector<HTMLElement>(`.row[data-cite="${CSS.escape(fig.cite)}"]`);
    if (!rowEl) continue;
    const next = rowEl.nextElementSibling;
    if (next?.matches(`.hist-figure-inline[data-hist-fig="${CSS.escape(fig.id)}"]`)) continue;
    rowEl.insertAdjacentHTML("afterend", renderHistoricalFigureHtml(fig, true));
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Plate & Historical Figure Lightbox + Rotation Controls

function openFigureLightbox(opts: {
  src: string;
  title: string;
  caption?: string;
  credit?: string;
  kind: "monochrome" | "color";
  rotated?: boolean;
  rotateA?: string;
  rotateB?: string;
}): void {
  document.getElementById("cr-fig-lightbox")?.remove();
  const dlg = document.createElement("dialog");
  dlg.id = "cr-fig-lightbox";
  dlg.className = "fig-lightbox";
  const monoCls = opts.kind === "monochrome" ? " is-mono" : "";
  const rotCls = opts.rotated ? " is-rotated" : "";
  const rotBtn = opts.rotateA && opts.rotateB
    ? `<button type="button" class="hist-fig-btn" id="fig-lb-rot" aria-pressed="${Boolean(opts.rotated)}">${esc(opts.rotated ? opts.rotateB : opts.rotateA)}</button>`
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
      <img class="fig-lb-img${monoCls}${rotCls}" id="fig-lb-img" src="${esc(opts.src)}" alt="${esc(opts.caption || opts.title)}" />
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

/** Wires click-to-zoom lightboxes on plates/figures and rotation controls inside `root`. */
export function wireManuscriptInteractions(root: HTMLElement): () => void {
  const onClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement;

    const rotBtn = target.closest<HTMLButtonElement>("[data-fig-rotate]");
    if (rotBtn) {
      const figEl = rotBtn.closest<HTMLElement>(".hist-figure");
      const img = figEl?.querySelector<HTMLImageElement>(".hist-fig-img");
      if (img) {
        const next = img.classList.toggle("is-rotated");
        rotBtn.setAttribute("aria-pressed", String(next));
        rotBtn.textContent = next ? (rotBtn.dataset.labelB ?? "") : (rotBtn.dataset.labelA ?? "");
      }
      return;
    }

    const zoomBtn = target.closest<HTMLElement>("[data-fig-zoom]");
    const zoomTarget = zoomBtn
      ? zoomBtn.closest<HTMLElement>(".hist-figure")?.querySelector<HTMLElement>("[data-zoom-src]")
      : target.closest<HTMLElement>("[data-zoom-src]");
    if (!zoomTarget) return;

    const src = zoomTarget.dataset.zoomSrc;
    if (!src) return;
    openFigureLightbox({
      src,
      title: zoomTarget.dataset.zoomTitle ?? "",
      caption: zoomTarget.dataset.zoomCaption,
      credit: zoomTarget.dataset.zoomCredit,
      kind: zoomTarget.dataset.zoomKind === "color" ? "color" : "monochrome",
      rotated: zoomTarget.classList.contains("is-rotated"),
      rotateA: zoomTarget.dataset.zoomRotateA,
      rotateB: zoomTarget.dataset.zoomRotateB,
    });
  };
  root.addEventListener("click", onClick);
  return () => root.removeEventListener("click", onClick);
}
