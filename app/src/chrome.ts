// Shared top bar, unified ⌘K command/jump palette, and offline storage modal.
import type { LanguagePack } from "../../src/lang/types";
import { resolveCite, type CiteWork } from "../../src/lib/cite";
import { db } from "./db.client";
import { hasManuscript, toggleManuscript } from "./manuscript";
import { activeDisplayScript, setDisplayScript } from "./packs";
import { esc, formatBytes } from "./render";
import {
  appState,
  getManuscriptEnabled,
  go,
  isCollectionInstalled,
  isReaderInstalled,
  readerEntryHash,
  removeCollectionPack,
  syncInstalled,
  toast,
  toggleTheme,
  type Crumb,
  type ReadingMode,
} from "./state";

export interface TopbarOptions {
  crumbs: Crumb[];
  readerId?: string;
  activeNav?: "lexicon" | "search" | "study" | "review";
  pack?: LanguagePack;
  /** Reading-view inline controls (only rendered on the reading desk). */
  reading?: {
    hasTranslation: boolean;
    mode: ReadingMode;
    marksOn: boolean;
    outlineOpen: boolean;
    hasOutline: boolean;
  };
}

export function renderTopbar(options: TopbarOptions): string {
  const crumbsHtml = options.crumbs.map((c, i) => {
    const sep = i > 0 ? '<span class="sep" aria-hidden="true">›</span>' : "";
    const inner = c.href
      ? `<a href="${c.href}">${esc(c.label)}</a>`
      : `<span class="here">${esc(c.label)}</span>`;
    return `${sep}${inner}`;
  }).join("");

  const parentCrumb = options.crumbs.length >= 2 ? options.crumbs[options.crumbs.length - 2] : undefined;
  const backHtml = parentCrumb?.href
    ? `<a class="crumb-back" href="${parentCrumb.href}">‹ <span>${esc(parentCrumb.label)}</span></a>`
    : "";

  const outlineBtn = options.reading?.hasOutline
    ? `<button class="bar-btn" type="button" id="tb-outline" aria-pressed="${options.reading.outlineOpen}" title="Toggle outline (o)">Contents</button><span class="bar-sep"></span>`
    : "";

  const msSupported = hasManuscript(options.readerId);
  const msOn = msSupported && getManuscriptEnabled();

  let readingControls = "";
  if (options.reading) {
    const modeBtns = options.reading.hasTranslation
      ? `<span class="bar-group wide-only" role="group" aria-label="Reading layout">`
        + (["parallel", "veil", "source"] as const).map((m) => {
          const label = m === "parallel" ? "Parallel" : m === "veil" ? "Veil" : "Source";
          return `<button class="bar-btn" type="button" data-read-mode="${m}" aria-pressed="${options.reading!.mode === m}">${label}</button>`;
        }).join("")
        + `</span>`
      : "";
    const marksBtn = `<button class="bar-btn wide-only" type="button" id="tb-marks" aria-pressed="${options.reading.marksOn}" title="Subtle underlines on unlearned words (m)">Marks</button>`;
    const msBtn = msSupported
      ? `<button class="bar-btn wide-only" type="button" id="tb-manuscript" aria-pressed="${msOn}" title="Toggle manuscript illumination">Manuscript</button>`
      : "";
    readingControls = `${modeBtns}${modeBtns ? '<span class="bar-sep wide-only"></span>' : ""}${marksBtn}${msBtn}<span class="bar-sep wide-only"></span>`;
  } else if (msSupported) {
    readingControls = `<button class="bar-btn mobile-hide" type="button" id="tb-manuscript" aria-pressed="${msOn}" title="Toggle manuscript illumination">Manuscript</button><span class="bar-sep mobile-hide"></span>`;
  }

  const readerNav = options.readerId
    ? `<span class="bar-group mobile-hide">`
      + `<a class="bar-link${options.activeNav === "lexicon" ? " is-active" : ""}" href="#/${esc(options.readerId)}/lexicon">Lexicon</a>`
      + `<a class="bar-link${options.activeNav === "search" ? " is-active" : ""}" href="#/${esc(options.readerId)}/search">Search</a>`
      + `<a class="bar-link${options.activeNav === "study" ? " is-active" : ""}" href="#/${esc(options.readerId)}/study">Study</a>`
      + `</span>`
    : "";

  let scriptBtn = "";
  if (options.readerId && options.pack?.scripts?.length) {
    const cur = activeDisplayScript(options.readerId, options.pack);
    const nextLabel = cur ? (options.pack.scriptLabel ?? options.pack.name) : options.pack.scripts[0]!.label;
    scriptBtn = `<button class="bar-btn" type="button" id="tb-script" title="Switch script">${esc(nextLabel)}</button>`;
  }

  // Compact mobile/narrow popover for reading layout, marks, manuscript mode, reader nav, and theme.
  const hasMenu = Boolean(options.readerId || options.reading);
  const menuClass = options.reading ? "compact-reading-only" : "mobile-only";
  const menuBtn = hasMenu
    ? `<button class="bar-btn ${menuClass}" type="button" id="tb-menu" aria-expanded="false" aria-haspopup="true" aria-controls="tb-menu-pop">${options.reading ? "Aa" : "Menu"}</button>`
    : "";
  const menuPopHtml = hasMenu
    ? `<div class="tb-menu-pop no-print" id="tb-menu-pop" hidden role="menu">
        ${options.reading?.hasTranslation
          ? `<div class="tb-menu-section">
              <span class="tb-menu-label">Layout</span>
              <div class="tb-menu-seg" role="group" aria-label="Reading layout">
                ${(["parallel", "veil", "source"] as const).map((m) => {
                  const label = m === "parallel" ? "Parallel" : m === "veil" ? "Veil" : "Source";
                  return `<button type="button" class="tb-seg-btn" data-read-mode="${m}" aria-pressed="${options.reading!.mode === m}">${label}</button>`;
                }).join("")}
              </div>
            </div>`
          : ""}
        ${options.reading
          ? `<button type="button" class="tb-menu-row" id="tb-menu-marks" aria-pressed="${options.reading.marksOn}">
              <span>Vocabulary marks</span>
              <span class="tb-menu-state">${options.reading.marksOn ? "On" : "Off"}</span>
            </button>`
          : ""}
        ${msSupported
          ? `<button type="button" class="tb-menu-row" id="tb-menu-manuscript" aria-pressed="${msOn}">
              <span>Manuscript style</span>
              <span class="tb-menu-state">${msOn ? "On" : "Off"}</span>
            </button>`
          : ""}
        ${options.readerId
          ? `<div class="tb-menu-nav">
              <a class="tb-menu-link${options.activeNav === "lexicon" ? " is-active" : ""}" href="#/${esc(options.readerId)}/lexicon">Lexicon</a>
              <a class="tb-menu-link${options.activeNav === "search" ? " is-active" : ""}" href="#/${esc(options.readerId)}/search">Search</a>
              <a class="tb-menu-link${options.activeNav === "study" ? " is-active" : ""}" href="#/${esc(options.readerId)}/study">Study</a>
            </div>`
          : ""}
        <button type="button" class="tb-menu-row" id="tb-menu-theme">
          <span>Appearance</span>
          <span class="tb-menu-state">◐ Toggle</span>
        </button>
      </div>`
    : "";

  const storageBanner = appState.bootInfo?.storageMode === "memory"
    ? `<div class="storage-banner no-print" role="status">
        <span>${appState.bootInfo.storageReason === "locked"
          ? "Another tab is holding offline storage — this tab is in temporary memory mode and changes will not be saved."
          : "Offline storage (OPFS) is unavailable in this window — changes will not be saved after closing."}</span>
        ${appState.bootInfo.storageReason === "locked"
          ? `<button class="text-action" type="button" id="tb-retry-storage">Retry storage</button>`
          : ""}
      </div>`
    : "";

  return `<header class="topbar no-print">
    <div class="topbar-left">
      ${outlineBtn}
      ${backHtml}
      <nav class="crumbs${backHtml ? " has-mobile-back" : ""}" aria-label="Breadcrumb">${crumbsHtml}</nav>
    </div>
    <div class="topbar-right">
      ${readingControls}
      ${readerNav}
      ${scriptBtn}
      ${menuBtn}
      <button class="bar-btn" type="button" id="tb-palette" aria-label="Jump or search" title="Jump to passage, work, or command (⌘K or /)"><span class="kbd-hint desktop-only">⌘K</span><span class="mobile-only icon-search" aria-hidden="true">⌕</span></button>
      <button class="bar-btn icon-glyph${hasMenu ? " mobile-hide" : ""}" type="button" id="tb-theme" aria-label="Toggle dark mode" title="Toggle theme">◐</button>
    </div>
    ${menuPopHtml}
  </header>${storageBanner}`;
}

