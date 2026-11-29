// Offline-first Glossa v2 entry point & hash router.
import "./app.css";
import { MOVED } from "../../src/sites/registry";
import { db } from "./db.client";
import { applyManuscriptAttrs, clearManuscriptAttrs, hasManuscript } from "./manuscript";
import { esc } from "./render";
import {
  appState,
  fetchCatalog,
  findCatalogReader,
  getManuscriptEnabled,
  isReaderInstalled,
  isWorkInstalled,
  syncInstalled,
  toast,
} from "./state";
import { renderAutoInstall, renderLibrary, renderReaderContents } from "./views/library";

const root = document.getElementById("app")!;
let activeCleanup: (() => void) | null = null;
let routeSeq = 0;
let manuscriptCssPromise: Promise<unknown> | null = null;

function ensureManuscriptCss(readerId: string): Promise<unknown> | null {
  if (!hasManuscript(readerId)) return null;
  if (!manuscriptCssPromise) manuscriptCssPromise = import("./manuscript.css");
  return manuscriptCssPromise;
}

function parseHash(): { path: string; params: URLSearchParams } {
  const raw = location.hash.replace(/^#/, "") || "/";
  const qIdx = raw.indexOf("?");
  const path = (qIdx >= 0 ? raw.slice(0, qIdx) : raw).replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(qIdx >= 0 ? raw.slice(qIdx + 1) : "");
  return { path, params };
}

async function renderRoute(): Promise<void> {
  const seq = ++routeSeq;
  activeCleanup?.();
  activeCleanup = null;
  document.body.className = "";
  clearManuscriptAttrs();

  const { path, params } = parseHash();
  const segs = path.split("/").filter(Boolean).map(decodeURIComponent);
  const finish = (cleanup: (() => void) | null) => {
    if (seq !== routeSeq) cleanup?.();
    else activeCleanup = cleanup;
  };

  try {
    if (!segs.length) {
      finish(await renderLibrary(root, params.get("section")));
      return;
    }
    if (segs[0] === "review") {
      const { renderGlobalReview } = await import("./views/study");
      if (seq !== routeSeq) return;
      finish(await renderGlobalReview(root));
      return;
    }
    let readerId = segs[0]!;
    if (Object.hasOwn(MOVED, readerId)) {
      readerId = MOVED[readerId]!.reader;
      const qs = params.toString();
      const nextHash = `#/${[readerId, ...segs.slice(1)].map(encodeURIComponent).join("/")}${qs ? `?${qs}` : ""}`;
      history.replaceState(null, "", nextHash);
    }

    const catReader = findCatalogReader(readerId);
    const isSplit = Boolean(catReader?.collections?.length);

    // Reader contents (#/<reader>) opens directly for collection-split readers even before downloading any part.
    if (segs.length === 1) {
      if (!isReaderInstalled(readerId) && !isSplit) {
        finish(await renderAutoInstall(root, readerId, location.hash));
        return;
      }
      await ensureManuscriptCss(readerId);
      if (seq !== routeSeq) return;
      applyManuscriptAttrs(readerId, getManuscriptEnabled(), "index");
      finish(await renderReaderContents(root, readerId));
      return;
    }

    // Work reading view (#/<reader>/read/<slug>) auto-installs only the owning collection when split.
    if (segs[1] === "read" && segs[2]) {
      const workSlug = segs[2];
      if (!isWorkInstalled(readerId, workSlug)) {
        finish(await renderAutoInstall(root, readerId, location.hash, workSlug));
        return;
      }
      const [, { renderWorkView }] = await Promise.all([
        ensureManuscriptCss(readerId),
        import("./views/reader"),
      ]);
      if (seq !== routeSeq) return;
      applyManuscriptAttrs(readerId, getManuscriptEnabled(), workSlug.split("-")[0]);
      finish(await renderWorkView(root, readerId, workSlug, params.get("cite") ?? undefined, params.get("w") ?? undefined));
      return;
    }

    // Reference & Study views require at least one installed pack/collection.
    if (!isReaderInstalled(readerId)) {
      if (isSplit) {
        toast("Download a collection first to use lexicon, search, or study.");
        await ensureManuscriptCss(readerId);
        if (seq !== routeSeq) return;
        applyManuscriptAttrs(readerId, getManuscriptEnabled(), "index");
        finish(await renderReaderContents(root, readerId));
        return;
      }
      finish(await renderAutoInstall(root, readerId, location.hash));
      return;
    }

    await ensureManuscriptCss(readerId);
    if (seq !== routeSeq) return;
    applyManuscriptAttrs(readerId, getManuscriptEnabled(), "index");

    if (segs[1] === "lexicon") {
      const { renderLexicon } = await import("./views/reference");
      if (seq !== routeSeq) return;
      finish(await renderLexicon(root, readerId, params.get("q") ?? ""));
      return;
    }
    if (segs[1] === "lemma" && segs[2]) {
      const { renderLemmaDetail } = await import("./views/reference");
      if (seq !== routeSeq) return;
      finish(await renderLemmaDetail(root, readerId, Number(segs[2])));
      return;
    }
    if (segs[1] === "search") {
      const { renderSearch } = await import("./views/reference");
      if (seq !== routeSeq) return;
      finish(await renderSearch(root, readerId, params.get("q") ?? ""));
      return;
    }
    if (segs[1] === "study") {
      const { renderStudyRoom } = await import("./views/study");
      if (seq !== routeSeq) return;
      finish(await renderStudyRoom(root, readerId, params.get("tab") ?? undefined));
      return;
    }
    finish(await renderLibrary(root, null));
  } catch (err) {
    if (seq !== routeSeq) return;
    root.innerHTML = `<main class="folio">
      <div class="folio-head"><h1>Unable to open view</h1></div>
      <p class="muted">${esc(err instanceof Error ? err.message : String(err))}</p>
      <p><a href="#/">Return to catalogue</a></p>
    </main>`;
  }
}

appState.renderRoute = renderRoute;

async function main(): Promise<void> {
  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  const [boot, cat] = await Promise.all([db.call("boot"), fetchCatalog()]);
  appState.bootInfo = boot;
  appState.catalog = cat;
  syncInstalled(boot.installed);

  window.addEventListener("hashchange", () => void renderRoute());
  await renderRoute();
}

void main();
