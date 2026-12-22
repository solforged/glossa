// Shared application state, preferences, catalog/pack management, and navigation helpers.
import type { LanguagePack, ReadingAidMode } from "../../src/lang/types";
import { hydrateCatalogWorks, PACK_SCHEMA_VERSION, type CatalogCollection, type CatalogReader, type PackCatalog, type PackedSiteMeta } from "../../src/lib/pack-codec";
import { READERS, type ReaderId } from "../../src/sites/registry";
import { authorsFor, type Person } from "./authors";
import { db, PackMissingError } from "./db.client";
import { hasCollectionEditions, manuscriptOfflineAssets } from "./manuscript";
import type { BootInfo, InstallProgress, InstalledPackRecord } from "./protocol";

export const PACKS_BASE = (import.meta.env.VITE_PACKS_URL as string | undefined) ?? "/packs";

export type ReadingMode = "parallel" | "veil" | "source";
export type { ReadingAidMode };
export type Theme = "light" | "sepia" | "dark";
export type FontSize = "sm" | "md" | "lg" | "xl";
export type LineHeight = "tight" | "normal" | "loose";

export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(`glossa:${key}`);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(`glossa:${key}`, value);
  } catch {
    // Storage disabled or quota exceeded; keep in-memory state for this session.
  }
}

export function removeStorage(key: string): void {
  try {
    localStorage.removeItem(`glossa:${key}`);
  } catch {
    // Storage disabled: nothing was kept.
  }
}

export interface PaletteContext {
  readerId?: string;
  workSlug?: string;
  works?: readonly { slug: string; abbr: string; title: string; english: string; levels: readonly { name: string; list?: boolean; opening?: boolean }[] }[];
  onJumpWorkCite?: (cite: string) => void;
  onToggleMode?: (mode: ReadingMode) => void;
  onToggleMarks?: () => void;
  onToggleScript?: () => void;
  /** Opens the Highlight form picker; only present while the bar has one. */
  onOpenHighlight?: () => void;
  scriptNextLabel?: string;
}

export const appState = {
  bootInfo: null as unknown as BootInfo,
  catalog: null as PackCatalog | null,
  /** Settles once the network catalog has been adopted or failed; true when it replaced `catalog`. */
  catalogSettled: Promise.resolve(false) as Promise<boolean>,
  installedSet: new Set<string>(),
  activeInstallReader: null as string | null,
  paletteContext: {} as PaletteContext,
  routeSeq: 0,
  renderRoute: (() => {}) as () => Promise<void> | void,
};

export function syncInstalled(records: InstalledPackRecord[]): void {
  appState.bootInfo = { ...appState.bootInfo, installed: records };
  appState.installedSet = new Set(records.map((r) => r.file));
}

export function getInstalledPack(file: string): InstalledPackRecord | undefined {
  return appState.bootInfo?.installed.find((p) => p.file === file);
}

export function isReaderInstalled(readerId: string): boolean {
  return appState.installedSet.has(`corpus-${readerId}.db`);
}

export function isStorageLocked(): boolean {
  return appState.bootInfo?.storageReason === "locked";
}

/**
 * What a downloaded text is to the reader: "Offline" when OPFS keeps it across visits, only "Downloaded" when
 * this window holds it in memory until it closes.
 */
export function savedLabel(): "Offline" | "Downloaded" {
  return appState.bootInfo?.storageMode === "memory" ? "Downloaded" : "Offline";
}

/**
 * Asks the browser to exempt OPFS (packs and user.db) from eviction. Chromium and Safari decide silently;
 * Firefox asks once and remembers the answer.
 */
export function requestPersistentStorage(): void {
  if (appState.bootInfo?.storageMode !== "opfs") return;
  const storage = navigator.storage;
  if (!storage?.persisted || !storage?.persist) return;
  void storage.persisted().then((persisted) => persisted || storage.persist()).catch(() => {});
}

export function isCollectionInstalled(readerId: string, collectionId: string): boolean {
  const rec = getInstalledPack(`corpus-${readerId}.db`);
  if (!rec) return false;
  // Legacy monolithic corpus DBs have no `collections` map and include all collections.
  if (!rec.collections) return true;
  return Object.hasOwn(rec.collections, collectionId);
}

