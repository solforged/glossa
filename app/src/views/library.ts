// Library catalogue (2-zone editorial desk with seamless on-click install) and multi-work Reader Contents view.
import { formatCite, resolveCite } from "../../../src/lib/cite";
import type { CatalogCollection, CatalogReader } from "../../../src/lib/pack-codec";
import { openStorageModal, renderTopbar, wireTopbar } from "../chrome";
import { db } from "../db.client";
import { hasManuscript, normalizeCantica, renderCanticaPlate } from "../manuscript";
import { loadLanguagePack } from "../packs";
import type { InstallProgress, ReaderHomeData, WorkCoverageStats } from "../protocol";
import { esc, formatBytes } from "../render";
import {
  appState,
  collectionUpdateBytes,
  findCatalogReader,
  findCollectionForWork,
  go,
  installCollectionPack,
  installReaderPack,
  isCollectionInstalled,
  isReaderInstalled,
  isWorkInstalled,
  libraryCrumbs,
  packIdForReader,
  readerEntryHash,
  readerUpdateBytes,
  removeCollectionPack,
  sectionHash,
  toast,
} from "../state";

function langWireNeeded(packId: string): number {
  const lang = appState.catalog?.languages[packId];
  return lang && !appState.installedSet.has(lang.file) ? lang.zstBytes : 0;
}

function wireSizeBytes(reader: CatalogReader): number {
  return reader.zstBytes + langWireNeeded(reader.pack);
}

function collectionWireSizeBytes(reader: CatalogReader, col: CatalogCollection): number {
  return col.zstBytes + langWireNeeded(reader.pack);
}

function remainingCollectionsWireBytes(reader: CatalogReader): number {
  const cols = reader.collections ?? [];
  const missing = cols.filter((c) => !isCollectionInstalled(reader.id, c.id));
  if (!missing.length) return 0;
  return missing.reduce((sum, c) => sum + c.zstBytes, 0) + langWireNeeded(reader.pack);
}

const isRtlTitle = (title: string): boolean => /[\u0590-\u06FF]/u.test(title);

function compactWorkTitle(title: string, english?: string): string {
  return english && isRtlTitle(title) ? english : title;
}

/** The download bar under a catalogue card, shown, and the progress callback that fills it. */
function cardProgress(slot: HTMLElement | null): (p: InstallProgress) => void {
  const fill = slot?.querySelector<HTMLElement>(".cat-dl-fill");
  const label = slot?.querySelector<HTMLElement>(".cat-dl-label");
  if (slot) slot.hidden = false;
  return (p) => {
    if (!fill || !label) return;
    const pct = p.total > 0 ? Math.min(100, Math.round((p.loaded / p.total) * 100)) : 0;
    fill.style.width = `${p.phase === "download" ? Math.round(pct * 0.72) : p.phase === "decompress" ? 80 : p.phase === "verify" ? 88 : p.phase === "import" ? 95 : 100}%`;
    label.textContent = p.phase === "download"
      ? `Downloading ${p.file} (${formatBytes(p.loaded)} / ${formatBytes(p.total)})`
      : p.phase === "decompress" ? `Decompressing ${p.file}…`
        : p.phase === "verify" ? `Verifying ${p.file}…`
          : p.phase === "import" ? `Saving to local storage…`
            : `Opening…`;
  };
}

const dlSlot = (readerId: string) => `<div class="cat-dl-slot" data-dl-slot="${esc(readerId)}" hidden>
    <div class="cat-dl-bar"><span class="cat-dl-fill" style="width:0%"></span></div>
    <div class="cat-dl-label">Preparing…</div>
  </div>`;

