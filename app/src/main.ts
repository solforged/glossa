// Offline-first Glossa v2 entry point & hash router.
import "./app.css";
import { MOVED, PACK_CODES, READER_VIEWS } from "../../src/sites/registry";
import { startSync } from "./account";
import { syncStorageBanner } from "./chrome";
import { db, type StorageChangeEvent } from "./db.client";
import { applyManuscriptAttrs, clearManuscriptAttrs, ensureManuscriptCss } from "./manuscript";
import type { BootInfo, InstalledPackRecord } from "./protocol";
import { esc } from "./render";
import {
  appState,
  collectionUpdateBytes,
  loadCatalog,
  dismissToast,
  findCatalogReader,
  findCollectionForWork,
  hasCollectionPages,
  isCollectionInstalled,
  isReaderInstalled,
  isWorkInstalled,
  languageEditions,
  packIdForReader,
  readerUpdateBytes,
  readStorage,
  requestPersistentStorage,
  syncInstalled,
  syncThemeColor,
} from "./state";
import { type CommitOptions, type ManuscriptSpec, StaleRoute, type ViewHost } from "./view-host";
import { renderAutoInstall, renderLanguage, renderLibrary, renderNeedsDownload, renderReaderContents } from "./views/library";

/** The reader views that need its texts on the device, by route segment. */
const REFERENCE_VIEWS: Readonly<Record<string, string>> = {
  glossary: "Glossary", lemma: "Glossary", search: "Search", forms: "Forms",
};

const root = document.getElementById("app")!;
let activeCleanup: (() => void) | null = null;
let routeSeq = 0;
let toastPath: string | null = null;
/** The path last rendered: a new path starts at the top, while re-rendering the same one keeps the reader's place. */
let renderedPath = "";
let routeFailed = false;
history.scrollRestoration = "manual";