export function findCatalogReader(readerId: string): CatalogReader | undefined {
  return appState.catalog?.readers.find((r) => r.id === readerId);
}

/** Installed editions in catalog order, then any local texts missing from an offline or stale catalog. */
export function languageEditions(packId: string): string[] {
  const editions: string[] = [];
  for (const reader of appState.catalog?.readers ?? []) {
    if (reader.pack === packId && isReaderInstalled(reader.id)) editions.push(reader.id);
  }
  for (const rec of appState.bootInfo?.installed ?? []) {
    if (rec.kind !== "corpus" || editions.includes(rec.packId)) continue;
    if (packIdForReader(rec.packId) === packId) editions.push(rec.packId);
  }
  return editions;
}

export interface Crumb {
  label: string;
  href?: string;
}

/** Downloads and updates reuse a shared dictionary only when its installed hash is current. */
function languageDownloadBytes(packId: string): number {
  const language = appState.catalog?.languages[packId];
  return language && getInstalledPack(language.file)?.sha256 !== language.sha256 ? language.zstBytes : 0;
}

export function downloadBytes(reader: CatalogReader, collection?: CatalogCollection): number {
  return (collection ?? reader).zstBytes + languageDownloadBytes(reader.pack);
}

/** The crumbs above any reader-scoped page; the reader's own crumb follows. */
export function libraryCrumbs(): Crumb[] {
  return [{ label: "Library", href: "#/" }];
}

export function languageHash(packId: string, offline = false): string {
  return `#/language/${encodeURIComponent(packId)}${offline ? "?offline=1" : ""}`;
}

export function languageCrumbs(packId: string, fallbackName: string): Crumb[] {
  return [
    ...libraryCrumbs(),
    { label: appState.catalog?.languages[packId]?.name ?? fallbackName, href: languageHash(packId) },
  ];
}

/** A work or its reference pages return to the collection they came from, or the edition if it isn't split. */
export function readerCrumbs(
  readerId: string,
  packId: string,
  site: Pick<PackedSiteMeta, "shortName">,
  pack: Pick<LanguagePack, "name">,
  collectionId?: string,
): Crumb[] {
  const reader = findCatalogReader(readerId);
  const collection = reader?.collections?.find((c) => c.id === collectionId);
  return [
    ...languageCrumbs(packId, reader?.language ?? pack.name),
    collection
      ? { label: collection.title, href: collectionHash(readerId, collection.id) }
      : { label: site.shortName, href: `#/${encodeURIComponent(readerId)}` },
  ];
}

export function findCollectionForWork(reader: CatalogReader | undefined, workSlug: string): CatalogCollection | undefined {
  return reader?.collections?.find((c) => c.works.some((w) => w.slug === workSlug));
}

/**
 * A reader in more collections than this (or with multiple collections totaling more than MAX_WORKS_ON_ONE_PAGE works)
 * opens on an index of them, and each has a page of its own; so does a reader whose collections wear editions of their
 * own (one page wears one).
 */
const MAX_COLLECTIONS_ON_ONE_PAGE = 5;
const MAX_WORKS_ON_ONE_PAGE = 40;

export function hasCollectionPages(reader: CatalogReader | undefined): boolean {
  const cols = reader?.collections;
  const count = cols?.length ?? 0;
  if (!count) return false;
  if (count > MAX_COLLECTIONS_ON_ONE_PAGE || hasCollectionEditions(reader?.id)) return true;
  if (count === 1) return false;
  const totalWorks = reader?.works?.length || cols!.reduce((sum, c) => sum + c.works.length, 0);
  return totalWorks > MAX_WORKS_ON_ONE_PAGE;
}

/** A collection's own page: its contents, downloads and progress. */
export function collectionHash(readerId: string, collectionId: string): string {
  return `#/${encodeURIComponent(readerId)}/${encodeURIComponent(collectionId)}`;
}