export async function renderLibrary(root: HTMLElement, initialSection: string | null): Promise<() => void> {
  document.title = "Glossa";
  appState.paletteContext = {};

  const info = appState.bootInfo;
  const catalog = appState.catalog;
  const readers = catalog?.readers ?? [];
  const cachedCount = info.installed.filter((p) => p.kind === "corpus").length;
  const totalBytes = info.installed.reduce((sum, p) => sum + p.bytes, 0);

  // Recent reading ribbons (installed works only)
  const ribbons = (info.recentProgress ?? (info.latestProgress ? [info.latestProgress] : []))
    .filter((p) => isWorkInstalled(p.corpusId, p.workSlug))
    .slice(0, 4);

  const readingAsideHtml = ribbons.length
    ? `<ul class="ribbon-list">
        ${ribbons.map((p) => {
          const cat = findCatalogReader(p.corpusId);
          const w = cat?.works.find((x) => x.slug === p.workSlug);
          const title = w ? compactWorkTitle(w.title, w.english) : (cat?.shortName ?? p.corpusId);
          const href = `#/${encodeURIComponent(p.corpusId)}/read/${encodeURIComponent(p.workSlug)}?cite=${encodeURIComponent(p.lastCite)}`;
          return `<li><a class="ribbon-link" href="${href}">
            <span>
              <span class="ribbon-title">${esc(title)}</span>
              ${cat ? `<span class="ribbon-sub">${esc(cat.language)}</span>` : ""}
            </span>
            <span class="ribbon-cite">${esc(p.lastCite)} →</span>
          </a></li>`;
        }).join("")}
      </ul>`
    : `<p class="muted" style="margin:0;font-size:0.9rem;line-height:1.45">Select any text from the catalogue to open it immediately for offline reading.</p>`;

  // Section-grouped editorial catalogue (falls back to flat grid when only one section is populated).
  const catalogSections = (catalog?.sections && catalog.sections.length
    ? catalog.sections
    : [{ id: "classics", title: "Classics" }]
  ).map((s) => ({
    ...s,
    readers: readers.filter((r) => (r.section ?? "classics") === s.id),
  })).filter((s) => s.readers.length > 0);
  const multiSection = catalogSections.length > 1;

  const renderReaderItems = (list: readonly CatalogReader[]): string => list.map((r) => {
    const installed = isReaderInstalled(r.id);
    const update = installed ? readerUpdateBytes(r) : 0;
    const cols = r.collections;
    const isSplit = Boolean(cols?.length);
    const installedColCount = cols ? cols.filter((c) => isCollectionInstalled(r.id, c.id)).length : 0;
    const minColBytes = cols?.length ? Math.min(...cols.map((c) => c.zstBytes)) : 0;

    let rightMeta: string;
    if (update) {
      rightMeta = `<span class="cat-state">Update available</span>`;
    } else if (isSplit) {
      if (installedColCount === cols!.length) rightMeta = `<span class="cat-state">Offline</span>`;
      else if (installedColCount > 0) rightMeta = `<span class="cat-state">${installedColCount} of ${cols!.length} offline</span>`;
      else rightMeta = `<span>${cols!.length} collections</span>`;
    } else {
      rightMeta = installed ? `<span class="cat-state">Offline</span>` : `<span>${formatBytes(wireSizeBytes(r))}</span>`;
    }

    const eyebrow = r.eyebrow || r.works.slice(0, 2).map((w) => compactWorkTitle(w.title, w.english)).join(", ");
    const facts = `${r.tokens.toLocaleString("en")} words · ${r.lemmas.toLocaleString("en")} lemmas`
      + `${r.works.length > 1 ? ` · ${r.works.length} works` : ""}`
      + `${isSplit && installedColCount === 0 ? ` · from ${formatBytes(minColBytes)}` : ""}`;
    const inner = `<span class="cat-head">
        <span class="cat-lang">${esc(r.language)}</span>
        <span class="cat-right">${rightMeta}</span>
      </span>
      <span class="cat-title">${esc(r.name)}</span>
      <span class="cat-eyebrow" title="${esc(eyebrow)}"><bdi>${esc(eyebrow)}</bdi></span>
      <span class="cat-facts">${esc(facts)}</span>`;

    // Split readers open directly to their collection table of contents without downloading everything up front.
    return installed || isSplit
      ? `<li class="cat-item">
          <a class="cat-row" href="${isSplit ? `#/${encodeURIComponent(r.id)}` : readerEntryHash(r)}">${inner}</a>
          ${update ? `<button class="text-action cat-update" type="button" data-update="${esc(r.id)}">Update · ${formatBytes(update)}</button>
          ${dlSlot(r.id)}` : ""}
        </li>`
      : `<li class="cat-item" data-cat-item="${esc(r.id)}">
          <button class="cat-row" type="button" data-open-install="${esc(r.id)}">${inner}</button>
          ${dlSlot(r.id)}
        </li>`;
  }).join("");

  let catalogueBody = "";
  if (readers.length) {
    catalogueBody = multiSection
      ? catalogSections.map((s) => `<section class="cat-section" data-section="${esc(s.id)}">
          <header class="cat-section-head">
            <h2>${esc(s.title)}</h2>
            ${s.subtitle ? `<p class="cat-section-sub">${esc(s.subtitle)}</p>` : ""}
          </header>
          <ul class="cat-grid">${renderReaderItems(s.readers)}</ul>
        </section>`).join("")
      : `<ul class="cat-grid">${renderReaderItems(readers)}</ul>`;
  } else {
    const installedCorpora = info.installed.filter((p) => p.kind === "corpus");
    catalogueBody = installedCorpora.length
      ? `<ul class="cat-grid">
          ${installedCorpora.map((p) => `<li class="cat-item">
            <a class="cat-row" href="#/${encodeURIComponent(p.packId)}">
              <span class="cat-head">
                <span class="cat-lang">Installed</span>
                <span class="cat-right">${formatBytes(p.bytes)}</span>
              </span>
              <span class="cat-title">${esc(p.packId)}</span>
              <span class="cat-eyebrow">Available offline</span>
            </a>
          </li>`).join("")}
        </ul>`
      : `<p class="muted">Catalogue unavailable while offline and no texts are cached yet.</p>`;
  }

  const shownSection = initialSection && catalogSections.some((s) => s.id === initialSection) ? initialSection : "all";
  const sectionTabsHtml = multiSection
    ? `<nav class="cat-section-tabs" aria-label="Filter by section">
        <button class="cat-tab" type="button" data-section-filter="all" aria-pressed="${shownSection === "all"}">All <span>${readers.length}</span></button>
        ${catalogSections.map((s) => `<button class="cat-tab" type="button" data-section-filter="${esc(s.id)}" aria-pressed="${shownSection === s.id}">${esc(s.title)} <span>${s.readers.length}</span></button>`).join("")}
      </nav>`
    : "";

  root.innerHTML = `${renderTopbar({
    crumbs: [{ label: "Glossa" }],
  })}
  <div class="lib-shell">
    <aside class="lib-aside">
      <section class="lib-aside-block">
        <h2 class="lib-kicker">${ribbons.length ? "Continue reading" : "Reading desk"}</h2>
        ${readingAsideHtml}
      </section>

      <section class="lib-aside-block">
        <h2 class="lib-kicker">Jump to passage</h2>
        <form class="goto-line" id="lib-goto">
          <input type="search" id="lib-goto-input" autocomplete="off" spellcheck="false"
            placeholder="Aen. 1.157, Il. 1.1, Gen 3:1…" aria-label="Jump to citation" />
        </form>
      </section>

      <section class="lib-aside-block">
        <h2 class="lib-kicker">Library</h2>
        <div class="lib-stats">
          <div class="lib-stats-row">
            <span>Review queue</span>
            <a href="#/review">${info.dueReviewCount > 0 ? `${info.dueReviewCount} due` : "Open"}</a>
          </div>
          <div class="lib-stats-row">
            <span>Cached offline</span>
            <span>${cachedCount}${readers.length ? ` of ${readers.length}` : ""} · ${formatBytes(totalBytes)}</span>
          </div>
          <div class="lib-stats-row">
            <span>Storage</span>
            <button class="text-action muted-action" type="button" id="cat-storage" style="padding:0">${info.storageMode === "opfs" ? "OPFS" : "Memory"} · Manage</button>
          </div>
        </div>
      </section>
    </aside>

    <main class="lib-main">
      <header class="lib-main-head">
        <h1>Texts</h1>
        <span class="ui-sans muted">${readers.length ? `${readers.length} edition${readers.length === 1 ? "" : "s"}` : ""}</span>
      </header>
      ${sectionTabsHtml}
      ${catalogueBody}
    </main>
  </div>`;

  const unwireBar = wireTopbar({});
  document.getElementById("cat-storage")?.addEventListener("click", () => openStorageModal());

  // Section filter tabs; the hash keeps the filter, so a section crumb and the back button land on it.
  const showSection = (target: string) => {
    root.querySelectorAll<HTMLButtonElement>("[data-section-filter]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.sectionFilter === target)),
    );
    root.querySelectorAll<HTMLElement>(".cat-section").forEach((sec) => {
      sec.hidden = target !== "all" && sec.dataset.section !== target;
    });
  };
  showSection(shownSection);
  root.querySelectorAll<HTMLButtonElement>("[data-section-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.sectionFilter!;
      showSection(target);
      history.replaceState(null, "", target === "all" ? "#/" : sectionHash(target));
    });
  });

  // Inline citation jump across all catalog readers (flattened so longest abbreviation wins across readers).
  document.getElementById("lib-goto")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("lib-goto-input") as HTMLInputElement | null;
    const q = input?.value.trim() ?? "";
    if (!q || !catalog) return;
    const allWorks = catalog.readers.flatMap((reader) =>
      reader.works.map((w) => ({ readerId: reader.id, slug: w.slug, abbr: w.abbr, levels: w.levels })),
    );
    const res = resolveCite(q, allWorks);
    if (res) {
      const qs = res.cite ? `?cite=${encodeURIComponent(res.cite)}` : "";
      go(`#/${encodeURIComponent(res.work.readerId)}/read/${encodeURIComponent(res.work.slug)}${qs}`);
      return;
    }
    toast(`Citation “${q}” not recognized`);
  });

  // Seamless on-click install -> open directly to text; an update downloads the newer packs and stays here.
  root.querySelectorAll<HTMLButtonElement>("[data-open-install], [data-update]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const updating = btn.dataset.update !== undefined;
      const readerId = btn.dataset.openInstall ?? btn.dataset.update!;
      const reader = findCatalogReader(readerId);
      if (!reader) return;
      if (appState.activeInstallReader) {
        toast("Another text is currently downloading…");
        return;
      }
      const slot = root.querySelector<HTMLElement>(`[data-dl-slot="${CSS.escape(readerId)}"]`);
      btn.disabled = true;

      const ok = await installReaderPack(reader, cardProgress(slot), updating ? { onlyInstalled: true } : undefined);

      if (ok && updating) {
        toast(`Updated ${reader.shortName}`);
        void appState.renderRoute();
      } else if (ok) {
        go(readerEntryHash(reader));
      } else {
        btn.disabled = false;
        if (slot) slot.hidden = true;
      }
    });
  });

  return unwireBar;
}