export function wireTopbar(options: {
  readerId?: string;
  pack?: LanguagePack;
  onScriptChange?: () => void;
  onModeChange?: (mode: ReadingMode) => void;
  onMarksToggle?: () => void;
  onOutlineToggle?: () => void;
}): () => void {
  const menuBtn = document.getElementById("tb-menu");
  const menuPop = document.getElementById("tb-menu-pop");
  const closeMenu = () => {
    if (!menuPop) return;
    menuPop.hidden = true;
    menuBtn?.setAttribute("aria-expanded", "false");
  };

  menuBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!menuPop) return;
    const nextOpen = menuPop.hidden;
    menuPop.hidden = !nextOpen;
    menuBtn.setAttribute("aria-expanded", String(nextOpen));
  });
  menuPop?.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("a")) closeMenu();
  });

  const onDocClick = (e: MouseEvent) => {
    if (!menuPop || menuPop.hidden) return;
    const t = e.target as Node;
    if (!menuPop.contains(t) && !menuBtn?.contains(t)) closeMenu();
  };
  document.addEventListener("click", onDocClick);

  document.getElementById("tb-theme")?.addEventListener("click", toggleTheme);
  document.getElementById("tb-retry-storage")?.addEventListener("click", () => location.reload());
  document.getElementById("tb-menu-theme")?.addEventListener("click", () => {
    toggleTheme();
    closeMenu();
  });
  document.getElementById("tb-palette")?.addEventListener("click", () => {
    closeMenu();
    openCommandPalette();
  });
  document.getElementById("tb-outline")?.addEventListener("click", () => {
    closeMenu();
    options.onOutlineToggle?.();
  });
  document.getElementById("tb-marks")?.addEventListener("click", () => options.onMarksToggle?.());
  document.getElementById("tb-menu-marks")?.addEventListener("click", () => options.onMarksToggle?.());
  const onToggleManuscript = () => {
    const next = toggleManuscript(options.readerId);
    toast(next ? "Manuscript edition" : "Critical edition");
  };
  document.getElementById("tb-manuscript")?.addEventListener("click", onToggleManuscript);
  document.getElementById("tb-menu-manuscript")?.addEventListener("click", onToggleManuscript);
  document.querySelectorAll<HTMLButtonElement>("[data-read-mode]").forEach((btn) => {
    btn.addEventListener("click", () => options.onModeChange?.(btn.dataset.readMode as ReadingMode));
  });
  document.getElementById("tb-script")?.addEventListener("click", () => {
    if (!options.readerId || !options.pack?.scripts?.length) return;
    const cur = activeDisplayScript(options.readerId, options.pack);
    setDisplayScript(options.readerId, cur ? "" : options.pack.scripts[0]!.id);
    const btn = document.getElementById("tb-script");
    if (btn) btn.textContent = cur ? options.pack.scripts[0]!.label : (options.pack.scriptLabel ?? options.pack.name);
    options.onScriptChange?.();
  });

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && menuPop && !menuPop.hidden) {
      closeMenu();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      closeMenu();
      openCommandPalette();
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
      return;
    }
    if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      closeMenu();
      openCommandPalette();
    }
  };
  document.addEventListener("keydown", onKey);
  return () => {
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("click", onDocClick);
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Unified ⌘K Command & Citation Jump Palette

interface PaletteAction {
  title: string;
  hint: string;
  run: () => void;
}

export function openCommandPalette(): void {
  document.getElementById("cr-palette-modal")?.remove();
  const ctx = appState.paletteContext;

  const backdrop = document.createElement("div");
  backdrop.id = "cr-palette-modal";
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `<div class="modal-panel" role="dialog" aria-modal="true" aria-label="Jump or command">
    <div class="palette-input-wrap">
      <input class="palette-input" id="cr-palette-input" type="search" autocomplete="off" spellcheck="false"
        placeholder="Jump to citation (e.g. 1.23, Aen. 1.157), work, or search…" />
      <button class="palette-close" type="button" id="cr-palette-close" aria-label="Close"><span class="kbd-hint desktop-only">Esc</span><span class="mobile-only" aria-hidden="true">×</span></button>
    </div>
    <ul class="palette-list" id="cr-palette-list" role="listbox"></ul>
  </div>`;
  document.body.append(backdrop);

  const input = backdrop.querySelector<HTMLInputElement>("#cr-palette-input")!;
  const listEl = backdrop.querySelector<HTMLUListElement>("#cr-palette-list")!;
  let selected = 0;
  let actions: PaletteAction[] = [];

  const close = () => {
    document.removeEventListener("keydown", onKey);
    backdrop.remove();
  };

  const buildActions = (rawQuery: string): PaletteAction[] => {
    const q = rawQuery.trim();
    const ql = q.toLowerCase();
    const out: PaletteAction[] = [];

    // 1. Direct citation match in current work / current reader, then across catalog readers.
    if (q) {
      const here = ctx.works?.find((w) => w.slug === ctx.workSlug);
      if (here && ctx.onJumpWorkCite && /^\d/.test(q)) {
        const normCite = q.trim().replace(/[\s:,]+/g, ".");
        out.push({
          title: `Go to ${here.title} ${normCite}`,
          hint: "Passage",
          run: () => ctx.onJumpWorkCite?.(normCite),
        });
      }

      if (ctx.readerId && ctx.works?.length) {
        const citeWorks: CiteWork[] = ctx.works.map((w) => ({ slug: w.slug, abbr: w.abbr, levels: w.levels }));
        const res = resolveCite(q, citeWorks);
        if (res) {
          const targetWork = ctx.works.find((w) => w.slug === res.work.slug);
          const label = `${targetWork?.title ?? res.work.slug}${res.cite ? ` ${res.cite}` : ""}`;
          out.push({
            title: `Go to ${label}`,
            hint: "Citation",
            run: () => {
              if (res.work.slug === ctx.workSlug && res.cite && ctx.onJumpWorkCite) {
                ctx.onJumpWorkCite(res.cite);
              } else {
                const qs = res.cite ? `?cite=${encodeURIComponent(res.cite)}` : "";
                go(`#/${encodeURIComponent(ctx.readerId!)}/read/${encodeURIComponent(res.work.slug)}${qs}`);
              }
            },
          });
        }
      }

      if (appState.catalog) {
        const otherWorks = appState.catalog.readers
          .filter((reader) => reader.id !== ctx.readerId)
          .flatMap((reader) =>
            reader.works.map((w) => ({
              readerId: reader.id,
              readerShortName: reader.shortName,
              title: w.title,
              slug: w.slug,
              abbr: w.abbr,
              levels: w.levels,
            })),
          );
        const res = resolveCite(q, otherWorks);
        if (res) {
          out.push({
            title: `Go to ${res.work.title}${res.cite ? ` ${res.cite}` : ""}`,
            hint: res.work.readerShortName,
            run: () => {
              const qs = res.cite ? `?cite=${encodeURIComponent(res.cite)}` : "";
              go(`#/${encodeURIComponent(res.work.readerId)}/read/${encodeURIComponent(res.work.slug)}${qs}`);
            },
          });
        }
      }

      if (ctx.readerId) {
        out.push({
          title: `Search “${q}”`,
          hint: "Full-text search",
          run: () => go(`#/${encodeURIComponent(ctx.readerId!)}/search?q=${encodeURIComponent(q)}`),
        });
        out.push({
          title: `Filter lexicon for “${q}”`,
          hint: "Lexicon",
          run: () => go(`#/${encodeURIComponent(ctx.readerId!)}/lexicon?q=${encodeURIComponent(q)}`),
        });
      }
    }

    // 2. Works in the active reader.
    if (ctx.readerId && ctx.works?.length) {
      for (const w of ctx.works) {
        if (ql && !`${w.title} ${w.english} ${w.abbr}`.toLowerCase().includes(ql)) continue;
        out.push({
          title: w.title,
          hint: w.english || w.abbr,
          run: () => go(`#/${encodeURIComponent(ctx.readerId!)}/read/${encodeURIComponent(w.slug)}`),
        });
      }
    }

    // 3. Installed & catalog readers.
    if (appState.catalog) {
      for (const r of appState.catalog.readers) {
        if (ql && !`${r.name} ${r.shortName} ${r.language}`.toLowerCase().includes(ql)) continue;
        const cols = r.collections;
        const offlineNote = cols?.length
          ? (() => {
            const n = cols.filter((c) => isCollectionInstalled(r.id, c.id)).length;
            return n === cols.length ? " · Offline" : n > 0 ? ` · ${n}/${cols.length} offline` : "";
          })()
          : (isReaderInstalled(r.id) ? " · Offline" : "");
        out.push({
          title: r.name,
          hint: `${r.language}${offlineNote}`,
          run: () => go(cols?.length ? `#/${encodeURIComponent(r.id)}` : readerEntryHash(r)),
        });
      }
    }

    // 4. Navigation & mode commands.
    const cmds: PaletteAction[] = [
      ...(ctx.onToggleMode
        ? [
          { title: "Reading layout: Parallel", hint: "Facing text", run: () => ctx.onToggleMode?.("parallel") },
          { title: "Reading layout: Veil translation", hint: "Peek on click/hover", run: () => ctx.onToggleMode?.("veil") },
          { title: "Reading layout: Source only", hint: "Single column", run: () => ctx.onToggleMode?.("source") },
        ]
        : []),
      ...(ctx.onToggleMarks ? [{ title: "Toggle vocabulary marks", hint: "m", run: () => ctx.onToggleMarks?.() }] : []),
      ...(ctx.onToggleOutline ? [{ title: "Toggle outline rail", hint: "o", run: () => ctx.onToggleOutline?.() }] : []),
      ...(hasManuscript(ctx.readerId)
        ? [{
          title: getManuscriptEnabled() ? "Switch to Critical edition" : "Switch to Manuscript edition",
          hint: "Style",
          run: () => {
            const next = toggleManuscript(ctx.readerId);
            toast(next ? "Manuscript edition" : "Critical edition");
          },
        }]
        : []),
      ...(ctx.readerId
        ? [
          { title: "Open Study room", hint: "Passages · Parsing · Review", run: () => go(`#/${encodeURIComponent(ctx.readerId!)}/study`) },
          { title: "Open Lexicon", hint: "Frequency & vocabulary", run: () => go(`#/${encodeURIComponent(ctx.readerId!)}/lexicon`) },
        ]
        : []),
      { title: "Open Library catalogue", hint: "All texts", run: () => go("#/") },
      { title: "Open Review queue", hint: "All languages", run: () => go("#/review") },
      { title: "Offline storage & backup", hint: "OPFS · user.db", run: () => openStorageModal() },
      { title: "Toggle dark mode", hint: "Theme", run: toggleTheme },
    ];
    for (const c of cmds) {
      if (ql && !`${c.title} ${c.hint}`.toLowerCase().includes(ql)) continue;
      out.push(c);
    }

    return out.slice(0, 14);
  };

  const renderList = () => {
    actions = buildActions(input.value);
    if (selected >= actions.length) selected = Math.max(0, actions.length - 1);
    listEl.innerHTML = actions.length
      ? actions.map((a, i) => `<li class="palette-item" role="option" data-idx="${i}" aria-selected="${i === selected}">
          <span class="palette-title">${esc(a.title)}</span>
          <span class="palette-hint">${esc(a.hint)}</span>
        </li>`).join("")
      : `<li class="palette-item"><span class="muted">No matching passages or commands.</span></li>`;
  };

  const execute = (idx: number) => {
    const action = actions[idx];
    if (!action) return;
    close();
    action.run();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      selected = actions.length ? (selected + 1) % actions.length : 0;
      renderList();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selected = actions.length ? (selected - 1 + actions.length) % actions.length : 0;
      renderList();
    } else if (e.key === "Enter") {
      e.preventDefault();
      execute(selected);
    }
  };

  input.addEventListener("input", () => {
    selected = 0;
    renderList();
  });
  listEl.addEventListener("click", (e) => {
    const item = (e.target as HTMLElement).closest<HTMLLIElement>("[data-idx]");
    if (item) execute(Number(item.dataset.idx));
  });
  backdrop.querySelector("#cr-palette-close")?.addEventListener("click", close);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener("keydown", onKey);
  renderList();
  input.focus();
}