export function workHash(readerId: string, slug: string, cite?: string): string {
  return `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(slug)}${cite ? `?cite=${encodeURIComponent(cite)}` : ""}`;
}

export function isWorkInstalled(readerId: string, workSlug: string): boolean {
  if (!isReaderInstalled(readerId)) return false;
  const reader = findCatalogReader(readerId);
  if (!reader?.collections?.length) return true;
  const col = findCollectionForWork(reader, workSlug);
  return col ? isCollectionInstalled(readerId, col.id) : true;
}

/**
 * Bytes to download to update one installed collection (plus its language pack if stale).
 * Returns 0 when the collection is not installed or is current.
 */
export function collectionUpdateBytes(reader: CatalogReader, col: CatalogCollection): number {
  const rec = getInstalledPack(reader.file);
  if (!rec) return 0;
  const cols = rec.collections;
  if (cols && !Object.hasOwn(cols, col.id)) return 0;
  const installedSha = cols ? cols[col.id] : "";
  const colStale = Boolean(col.sha256 && installedSha !== col.sha256);
  return (colStale ? col.zstBytes : 0) + languageDownloadBytes(reader.pack);
}

/**
 * What updating an installed reader would download: its corpus pack (or stale installed collections)
 * and its language pack when the catalogue lists a different build from the one installed.
 */
export function readerUpdateBytes(reader: CatalogReader): number {
  const rec = getInstalledPack(reader.file);
  if (!rec) return 0;
  if (reader.collections?.length) {
    let bytes = languageDownloadBytes(reader.pack);
    for (const col of reader.collections) {
      if (rec.collections && !Object.hasOwn(rec.collections, col.id)) continue;
      const installedSha = rec.collections ? rec.collections[col.id] : "";
      if (col.sha256 && installedSha !== col.sha256) bytes += col.zstBytes;
    }
    return bytes;
  }

  const corpusStale = Boolean(reader.sha256 && rec.sha256 && rec.sha256 !== reader.sha256);
  return (corpusStale ? reader.zstBytes : 0) + languageDownloadBytes(reader.pack);
}

export function packIdForReader(readerId: string): string {
  const fromCatalog = findCatalogReader(readerId)?.pack;
  if (fromCatalog) return fromCatalog;
  if (Object.hasOwn(READERS, readerId)) return READERS[readerId as ReaderId].pack;
  return "";
}

const CATALOG_CACHE_KEY = "glossa-catalog-cache";
/** The service worker's stable cache for content-hashed lazy assets (app/public/sw.js `ASSETS_CACHE`). */
const OFFLINE_ASSETS_CACHE = "glossa-assets-v1";

function parseCatalog(text: string): PackCatalog | null {
  try {
    const data = JSON.parse(text) as unknown;
    if (!data || typeof data !== "object") return null;
    const c = data as Partial<PackCatalog>;
    if (!Array.isArray(c.readers) || !c.languages || typeof c.languages !== "object") return null;
    return hydrateCatalogWorks(c as PackCatalog);
  } catch {
    return null;
  }
}

/** True when the catalogue advertises a newer pack schema than this app shell understands. */
export function isCatalogSchemaIncompatible(catalog: PackCatalog | null = appState.catalog): boolean {
  return Boolean(
    catalog
    && typeof catalog.schemaVersion === "number"
    && catalog.schemaVersion > PACK_SCHEMA_VERSION,
  );
}

/** Activates any waiting service worker and reloads the page to pick up a newer app shell. */
export async function reloadAppShell(): Promise<void> {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.update().catch(() => {});
      const waiting = reg.waiting;
      if (waiting) {
        let reloaded = false;
        const reload = () => {
          if (reloaded) return;
          reloaded = true;
          location.reload();
        };
        navigator.serviceWorker.addEventListener("controllerchange", reload, { once: true });
        waiting.postMessage({ type: "SKIP_WAITING" });
        window.setTimeout(reload, 1200);
        return;
      }
    }
  } catch {
    // Fall through to plain reload.
  }
  location.reload();
}

/**
 * Warms CacheStorage with the manuscript plates and historical figures a newly installed reader or collection
 * needs so opening it for the first time offline never hits a 503.
 */