/** Seamless auto-install screen when opening a deep link to an uncached reader or collection work. */
export async function renderAutoInstall(
  root: HTMLElement,
  readerId: string,
  targetHash: string,
  workSlug?: string,
): Promise<() => void> {
  const reader = findCatalogReader(readerId);
  if (!reader) {
    root.innerHTML = `${renderTopbar({ crumbs: [...libraryCrumbs(readerId), { label: readerId }] })}
      <main class="folio">
        <div class="folio-head"><h1>Text unavailable</h1></div>
        <p class="muted">“${esc(readerId)}” is not installed locally and could not be found in the catalogue.</p>
        <p><a href="#/">Return to catalogue</a></p>
      </main>`;
    return wireTopbar({});
  }

  const targetCol = workSlug ? findCollectionForWork(reader, workSlug) : undefined;
  const heading = targetCol ? `${reader.shortName} · ${targetCol.title}` : reader.name;
  const downloadBytes = targetCol ? collectionWireSizeBytes(reader, targetCol) : wireSizeBytes(reader);

  root.innerHTML = `${renderTopbar({ crumbs: [...libraryCrumbs(reader.id), { label: reader.shortName }] })}
    <main class="folio">
      <div class="folio-head">
        <h1>${esc(heading)}</h1>
        <p class="folio-sub">Fetching local pack (${formatBytes(downloadBytes)})…</p>
      </div>
      <div class="cat-dl-bar"><span class="cat-dl-fill" id="auto-dl-fill" style="width:0%"></span></div>
      <p class="cat-dl-label" id="auto-dl-label">Connecting…</p>
    </main>`;
  const unwire = wireTopbar({});

  const fill = document.getElementById("auto-dl-fill");
  const label = document.getElementById("auto-dl-label");
  const onProgress = (p: InstallProgress) => {
    if (!fill || !label) return;
    const pct = p.total > 0 ? Math.min(100, Math.round((p.loaded / p.total) * 100)) : 0;
    fill.style.width = `${p.phase === "download" ? Math.round(pct * 0.75) : p.phase === "import" ? 95 : 85}%`;
    label.textContent = p.phase === "download"
      ? `Downloading ${p.file} (${formatBytes(p.loaded)} / ${formatBytes(p.total)})`
      : `Preparing ${p.file}…`;
  };

  const ok = targetCol
    ? await installCollectionPack(reader, targetCol, onProgress)
    : await installReaderPack(reader, onProgress);

  if (ok) go(targetHash);
  else if (label) label.innerHTML = `Could not download pack. <a href="#/">Return to catalogue</a>`;
  return unwire;
}