// ---------------------------------------------------------------------------------------------------------------
// Offline Storage & user.db Backup Modal

export function openStorageModal(): void {
  document.getElementById("cr-storage-modal")?.remove();
  const backdrop = document.createElement("div");
  backdrop.id = "cr-storage-modal";
  backdrop.className = "modal-backdrop";

  const renderInner = () => {
    const info = appState.bootInfo;
    const totalBytes = info.installed.reduce((sum, p) => sum + p.bytes, 0);
    const corpusPacks = info.installed.filter((p) => p.kind === "corpus");
    const langPacks = info.installed.filter((p) => p.kind === "lang");

    const rowsHtml = corpusPacks.length
      ? `<table class="ruled-table">
          <thead><tr><th>Reader</th><th class="num">Size</th><th class="num"></th></tr></thead>
          <tbody>
            ${corpusPacks.map((p) => {
              const cat = appState.catalog?.readers.find((r) => r.id === p.packId);
              const colIds = p.collections ? Object.keys(p.collections) : [];
              const colRows = colIds.length > 1
                ? colIds.map((cid) => {
                  const colInfo = cat?.collections?.find((c) => c.id === cid);
                  return `<tr class="storage-sub-row">
                    <td>${esc(colInfo?.title ?? cid)}</td>
                    <td class="num muted">collection</td>
                    <td class="num"><button class="text-action muted-action" type="button" data-rm-col-reader="${esc(p.packId)}" data-rm-col="${esc(cid)}" data-rm-pack="${esc(cat?.pack ?? "")}">Remove</button></td>
                  </tr>`;
                }).join("")
                : "";
              return `<tr>
                <td>${esc(cat?.name ?? p.packId)}</td>
                <td class="num">${formatBytes(p.bytes)}</td>
                <td class="num"><button class="text-action muted-action" type="button" data-rm-reader="${esc(p.packId)}" data-rm-pack="${esc(cat?.pack ?? "")}">${colIds.length > 1 ? "Remove all" : "Remove"}</button></td>
              </tr>${colRows}`;
            }).join("")}
          </tbody>
        </table>`
      : `<p class="muted">No texts cached locally yet. Open any text from the catalogue to download it automatically.</p>`;

    backdrop.innerHTML = `<div class="modal-panel" role="dialog" aria-modal="true" aria-label="Offline storage">
      <div class="modal-head">
        <h2>Offline storage &amp; backup</h2>
        <button class="scholia-close" type="button" id="st-close" aria-label="Close">×</button>
      </div>
      <div class="modal-body">
        <p class="ui-sans muted" style="margin:0 0 1rem">
          SQLite ${esc(info.sqliteVersion)} · ${info.storageMode === "opfs" ? "OPFS persistent" : "Session memory"}
          · ${corpusPacks.length} text${corpusPacks.length === 1 ? "" : "s"}, ${langPacks.length} language pack${langPacks.length === 1 ? "" : "s"} (${formatBytes(totalBytes)})
        </p>
        ${rowsHtml}
        <div style="margin-top:1.4rem;padding-top:1rem;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:0.75rem">
          <span class="ui-sans muted">Learner database (progress, bookmarks, vocabulary, cards)</span>
          <span style="display:inline-flex;gap:0.6rem">
            <button class="rule-btn" type="button" id="st-export">Export user.db</button>
            <button class="rule-btn" type="button" id="st-import">Import</button>
            <input type="file" id="st-import-file" accept=".db,.sqlite,.sqlite3" hidden />
          </span>
        </div>
      </div>
    </div>`;

    backdrop.querySelector("#st-close")?.addEventListener("click", close);
    backdrop.querySelectorAll<HTMLButtonElement>("[data-rm-reader]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const installed = await db.call("removeReader", {
          readerId: btn.dataset.rmReader!,
          packId: btn.dataset.rmPack ?? "",
        });
        syncInstalled(installed);
        toast("Removed offline pack");
        renderInner();
        if (location.hash === "" || location.hash === "#/" || location.hash.startsWith("#/?") || location.hash.startsWith(`#/${encodeURIComponent(btn.dataset.rmReader!)}`)) {
          void appState.renderRoute();
        }
      });
    });

    backdrop.querySelectorAll<HTMLButtonElement>("[data-rm-col]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const ok = await removeCollectionPack(btn.dataset.rmColReader!, btn.dataset.rmCol!, btn.dataset.rmPack ?? "");
        if (!ok) return;
        toast("Removed collection");
        renderInner();
        void appState.renderRoute();
      });
    });

    backdrop.querySelector("#st-export")?.addEventListener("click", async () => {
      const bytes = await db.call("exportUserDb");
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/x-sqlite3" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `glossa-user-${new Date().toISOString().slice(0, 10)}.db`;
      a.click();
      URL.revokeObjectURL(url);
      toast("Exported user.db");
    });

    const fileInput = backdrop.querySelector<HTMLInputElement>("#st-import-file");
    backdrop.querySelector("#st-import")?.addEventListener("click", () => fileInput?.click());
    fileInput?.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        appState.bootInfo = await db.call("importUserDb", { bytes });
        syncInstalled(appState.bootInfo.installed);
        toast("Imported user.db");
        renderInner();
        void appState.renderRoute();
      } catch (err) {
        toast(`Import failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    });
  };

  const close = () => {
    document.removeEventListener("keydown", onKey);
    backdrop.remove();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") close();
  };

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener("keydown", onKey);
  renderInner();
  document.body.append(backdrop);
}