function parseHash(): { path: string; params: URLSearchParams } {
  const raw = location.hash.replace(/^#/, "") || "/";
  const qIdx = raw.indexOf("?");
  const path = (qIdx >= 0 ? raw.slice(0, qIdx) : raw).replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(qIdx >= 0 ? raw.slice(qIdx + 1) : "");
  return { path, params };
}

/** Puts `html` on screen in one synchronous step: new markup, body classes, manuscript attributes and scroll. */
function swapIn(path: string, html: string, options: CommitOptions, failed = false): void {
  const ms = options.manuscript;
  routeFailed = failed;
  document.body.className = options.bodyClass ?? "";
  if (ms) applyManuscriptAttrs(ms.readerId, ms.collectionId, ms.workSlug);
  else clearManuscriptAttrs();
  syncThemeColor();
  root.innerHTML = html;
  if (path !== renderedPath) {
    renderedPath = path;
    window.scrollTo(0, 0);
  }
}

async function renderRoute(): Promise<void> {
  const seq = ++routeSeq;
  appState.routeSeq = seq;
  activeCleanup?.();
  activeCleanup = null;

  const { path, params } = parseHash();
  // Moving to another page ends the last page's toast; a re-render or a query change on the same page keeps it.
  if (path !== toastPath) dismissToast();
  toastPath = path;
  let committed = false;
  /** The outgoing view stays untouched until a view commits its markup; a superseded route never does. */
  const hostFor = (manuscript?: ManuscriptSpec): ViewHost => ({
    root,
    commit(html, options = {}) {
      if (seq !== routeSeq) throw new StaleRoute();
      if (committed) {
        root.innerHTML = html;
        return;
      }
      committed = true;
      swapIn(path, html, { ...options, manuscript: options.manuscript ?? manuscript });
    },
  });
  const finish = (cleanup: (() => void) | null) => {
    if (seq !== routeSeq) cleanup?.();
    else activeCleanup = cleanup;
  };

  try {
    let segs = path.split("/").filter(Boolean).map(decodeURIComponent);
    if (!segs.length) {
      finish(await renderLibrary(hostFor(), params));
      return;
    }
    if (segs[0] === "language") {
      const packId = segs[1];
      if (!packId || !Object.hasOwn(PACK_CODES, packId)) throw new Error(`Unknown language “${packId}”`);
      finish(await renderLanguage(hostFor(), packId, params));
      return;
    }
    if (segs[0] === "notes" && segs.length === 1) {
      const { renderNotes } = await import("./views/notes");
      if (seq !== routeSeq) return;
      finish(await renderNotes(hostFor(), params));
      return;
    }
    // Words and review belong to a language, #/words/<pack>, #/words/<pack>/study and #/review/<pack>; without one,
    // an index of languages.
    if (segs[0] === "words" || segs[0] === "review") {
      const packId = segs[1];
      if (packId !== undefined && !Object.hasOwn(PACK_CODES, packId)) throw new Error(`Unknown language “${packId}”`);
      if (segs[0] === "review") {
        const { renderReview } = await import("./views/study");
        if (seq !== routeSeq) return;
        finish(await renderReview(hostFor(), packId, params.get("kind") ?? undefined, params.get("tag") ?? undefined));
      } else if (packId && (segs[2] === "phrases" || segs[2] === "highlights")) {
        // The pages of saved phrases became part of Notes; old links follow them.
        history.replaceState(null, "", `#/notes?${new URLSearchParams([["lang", packId], ...params])}`);
        await renderRoute();
        return;
      } else if (packId && segs[2] === "study") {
        const { renderStudyRoom } = await import("./views/study");
        if (seq !== routeSeq) return;
        finish(await renderStudyRoom(hostFor(), packId, params.get("ed"), params.get("tab"), params.getAll("g")));
      } else {
        const { renderWords } = await import("./views/words");
        if (seq !== routeSeq) return;
        finish(await renderWords(hostFor(), packId));
      }
      return;
    }
    // Search of everything on the device, #/search; an edition's own is #/<reader>/search.
    if (segs.length === 1 && segs[0] === "search") {
      // Loaded on demand like every view, so the first load stays small.
      const { renderSearch } = await import("./views/reference");
      if (seq !== routeSeq) return;
      finish(await renderSearch(hostFor(), null, params));
      return;
    }
    let readerId = segs[0]!;
    if (Object.hasOwn(MOVED, readerId)) {
      const moved = MOVED[readerId]!;
      readerId = moved.reader;
      const target = findCatalogReader(readerId);
      // The old reader's own address opens the collection it became; if it was already multi-collection and the named
      // collection still exists in the new reader (#/muqaddimah/ifada), keep it.
      const own = segs.length === 1 || (segs.length === 2 && !READER_VIEWS.includes(segs[1]!));
      const matchedCol = segs.length === 2 && target?.collections?.some((c) => c.id === segs[1]) ? segs[1]! : moved.collection;
      const rest = !own ? segs.slice(1) : hasCollectionPages(target) ? [matchedCol] : [];
      segs = [readerId, ...rest];
      if (!own && !params.has("collection") && !params.has("scope") && REFERENCE_VIEWS[segs[1]!]) {
        params.set("collection", moved.collection);
      }
      const qs = params.toString();
      history.replaceState(null, "", `#/${segs.map(encodeURIComponent).join("/")}${qs ? `?${qs}` : ""}`);
    }
    // An edition's lexicon became its glossary; its words and study became its language's. Old links follow them.
    const packOfReader = packIdForReader(readerId);
    if (segs[1] === "lexicon" || ((segs[1] === "words" || segs[1] === "study") && packOfReader)) {
      let next: string;
      if (segs[1] === "lexicon") {
        next = `#/${encodeURIComponent(readerId)}/glossary${params.size ? `?${params}` : ""}`;
      } else if (segs[1] === "words") {
        next = `#/words/${packOfReader}`;
      } else if (params.get("tab") === "review") {
        next = `#/review/${packOfReader}`;
      } else {
        params.set("ed", readerId);
        next = `#/words/${packOfReader}/study?${params}`;
      }
      history.replaceState(null, "", next);
      await renderRoute();
      return;
    }

    // A language link from another device may name a different installed collection.
    // Numeric lemma IDs, unlike search terms, belong to a particular reader.
    if (params.get("scope") === "language" && (segs[1] === "search" || segs[1] === "glossary") && !isReaderInstalled(readerId)) {
      const installed = languageEditions(packOfReader)[0];
      if (installed) {
        readerId = installed;
        history.replaceState(null, "", `#/${readerId}/${segs[1]}?${params}`);
      }
    }
    const catReader = findCatalogReader(readerId);
    const isSplit = Boolean(catReader?.collections?.length);
    const indexMs: ManuscriptSpec = { readerId, collectionId: "index" };
    // A collection's page, #/<reader>/<collection>: a view of the same name would win, but none shares one.
    const collectionId = segs.length === 2 && !READER_VIEWS.includes(segs[1]!) && catReader?.collections?.some((c) => c.id === segs[1])
      ? segs[1]
      : undefined;

    // Reader contents (#/<reader>) and collection pages open directly for collection-split readers even before
    // downloading any part.
    if (segs.length === 1 || collectionId) {
      if (!isReaderInstalled(readerId) && !isSplit) {
        finish(renderAutoInstall(hostFor(), readerId, location.hash));
        return;
      }
      await ensureManuscriptCss(readerId, collectionId);
      if (seq !== routeSeq) return;
      finish(await renderReaderContents(
        hostFor(collectionId ? { readerId, collectionId } : indexMs), readerId, collectionId, params.get("order"), params.has("about"),
      ));
      return;
    }

    // Work reading view (#/<reader>/read/<slug>) auto-installs only the owning collection when split.
    if (segs[1] === "read" && segs[2]) {
      const workSlug = segs[2];
      const collection = findCollectionForWork(catReader, workSlug);
      const initialCol = collection?.id;
      // A text added since its collection was downloaded comes with the collection's update.
      const outdated = catReader && (collection ? collectionUpdateBytes(catReader, collection) : readerUpdateBytes(catReader)) > 0;
      const here = isWorkInstalled(readerId, workSlug)
        && (!outdated || await db.call("hasWork", { readerId, slug: workSlug }));
      if (seq !== routeSeq) return;
      if (!here) {
        finish(renderAutoInstall(hostFor(), readerId, location.hash, workSlug));
        return;
      }
      const [, { renderWorkView }] = await Promise.all([
        ensureManuscriptCss(readerId, initialCol),
        import("./views/reader"),
      ]);
      if (seq !== routeSeq) return;
      const host = hostFor({ readerId, collectionId: initialCol, workSlug });
      finish(await renderWorkView(
        host,
        readerId,
        workSlug,
        params.get("cite") ?? undefined,
        params.get("w") ?? undefined,
        params.get("hl") ?? undefined,
        params.get("note") ?? undefined,
      ));
      return;
    }

    if (params.get("scope") !== "language" && REFERENCE_VIEWS[segs[1]!]) {
      const selected = catReader?.collections?.find((c) => c.id === params.get("collection"));
      if (selected && !isCollectionInstalled(readerId, selected.id)) {
        finish(renderAutoInstall(hostFor(), readerId, location.hash, selected.works[0]?.slug));
        return;
      }
    }
    // Reference & Study views require at least one installed pack/collection.
    if (!isReaderInstalled(readerId)) {
      if (isSplit || params.get("scope") === "language") {
        const view = REFERENCE_VIEWS[segs[1]!] ?? "Lexicon";
        finish(renderNeedsDownload(hostFor(), readerId, location.hash, view, params));
        return;
      }
      finish(renderAutoInstall(hostFor(), readerId, location.hash));
      return;
    }

    await ensureManuscriptCss(readerId, indexMs.collectionId);
    if (seq !== routeSeq) return;
    const host = hostFor(indexMs);

    if (segs[1] === "glossary") {
      const { renderGlossary } = await import("./views/reference");
      if (seq !== routeSeq) return;
      finish(await renderGlossary(host, readerId, params));
      return;
    }
    if (segs[1] === "lemma" && segs[2]) {
      const lemmaId = Number(segs[2]);
      if (!Number.isInteger(lemmaId) || lemmaId <= 0) {
        throw new Error(`Invalid lemma ID “${segs[2]}”`);
      }
      const { renderLemmaDetail } = await import("./views/reference");
      if (seq !== routeSeq) return;
      finish(await renderLemmaDetail(host, readerId, lemmaId, params));
      return;
    }
    if (segs[1] === "search") {
      const { renderSearch } = await import("./views/reference");
      if (seq !== routeSeq) return;
      finish(await renderSearch(host, readerId, params));
      return;
    }
    if (segs[1] === "forms") {
      const { renderForms } = await import("./views/forms");
      if (seq !== routeSeq) return;
      finish(await renderForms(host, readerId, params));
      return;
    }
    finish(await renderLibrary(hostFor()));
  } catch (err) {
    if (seq !== routeSeq) return;
    swapIn(path, `<main class="folio">
      <div class="folio-head"><h1>Unable to open view</h1></div>
      <p class="muted">${esc(err instanceof Error ? err.message : String(err))}</p>
      <p><a href="#/">Return to catalogue</a></p>
    </main>`, {}, true);
  }
}

function sameInstalled(a: readonly InstalledPackRecord[], b: readonly InstalledPackRecord[]): boolean {
  if (a.length !== b.length) return false;
  const byFile = new Map(a.map((p) => [p.file, p.sha256]));
  return b.every((p) => byFile.get(p.file) === p.sha256);
}

function handleStorageChange(event: StorageChangeEvent): void {
  const prev: BootInfo | null = appState.bootInfo;
  if (!prev) return;
  if (event.status === "locked") {
    if (prev.storageReason === "locked") return;
    appState.bootInfo = { ...prev, storageReason: "locked" };
    if (routeSeq) syncStorageBanner();
    return;
  }
  const next = event.boot;
  const modeChanged = prev.storageMode !== next.storageMode;
  const installedChanged = !sameInstalled(prev.installed, next.installed);
  const dueChanged = prev.dueReviewCount !== next.dueReviewCount;
  const progressChanged = prev.latestProgress?.corpusId !== next.latestProgress?.corpusId
    || prev.latestProgress?.workSlug !== next.latestProgress?.workSlug
    || prev.latestProgress?.lastCite !== next.latestProgress?.lastCite;
  appState.bootInfo = next;
  syncInstalled(next.installed);
  if (next.installed.length) requestPersistentStorage();
  if (!routeSeq) return;

  const segs = parseHash().path.split("/").filter(Boolean).map(decodeURIComponent);
  const readingStillInstalled = Boolean(document.querySelector(".desk"))
    && segs[1] === "read"
    && Boolean(segs[0] && segs[2] && isWorkInstalled(segs[0], segs[2]))
    && prev.installed.find((p) => p.kind === "corpus" && p.packId === segs[0])?.sha256
      === next.installed.find((p) => p.kind === "corpus" && p.packId === segs[0])?.sha256;
  if (readingStillInstalled && !modeChanged && !routeFailed) {
    syncStorageBanner();
    if (dueChanged) window.dispatchEvent(new Event("glossa:review-updated"));
    return;
  }
  if (event.wasLocked || modeChanged || routeFailed || installedChanged || dueChanged || progressChanged) {
    void renderRoute();
  } else {
    syncStorageBanner();
  }
}

function wireLaunchQueue(): void {
  const queue = (window as Window & {
    launchQueue?: { setConsumer(cb: (params: { targetURL?: string }) => void): void };
  }).launchQueue;
  queue?.setConsumer(({ targetURL }) => {
    if (!targetURL) return;
    try {
      const url = new URL(targetURL);
      // Bare start_url launches simply focus the existing PWA without jumping away from an open book.
      if (url.origin === location.origin && url.hash && url.hash !== "#/" && url.hash !== location.hash) {
        location.hash = url.hash;
      }
    } catch {
      // Ignore malformed launch URLs.
    }
  });
}

appState.renderRoute = renderRoute;

async function main(): Promise<void> {
  syncThemeColor();
  wireLaunchQueue();
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    if (readStorage("theme")) return;
    if (e.matches) document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    syncThemeColor();
  });
  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  db.onStorageChange(handleStorageChange);
  // Paint from the saved catalog at once; the network copy replaces it when it differs.
  const { cached, fresh } = loadCatalog();
  appState.catalog = cached;
  appState.catalogSettled = fresh.then((next) => {
    if (next) appState.catalog = next;
    return next !== null;
  });
  const bootPromise = db.boot().then((boot) => {
    appState.bootInfo = boot;
    syncInstalled(boot.installed);
    return boot;
  });
  await Promise.all([bootPromise, cached ? null : appState.catalogSettled]);
  // Returning readers already keep texts and learner data here; new ones are asked when they first download.
  if (appState.bootInfo.installed.length) requestPersistentStorage();

  window.addEventListener("hashchange", () => void renderRoute());
  await renderRoute();
  if (import.meta.env.VITE_STATIC !== "1") startSync();
  // The library lists packs and their updates; other views pick up the new catalog on their next render.
  if (cached) {
    void appState.catalogSettled.then((changed) => {
      const { path } = parseHash();
      if (changed && (path === "/" || path.startsWith("/language/"))) void renderRoute();
    });
  }
}

void main().catch((err) => {
  clearManuscriptAttrs();
  document.body.className = "";
  root.innerHTML = `<main class="folio">
    <div class="folio-head"><h1>Unable to open Glossa</h1></div>
    <p class="muted">${esc(err instanceof Error ? err.message : String(err))}</p>
    <p><button class="rule-btn" type="button" id="boot-retry">Reload</button></p>
  </main>`;
  document.getElementById("boot-retry")?.addEventListener("click", () => location.reload());
});