async function warmOfflineAssets(
  reader: CatalogReader,
  options?: { collection?: CatalogCollection; onlyInstalled?: boolean },
): Promise<void> {
  if (typeof caches === "undefined" || typeof fetch === "undefined") return;
  try {
    const cols = options?.collection
      ? [options.collection]
      : options?.onlyInstalled && reader.collections?.length
        ? reader.collections.filter((c) => isCollectionInstalled(reader.id, c.id))
        : reader.collections;
    const targets = cols?.length
      ? cols.map((c) => ({ collectionId: c.id, slugs: c.works.map((w) => w.slug) }))
      : [{ slugs: reader.works.map((w) => w.slug) }];
    const assetUrls = await manuscriptOfflineAssets(reader.id, targets);
    const urls = new Set<string>();
    const base = typeof document !== "undefined" ? document.baseURI : location.href;
    for (const u of assetUrls) {
      try {
        urls.add(new URL(u, base).href);
      } catch {
        // Ignore malformed asset URL.
      }
    }
    if (!urls.size) return;

    const cache = await caches.open(OFFLINE_ASSETS_CACHE);
    const queue = [...urls];
    const worker = async () => {
      while (queue.length) {
        const url = queue.shift()!;
        try {
          if (await cache.match(url)) continue;
          const res = await fetch(url);
          const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
          // Skip SPA fallback HTML responses so missing assets never poison CacheStorage.
          if (res.ok && !contentType.includes("text/html")) await cache.put(url, res);
        } catch {
          // Best-effort warming; never fail a pack install on an optional offline asset.
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, queue.length) }, worker));
  } catch {
    // Best-effort warming.
  }
}

/**
 * Returns the catalog saved by the last successful fetch (null if none) and a promise of the
 * network copy. `fresh` resolves to null when the fetch fails or returns the saved text unchanged,
 * so callers can paint from `cached` at once and adopt `fresh` only when it differs.
 */
export function loadCatalog(): { cached: PackCatalog | null; fresh: Promise<PackCatalog | null> } {
  const cachedText = readStorage(CATALOG_CACHE_KEY);
  return { cached: cachedText ? parseCatalog(cachedText) : null, fresh: fetchCatalog(cachedText) };
}

/** The network catalog, saved for the next start; null when the fetch fails or it is `savedText` unchanged. */
async function fetchCatalog(savedText: string | null): Promise<PackCatalog | null> {
  try {
    const res = await fetch(`${PACKS_BASE.replace(/\/?$/, "/")}catalog.json`, { cache: "no-cache" });
    if (!res.ok) return null;
    const text = await res.text();
    if (text === savedText) return null;
    const data = parseCatalog(text);
    if (!data) return null;
    writeStorage(CATALOG_CACHE_KEY, text);
    return data;
  } catch {
    return null;
  }
}

/**
 * Runs an install against the catalog this tab holds. A deploy prunes the pack files an older catalog names, so a tab
 * left open across one asks for files that are gone: fetch the catalog again and, when it has changed, install once
 * more from it.
 */
async function withCurrentCatalog<T>(install: () => Promise<T>): Promise<T> {
  try {
    return await install();
  } catch (err) {
    if (!(err instanceof PackMissingError)) throw err;
    const next = await fetchCatalog(readStorage(CATALOG_CACHE_KEY));
    if (!next) throw err;
    appState.catalog = next;
    return install();
  }
}

/** Re-reads a reader from the settled network catalog, so an install never uses pack files a newer catalog pruned. */
async function settledCatalogReader(
  readerId: string,
): Promise<{ reader: CatalogReader; language: PackCatalog["languages"][string] } | null> {
  await appState.catalogSettled;
  const reader = findCatalogReader(readerId);
  const language = reader && appState.catalog?.languages[reader.pack];
  return reader && language ? { reader, language } : null;
}

/** Ensures OPFS is not held by another tab before a persistent write (download or import), toasting if still locked. */
export async function requireStorage(
  message = "Offline storage is in use by another tab — close it or tap “Use storage here” first.",
  durationMs = 4200,
): Promise<boolean> {
  if (!isStorageLocked() || await db.claimStorage()) return true;
  toast(message, { durationMs });
  return false;
}