/** Table of contents for a reader, matching the Library 2-zone editorial desk.
 *  Supports collection-split readers both before and after individual collections are installed. */
export async function renderReaderContents(root: HTMLElement, readerId: string): Promise<() => void> {
  const packId = packIdForReader(readerId);
  const catalogReader = findCatalogReader(readerId);
  const installed = isReaderInstalled(readerId);
  const home: ReaderHomeData | null = installed ? await db.call("getReaderHome", { readerId, packId }) : null;
  if (!home && !catalogReader) {
    root.innerHTML = `${renderTopbar({ crumbs: [...libraryCrumbs(readerId), { label: readerId }] })}
      <main class="folio">
        <div class="folio-head"><h1>Text unavailable</h1></div>
        <p class="muted">“${esc(readerId)}” is not installed locally and could not be found in the catalogue.</p>
        <p><a href="#/">Return to catalogue</a></p>
      </main>`;
    return wireTopbar({});
  }

  const hasVocabProgress = Boolean(home && home.vocab.known + home.vocab.familiar + home.vocab.learning > 0);
  const [pack, coverage]: [Awaited<ReturnType<typeof loadLanguagePack>>, WorkCoverageStats[]] = await Promise.all([
    loadLanguagePack(packId || home?.langCode || ""),
    home && hasVocabProgress ? db.call("getWorkCoverage", { readerId, includePassages: false }) : Promise.resolve([]),
  ]);
  const covBySlug = new Map(coverage.map((c) => [c.workSlug, c]));
  const homeWorkBySlug = new Map((home?.works ?? []).map((w) => [w.slug, w]));
  const siteColById = new Map((home?.site.collections ?? []).map((c) => [c.id, c]));

  const readerName = home?.site.name ?? catalogReader!.name;
  const readerShortName = home?.site.shortName ?? catalogReader!.shortName;
  const readerLangName = home?.langName ?? catalogReader!.language;
  const readerEyebrow = home?.site.eyebrow ?? catalogReader!.eyebrow;
  const readerLede = home?.site.lede ?? "";

  document.title = `${readerName} · Glossa`;
  const paletteWorks = (catalogReader?.works ?? home?.works.map((w) => ({
    slug: w.slug,
    abbr: w.meta.abbr,
    title: w.meta.title,
    english: w.meta.english,
    levels: w.meta.levels,
  })) ?? []).map((w) => ({
    slug: w.slug,
    abbr: w.abbr,
    title: w.title,
    english: w.english,
    levels: w.levels,
  }));
  appState.paletteContext = { readerId, works: paletteWorks };

  interface DisplayWork {
    slug: string;
    abbr: string;
    title: string;
    english: string;
    levels: readonly { name: string; list?: boolean; opening?: boolean }[];
    rowCount?: number;
    progress: ReaderHomeData["works"][number]["progress"];
  }
  interface DisplayCollection {
    id: string;
    title: string;
    intro?: string;
    catalogCol?: CatalogCollection;
    installed: boolean;
    works: DisplayWork[];
  }

  let sections: DisplayCollection[];
  if (catalogReader?.collections?.length) {
    sections = catalogReader.collections.map((col) => {
      const colInstalled = isCollectionInstalled(readerId, col.id);
      const siteCol = siteColById.get(col.id);
      return {
        id: col.id,
        title: siteCol?.title ?? col.title,
        intro: siteCol?.intro,
        catalogCol: col,
        installed: colInstalled,
        works: col.works.map((w) => {
          const hw = homeWorkBySlug.get(w.slug);
          return {
            slug: w.slug,
            abbr: w.abbr,
            title: w.title,
            english: w.english,
            levels: w.levels,
            rowCount: hw?.rowCount,
            progress: hw?.progress ?? null,
          };
        }),
      };
    });
  } else {
    sections = (home?.site.collections ?? [])
      .map((col) => ({
        id: col.id,
        title: col.title,
        intro: col.intro,
        installed: true,
        works: (home?.works ?? [])
          .filter((w) => w.meta.collection === col.id)
          .map((w) => ({
            slug: w.slug,
            abbr: w.meta.abbr,
            title: w.meta.title,
            english: w.meta.english,
            levels: w.meta.levels,
            rowCount: w.rowCount,
            progress: w.progress,
          })),
      }))
      .filter((g) => g.works.length > 0);
  }

  const isSplit = Boolean(catalogReader?.collections?.length);
  const installedSections = sections.filter((s) => s.installed);
  const recentWorks = (home?.works ?? [])
    .filter((w) => w.progress)
    .sort((a, b) => b.progress!.updatedAt - a.progress!.updatedAt)
    .slice(0, 3);

  const firstInstalledWork = installedSections[0]?.works[0];
  const readingItems = recentWorks.length
    ? recentWorks.map((w) => ({
      title: compactWorkTitle(w.meta.title, w.meta.english),
      href: `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(w.slug)}?cite=${encodeURIComponent(w.progress!.lastCite)}`,
      right: `${w.progress!.lastCite} →`,
    }))
    : (firstInstalledWork
      ? [{
        title: compactWorkTitle(firstInstalledWork.title, firstInstalledWork.english),
        href: `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(firstInstalledWork.slug)}`,
        right: "Start →",
      }]
      : []);
  const readingBlockHtml = readingItems.length
    ? `<section class="lib-aside-block">
        <h2 class="lib-kicker">${recentWorks.length ? "Continue reading" : "Begin reading"}</h2>
        <ul class="ribbon-list">
          ${readingItems.map((it) => `<li><a class="ribbon-link" href="${it.href}">
            <span class="ribbon-title">${esc(it.title)}</span>
            <span class="ribbon-cite">${esc(it.right)}</span>
          </a></li>`).join("")}
        </ul>
      </section>`
    : "";

  const firstAnyWork = sections[0]?.works[0];
  const sampleCite = firstAnyWork
    ? formatCite(firstAnyWork, firstAnyWork.levels.map(() => "1").join("."))
    : "1.1";

  const collectionsNavHtml = sections.length > 1
    ? `<section class="lib-aside-block">
        <h2 class="lib-kicker">Collections</h2>
        <ul class="toc-nav">
          ${sections.map((sec) => `<li>
            <button type="button" class="toc-nav-btn" data-scroll-col="${esc(sec.id)}">
              <span>${esc(sec.title)}</span>
              <span class="ui-sans muted num">${sec.installed && isSplit ? "Offline · " : ""}${sec.works.length}</span>
            </button>
          </li>`).join("")}
        </ul>
      </section>`
    : "";

  const bookmarksAsideHtml = home?.bookmarks.length
    ? `<section class="lib-aside-block">
        <h2 class="lib-kicker">Bookmarks</h2>
        <ul class="ribbon-list">
          ${home.bookmarks.slice(0, 8).map((b) => {
            const w = homeWorkBySlug.get(b.workSlug);
            const title = w ? compactWorkTitle(w.meta.title, w.meta.english) : b.workSlug;
            return `<li><a class="ribbon-link" href="#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(b.workSlug)}?cite=${encodeURIComponent(b.cite)}">
              <span class="ribbon-title">${esc(title)}</span>
              <span class="ribbon-cite">${esc(b.cite)} →</span>
            </a></li>`;
          }).join("")}
        </ul>
      </section>`
    : "";

  const remainingAllBytes = catalogReader && isSplit ? remainingCollectionsWireBytes(catalogReader) : 0;
  const readerUpdate = catalogReader && installed ? readerUpdateBytes(catalogReader) : 0;
  const bulkActionsHtml = isSplit && (remainingAllBytes > 0 || readerUpdate > 0)
    ? `<section class="lib-aside-block">
        <h2 class="lib-kicker">Offline packs</h2>
        <div class="toc-bulk-actions">
          ${remainingAllBytes > 0
            ? `<button class="rule-btn" type="button" id="toc-install-all">Install all${installedSections.length ? " remaining" : ""} · ${formatBytes(remainingAllBytes)}</button>`
            : ""}
          ${readerUpdate > 0
            ? `<button class="text-action" type="button" id="toc-update-installed">Update installed · ${formatBytes(readerUpdate)}</button>`
            : ""}
          ${dlSlot("__all__")}
        </div>
      </section>`
    : "";

  const renderWorkItems = (sec: DisplayCollection) => sec.works.map((w) => {
    const cov = covBySlug.get(w.slug);
    const metaBits: string[] = [];
    if (w.progress) metaBits.push(`at ${w.progress.lastCite}`);
    if (hasVocabProgress && cov && cov.totalTokens > 0) metaBits.push(`${Math.round(cov.tokenCoverage * 100)}% known`);
    if (!metaBits.length && w.rowCount) metaBits.push(`${w.rowCount} passages`);
    const href = w.progress
      ? `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(w.slug)}?cite=${encodeURIComponent(w.progress.lastCite)}`
      : `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(w.slug)}`;
    const subtitle = w.english && w.english !== w.title ? w.english : "";
    const rowCls = sec.installed ? "toc-row" : "toc-row is-uninstalled";
    const colAttr = !sec.installed && sec.catalogCol ? ` data-col-open="${esc(sec.id)}"` : "";
    return `<li><a class="${rowCls}" href="${href}"${colAttr}>
      <span class="toc-row-top">
        <span class="toc-title" title="${esc(w.title)}"><bdi>${esc(w.title)}</bdi></span>
        ${metaBits.length ? `<span class="toc-meta">${esc(metaBits.join(" · "))}</span>` : ""}
      </span>
      ${subtitle ? `<span class="toc-en" title="${esc(subtitle)}">${esc(subtitle)}</span>` : ""}
    </a></li>`;
  }).join("");

  const multiCol = sections.length > 1;
  const isManuscriptReader = hasManuscript(readerId);
  const contentsMainHtml = sections.map((sec) => {
    const canticaAttr = isManuscriptReader ? ` data-cantica="${esc(normalizeCantica(sec.id))}"` : "";
    const workCountLabel = `${sec.works.length} ${isManuscriptReader ? "canto" : "work"}${sec.works.length === 1 ? "" : "s"}`;
    let colControlsHtml = `<span class="ui-sans muted">${workCountLabel}</span>`;
    if (isSplit && sec.catalogCol && catalogReader) {
      const colUpdate = sec.installed ? collectionUpdateBytes(catalogReader, sec.catalogCol) : 0;
      const dlBytes = collectionWireSizeBytes(catalogReader, sec.catalogCol);
      const parts: string[] = [`<span class="ui-sans muted">${workCountLabel}</span>`];
      if (sec.installed) {
        if (colUpdate > 0) {
          parts.push(`<button class="text-action" type="button" data-col-install="${esc(sec.id)}">Update · ${formatBytes(colUpdate)}</button>`);
        } else {
          parts.push(`<span class="ui-sans cat-state">Offline</span>`);
        }
        parts.push(`<button class="text-action muted-action" type="button" data-col-remove="${esc(sec.id)}">Remove</button>`);
      } else {
        parts.push(`<button class="text-action" type="button" data-col-install="${esc(sec.id)}">Download · ${formatBytes(dlBytes)}</button>`);
      }
      colControlsHtml = `<span class="toc-col-actions">${parts.join(" · ")}</span>`;
    }
    return `<section class="toc-section" id="toc-col-${esc(sec.id)}"${canticaAttr}>
      <header class="lib-main-head${multiCol ? " toc-col-head" : ""}">
        <h2>${esc(multiCol ? sec.title : "Contents")}</h2>
        ${colControlsHtml}
      </header>
      ${isSplit ? dlSlot(sec.id) : ""}
      ${isManuscriptReader ? renderCanticaPlate(sec.id, sec.intro) : ""}
      <ul class="toc-list${sec.works.length > 4 ? " toc-grid" : ""}">
        ${renderWorkItems(sec)}
      </ul>
    </section>`;
  }).join("");

  const totalWorksCount = sections.reduce((n, s) => n + s.works.length, 0);
  const totalLemmasCount = home?.vocab.totalLemmas ?? catalogReader?.lemmas ?? 0;

  root.innerHTML = `${renderTopbar({
    crumbs: [...libraryCrumbs(readerId), { label: readerShortName }],
    readerId: home ? readerId : undefined,
    pack,
  })}
  <div class="lib-shell is-reader">
    <aside class="lib-aside">
      <header class="lib-aside-block">
        <p class="lib-kicker">${esc(readerLangName)}</p>
        <h1 class="reader-aside-title">${esc(readerName)}</h1>
        ${readerEyebrow ? `<p class="reader-aside-eyebrow">${esc(readerEyebrow)}</p>` : ""}
        ${readerLede ? `<p class="reader-aside-lede">${esc(readerLede)}</p>` : ""}
      </header>

      ${readingBlockHtml}

      <section class="lib-aside-block">
        <h2 class="lib-kicker">Jump to passage</h2>
        <form class="goto-line" id="reader-goto">
          <input type="search" id="reader-goto-input" autocomplete="off" spellcheck="false"
            placeholder="${esc(sampleCite)}…" aria-label="Jump to citation in ${esc(readerShortName)}" />
        </form>
      </section>

      ${bulkActionsHtml}
      ${collectionsNavHtml}
      ${bookmarksAsideHtml}

      <section class="lib-aside-block">
        <h2 class="lib-kicker">Edition</h2>
        <div class="lib-stats">
          ${isSplit
            ? `<div class="lib-stats-row">
                <span>Offline</span>
                <span class="num">${installedSections.length} of ${sections.length} collections</span>
              </div>`
            : ""}
          <div class="lib-stats-row">
            <span>Works</span>
            <span class="num">${totalWorksCount.toLocaleString("en")}</span>
          </div>
          <div class="lib-stats-row">
            <span>Lemmas</span>
            <span class="num">${totalLemmasCount.toLocaleString("en")}</span>
          </div>
          ${hasVocabProgress && home
            ? `<div class="lib-stats-row">
                <span>Known or familiar</span>
                <span class="num">${(home.vocab.known + home.vocab.familiar).toLocaleString("en")}</span>
              </div>`
            : ""}
        </div>
      </section>
    </aside>

    <main class="lib-main">
      ${contentsMainHtml}
    </main>
  </div>`;

  // Scoped citation jump for this reader
  document.getElementById("reader-goto")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("reader-goto-input") as HTMLInputElement | null;
    const q = input?.value.trim() ?? "";
    if (!q) return;
    const res = resolveCite(q, paletteWorks);
    if (res) {
      const qs = res.cite ? `?cite=${encodeURIComponent(res.cite)}` : "";
      go(`#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(res.work.slug)}${qs}`);
      return;
    }
    toast(`Citation “${q}” not recognized`);
  });

  // Collection anchor smooth scroll (without altering hash router)
  root.querySelectorAll<HTMLButtonElement>("[data-scroll-col]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(`toc-col-${btn.dataset.scrollCol!}`);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // Per-collection download, update, click-to-open, remove, and install-all handlers
  if (isSplit && catalogReader) {
    const colById = new Map(catalogReader.collections!.map((c) => [c.id, c]));

    const runColDownload = async (colId: string, openHref?: string): Promise<void> => {
      const col = colById.get(colId);
      if (!col) return;
      if (appState.activeInstallReader) {
        toast("Another text is currently downloading…");
        return;
      }
      const slot = root.querySelector<HTMLElement>(`[data-dl-slot="${CSS.escape(colId)}"]`);
      const ok = await installCollectionPack(catalogReader, col, cardProgress(slot));
      if (ok) {
        if (openHref) go(openHref);
        else {
          toast(`Downloaded ${col.title}`);
          void appState.renderRoute();
        }
      } else if (slot) {
        slot.hidden = true;
      }
    };

    root.querySelectorAll<HTMLButtonElement>("[data-col-install]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        await runColDownload(btn.dataset.colInstall!);
        btn.disabled = false;
      });
    });

    root.querySelectorAll<HTMLAnchorElement>("[data-col-open]").forEach((link) => {
      link.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        void runColDownload(link.dataset.colOpen!, link.getAttribute("href") ?? undefined);
      });
    });

    root.querySelectorAll<HTMLButtonElement>("[data-col-remove]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const colId = btn.dataset.colRemove!;
        btn.disabled = true;
        const ok = await removeCollectionPack(readerId, colId, catalogReader.pack);
        if (ok) {
          toast(`Removed ${colById.get(colId)?.title ?? colId}`);
          void appState.renderRoute();
        } else {
          btn.disabled = false;
        }
      });
    });

    const installAllBtn = document.getElementById("toc-install-all") as HTMLButtonElement | null;
    installAllBtn?.addEventListener("click", async () => {
      if (appState.activeInstallReader) {
        toast("Another text is currently downloading…");
        return;
      }
      installAllBtn.disabled = true;
      const slot = root.querySelector<HTMLElement>('[data-dl-slot="__all__"]');
      const ok = await installReaderPack(catalogReader, cardProgress(slot));
      if (ok) {
        toast(`Installed all of ${readerShortName}`);
        void appState.renderRoute();
      } else {
        installAllBtn.disabled = false;
        if (slot) slot.hidden = true;
      }
    });

    const updateInstBtn = document.getElementById("toc-update-installed") as HTMLButtonElement | null;
    updateInstBtn?.addEventListener("click", async () => {
      if (appState.activeInstallReader) {
        toast("Another text is currently downloading…");
        return;
      }
      updateInstBtn.disabled = true;
      const slot = root.querySelector<HTMLElement>('[data-dl-slot="__all__"]');
      const ok = await installReaderPack(catalogReader, cardProgress(slot), { onlyInstalled: true });
      if (ok) {
        toast(`Updated installed collections`);
        void appState.renderRoute();
      } else {
        updateInstBtn.disabled = false;
        if (slot) slot.hidden = true;
      }
    });
  }

  return wireTopbar({ readerId: home ? readerId : undefined, pack });
}