function warnIncompatibleCatalog(): void {
  toast("A newer version of Glossa is required for these packs. Reload to update.", {
    actionLabel: "Reload",
    onAction: () => void reloadAppShell(),
    durationMs: 8000,
  });
}

export async function installReaderPack(
  reader: CatalogReader,
  onProgress?: (p: InstallProgress) => void,
  options?: { onlyInstalled?: boolean },
): Promise<boolean> {
  if (!appState.catalog || appState.activeInstallReader) return false;
  if (!(await requireStorage())) return false;
  appState.activeInstallReader = reader.id;
  const unsub = onProgress ? db.onProgress(onProgress) : null;
  try {
    const done = await withCurrentCatalog(async () => {
      const current = await settledCatalogReader(reader.id);
      if (!current) return null;
      if (isCatalogSchemaIncompatible()) {
        warnIncompatibleCatalog();
        return null;
      }
      const warm = warmOfflineAssets(current.reader, { onlyInstalled: options?.onlyInstalled });
      const installed = await db.call("installReader", {
        reader: current.reader,
        language: current.language,
        packsBaseUrl: PACKS_BASE,
        ...(options?.onlyInstalled ? { onlyInstalled: true } : {}),
      });
      return { installed, warm };
    });
    if (!done) return false;
    syncInstalled(done.installed);
    requestPersistentStorage();
    await done.warm;
    return true;
  } catch (err) {
    toast(navigator.onLine ? `Download failed: ${err instanceof Error ? err.message : String(err)}`
      : "You are offline, and this text is not on this device.");
    return false;
  } finally {
    unsub?.();
    appState.activeInstallReader = null;
  }
}

export async function installCollectionPack(
  reader: CatalogReader,
  collection: CatalogCollection,
  onProgress?: (p: InstallProgress) => void,
): Promise<boolean> {
  if (!appState.catalog || appState.activeInstallReader) return false;
  if (!(await requireStorage())) return false;
  appState.activeInstallReader = `${reader.id}:${collection.id}`;
  const unsub = onProgress ? db.onProgress(onProgress) : null;
  try {
    const done = await withCurrentCatalog(async () => {
      const current = await settledCatalogReader(reader.id);
      const currentCollection = current?.reader.collections?.find((c) => c.id === collection.id);
      if (!current || !currentCollection) return null;
      if (isCatalogSchemaIncompatible()) {
        warnIncompatibleCatalog();
        return null;
      }
      const warm = warmOfflineAssets(current.reader, { collection: currentCollection });
      const installed = await db.call("installCollection", {
        readerId: reader.id,
        collection: currentCollection,
        language: current.language,
        packsBaseUrl: PACKS_BASE,
        ...(current.reader.siteFile && current.reader.siteSha256
          ? { siteFile: current.reader.siteFile, siteSha256: current.reader.siteSha256 }
          : {}),
      });
      return { installed, warm };
    });
    if (!done) return false;
    syncInstalled(done.installed);
    requestPersistentStorage();
    await done.warm;
    return true;
  } catch (err) {
    toast(navigator.onLine ? `Download failed: ${err instanceof Error ? err.message : String(err)}`
      : "You are offline, and this text is not on this device.");
    return false;
  } finally {
    unsub?.();
    appState.activeInstallReader = null;
  }
}

export async function removeCollectionPack(readerId: string, collectionId: string, packId: string): Promise<boolean> {
  try {
    const installed = await db.call("removeCollection", { readerId, collectionId, packId });
    syncInstalled(installed);
    return true;
  } catch (err) {
    toast(`Remove failed: ${err instanceof Error ? err.message : String(err)}`);
    return false;
  }
}

export function go(hash: string): void {
  if (location.hash === hash) void appState.renderRoute();
  else location.hash = hash;
}

/**
 * A scroll event alone can't distinguish a reader's movement from scrollTo or layout anchoring.
 * Count vertical page movement after a wheel, one-finger pan, scroll key or scrollbar drag.
 * A jump resets the gesture; scrollend ends momentum. Expire unused input (e.g. scrolling a panel)
 * and keep following momentum in browsers without scrollend.
 */
export function wireReadingScroll(onScroll: (byHand: boolean) => void): { reset: () => void; dispose: () => void } {
  const controller = new AbortController();
  const options = { passive: true, signal: controller.signal };
  const keys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
  let lastY = window.scrollY;
  let inputUntil = 0;
  let dragging = false;
  const arm = () => { inputUntil = performance.now() + 200; };
  const reset = () => {
    inputUntil = 0;
    dragging = false;
  };
  window.addEventListener("wheel", (e) => {
    if (e.deltaY && !e.ctrlKey) arm();
  }, options);
  window.addEventListener("touchmove", (e) => {
    if (e.touches.length === 1) arm();
  }, options);
  window.addEventListener("keydown", (e) => {
    reset();
    if (e.defaultPrevented || !keys.includes(e.key)) return;
    const target = e.target as HTMLElement | null;
    if (target?.isContentEditable || target?.closest("input, textarea, select")) return;
    if (e.key === " " && target?.closest("button, summary")) return;
    arm();
  }, options);
  window.addEventListener("pointerdown", (e) => {
    reset();
    const root = document.documentElement;
    dragging = e.pointerType === "mouse" && e.button === 0 && (e.target === root || e.clientX >= root.clientWidth);
  }, options);
  const release = () => {
    if (dragging) arm();
    dragging = false;
  };
  window.addEventListener("pointerup", release, options);
  window.addEventListener("pointercancel", release, options);
  window.addEventListener("scrollend", reset, options);
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    const byHand = y !== lastY && (dragging || performance.now() < inputUntil);
    lastY = y;
    if (byHand) arm();
    onScroll(byHand);
  }, options);
  return { reset, dispose: () => controller.abort() };
}

/**
 * Marks a work finished once the reader scrolls its last row into view. The saved place follows the reading line,
 * which the last row seldom reaches, so it cannot tell; marking leaves that place where it is.
 */
export function watchWorkEnd(textEl: HTMLElement, readerId: string, slug: string, rowCount: number): () => void {
  const scroll = wireReadingScroll((byHand) => {
    if (!byHand) return;
    const last = textEl.querySelector<HTMLElement>(`.row[data-ord="${rowCount - 1}"]`);
    if (!last || last.getBoundingClientRect().bottom > window.innerHeight) return;
    scroll.dispose();
    void db.call("setFinished", { corpusId: readerId, workSlug: slug, finished: true, cite: last.dataset.cite!, ord: rowCount - 1 });
  });
  return scroll.dispose;
}

export function readerEntryHash(reader: Pick<CatalogReader, "id" | "works">): string {
  return reader.works.length === 1 ? workHash(reader.id, reader.works[0]!.slug) : `#/${encodeURIComponent(reader.id)}`;
}

export interface AuthorLink extends Person {
  href: string;
  title: string;
  language: string;
}

/** Authors can point to a reader, a collection, or a single text in an anthology. */
export function authorLinks(readers: readonly CatalogReader[], offline = false): AuthorLink[] {
  return readers.flatMap((reader) => authorsFor(reader).flatMap((a) => {
    const col = reader.collections?.find((c) => c.id === a.collection);
    if (offline && !(col ? isCollectionInstalled(reader.id, col.id) : isReaderInstalled(reader.id))) return [];
    const href = a.slug ? workHash(reader.id, a.slug) : col ? collectionHash(reader.id, col.id) : readerEntryHash(reader);
    const title = a.slug ? reader.works.find((w) => w.slug === a.slug)?.title : col?.title;
    return [{ ...a, href, title: title ?? reader.name, language: reader.language }];
  }));
}

export interface ToastOptions {
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

/** Drops the toast on screen, with its Undo: a route change calls it so an Undo never outlives the page it belongs to. */
export function dismissToast(): void {
  document.querySelectorAll(".toast").forEach((n) => n.remove());
}

export function toast(msg: string, options?: ToastOptions): void {
  dismissToast();
  const el = document.createElement("div");
  el.className = "toast";
  const span = document.createElement("span");
  span.textContent = msg;
  el.append(span);
  let timer = 0;
  if (options?.actionLabel && options.onAction) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toast-action";
    btn.textContent = options.actionLabel;
    btn.addEventListener("click", () => {
      clearTimeout(timer);
      el.remove();
      options.onAction!();
    });
    el.append(btn);
  }
  document.body.append(el);
  const ms = options?.durationMs ?? (options?.actionLabel ? 5200 : 2200);
  timer = window.setTimeout(() => el.remove(), ms);
}

const THEME_COLORS: Readonly<Record<Theme, string>> = {
  light: "#faf9f6",
  sepia: "#f5efe2",
  dark: "#141618",
};

export function getTheme(): Theme {
  const t = document.documentElement.dataset.theme;
  return t === "dark" || t === "sepia" ? t : "light";
}

export function syncThemeColor(): void {
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg || THEME_COLORS[getTheme()]);
}

export function setTheme(theme: Theme): void {
  if (theme === "light") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  writeStorage("theme", theme);
  syncThemeColor();
}

export function toggleTheme(): void {
  setTheme(getTheme() === "dark" ? "light" : "dark");
}

export function getFontSize(): FontSize {
  const s = document.documentElement.dataset.size;
  return s === "sm" || s === "lg" || s === "xl" ? s : "md";
}

export function setFontSize(size: FontSize): void {
  if (size === "md") delete document.documentElement.dataset.size;
  else document.documentElement.dataset.size = size;
  writeStorage("cr-font-size", size);
}

export function getLineHeight(): LineHeight {
  const l = document.documentElement.dataset.leading;
  return l === "tight" || l === "loose" ? l : "normal";
}

export function setLineHeight(leading: LineHeight): void {
  if (leading === "normal") delete document.documentElement.dataset.leading;
  else document.documentElement.dataset.leading = leading;
  writeStorage("cr-line-height", leading);
}

export function getReadingMode(): ReadingMode {
  const saved = readStorage("cr-reading-mode");
  if (saved === "veil" || saved === "source") return saved;
  return "parallel";
}

export function setReadingMode(mode: ReadingMode): void {
  writeStorage("cr-reading-mode", mode);
}

export function getMarksEnabled(): boolean {
  return readStorage("cr-marks") === "1";
}

export function setMarksEnabled(on: boolean): void {
  writeStorage("cr-marks", on ? "1" : "0");
}

/** Per-device: a second lookup of an untouched word makes it Learning and adds its review card (default off). */
export function getLearnOnRepeatLookup(): boolean {
  return readStorage("cr-learn-on-repeat") === "1";
}

export function setLearnOnRepeatLookup(on: boolean): void {
  writeStorage("cr-learn-on-repeat", on ? "1" : "0");
}

/** How a word joins review while reading, for empty states; names the repeat-lookup setting only when it is on. */
export function wordsJoinReviewCopy(): string {
  return getLearnOnRepeatLookup()
    ? "Saving a word, marking it Learning, or looking it up a second time adds it to review"
    : "Saving a word or marking it Learning adds it to review";
}

export function getHighlightsVisible(): boolean {
  return readStorage("cr-highlights") !== "0";
}

export function setHighlightsVisible(on: boolean): void {
  writeStorage("cr-highlights", on ? "1" : "0");
}

/** Sync-independent per-language inline reading-aid mode (`aid-${langCode}`), clamped to `allowed` when given. */
export function getReadingAid(langCode: string, allowed?: readonly ReadingAidMode[]): ReadingAidMode {
  const saved = readStorage(`aid-${langCode}`);
  const mode: ReadingAidMode = saved === "vowels" || saved === "translit" ? saved : "off";
  return allowed && !allowed.includes(mode) ? "off" : mode;
}

export function setReadingAid(langCode: string, mode: ReadingAidMode): void {
  const key = `aid-${langCode}`;
  if (mode === "off") removeStorage(key);
  else writeStorage(key, mode);
}
