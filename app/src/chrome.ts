// Shared top bar, unified command/jump palette, and offline storage modal.
import type { LanguagePack } from "../../src/lang/types";
import { formatCite, lookupCite } from "../../src/lib/cite";
import type { CatalogWork } from "../../src/lib/pack-codec";
import { PACK_CODES, READERS, type ReaderId } from "../../src/sites/registry";
import {
    addPasskey,
    createAccount,
    deleteAccount,
    onSyncStatus,
    passkeysSupported,
    signIn,
    signOut,
    syncNow,
    syncStatus,
    type SyncStatus,
} from "./account";
import { db } from "./db.client";
import { activeDisplayScript, setDisplayScript } from "./packs";
import { esc, formatBytes, grammarInventoryGroups } from "./render";
import { isUninflectedLang } from "./study";
import {
    appState,
    authorLinks,
    collectionHash,
    downloadBytes,
    findCatalogReader,
    findCollectionForWork,
    getFontSize,
    getLearnOnRepeatLookup,
    getLineHeight,
    getReadingAid,
    getTheme,
    go,
    isCatalogSchemaIncompatible,
    isCollectionInstalled,
    isReaderInstalled,
    isWorkInstalled,
    languageEditions,
    languageHash,
    packIdForReader,
    readerEntryHash,
    reloadAppShell,
    removeCollectionPack,
    requireStorage,
    savedLabel,
    setFontSize,
    setLearnOnRepeatLookup,
    setLineHeight,
    setReadingAid,
    setTheme,
    syncInstalled,
    toast,
    workHash,
    type AuthorLink,
    type Crumb,
    type FontSize,
    type LineHeight,
    type ReadingAidMode,
    type ReadingMode,
    type Theme
} from "./state";
import { indexWorks, searchWorks, type WorkIndex, type WorkSeries } from "./work-search";
import "./work-search.css";

export interface TopbarOptions {
  crumbs: Crumb[];
  library?: boolean;
  readerId?: string;
  /** Keep reader-scoped style controls visible while hiding the edition's back matter before any pack is installed. */
  hideReaderNav?: boolean;
  /** The language (pack id) of a page that belongs to no one edition, such as Words; an edition implies its own. */
  lang?: string;
  /** The collection being read or browsed, used for the initial glossary and search scope. */
  collectionId?: string;
  activeNav?: "glossary" | "search" | "forms" | "study" | "words" | "notes" | "review";
  /** Whether to offer Forms; defaults to checking `pack` and the reading lens when present. */
  hasForms?: boolean;
  pack?: LanguagePack;
  /** The open work's outline and sibling works, below the edition links in the contents drawer. */
  contents?: string;
  /** Reading-view controls (only on the reading desk, which also gets the running citation). */
  reading?: {
    hasTranslation: boolean;
    mode: ReadingMode;
    marksOn: boolean;
    /** The open work has no vowels to show (WorkInfo.unvocalized). */
    unvocalized?: true;
    /** Whether saved phrase/passage highlights are shown on the reading page (default true). */
    highlightsOn: boolean;
    /** Whether any word is marked Learning or Known in this reader's language. */
    hasLearned: boolean;
    /** Grammar the Highlight lens offers, grouped by dimension; empty for readers without inflection. */
    lens: readonly { label: string; options: readonly { key: string; label: string }[] }[];
  };
}

/** Mac and iOS get ⌘; everywhere else the shortcut is Ctrl. */
const paletteKey = (() => {
  const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform;
  return /^(Mac|iPhone|iPad|iPod)/i.test(platform) ? "⌘K" : "Ctrl K";
})();

const TRANSLATION = [
  { mode: "parallel", label: "Shown", help: "Original and translation side by side" },
  { mode: "veil", label: "Peek", help: "Translation blurred until you hover or tap a passage" },
  { mode: "source", label: "Hidden", help: "Original only" },
] as const satisfies readonly { mode: ReadingMode; label: string; help: string }[];

const PAPER_THEMES = [
  { id: "light", label: "Light" },
  { id: "sepia", label: "Sepia" },
  { id: "dark", label: "Dark" },
] as const satisfies readonly { id: Theme; label: string }[];

const FONT_SIZES = [
  { id: "sm", label: "S", name: "Small" },
  { id: "md", label: "M", name: "Medium" },
  { id: "lg", label: "L", name: "Large" },
  { id: "xl", label: "XL", name: "Extra large" },
] as const satisfies readonly { id: FontSize; label: string; name: string }[];

const LINE_HEIGHTS = [
  { id: "tight", label: "Compact" },
  { id: "normal", label: "Normal" },
  { id: "loose", label: "Relaxed" },
] as const satisfies readonly { id: LineHeight; label: string }[];

const STATIC = import.meta.env.VITE_STATIC === "1";
const PHONE_MQ = "(max-width: 760px)";
const NAV_COLLAPSE_MQ = "(max-width: 900px)";
const isPhone = () => window.matchMedia(PHONE_MQ).matches;

/** True when the reader carries inflected grammatical forms worth offering in the Forms view. */
export function readerHasForms(pack: LanguagePack | undefined, inventory?: readonly string[]): boolean {
  if (isUninflectedLang(pack?.code)) return false;
  if (!inventory) return true;
  return Boolean(pack && grammarInventoryGroups(inventory, pack).length > 0);
}

function translationHelp(mode: ReadingMode): string {
  if (mode === "parallel" && isPhone()) return "Original with translation below";
  return TRANSLATION.find((t) => t.mode === mode)?.help ?? "";
}

const readerLangCode = (readerId?: string): string | undefined =>
  readerId && Object.hasOwn(READERS, readerId) ? PACK_CODES[READERS[readerId as ReaderId].pack] : undefined;

function scriptLangFor(text: string, fallback?: string): string {
  if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/u.test(text)) return fallback === "fa" ? "fa" : "ar";
  if (/[\u0590-\u05FF]/u.test(text)) return "hbo";
  if (/[\u4E00-\u9FFF\u3400-\u4DBF]/u.test(text)) return "lzh-Hant";
  if (/[\u0900-\u097F]/u.test(text)) return "sa-Deva";
  if (/[\u{10330}-\u{1034A}]/u.test(text)) return "got-Goth";
  if (fallback === "cu" && /[\u0400-\u052F\u2DE0-\u2DFF\uA640-\uA69F]/u.test(text)) return "cu";
  if (/[\u0370-\u03FF\u1F00-\u1FFF]/u.test(text)) return "grc";
  return "";
}

function langAttrFor(text: string, fallback?: string): string {
  const lang = scriptLangFor(text, fallback);
  return lang ? ` lang="${lang}"` : "";
}

function applyTheme(theme: Theme): void {
  setTheme(theme);
  document.querySelectorAll<HTMLButtonElement>("[data-theme-set]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.themeSet === theme));
  });
}

/** A new size, spacing, script or reading aid lays out the whole page anew: the passage on the reading line stays there. */
function keepPassage(change: () => void): void {
  // The reading line of views/reader.ts, two fifths down.
  const line = Math.max(140, window.innerHeight * 0.4);
  // At the very top the title stays put instead.
  const row = window.scrollY > 8
    ? Array.from(document.querySelectorAll<HTMLElement>(".desk .row")).find((r) => r.getBoundingClientRect().bottom > line)
    : undefined;
  if (!row) return change();
  const before = row.getBoundingClientRect();
  // How far into the passage the line falls, so a long paragraph keeps its place too.
  const into = (line - before.top) / before.height;
  change();
  const after = row.getBoundingClientRect();
  window.scrollBy({ top: after.top + into * after.height - line, behavior: "instant" });
}

function applyFontSize(size: FontSize): void {
  keepPassage(() => setFontSize(size));
  document.querySelectorAll<HTMLButtonElement>("[data-size-set]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.sizeSet === size));
  });
}

function applyLineHeight(leading: LineHeight): void {
  keepPassage(() => setLineHeight(leading));
  document.querySelectorAll<HTMLButtonElement>("[data-leading-set]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.leadingSet === leading));
  });
}

/** The accent dot on Aa shows while Marks, a grammatical-form lens, or an inline reading aid is active. */
function syncHighlightDots(): void {
  const marks = document.getElementById("tb-hl-marks")?.getAttribute("aria-checked") === "true";
  const lens = Boolean((document.getElementById("tb-lens") as HTMLSelectElement | null)?.value);
  const aid = document.querySelector<HTMLButtonElement>('[data-reading-aid][aria-pressed="true"]')?.dataset.readingAid;
  const aa = document.querySelector<HTMLElement>('.bar-pop[data-pop="aa"]');
  if (aa) aa.dataset.active = String(marks || lens || Boolean(aid && aid !== "off"));
}

/** Brings the popover controls in step with reader state changed outside them (keys, palette, vocabulary edits). */
export function syncReadingBar(s: { mode?: ReadingMode; marksOn?: boolean; highlightsOn?: boolean; hasLearned?: boolean; lensCount?: number | null }): void {
  if (s.mode) {
    document.querySelectorAll<HTMLButtonElement>("[data-read-mode]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.readMode === s.mode));
    });
    const help = document.getElementById("tb-tr-help");
    if (help) help.textContent = translationHelp(s.mode);
  }
  if (s.marksOn !== undefined) document.getElementById("tb-hl-marks")?.setAttribute("aria-checked", String(s.marksOn));
  if (s.highlightsOn !== undefined) document.getElementById("tb-hl-saved")?.setAttribute("aria-checked", String(s.highlightsOn));
  const empty = document.getElementById("tb-hl-empty");
  if (empty && s.hasLearned !== undefined) empty.hidden = s.hasLearned;
  if (s.lensCount !== undefined) {
    const count = document.getElementById("tb-hl-count");
    const clear = document.getElementById("tb-hl-clear");
    if (count) {
      count.hidden = s.lensCount === null;
      count.textContent = s.lensCount === null ? "" : `${s.lensCount || "None"} on this page`;
    }
    if (clear) clear.hidden = s.lensCount === null;
  }
  syncHighlightDots();
}

export async function claimStorageWithFeedback(btn?: HTMLButtonElement | null): Promise<boolean> {
  const prevLabel = btn?.textContent ?? null;
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Switching…";
  }
  const ok = await requireStorage("Still in use by another tab — close the other Glossa tab and try again.");
  if (!ok && btn?.isConnected) {
    btn.disabled = false;
    if (prevLabel !== null) btn.textContent = prevLabel;
  }
  return ok;
}

function storageBannerHtml(): string {
  const info = appState.bootInfo;
  if (!info || (info.storageMode !== "memory" && info.storageReason !== "locked")) return "";
  const locked = info.storageReason === "locked";
  const text = locked
    ? info.storageMode === "memory"
      ? "Another tab or window is using offline storage. Your saved texts are unavailable here until you switch storage over."
      : "Another tab or window took over offline storage. Lookups and changes wait until you switch it back here."
    : info.storageReason === "unreadable"
      ? "Your saved progress could not be opened, so this window is using temporary storage — changes will not be saved after closing."
      : "Offline storage (OPFS) is unavailable in this window — changes will not be saved after closing.";
  const action = locked
    ? `<button class="rule-btn primary" type="button" id="tb-retry-storage">Use storage here</button>`
    : "";
  return `<div class="storage-banner no-print" role="status"><span>${text}</span>${action}</div>`;
}

/** Updates or removes the storage-status banner in place without re-rendering the active reading view. */
export function syncStorageBanner(): void {
  const existing = document.querySelector<HTMLElement>(".storage-banner:not(.update-banner)");
  const html = storageBannerHtml();
  if (!html) {
    existing?.remove();
    return;
  }
  const header = document.querySelector<HTMLElement>("header.topbar");
  if (!header) return;
  existing?.remove();
  header.insertAdjacentHTML("afterend", html);
  wireStorageBannerButton();
}

function wireStorageBannerButton(): void {
  const btn = document.getElementById("tb-retry-storage") as HTMLButtonElement | null;
  btn?.addEventListener("click", () => void claimStorageWithFeedback(btn));
}

/** The citation being read, on the right of the running line; empty hides it (the title row has none). */
export function setRunningCite(cite: string): void {
  const el = document.getElementById("tb-cite");
  if (!el) return;
  // Phones show only the place ("1.11.4", or a section's heading): the title beside it already names the work.
  const cut = cite.includes(" · ") ? cite.indexOf(" · ") + 3 : cite.lastIndexOf(" ") + 1;
  const work = document.createElement("span");
  work.className = "cite-work";
  work.textContent = cite.slice(0, cut);
  el.replaceChildren(work, cite.slice(cut));
  el.hidden = !cite;
}

/**
 * Tab and Shift+Tab go round the controls of `dialog` (and of the toast that may ask about it) instead of reaching the
 * page behind.
 */
function trapTab(e: KeyboardEvent, dialog: Element): void {
  if (e.key !== "Tab") return;
  const items = [dialog, ...document.querySelectorAll(".toast")]
    .flatMap((root) => Array.from(root.querySelectorAll<HTMLElement>("a[href], button, input, select, summary, [tabindex]")))
    .filter((el) => el.tabIndex >= 0 && !el.matches(":disabled") && el.checkVisibility({ visibilityProperty: true }));
  if (!items.length) return;
  e.preventDefault();
  const at = items.indexOf(document.activeElement as HTMLElement);
  const next = at < 0 ? (e.shiftKey ? items.length - 1 : 0) : (at + (e.shiftKey ? -1 : 1) + items.length) % items.length;
  items[next]!.focus();
}

/**
 * Holds Tab inside a modal dialog from now until it closes. Call before moving focus in; call the result on closing,
 * with `true` to give focus back to whatever opened it.
 */
function holdFocus(dialog: Element): (giveBack: boolean) => void {
  const opener = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
  const onTab = (e: KeyboardEvent) => trapTab(e, dialog);
  document.addEventListener("keydown", onTab);
  return (giveBack) => {
    document.removeEventListener("keydown", onTab);
    if (!giveBack) return;
    // The page behind may have been rendered again (a removed download): the same control by id stands for the opener.
    const target = opener?.isConnected ? opener : opener?.id ? document.getElementById(opener.id) : null;
    target?.focus();
  };
}

/** The open contents drawer's toggle, for the palette; null on pages without one. */
let contentsDrawer: { toggle: () => void } | null = null;

type NavLink = { href: string; label: string; title?: string; on: boolean };

/** A line of small-caps links, the current one marked, after an optional word that names what they choose between. */
export function matterLineHtml(links: readonly NavLink[], lead = ""): string {
  return `<p class="matter-line">${lead ? `<span>${esc(lead)}</span>` : ""}${links.map((l) =>
    `<a href="${l.href}"${l.on ? ' aria-current="page"' : ""}${l.title ? ` title="${esc(l.title)}"` : ""}>${esc(l.label)}</a>`,
  ).join('<span aria-hidden="true">·</span>')}</p>`;
}

/** Keep the selected scope across the reference pages, but not a previous search term or filter. */
function referenceQuery(collectionId?: string): string {
  if (collectionId) return `?collection=${encodeURIComponent(collectionId)}`;
  if (/^#\/(?:language|words|review)\//.test(location.hash)) return "?scope=language";
  if (!location.hash.includes("?")) return "";
  const params = new URLSearchParams(location.hash.split("?")[1]);
  if (params.get("scope") === "language") return "?scope=language";
  const collection = params.get("collection");
  return collection ? `?collection=${encodeURIComponent(collection)}` : "";
}

function editionLinks(readerId: string, active: string | undefined, hasForms: boolean, query: string) {
  const base = `#/${encodeURIComponent(readerId)}`;
  return [
    { href: `${base}/glossary${query}`, label: "Glossary", title: "Words by frequency", on: active === "glossary" },
    ...(hasForms ? [{ href: `${base}/forms${query}`, label: "Forms", title: "Search by grammatical form", on: active === "forms" }] : []),
    { href: `${base}/search${query}`, label: "Search", title: "Full-text search", on: active === "search" },
  ];
}

/** An edition's back matter, also available in the contents drawer. */
export function editionMatterHtml(readerId: string, active?: string, hasForms = true, collectionId?: string): string {
  return matterLineHtml(editionLinks(readerId, active, hasForms, referenceQuery(collectionId)));
}

/** A language's own pages, under the title of each: words, notes, drills, and the review queue. */
export function languageLineHtml(packId: string, active?: "words" | "notes" | "study" | "review"): string {
  return matterLineHtml([
    { href: `#/words/${packId}`, label: "Words", on: active === "words" },
    { href: `#/notes?lang=${packId}`, label: "Notes", on: active === "notes" },
    { href: `#/words/${packId}/study`, label: "Study", on: active === "study" },
    { href: `#/review/${packId}`, label: "Review", on: active === "review" },
  ]);
}

function continueReadingFor(readerId: string): { href: string; title: string; langAttr: string } | null {
  const info = appState.bootInfo;
  const recent = info?.recentProgress?.length ? info.recentProgress : info?.latestProgress ? [info.latestProgress] : [];
  const rec = recent.find((p) => p.corpusId === readerId && isWorkInstalled(p.corpusId, p.workSlug));
  if (!rec) return null;
  const reader = findCatalogReader(readerId);
  const work = reader?.works.find((w) => w.slug === rec.workSlug);
  const title = work
    ? (work.english && /[\u0590-\u06FF]/u.test(work.title) ? work.english : work.title)
    : rec.workSlug;
  return {
    href: workHash(readerId, rec.workSlug, rec.lastCite || undefined),
    title,
    langAttr: langAttrFor(title, readerLangCode(readerId)),
  };
}

/** One word of the page's script for the Aa marks legend, where the text does not draw marks as Latin underlines. */
const LEGEND_SAMPLES: Readonly<Record<string, string>> = {
  hbo: "דָּבָר",
  ar: "كِتاب",
  fa: "کتاب",
  "sa-Latn": "śabda",
  pi: "dhamma",
  "lzh-Hant": "字",
};

export function renderTopbar(options: TopbarOptions): string {
  const pageLang = options.pack?.code ?? readerLangCode(options.readerId);
  const reading = options.reading;

  // Phrases and grammar: Marks switch with its legend, and the grammatical-form picker, in Aa's closed expander.
  let highlightBody = "";
  if (reading) {
    // Scripts whose text draws marks as tints, not underlines, get a sample word of their own script, tagged like the
    // text (the display-script switch rewrites it with the text), so the legend is drawn by the same rules.
    const legendSample = pageLang ? LEGEND_SAMPLES[pageLang] : undefined;
    const legendLang = legendSample && pageLang ? ` lang="${esc(pageLang)}"` : "";
    const legendWord = esc(legendSample ?? "word");
    const lensHtml = reading.lens.length
      ? `<div class="tb-pop-sec">
          <label class="tb-pop-label" for="tb-lens">A grammatical form</label>
          <span class="tb-select"><select id="tb-lens">
            <option value="">None</option>
            ${reading.lens.map((g) => `<optgroup label="${esc(g.label)}">${g.options.map((o) => `<option value="${esc(o.key)}">${esc(o.label)}</option>`).join("")}</optgroup>`).join("")}
          </select></span>
          <div class="tb-pop-foot"><span id="tb-hl-count" hidden></span><button class="text-action" type="button" id="tb-hl-clear" hidden>Clear ✕</button></div>
        </div>`
      : "";
    highlightBody = `<div class="tb-hl-body">
      <div class="tb-pop-sec">
        <div class="tb-pop-row">
          <button class="tb-switch" type="button" id="tb-hl-marks" role="switch" aria-checked="${reading.marksOn}" title="Also mark the words you haven't learned, and grammar you track (m)"><span class="tb-switch-track" aria-hidden="true"></span>Mark words I haven't learned</button>
          <kbd class="tb-key">m</kbd>
        </div>
        <ul class="tb-legend" aria-label="Marks in the text">
          <li><span class="lg lg-learning"${legendLang}>${legendWord}</span> learning, always marked</li>
          <li class="lg-opt"><span class="lg lg-new"${legendLang}>${legendWord}</span> not learned yet</li>
          <li class="lg-opt"><span class="lg lg-grammar">word</span> grammar you track</li>
        </ul>
        <p class="tb-pop-note" id="tb-hl-empty"${reading.hasLearned ? " hidden" : ""}>Nothing learned yet — click a word and mark it Learning or Known.</p>
      </div>
      <div class="tb-pop-sec">
        <div class="tb-pop-row">
          <button class="tb-switch" type="button" id="tb-learn-repeat" role="switch" aria-checked="${getLearnOnRepeatLookup()}" title="Mark a word Learning and add it to review when you look it up a second time"><span class="tb-switch-track" aria-hidden="true"></span>Learn words I look up twice</button>
        </div>
      </div>
      <div class="tb-pop-sec">
        <div class="tb-pop-row">
          <button class="tb-switch" type="button" id="tb-hl-saved" role="switch" aria-checked="${reading.highlightsOn}" title="Show your saved phrases in the text"><span class="tb-switch-track" aria-hidden="true"></span>Saved phrases</button>
        </div>
      </div>
      ${lensHtml}
    </div>`;
  }

  const activeNav = options.activeNav;
  const langPack = options.lang ?? (options.readerId ? packIdForReader(options.readerId) : "");
  const hasForms = options.hasForms ?? (readerHasForms(options.pack) && (!reading || reading.lens.length > 0));

  // Aa: text settings only. Nothing in it navigates. A language page keeps the script of its first edition.
  const pack = options.pack;
  const scriptReader = !options.hideReaderNav && pack?.scripts?.length
    ? options.readerId ?? languageEditions(langPack)[0] ?? appState.catalog?.readers.find((r) => r.pack === langPack)?.id
    : undefined;
  let scriptSec = "";
  if (scriptReader && pack?.scripts?.length) {
    const cur = activeDisplayScript(scriptReader, pack);
    const segs: readonly { id: string; label: string; tag?: string }[] = [
      { id: "", label: pack.scriptLabel ?? pack.name },
      pack.scripts[0]!,
    ];
    scriptSec = `<div class="tb-aa-row">
      <span class="tb-pop-label" id="tb-script-label">Script</span>
      <div class="tb-seg tb-seg-2" role="group" aria-labelledby="tb-script-label">
        ${segs.map((s) => `<button type="button" class="tb-seg-btn" data-script="${esc(s.id)}"${s.tag ? ` lang="${esc(s.tag)}" data-script-lang="${esc(s.tag)}"` : ""} aria-pressed="${(cur?.id ?? "") === s.id}">${esc(s.label)}</button>`).join("")}
      </div>
    </div>`;
  }
  let curAid: ReadingAidMode = "off";
  let readingAidSec = "";
  const aid = reading && !reading.unvocalized && pack?.readingAid?.modes.length ? pack.readingAid : undefined;
  if (aid && pack) {
    curAid = getReadingAid(pack.code, aid);
    const hasNotes = aid.modes.some((m) => Boolean(m.note));
    const curNote = aid.modes.find((m) => m.id === curAid)?.note ?? "";
    const segCls = aid.modes.length >= 4 ? "tb-seg-4" : aid.modes.length === 3 ? "tb-seg-3" : "tb-seg-2";
    readingAidSec = `<div class="tb-aa-row">
      <span class="tb-pop-label" id="tb-aid-label">${esc(aid.label)}</span>
      <div class="tb-seg ${segCls}" role="group" aria-labelledby="tb-aid-label"${hasNotes ? ' aria-describedby="tb-aid-help"' : ""}>
        ${aid.modes.map((m) => `<button type="button" class="tb-seg-btn" data-reading-aid="${esc(m.id)}" aria-pressed="${curAid === m.id}">${esc(m.label)}</button>`).join("")}
      </div>
      ${hasNotes ? `<p class="tb-pop-note tb-aa-note" id="tb-aid-help"${curNote ? "" : " hidden"}>${esc(curNote)}</p>` : ""}
    </div>`;
  }
  const translationSec = reading?.hasTranslation
    ? `<div class="tb-aa-row">
        <span class="tb-pop-label" id="tb-tr-label">Translation</span>
        <div class="tb-seg tb-seg-3" role="group" aria-labelledby="tb-tr-label" aria-describedby="tb-tr-help">
          ${TRANSLATION.map((t) => `<button type="button" class="tb-seg-btn" data-read-mode="${t.mode}" aria-pressed="${reading.mode === t.mode}">${t.label}</button>`).join("")}
        </div>
        <p class="tb-pop-note tb-aa-note"><span id="tb-tr-help">${translationHelp(reading.mode)}</span> <kbd class="tb-key">v</kbd></p>
      </div>`
    : "";
  const curTheme = getTheme();
  const curSize = getFontSize();
  const curLeading = getLineHeight();
  // One row per setting with its label on the left, so the panel stays short enough to preview the passage it changes.
  // Highlighting waits in a closed expander below them. Phones show the panel as a bottom sheet.
  const aaPop = `<div class="tb-pop tb-aa no-print" id="tb-pop-aa" role="dialog" aria-labelledby="tb-aa-title" hidden>
      <div class="tb-aa-head"><h2 class="tb-pop-title" id="tb-aa-title">Reading settings</h2></div>
      <div class="tb-aa-body">
      ${translationSec}
      ${scriptSec}
      ${readingAidSec}
      <div class="tb-aa-row">
        <span class="tb-pop-label" id="tb-theme-label">Paper</span>
        <div class="tb-seg tb-seg-3" role="group" aria-labelledby="tb-theme-label">
          ${PAPER_THEMES.map((t) => `<button type="button" class="tb-seg-btn" data-theme-set="${t.id}" aria-pressed="${curTheme === t.id}">${t.label}</button>`).join("")}
        </div>
      </div>
      <div class="tb-aa-row">
        <span class="tb-pop-label" id="tb-size-label">Size</span>
        <div class="tb-seg tb-seg-4" role="group" aria-labelledby="tb-size-label">
          ${FONT_SIZES.map((s) => `<button type="button" class="tb-seg-btn" data-size-set="${s.id}" aria-label="${s.name}" aria-pressed="${curSize === s.id}">${s.label}</button>`).join("")}
        </div>
      </div>
      <div class="tb-aa-row">
        <span class="tb-pop-label" id="tb-leading-label">Spacing</span>
        <div class="tb-seg tb-seg-3" role="group" aria-labelledby="tb-leading-label">
          ${LINE_HEIGHTS.map((l) => `<button type="button" class="tb-seg-btn" data-leading-set="${l.id}" aria-pressed="${curLeading === l.id}">${l.label}</button>`).join("")}
        </div>
      </div>
      ${reading ? `<details class="tb-aa-more" id="tb-aa-more"><summary>Phrases and grammar</summary>${highlightBody}</details>` : ""}
      </div>
      <button type="button" class="tb-aa-close mobile-only" id="tb-aa-close" aria-label="Close reading settings">×</button>
    </div>`;

  const due = appState.bootInfo?.dueReviewCount ?? 0;
  // The badge's slot is always there, empty at zero, so the count changing width never moves the links beside it.
  const dueBadge = ` <span class="due-count"${due ? ` aria-label="${due} due"` : ' aria-hidden="true"'}>${due || ""}</span>`;
  const syncDot = syncDotState();
  const aaButton = `<button class="bar-btn bar-pop" type="button" id="tb-btn-aa" data-pop="aa" data-active="${Boolean(reading?.marksOn || curAid !== "off")}" aria-expanded="false" aria-haspopup="dialog" aria-controls="tb-pop-aa" aria-label="Reading settings">
    <span class="bar-pop-label">Aa</span>${reading ? '<span class="tb-dot" aria-hidden="true"></span>' : ""}<span class="tb-caret" aria-hidden="true">▾</span></button>`;

  // Library · Words · Review sit on the running line. Words opens the page's own language.
  const words = { href: langPack ? `#/words/${langPack}` : "#/words", label: "Words", on: activeNav === "words" || activeNav === "notes", title: "What you are learning, by language" };
  const links: NavLink[] = [
    { href: "#/", label: "Library", on: false },
    words,
    { href: "#/review", label: "Review", on: activeNav === "review" },
  ];
  const linkHtml = (l: NavLink, cls: string) =>
    `<a class="${cls}${l.on ? " is-active" : ""}" href="${l.href}"${l.on ? ' aria-current="page"' : ""}${l.title ? ` title="${esc(l.title)}"` : ""}>${l.label}${l.href === "#/review" ? dueBadge : ""}</a>`;
  const storageBanner = storageBannerHtml();
  const updateBanner = isCatalogSchemaIncompatible()
    ? `<div class="storage-banner update-banner no-print" role="status">
        <span>A newer Glossa update is available; reload before downloading new packs.</span>
        <button class="text-action" type="button" id="tb-reload-shell">Reload to update</button>
      </div>`
    : "";

  const search = `<button class="bar-btn bar-icon" type="button" id="tb-palette" aria-label="Search or jump" aria-keyshortcuts="Control+K Meta+K" title="Search, jump to a passage or run a command (${paletteKey} or /)">
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="6.5" cy="6.5" r="5"/><path d="m10.25 10.25 4.5 4.5"/></svg>
    ${options.library ? '<span class="mobile-only">Find an author, work, or citation…</span>' : ""}
  </button>`;
  if (options.library) {
    return `<header class="topbar library-bar no-print">
      <a class="wordmark" href="#/" aria-label="Glossa home">Glossa</a>
      <div class="topbar-right">
        <nav class="bar-group" aria-label="Library tools">
          ${links.slice(1).map((l) => linkHtml(l, "bar-link")).join("")}
          ${syncButtonHtml()}
          <button type="button" class="bar-btn" id="cat-storage">Downloads</button>
        </nav>
        ${aaButton}
        <button class="bar-btn bar-pop mobile-only" type="button" id="tb-btn-lib" data-pop="lib" data-active="${syncDot !== ""}" data-sync-dot="${syncDot}" aria-expanded="false" aria-haspopup="menu" aria-controls="tb-pop-lib" aria-label="More" title="More"><span aria-hidden="true">⋯</span><span class="tb-dot" aria-hidden="true"></span></button>
      </div>
      ${search}
      ${aaPop}
      <div class="tb-pop tb-pop-menu no-print" id="tb-pop-lib" role="menu" aria-label="${STATIC ? "Downloads" : "Account and downloads"}" hidden></div>
    </header>${storageBanner}${updateBanner}`;
  }

  const query = referenceQuery(options.collectionId);
  const matter = options.readerId && !options.hideReaderNav ? editionLinks(options.readerId, activeNav, hasForms, query) : [];
  const { crumbs } = options;
  const here = crumbs.at(-1);
  const parent = crumbs.at(-2);
  const trail = crumbs.slice(0, -1).filter((c) => c.href);
  const trailHtml = trail.map((c) => `<a href="${c.href}" dir="auto"${langAttrFor(c.label, pageLang)}>${esc(c.label)}</a>`).join('<span aria-hidden="true">›</span>');
  const title = here ? `<span class="run-title" dir="auto"${langAttrFor(here.label, pageLang)}>${esc(here.label)}</span>` : "";
  const hereLabel = (parent && crumbs.length > 2 ? `<span class="run-parent" dir="auto"${langAttrFor(parent.label, pageLang)}>${esc(parent.label)}</span><span class="run-sep" aria-hidden="true">·</span>` : "") + title;
  const hasDrawer = Boolean(options.contents || matter.length || trail.length > 1);
  const hereHtml = hasDrawer
    ? `<button class="run-here mobile-hide" type="button" id="tb-here" aria-expanded="false" aria-controls="contents-drawer" title="Contents (o)">${hereLabel}<span class="tb-caret" aria-hidden="true">▾</span></button>`
    : `<span class="run-here mobile-hide">${hereLabel}</span>`;
  const drawer = hasDrawer
    ? `<div class="drawer-scrim" id="contents-scrim" hidden></div>
      <nav class="contents-drawer" id="contents-drawer" aria-label="Contents" hidden>
        ${trailHtml ? `<p class="matter-line">${trailHtml}</p>` : ""}
        ${matter.length ? matterLineHtml(matter) : ""}
        ${options.contents ?? ""}
      </nav>`
    : "";

  // On phones the title opens Navigation. Keep a dedicated contents target beside it on the reading desk.
  const back = parent?.href
    ? `<a class="crumb-back mobile-only" href="${parent.href}" aria-label="Back to ${esc(parent.label)}" title="${esc(parent.label)}">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4.5 6.5 9l4.5 4.5"/></svg></a>`
    : "";
  const phoneTitle = here
    ? `<button class="run-here crumb-trigger bar-pop mobile-only" type="button" id="tb-btn-title" data-pop="nav" aria-expanded="false" aria-haspopup="dialog" aria-controls="tb-pop-nav" title="${esc(here.label)}">${title}
        <svg class="crumb-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5 6 7.5l3-3"/></svg></button>`
    : "";
  const outline = options.contents
    ? `<button class="bar-btn mobile-only" type="button" id="tb-outline" aria-expanded="false" aria-controls="contents-drawer" aria-label="Contents" title="Contents (o)">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 4.5h12M3 9h9M3 13.5h12"/></svg></button>`
    : "";

  // The tablet popover and phone sheet share the same trail, reference scope and language destinations.
  const isSecondary = activeNav === "glossary" || activeNav === "search" || activeNav === "forms";
  const resume = isSecondary && options.readerId ? continueReadingFor(options.readerId) : null;
  const study = langPack ? { href: `#/words/${langPack}/study${options.readerId ? `?ed=${encodeURIComponent(options.readerId)}` : ""}`, label: "Study", on: activeNav === "study" } : null;
  const navMenu = `<div class="tb-pop tb-nav-sheet no-print" id="tb-pop-nav" role="dialog" aria-labelledby="tb-nav-title" hidden>
    <div class="tb-aa-head tb-nav-head"><h2 class="tb-pop-title" id="tb-nav-title">Navigation</h2></div>
    <div class="tb-nav-body">
      <nav class="tb-nav-trail" aria-label="Current location">
        ${trailHtml}${trailHtml && here ? '<span aria-hidden="true">›</span>' : ""}
        ${here ? `<span class="here" aria-current="page" dir="auto"${langAttrFor(here.label, pageLang)}>${esc(here.label)}</span>` : ""}
      </nav>
      ${resume ? `<a class="tb-nav-continue" href="${resume.href}"><span>Continue reading <bdi${resume.langAttr}>${esc(resume.title)}</bdi></span><span class="tb-nav-arrow" aria-hidden="true">→</span></a>` : ""}
      <div class="tb-nav-group">
        ${matter.map((l) => linkHtml(l, "tb-menu-link")).join("")}
        ${study ? linkHtml(study, "tb-menu-link") : ""}
        ${links.filter((l) => l.href !== "#/" || !trailHtml).map((l) => linkHtml(l, "tb-menu-link")).join("")}
      </div>
      <div class="tb-nav-util">
        <button type="button" class="tb-menu-link" id="cat-storage">Downloads</button>
        ${syncButtonHtml("tb-menu-link")}
      </div>
    </div>
    <button type="button" class="tb-aa-close mobile-only" id="tb-nav-close" aria-label="Close navigation">×</button>
  </div>`;
  const subnav = isSecondary && matter.length
    ? `<nav class="reader-subnav no-print" aria-label="Reader sections">
        ${matter.map((l) => linkHtml(l, "reader-subnav-link")).join("")}
        ${study ? linkHtml(study, "reader-subnav-link") : ""}
        ${linkHtml(words, "reader-subnav-link")}
      </nav>`
    : "";
  return `<header class="topbar no-print" data-reference-query="${query}" data-has-forms="${hasForms}">
    <div class="topbar-left">${back}${hereHtml}${phoneTitle}</div>
    <div class="topbar-right">
      ${reading ? `<button class="bar-btn run-cite" type="button" id="tb-cite" title="Go to a passage (/)" hidden></button>` : ""}
      <nav class="bar-group nav-hide" aria-label="Glossa">${links.map((l) => linkHtml(l, "bar-link")).join("")}</nav>
      ${outline}
      ${search}
      ${aaButton}
      <button class="bar-btn bar-pop nav-only" type="button" id="tb-btn-nav" data-pop="nav" data-active="${due > 0 || syncDot !== ""}" data-sync-dot="${syncDot}" aria-expanded="false" aria-haspopup="dialog" aria-controls="tb-pop-nav" aria-label="Open navigation menu" title="Navigation"><span aria-hidden="true">⋯</span><span class="tb-dot" aria-hidden="true"></span></button>
    </div>
    <div class="tb-scrim no-print" id="tb-scrim" hidden></div>
    ${aaPop}
    ${navMenu}
    ${drawer}
  </header>${subnav}${storageBanner}${updateBanner}`;
}

export function wireTopbar(options: {
  readerId?: string;
  pack?: LanguagePack;
  onScriptChange?: () => void;
  onReadingAidChange?: (mode: ReadingAidMode) => void;
  onModeChange?: (mode: ReadingMode) => void;
  onMarksToggle?: () => void;
  onHighlightsToggle?: () => void;
  /** The contents drawer has opened (the desk closes the word panel). */
  onContentsOpen?: () => void;
  /** A Highlight lens choice: a grammar feature key, or "" for none. The handler reports the page count via syncReadingBar. */
  onLensChange?: (key: string) => void;
}): () => void {
  // Popovers (Aa, ⋯, library overflow): one open at a time, anchored under their trigger.
  const triggers = [...document.querySelectorAll<HTMLButtonElement>(".bar-pop")];
  const popOf = (btn: HTMLElement) => document.getElementById(btn.getAttribute("aria-controls")!)!;
  const triggersFor = (popId: string) => triggers.filter((t) => t.getAttribute("aria-controls") === popId);
  const scrim = document.getElementById("tb-scrim");
  const phone = window.matchMedia(PHONE_MQ);
  const navCollapsed = window.matchMedia(NAV_COLLAPSE_MQ);
  let openBtn: HTMLButtonElement | null = null;

  // The contents drawer, opened from where you are on the left of the line. It and the popovers close each other.
  const contentsButtons = document.querySelectorAll<HTMLButtonElement>('button[aria-controls="contents-drawer"]');
  const drawer = document.getElementById("contents-drawer");
  const drawerScrim = document.getElementById("contents-scrim");
  let contentsOpen = false;
  const setContents = (open: boolean, returnFocus = false) => {
    if (!drawer || !drawerScrim || contentsOpen === open) return;
    contentsOpen = open;
    if (open) closePop();
    drawer.hidden = !open;
    drawerScrim.hidden = !open;
    contentsButtons.forEach((btn) => btn.setAttribute("aria-expanded", String(open)));
    if (open) {
      options.onContentsOpen?.();
      // The place being read, else the work being read; either may be folded away.
      const here = drawer.querySelector<HTMLElement>(".is-here") ?? drawer.querySelector<HTMLElement>(".outline-works [aria-current='page']");
      const fold = here?.closest("details");
      if (fold) fold.open = true;
      (here ?? drawer.querySelector<HTMLElement>("a[href]"))?.focus();
    } else if (returnFocus) {
      const target = phone.matches ? document.getElementById("tb-outline") ?? document.getElementById("tb-btn-title") : document.getElementById("tb-here");
      target?.focus();
    }
  };
  contentsDrawer = drawer ? { toggle: () => setContents(!contentsOpen) } : null;
  contentsButtons.forEach((btn) => btn.addEventListener("click", () => setContents(!contentsOpen)));
  drawerScrim?.addEventListener("click", () => setContents(false, true));
  // A chosen entry closes the drawer once the page has acted on it: the desk's jumps listen on the drawer too, first.
  drawer?.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("a[href], [data-prep]")) setContents(false);
  });

  const closePop = (returnFocus = false) => {
    if (!openBtn) return;
    const btn = openBtn;
    const popId = btn.getAttribute("aria-controls")!;
    openBtn = null;
    popOf(btn).hidden = true;
    if (scrim) scrim.hidden = true;
    for (const t of triggersFor(popId)) t.setAttribute("aria-expanded", "false");
    if (returnFocus) btn.focus();
  };
  const placePop = () => {
    if (!openBtn) return;
    if (openBtn.getClientRects().length === 0) {
      closePop();
      return;
    }
    const pop = popOf(openBtn);
    if (phone.matches) {
      pop.style.left = "";
      return;
    }
    const bar = pop.offsetParent?.getBoundingClientRect();
    const rect = openBtn.getBoundingClientRect();
    if (!bar) return;
    // Physical coordinates, so right-to-left pages anchor the same way.
    const left = Math.min(Math.max(rect.right - pop.offsetWidth, 8), window.innerWidth - pop.offsetWidth - 8);
    pop.style.left = `${left - bar.left}px`;
  };
  const openPop = (btn: HTMLButtonElement, byPointer = false) => {
    closePop();
    openBtn = btn;
    setContents(false);
    const popId = btn.getAttribute("aria-controls")!;
    const pop = popOf(btn);
    pop.hidden = false;
    if (scrim) scrim.hidden = !(phone.matches && popId === "tb-pop-nav");
    for (const t of triggersFor(popId)) t.setAttribute("aria-expanded", "true");
    placePop();
    // A mouse open focuses the panel itself, so no control shows a keyboard ring the pointer did not ask for.
    if (byPointer) {
      pop.tabIndex = -1;
      pop.focus();
    } else pop.querySelector<HTMLElement>("button:not([hidden]), select, a[href]")?.focus();
  };
  for (const btn of triggers) {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (openBtn && openBtn.getAttribute("aria-controls") === btn.getAttribute("aria-controls")) closePop(true);
      else openPop(btn, e.detail > 0);
    });
  }
  scrim?.addEventListener("click", (e) => {
    e.stopPropagation();
    closePop(true);
  });
  const onDocClick = (e: MouseEvent) => {
    if (!openBtn) return;
    const t = e.target as Node;
    if (!popOf(openBtn).contains(t) && !openBtn.contains(t)) closePop();
  };
  document.addEventListener("click", onDocClick);
  document.querySelectorAll("#tb-pop-nav a").forEach((a) => a.addEventListener("click", () => closePop()));

  document.getElementById("tb-aa-close")?.addEventListener("click", () => closePop(true));
  document.getElementById("tb-nav-close")?.addEventListener("click", () => closePop(true));

  // Keep a single #tb-sync and #cat-storage element in the DOM, moving them between Row 1 and ⋯ across the phone breakpoint.
  const syncBtn = document.getElementById("tb-sync");
  const storageBtn = document.getElementById("cat-storage");
  const libPop = document.getElementById("tb-pop-lib");
  const libGroup = document.querySelector<HTMLElement>(".library-bar .bar-group");
  const syncLibTools = () => {
    if (!libPop || !libGroup) return;
    const inMenu = phone.matches;
    const target = inMenu ? libPop : libGroup;
    // Match #tb-pop-nav's Downloads, Sync order inside the phone overflow menu while preserving the desktop inline order.
    for (const el of inMenu ? [storageBtn, syncBtn] : [syncBtn, storageBtn]) {
      if (!el) continue;
      el.className = inMenu ? "tb-menu-link" : "bar-btn";
      if (inMenu) el.setAttribute("role", "menuitem");
      else el.removeAttribute("role");
      if (el.parentElement !== target) target.append(el);
    }
  };
  syncLibTools();
  document.querySelector<HTMLElement>(".reader-subnav-link.is-active")?.scrollIntoView({ block: "nearest", inline: "nearest" });

  // Crossing the phone width moves the panel between popover and sheet, and phones stack the translation below.
  const onViewportChange = () => {
    closePop();
    setContents(false);
    syncLibTools();
    const activeMode = document.querySelector<HTMLButtonElement>('[data-read-mode][aria-pressed="true"]')?.dataset.readMode as ReadingMode | undefined;
    const help = document.getElementById("tb-tr-help");
    if (help && activeMode) help.textContent = translationHelp(activeMode);
  };
  const onNavCollapseChange = () => closePop();
  phone.addEventListener("change", onViewportChange);
  navCollapsed.addEventListener("change", onNavCollapseChange);
  const aaMore = document.getElementById("tb-aa-more") as HTMLDetailsElement | null;
  // When the panel is at its height cap, bring the opened controls up into view.
  aaMore?.addEventListener("toggle", () => {
    if (!aaMore.open) return;
    const body = aaMore.parentElement!;
    body.scrollTo({ top: aaMore.offsetTop - body.offsetTop, behavior: "smooth" });
  });
  window.addEventListener("resize", placePop);

  wireStorageBannerButton();
  document.getElementById("tb-reload-shell")?.addEventListener("click", () => void reloadAppShell());
  const showPalette = () => {
    // Focus first goes back to the panel's trigger, which the palette then returns to.
    closePop(true);
    setContents(false, true);
    openCommandPalette();
  };
  for (const id of ["tb-palette", "tb-cite"]) {
    document.getElementById(id)?.addEventListener("click", showPalette);
  }
  document.getElementById("tb-hl-marks")?.addEventListener("click", () => options.onMarksToggle?.());
  document.getElementById("tb-learn-repeat")?.addEventListener("click", (e) => {
    const sw = e.currentTarget as HTMLElement;
    const on = sw.getAttribute("aria-checked") !== "true";
    setLearnOnRepeatLookup(on);
    sw.setAttribute("aria-checked", String(on));
  });
  document.getElementById("tb-hl-saved")?.addEventListener("click", () => options.onHighlightsToggle?.());
  const lens = document.getElementById("tb-lens") as HTMLSelectElement | null;
  const chooseLens = () => {
    options.onLensChange?.(lens!.value);
    if (!lens!.value) syncReadingBar({ lensCount: null });
    else syncHighlightDots();
  };
  lens?.addEventListener("change", chooseLens);
  document.getElementById("tb-hl-clear")?.addEventListener("click", () => {
    lens!.value = "";
    chooseLens();
    lens!.focus();
  });
  // "Highlight a form…" in the palette: Aa with Phrases and grammar open and the form picker focused.
  const aaBtn = document.getElementById("tb-btn-aa") as HTMLButtonElement | null;
  if (lens && aaBtn && aaMore) {
    appState.paletteContext.onOpenHighlight = () => {
      // After the click that chose the command has finished bubbling, or the outside-click handler would close the popover again.
      setTimeout(() => {
        if (openBtn !== aaBtn) openPop(aaBtn);
        aaMore.open = true;
        lens.focus();
      });
    };
  } else {
    delete appState.paletteContext.onOpenHighlight;
  }
  document.querySelectorAll<HTMLButtonElement>("[data-read-mode]").forEach((btn) => {
    btn.addEventListener("click", () => options.onModeChange?.(btn.dataset.readMode as ReadingMode));
  });
  document.querySelectorAll<HTMLButtonElement>("[data-theme-set]").forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.dataset.themeSet as Theme));
  });
  document.querySelectorAll<HTMLButtonElement>("[data-size-set]").forEach((btn) => {
    btn.addEventListener("click", () => applyFontSize(btn.dataset.sizeSet as FontSize));
  });
  document.querySelectorAll<HTMLButtonElement>("[data-leading-set]").forEach((btn) => {
    btn.addEventListener("click", () => applyLineHeight(btn.dataset.leadingSet as LineHeight));
  });

  // applyDisplayScript(root, ...) rewrites [lang] across #app; keep the alternate-script label tagged in its own script.
  const restoreScriptButtonLangs = () => {
    document.querySelectorAll<HTMLButtonElement>("[data-script-lang]").forEach((btn) => {
      btn.lang = btn.dataset.scriptLang!;
    });
  };
  restoreScriptButtonLangs();

  const scripts = options.pack?.scripts;
  const setScript = (scriptId: string) => {
    if (!options.readerId || !options.pack || !scripts?.length) return;
    if ((activeDisplayScript(options.readerId, options.pack)?.id ?? "") === scriptId) return;
    setDisplayScript(options.readerId, scriptId, options.pack);
    document.querySelectorAll<HTMLButtonElement>("[data-script]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.script === scriptId));
    });
    appState.paletteContext.scriptNextLabel = scriptId ? (options.pack.scriptLabel ?? options.pack.name) : scripts[0]!.label;
    keepPassage(() => options.onScriptChange?.());
    restoreScriptButtonLangs();
  };
  if (options.readerId && options.pack && scripts?.length) {
    const cur = activeDisplayScript(options.readerId, options.pack);
    appState.paletteContext.scriptNextLabel = cur ? (options.pack.scriptLabel ?? options.pack.name) : scripts[0]!.label;
    appState.paletteContext.onToggleScript = () => {
      setScript(activeDisplayScript(options.readerId!, options.pack!) ? "" : scripts[0]!.id);
    };
  } else {
    delete appState.paletteContext.scriptNextLabel;
    delete appState.paletteContext.onToggleScript;
  }
  document.querySelectorAll<HTMLButtonElement>("[data-script]").forEach((btn) => {
    btn.addEventListener("click", () => setScript(btn.dataset.script!));
  });

  const aid = options.pack?.readingAid;
  if (options.pack && aid?.modes.length) {
    const packCode = options.pack.code;
    const allowed = aid.modes.map((m) => m.id);
    document.querySelectorAll<HTMLButtonElement>("[data-reading-aid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.readingAid as ReadingAidMode;
        if (!allowed.includes(mode) || getReadingAid(packCode, aid) === mode) return;
        setReadingAid(packCode, mode);
        document.querySelectorAll<HTMLButtonElement>("[data-reading-aid]").forEach((b) => {
          b.setAttribute("aria-pressed", String(b.dataset.readingAid === mode));
        });
        const help = document.getElementById("tb-aid-help");
        if (help) {
          const note = aid.modes.find((m) => m.id === mode)?.note ?? "";
          help.textContent = note;
          help.hidden = !note;
        }
        syncHighlightDots();
        keepPassage(() => options.onReadingAidChange?.(mode));
      });
    });
  }

  const onKey = (e: KeyboardEvent) => {
    if (openBtn && popOf(openBtn).getAttribute("role") === "dialog") trapTab(e, popOf(openBtn));
    if (e.key === "Escape" && openBtn) {
      closePop(true);
      return;
    }
    if (e.key === "Escape" && contentsOpen) {
      setContents(false, true);
      return;
    }
    const commandK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
    if (!commandK && e.key !== "/" && e.key !== "o") return;
    if (document.querySelector(".modal-backdrop, dialog[open]")) return;
    if (commandK) {
      e.preventDefault();
      showPalette();
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
      return;
    }
    if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      showPalette();
    } else if (e.key === "o" && !e.metaKey && !e.ctrlKey && !e.altKey && drawer) {
      setContents(!contentsOpen, true);
    }
  };
  const syncNavDots = (s?: SyncStatus) => {
    const dot = syncDotState(s);
    const libBtn = document.getElementById("tb-btn-lib");
    if (libBtn) {
      libBtn.dataset.syncDot = dot;
      libBtn.dataset.active = String(dot !== "");
    }
    const navBtn = document.getElementById("tb-btn-nav");
    if (navBtn) {
      navBtn.dataset.syncDot = dot;
      navBtn.dataset.active = String(dot !== "" || (appState.bootInfo?.dueReviewCount ?? 0) > 0);
    }
  };
  const refreshReviewBadge = () => {
    const count = appState.bootInfo?.dueReviewCount ?? 0;
    document.querySelectorAll<HTMLAnchorElement>('.topbar :is(.bar-link, .tb-menu-link)[href="#/review"]').forEach((link) => {
      let badge = link.querySelector<HTMLSpanElement>(".due-count");
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "due-count";
        link.append(" ", badge);
      }
      badge.textContent = count > 0 ? String(count) : "";
      if (count > 0) {
        badge.removeAttribute("aria-hidden");
        badge.setAttribute("aria-label", `${count} due`);
      } else {
        badge.removeAttribute("aria-label");
        badge.setAttribute("aria-hidden", "true");
      }
    });
    syncNavDots();
  };
  window.addEventListener("glossa:review-updated", refreshReviewBadge);
  document.addEventListener("keydown", onKey);
  storageBtn?.addEventListener("click", () => {
    closePop(true);
    openStorageModal();
  });
  syncBtn?.addEventListener("click", () => {
    closePop(true);
    openSyncModal();
  });
  const unsubscribeSync = syncBtn && onSyncStatus((s) => {
    const { label, title } = syncButton(s);
    syncBtn.textContent = label;
    syncBtn.title = title;
    syncBtn.dataset.syncState = s.state;
    syncNavDots(s);
  });
  return () => {
    contentsDrawer = null;
    unsubscribeSync?.();
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("click", onDocClick);
    window.removeEventListener("resize", placePop);
    window.removeEventListener("glossa:review-updated", refreshReviewBadge);
    phone.removeEventListener("change", onViewportChange);
    navCollapsed.removeEventListener("change", onNavCollapseChange);
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Unified Command & Citation Jump Palette

type PaletteAction = { title: string; titleHtml?: string; hint: string; lang?: string } & (
  | { run: () => void }
  | { series: WorkSeries }
  | { href: string }
);

/** A labelled group of results. Each group is capped on its own, so a long one cannot push the others out. */
interface PaletteSection {
  label: string;
  items: PaletteAction[];
  picker?: WorkSeries;
  /** A line that answers the query without offering anything to choose. */
  note?: string;
}

/** Lowercase without accents, so "voluspa" finds Völuspá. */
const foldCase = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function openCommandPalette(): void {
  if (document.getElementById("cr-palette-modal")) return;
  const ctx = appState.paletteContext;
  const reader = appState.catalog?.readers.find((r) => r.id === ctx.readerId);
  const readerHash = encodeURIComponent(ctx.readerId ?? "");
  // Use the same scope and grammar availability as the running line, including on language pages.
  const bar = document.querySelector<HTMLElement>("header.topbar");
  const query = bar?.dataset.referenceQuery ?? "";
  const hasForms = bar?.dataset.hasForms !== "false";
  const reference = (view: string, q?: string) =>
    `#/${readerHash}/${view}${query}${q ? `${query ? "&" : "?"}q=${encodeURIComponent(q)}` : ""}`;
  const scopeName = query === "?scope=language" && reader
    ? appState.catalog?.languages[reader.pack]?.name ?? reader.language
    : reader?.collections?.find((c) => query === `?collection=${encodeURIComponent(c.id)}`)?.title ?? reader?.shortName ?? ctx.readerId;
  const hereWorks = reader?.works ?? ctx.works ?? [];
  const others = appState.catalog?.readers.filter(r => r.id !== ctx.readerId) ?? [];
  let otherWorks: CatalogWork[] | undefined;
  let authors: AuthorLink[] | undefined;
  let languages: PaletteAction[] | undefined;
  let index: WorkIndex | undefined;
  let expanded: WorkSeries | undefined;

  // The reader's own citation format, in the hint under the input ("Il. 1.1"); none when the reader has no works to cite.
  const sample = ctx.works?.[0] ?? reader?.works[0];
  const example = sample?.levels.length ? formatCite(sample, sample.levels.map(() => "1").join(".")) : "";

  // Only the keys that do something on this view.
  const keys = [
    contentsDrawer ? ["o", "contents"] : null,
    ctx.onToggleMarks ? ["m", "mark words I haven't learned"] : null,
    ctx.onToggleMode ? ["v", "peek"] : null,
    ["/", "search"],
  ].filter((k): k is string[] => k !== null);

  const ctxLang = readerLangCode(ctx.readerId);
  const backdrop = document.createElement("div");
  backdrop.id = "cr-palette-modal";
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `<div class="modal-panel" role="dialog" aria-modal="true" aria-label="Search or jump">
    <div class="palette-input-wrap">
      <input class="palette-input" id="cr-palette-input" type="search" dir="auto" autocomplete="off" spellcheck="false"
        role="combobox" aria-label="Search or jump" aria-controls="cr-palette-list" aria-expanded="true" aria-autocomplete="list"
        placeholder="Search, jump to a passage, or run a command"${example ? ' aria-describedby="cr-palette-tip"' : ""} />
      <button class="palette-close" type="button" id="cr-palette-close" aria-label="Close"><span class="kbd-hint desktop-only">Esc</span><span class="mobile-only" aria-hidden="true">×</span></button>
    </div>
    ${example ? `<p class="palette-tip" id="cr-palette-tip">Jump to a passage, e.g. ${esc(example)}</p>` : ""}
    <ul class="palette-list" id="cr-palette-list" role="listbox" aria-label="Results"></ul>
    <p class="palette-foot">${keys.map(([k, text]) => `<span><kbd class="tb-key">${esc(k!)}</kbd> ${esc(text!)}</span>`).join(" · ")}</p>
  </div>`;
  document.body.append(backdrop);

  const input = backdrop.querySelector<HTMLInputElement>("#cr-palette-input")!;
  const listEl = backdrop.querySelector<HTMLUListElement>("#cr-palette-list")!;
  let selected = 0;
  let actions: PaletteAction[] = [];

  // Whatever had focus when it opened (the top bar's search, a reader word) gets it back when the palette is dismissed.
  const release = holdFocus(backdrop);
  const close = (giveBack = false) => {
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("hashchange", leave);
    release(giveBack);
    backdrop.remove();
  };
  const leave = () => close();
  /** Closes without choosing anything (Escape, ×, the backdrop), or before a command that stays on the page runs. */
  const dismiss = () => close(true);

  const buildSections = (rawQuery: string): PaletteSection[] => {
    const q = rawQuery.trim();
    const tokens = foldCase(q).split(/\s+/).filter(Boolean);
    const matches = (...parts: string[]) => {
      const hay = foldCase(parts.join(" "));
      return tokens.every((t) => hay.includes(t));
    };
    const out: PaletteSection[] = [];
    /** Items are filtered by the query on title and hint, unless the caller has already decided they apply. */
    const add = (label: string, items: PaletteAction[], cap: number, filter = true) => {
      const shown = (filter ? items.filter((a) => matches(a.title, a.hint)) : items).slice(0, cap);
      if (shown.length) out.push({ label, items: shown });
    };

    const workResults: PaletteAction[] = [];
    // Resolve citations against individual works, never a series or a synthetic book number.
    if (q) {
      const jumps: PaletteAction[] = [];
      const here = ctx.readerId ? hereWorks : [];
      const { targets, missing } = lookupCite(q, here, otherWorks ??= others.flatMap(r => r.works), here.find((w) => w.slug === ctx.workSlug));
      const targeted = new Set<object>();
      for (const { work, cite } of targets) {
        targeted.add(work);
        const owner = here.includes(work) ? undefined : others.find(r => r.works.includes(work))!;
        const readerId = owner?.id ?? ctx.readerId!;
        const label = cite ? formatCite(work, cite) : work.title;
        jumps.push({
          title: `Go to ${label}`,
          titleHtml: `Go to <bdi${langAttrFor(label, readerLangCode(readerId))}>${esc(label)}</bdi>`,
          hint: !owner ? cite ? work.title : "Citation" : cite ? `${owner.shortName} · ${work.title}` : owner.shortName,
          run: () => {
            if (!owner && work.slug === ctx.workSlug && cite && ctx.onJumpWorkCite) ctx.onJumpWorkCite(cite);
            else go(workHash(readerId, work.slug, cite));
          },
        });
      }
      if (missing) out.push({ label: "Jump to", items: [], note: `“${q}” is not a passage in this library.` });

      if (!index) {
        const current = reader ?? (ctx.readerId ? { id: ctx.readerId, shortName: ctx.readerId, works: hereWorks } : undefined);
        index = indexWorks(current ? [current, ...others] : others);
      }
      const found = searchWorks(index, q);
      for (const { reader, work, label } of found.direct) {
        if (targeted.has(work)) continue;
        jumps.push({
          title: `Go to ${label}`,
          titleHtml: `Go to <bdi${langAttrFor(label, readerLangCode(reader.id))}>${esc(label)}</bdi>`,
          hint: reader.shortName,
          run: () => go(workHash(reader.id, work.slug)),
        });
      }
      const picker = expanded ?? (jumps.length ? undefined : found.featured);
      if (picker) {
        const owner = appState.catalog?.readers.find(r => r.id === picker.reader.id);
        let label = picker.byline;
        if (owner && picker.unit !== "volume") {
          const collection = findCollectionForWork(owner, picker.parts[0]!.work.slug);
          const installed = collection ? isCollectionInstalled(owner.id, collection.id) : isReaderInstalled(owner.id);
          label += installed ? ` · ${savedLabel()}` : ` · ${formatBytes(downloadBytes(owner, collection))} on first open`;
        }
        out.push({
          label, picker,
          items: picker.parts.map(p => ({
            title: p.number,
            hint: `${picker.title}, ${picker.unit} ${p.number} · ${picker.unit === "volume" ? p.label : p.work.english || p.work.title}`,
            href: workHash(picker.reader.id, p.work.slug),
          })),
        });
      }
      // A Bible verse has a version in up to six readers.
      add("Jump to", jumps, 8, false);
      for (const series of found.groups) {
        if (workResults.length >= 8) break;
        if (series === picker) continue;
        const n = series.parts.length;
        workResults.push({ title: series.title, hint: `${n} ${series.unit}${n === 1 ? "" : "s"} · ${series.byline}`, lang: readerLangCode(series.reader.id), series });
      }
      for (const { reader, work } of found.rows) {
        if (workResults.length >= 8) break;
        if (targeted.has(work)) continue;
        workResults.push({
          title: work.title,
          hint: `${reader.id === ctx.readerId ? "" : `${reader.shortName} · `}${work.english || work.abbr}`,
          lang: readerLangCode(reader.id),
          run: () => go(workHash(reader.id, work.slug)),
        });
      }

      const qBdi = `<bdi${langAttrFor(q, ctxLang)}>${esc(q)}</bdi>`;
      add("Search", [
        ...(ctx.readerId
          ? [
            {
              title: `Search “${q}” in ${scopeName}`,
              titleHtml: `Search “${qBdi}” in ${esc(scopeName ?? ctx.readerId)}`,
              hint: "Full-text search",
              run: () => go(reference("search", q)),
            },
            {
              title: `Filter the glossary for “${q}”`,
              titleHtml: `Filter the glossary for “${qBdi}”`,
              hint: "Glossary",
              run: () => go(reference("glossary", q)),
            },
          ]
          : []),
        {
          title: `Search “${q}” in the whole library`,
          titleHtml: `Search “${qBdi}” in the whole library`,
          hint: "Downloaded texts, footnotes, your notes",
          run: () => go(`#/search?q=${encodeURIComponent(q)}`),
        },
      ], 3, false);
    }

    // Navigation, in the bar's wording.
    const readerEntry = reader ? readerEntryHash(reader) : "";
    add("Go to", [
      ...(ctx.readerId
        ? [
          { title: "Glossary", hint: `Words by frequency · ${scopeName}`, run: () => go(reference("glossary")) },
          { title: "Search", hint: `Full-text search · ${scopeName}`, run: () => go(reference("search")) },
        ]
        : [{ title: "Search", hint: "Every downloaded text", run: () => go("#/search") }]),
      ...(reader
        ? [
          { title: "Words", hint: `What you are learning in ${appState.catalog?.languages[reader.pack]?.name ?? reader.language}`, run: () => go(`#/words/${reader.pack}`) },
          { title: "Study", hint: "Passages · Parsing · Paradigms", run: () => go(`#/words/${reader.pack}/study?ed=${readerHash}`) },
        ]
        : [{ title: "Words", hint: "What you are learning, by language", run: () => go("#/words") }]),
      { title: "Notes", hint: "Saved phrases, card notes and bookmarks", run: () => go("#/notes") },
      { title: "Review", hint: "Cards due, by language", run: () => go("#/review") },
      { title: "Library", hint: "All texts", run: () => go("#/") },
      // A one-work reader's entry is the work itself, which the Works group already lists.
      ...(reader && !readerEntry.includes("/read/")
        ? [{ title: `${reader.shortName} contents`, hint: "All works", run: () => go(readerEntry) }]
        : []),
      ...(ctx.readerId && hasForms
        ? [{ title: "Search by grammatical form", hint: "Every occurrence of a tense, case, mood…", run: () => go(reference("forms")) }]
        : []),
    ], 9);

    // The reading desk: the controls of Aa and the contents drawer.
    const curTheme = getTheme();
    const themeActions: PaletteAction[] = PAPER_THEMES
      .filter((t) => t.id !== curTheme)
      .map((t) => ({ title: `Paper: ${t.label}`, hint: "Switch", run: () => applyTheme(t.id) }));
    if (ctx.workSlug) {
      const mode = document.querySelector<HTMLElement>("[data-read-mode][aria-pressed='true']")?.dataset.readMode;
      add("This work", [
        ...(contentsDrawer
          ? [{
            title: "Contents",
            hint: "Open · o",
            // After the palette has closed and handed focus back, so the drawer keeps it.
            run: () => setTimeout(() => contentsDrawer?.toggle()),
          }]
          : []),
        ...(ctx.onToggleMode
          ? TRANSLATION.map((t) => ({ title: `Translation: ${t.label}`, hint: t.mode === mode ? "Current" : t.help, run: () => ctx.onToggleMode?.(t.mode) }))
          : []),
        ...(ctx.onToggleMarks
          ? [{ title: `Mark words I haven't learned: ${document.body.classList.contains("marks-on") ? "off" : "on"}`, hint: "Also mark them, and grammar you track, in the text · m", run: () => ctx.onToggleMarks?.() }]
          : []),
        ...(ctx.onOpenHighlight
          ? [{ title: "Highlight a form…", hint: "Tint every word with a tense, case, mood…", run: () => ctx.onOpenHighlight?.() }]
          : []),
        ...(ctx.onToggleScript && ctx.scriptNextLabel
          ? [{ title: `Script: ${ctx.scriptNextLabel}`, hint: "Switch the display script", run: () => ctx.onToggleScript?.() }]
          : []),
        ...themeActions,
      ], 9);
    }

    // Without a query keep the current work and its neighbours within reach.
    if (!tokens.length && ctx.readerId && ctx.works?.length) {
      const works = ctx.works;
      const cur = Math.max(0, works.findIndex(w => w.slug === ctx.workSlug));
      const nearby = works.slice(cur, cur + 6);
      for (let i = cur - 1; i >= 0 && nearby.length < 6; i--) nearby.push(works[i]!);
      add("Works", nearby.map(w => ({
        title: w.title,
        hint: w.english || w.abbr,
        lang: ctxLang,
        run: () => go(`#/${readerHash}/read/${encodeURIComponent(w.slug)}`),
      })), 6, false);
    }

    // An author in an anthology may only have a single text, not a collection page.
    if (appState.catalog && tokens.length) {
      const picker = out[0]?.picker;
      authors ??= authorLinks(appState.catalog.readers);
      const byName = authors.filter(a => matches(a.name, a.native ?? "")).slice(0, 6);
      add("Authors", byName.map(a => ({
        title: a.name,
        hint: a.name === a.title ? a.language : `${a.language} · ${a.title}`,
        run: () => go(a.href),
      })), 6, false);
      add("Collections", appState.catalog.readers.flatMap((r) => (r.collections ?? [])
        .filter(c => !(picker?.unit === "volume" && picker.reader.id === r.id && c.title.startsWith(`${picker.title} · `))
          && matches(c.title, c.subtitle ?? "") && !byName.some(a => a.href === collectionHash(r.id, c.id)))
        .map((c) => ({
          title: c.title,
          hint: `${r.shortName}${isCollectionInstalled(r.id, c.id) ? ` · ${savedLabel()}` : ""}`,
          lang: readerLangCode(r.id),
          run: () => go(collectionHash(r.id, c.id)),
        }))), 6, false);
    }

    if (tokens.length) add("Works", workResults, 8, false);

    // Other readers: when typing, or on the Library where there is no reader to start from. Collection titles name
    // authors ("Homer", "Spengler") that reader names do not.
    if (appState.catalog && (tokens.length || !ctx.readerId)) {
      const catalog = appState.catalog;
      languages ??= Array.from(new Set(catalog.readers.map((r) => r.pack)), (id) => ({
        title: catalog.languages[id]?.name ?? id,
        hint: "Authors and collections",
        run: () => go(languageHash(id)),
      }));
      add("Languages", languages, 8);
      add("Readers", catalog.readers
        .filter((r) => matches(r.name, r.shortName, r.language, r.eyebrow, ...(r.collections ?? []).map((c) => c.title)))
        .map((r) => {
          const cols = r.collections;
          const offlineNote = cols?.length
            ? (() => {
              const n = cols.filter((c) => isCollectionInstalled(r.id, c.id)).length;
              return n === cols.length ? ` · ${savedLabel()}` : n > 0 ? ` · ${n}/${cols.length} ${savedLabel().toLowerCase()}` : "";
            })()
            : (isReaderInstalled(r.id) ? ` · ${savedLabel()}` : "");
          return {
            title: r.name,
            hint: `${r.language}${offlineNote}`,
            run: () => go(cols?.length ? `#/${encodeURIComponent(r.id)}` : readerEntryHash(r)),
          };
        }), 8, false);
    }

    // App-wide commands, found by typing (the theme lives under This work on the reading desk).
    if (tokens.length) {
      add("App", [
        ...(ctx.workSlug ? [] : themeActions),
        { title: "Offline storage & backup", hint: "Downloads", run: () => openStorageModal() },
        ...(STATIC ? [] : [{ title: "Sync across devices", hint: "Passkey", run: () => openSyncModal() }]),
      ], 4);
    }
    return out;
  };

  const select = (idx: number) => {
    listEl.querySelector('[aria-selected="true"]')?.setAttribute("aria-selected", "false");
    selected = idx;
    const option = listEl.querySelector<HTMLElement>(`[data-idx="${idx}"]`);
    if (!option) {
      input.removeAttribute("aria-activedescendant");
      return;
    }
    option.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", option.id);
    if (selected === 0) listEl.scrollTop = 0;
    else option.scrollIntoView({ block: "nearest" });
  };

  const renderList = () => {
    const sections = buildSections(input.value);
    actions = sections.flatMap(s => s.items);
    let idx = 0;
    listEl.innerHTML = sections.length
      ? sections.map((s, si) => `<li class="palette-group" role="presentation">
          <div id="cr-palette-g${si}">
            <div class="palette-group-label">${esc(s.label)}</div>
            ${s.picker ? `<div class="palette-work-heading">
              <span dir="auto"${langAttrFor(s.picker.title, readerLangCode(s.picker.reader.id))}>${esc(s.picker.title)}</span>
              <span>${s.items.length} ${esc(s.picker.unit)}${s.items.length === 1 ? "" : "s"}</span>
            </div>` : ""}
            ${s.note ? `<p class="palette-item muted">${esc(s.note)}</p>` : ""}
          </div>
          <ul role="group" aria-labelledby="cr-palette-g${si}"${s.picker ? ' class="palette-parts"' : ""}>
            ${s.items.map(a => {
              const i = idx++;
              const attrs = `id="cr-palette-a${i}" role="option" data-idx="${i}" aria-selected="false"`;
              if ("href" in a) return `<li role="presentation"><a class="palette-part" ${attrs} href="${esc(a.href)}"
                tabindex="-1" title="${esc(a.hint)}" aria-label="${esc(a.hint)}">${esc(a.title)}</a></li>`;
              return `<li class="palette-item" ${attrs}>
                <span class="palette-title"${a.titleHtml ? "" : ` dir="auto"${langAttrFor(a.title, a.lang ?? ctxLang)}`}>${a.titleHtml ?? esc(a.title)}</span>
                <span class="palette-hint">${esc(a.hint)}</span>
              </li>`;
            }).join("")}
          </ul>
        </li>`).join("")
      : `<li class="palette-item" role="presentation"><span class="muted">No matching passages or commands.</span></li>`;
    select(0);
  };

  const execute = (idx: number) => {
    const action = actions[idx];
    if (!action) return;
    if ("series" in action) {
      expanded = action.series;
      renderList();
      input.focus();
      return;
    }
    if ("href" in action) {
      close();
      go(action.href);
    } else {
      dismiss();
      action.run();
    }
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.isComposing) return;
    if (e.key === "Escape") {
      e.preventDefault();
      dismiss();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (actions.length) select((selected + (e.key === "ArrowDown" ? 1 : -1) + actions.length) % actions.length);
    } else if ((e.key === "PageDown" || e.key === "PageUp") && actions[0] && "href" in actions[0]) {
      // Skip a long picker to reach full-text search and the rest of the palette.
      e.preventDefault();
      const next = actions.findIndex(a => !("href" in a));
      select(e.key === "PageUp" ? 0 : next < 0 ? actions.length - 1 : next);
    } else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey
        && input.selectionStart === input.value.length) {
      const next = selected + (e.key === "ArrowRight" ? 1 : -1);
      const current = actions[selected];
      const neighbour = actions[next];
      if (current && "href" in current && neighbour && "href" in neighbour) {
        e.preventDefault();
        select(next);
      }
    } else if (e.key === "Enter" && e.target === input) {
      e.preventDefault();
      execute(selected);
    }
  };

  input.addEventListener("input", () => {
    expanded = undefined;
    renderList();
  });
  listEl.addEventListener("click", (e) => {
    const item = (e.target as HTMLElement).closest<HTMLElement>("[data-idx]");
    if (!item || (item instanceof HTMLAnchorElement && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey))) return;
    e.preventDefault();
    execute(Number(item.dataset.idx));
  });
  backdrop.querySelector("#cr-palette-close")?.addEventListener("click", dismiss);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) dismiss();
  });
  document.addEventListener("keydown", onKey);
  // A route change (Back, a link) leaves the page the palette was opened on.
  window.addEventListener("hashchange", leave);
  renderList();
  input.focus();
}

// ---------------------------------------------------------------------------------------------------------------
// Offline Storage & user.db Backup Modal

let closeActiveStorage: ((giveBack: boolean) => void) | null = null;

export function openStorageModal(): void {
  closeActiveStorage?.(true);
  const backdrop = document.createElement("div");
  backdrop.id = "cr-storage-modal";
  backdrop.className = "modal-backdrop";

  const renderInner = () => {
    const info = appState.bootInfo;
    const { corpus: corpusPacks = [], lang: langPacks = [] } = Object.groupBy(info.installed, (p) => p.kind);
    const sharedBytes = langPacks.reduce((sum, p) => sum + p.bytes, 0);
    const totalBytes = corpusPacks.reduce((sum, p) => sum + p.bytes, sharedBytes);
    const collections = corpusPacks.reduce((n, p) => n + (Object.keys(p.collections ?? {}).length || 1), 0);

    backdrop.innerHTML = `<div class="modal-panel" role="dialog" aria-modal="true" aria-label="Offline storage">
      <div class="modal-head">
        <h2>Offline storage &amp; backup</h2>
        <button class="scholia-close" type="button" id="st-close" aria-label="Close">×</button>
      </div>
      <div class="modal-body">
        <div class="table-scroll"><table class="ruled-table storage-table" aria-label="Installed texts and language packs">
          <thead>
            <tr>
              <th scope="row" title="Installed size, not compressed download size">${info.storageMode === "opfs" ? "On device" : "In memory"}</th>
              <td class="num">${formatBytes(totalBytes)}</td>
              <td class="num"></td>
            </tr>
            <tr><td colspan="3" class="ui-text muted">
              ${collections} collection${collections === 1 ? "" : "s"}, ${langPacks.length} dictionar${langPacks.length === 1 ? "y" : "ies"}
            </td></tr>
          </thead>
          <tbody>
            ${corpusPacks.map((p) => {
              const cat = appState.catalog?.readers.find((r) => r.id === p.packId);
              const colIds = p.collections ? Object.keys(p.collections) : [];
              const titleOf = (cid: string) => cat?.collections?.find((c) => c.id === cid)?.title ?? cid;
              const name = cat?.name ?? p.packId;
              // A lone collection is what was downloaded, so the row says which one.
              const label = colIds.length === 1 ? `${name} · ${titleOf(colIds[0]!)}` : name;
              const colRows = colIds.length > 1
                ? colIds.map((cid) => `<tr class="storage-sub-row">
                    <td>${esc(titleOf(cid))}</td>
                    <td class="num muted">collection</td>
                    <td class="num"><button class="rule-btn" type="button" aria-label="Remove ${esc(titleOf(cid))}" data-rm-col-reader="${esc(p.packId)}" data-rm-col="${esc(cid)}" data-rm-pack="${esc(cat?.pack ?? "")}">Remove</button></td>
                  </tr>`).join("")
                : "";
              return `<tr>
                <th scope="row">${esc(label)}</th>
                <td class="num">${formatBytes(p.bytes)}</td>
                <td class="num"><button class="rule-btn" type="button" aria-label="Remove ${colIds.length > 1 ? "all of " : ""}${esc(label)}" data-rm-reader="${esc(p.packId)}" data-rm-pack="${esc(cat?.pack ?? "")}">${colIds.length > 1 ? "Remove all" : "Remove"}</button></td>
              </tr>${colRows}`;
            }).join("")}
            ${langPacks.length ? `<tr>
              <th scope="row"><span class="ui-text">Shared language data</span></th>
              <td class="num">${formatBytes(sharedBytes)}</td>
              <td></td>
            </tr>` : ""}
            ${corpusPacks.length ? "" : `<tr><td colspan="3" class="muted">No texts cached locally yet. Open any text from the catalog to download it automatically.</td></tr>`}
          </tbody>
        </table></div>
        <section class="storage-backup">
          <h3>Your reading and words</h3>
          <div class="ui-text muted">Progress, bookmarks, vocabulary, cards</div>
          <div class="storage-actions">
            ${STATIC ? "" : '<button class="rule-btn" type="button" id="st-sync">Sync…</button>'}
            <button class="rule-btn" type="button" id="st-export">Export backup</button>
            <button class="rule-btn" type="button" id="st-import">Import</button>
            <input type="file" id="st-import-file" accept=".db,.sqlite,.sqlite3" hidden />
          </div>
        </section>
        <div class="ui-text muted">
          ${info.storageReason === "locked"
            ? info.storageMode === "opfs" ? "Paused (used by another tab)" : "Temporary memory (locked by another tab)"
            : info.storageMode === "opfs" ? "Saved on this device"
            : info.storageReason === "unreadable" ? "Kept until this window closes (saved progress could not be opened)" : "Kept until this window closes"}
        </div>
      </div>
    </div>`;

    backdrop.querySelector("#st-close")?.addEventListener("click", () => close(true));
    backdrop.querySelector("#st-sync")?.addEventListener("click", () => {
      close(true);
      openSyncModal();
    });
    // A Remove button goes with its row; focus stays in the dialog.
    if (backdrop.isConnected && !backdrop.contains(document.activeElement)) backdrop.querySelector<HTMLElement>("#st-close")?.focus();
    backdrop.querySelectorAll<HTMLButtonElement>("[data-rm-reader]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        try {
          const installed = await db.call("removeReader", {
            readerId: btn.dataset.rmReader!,
            packId: btn.dataset.rmPack ?? "",
          });
          syncInstalled(installed);
          toast("Removed offline pack");
          if (backdrop.isConnected) renderInner();
          if (location.hash === "" || location.hash === "#/" || location.hash.startsWith("#/?") || location.hash.startsWith(`#/${encodeURIComponent(btn.dataset.rmReader!)}`)) {
            void appState.renderRoute();
          }
        } catch (err) {
          btn.disabled = false;
          toast(`Remove failed: ${err instanceof Error ? err.message : String(err)}`);
        }
      });
    });

    backdrop.querySelectorAll<HTMLButtonElement>("[data-rm-col]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        const ok = await removeCollectionPack(btn.dataset.rmColReader!, btn.dataset.rmCol!, btn.dataset.rmPack ?? "");
        if (!ok) {
          btn.disabled = false;
          return;
        }
        toast("Removed collection");
        if (backdrop.isConnected) renderInner();
        void appState.renderRoute();
      });
    });

    backdrop.querySelector<HTMLButtonElement>("#st-export")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      btn.disabled = true;
      try {
        const bytes = await db.call("exportUserDb");
        const blob = new Blob([new Uint8Array(bytes)], { type: "application/x-sqlite3" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `glossa-user-${new Date().toISOString().slice(0, 10)}.db`;
        a.click();
        URL.revokeObjectURL(url);
        toast("Exported backup");
      } catch (err) {
        toast(`Export failed: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        btn.disabled = false;
      }
    });

    const fileInput = backdrop.querySelector<HTMLInputElement>("#st-import-file");
    backdrop.querySelector("#st-import")?.addEventListener("click", () => fileInput?.click());
    fileInput?.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      if (!(await requireStorage("Offline storage is in use by another tab — close it or tap “Use storage here” before importing."))) {
        fileInput.value = "";
        return;
      }
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        appState.bootInfo = await db.call("importUserDb", { bytes });
        syncInstalled(appState.bootInfo.installed);
        toast("Imported backup");
        renderInner();
        void appState.renderRoute();
      } catch (err) {
        toast(`Import failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    });
  };

  const release = holdFocus(backdrop);
  const close = (giveBack: boolean) => {
    if (closeActiveStorage === close) closeActiveStorage = null;
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("hashchange", leave);
    release(giveBack);
    backdrop.remove();
  };
  const leave = () => close(false);
  closeActiveStorage = close;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") close(true);
  };

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close(true);
  });
  document.addEventListener("keydown", onKey);
  // Back or a link leaves the page; removing a pack re-renders the same route and keeps the modal open.
  window.addEventListener("hashchange", leave);
  renderInner();
  document.body.append(backdrop);
  backdrop.querySelector<HTMLElement>("#st-close")?.focus();
}

// ---------------------------------------------------------------------------------------------------------------
// Sync Modal: passkey sign-in and the account's devices

const RELATIVE_TIME = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

function syncedAgo(at: number): string {
  const minutes = Math.round((at - Date.now()) / 60_000);
  if (minutes > -1) return "just now";
  if (minutes > -60) return RELATIVE_TIME.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  return hours > -24 ? RELATIVE_TIME.format(hours, "hour") : RELATIVE_TIME.format(Math.round(hours / 24), "day");
}

/** The library bar's Sync button: a word or two, with the detail in its title. */
function syncButton(s: SyncStatus): { label: string; title: string } {
  switch (s.state) {
    case "signed-out":
      return { label: "Sign in", title: "Sign in with a passkey to sync your reading and words across devices" };
    case "syncing":
      return { label: "Syncing…", title: "Syncing your reading and words" };
    case "failed":
      return { label: "Not synced", title: `Sync failed: ${s.message}` };
    case "idle":
      return { label: "Synced", title: s.lastSyncedAt ? `Synced ${syncedAgo(s.lastSyncedAt)}` : "Signed in" };
  }
}

function syncDotState(status?: SyncStatus): "syncing" | "failed" | "" {
  if (STATIC) return "";
  const { state } = status ?? syncStatus();
  return state === "syncing" || state === "failed" ? state : "";
}

function syncButtonHtml(cls = "bar-btn"): string {
  if (STATIC) return "";
  const s = syncStatus();
  const { label, title } = syncButton(s);
  return `<button type="button" class="${cls}" id="tb-sync" data-sync-state="${s.state}" title="${esc(title)}">${esc(label)}</button>`;
}

let closeActiveSync: ((giveBack: boolean) => void) | null = null;

export function openSyncModal(): void {
  if (STATIC) return;
  closeActiveSync?.(true);
  const backdrop = document.createElement("div");
  backdrop.id = "cr-sync-modal";
  backdrop.className = "modal-backdrop";
  let busy = false;

  const statusLine = (s: Exclude<SyncStatus, { state: "signed-out" }>): string => {
    if (s.state === "syncing") return "Signed in · syncing…";
    const last = s.lastSyncedAt ? `synced ${syncedAgo(s.lastSyncedAt)}` : "not synced yet";
    return s.state === "failed" ? `Signed in · sync failed: ${esc(s.message)} (${last})` : `Signed in · ${last}`;
  };

  const render = () => {
    const s = syncStatus();
    let body: string;
    if (!passkeysSupported()) {
      body = `<p>This browser cannot use passkeys, so it cannot sign in to sync. Your reading and words stay on this device;
        <em>Export backup</em> under Downloads moves them by hand.</p>`;
    } else if (s.state === "signed-out") {
      body = `<p>Sign in with a passkey to keep your place in each text, bookmarks, phrases, words and review cards the same on every device.
          There is no email or password: the passkey stays in your password manager or on your phone.</p>
        <div class="sync-actions">
          <button class="rule-btn primary" type="button" data-sync="sign-in">Sign in with a passkey</button>
          <button class="rule-btn" type="button" data-sync="create">Create an account</button>
        </div>
        <p class="ui-text muted sync-note">On a device without the passkey, choose your phone when the browser asks for one.
          Signing in merges this device's reading and words with the account's.</p>`;
    } else {
      body = `<p class="ui-text" role="status">${statusLine(s)}</p>
        <div class="sync-actions">
          <button class="rule-btn" type="button" data-sync="now">Sync now</button>
          <button class="rule-btn" type="button" data-sync="add">Add a passkey on this device</button>
          <button class="rule-btn" type="button" data-sync="sign-out">Sign out</button>
        </div>
        <p class="ui-text muted sync-note">Your place in each text, bookmarks, phrases, words, tracked grammar and review cards
          sync. A card comes up for review once its text is downloaded here.</p>
        <p class="sync-note"><button class="text-action muted-action" type="button" data-sync="delete">Delete account…</button></p>`;
    }
    // A new status redraws the panel under the reader's focus: put it back on the same button, or on ×.
    const inside = backdrop.contains(document.activeElement);
    const at = (document.activeElement as HTMLElement | null)?.dataset.sync;
    backdrop.innerHTML = `<div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="sync-title">
      <div class="modal-head">
        <h2 id="sync-title">Sync across devices</h2>
        <button class="scholia-close" type="button" id="sync-close" aria-label="Close">×</button>
      </div>
      <div class="modal-body">${body}</div>
    </div>`;
    backdrop.querySelector("#sync-close")?.addEventListener("click", () => close(true));
    backdrop.querySelectorAll<HTMLButtonElement>("[data-sync]").forEach((btn) => {
      btn.disabled = busy;
      btn.addEventListener("click", () => void act(btn.dataset.sync!));
    });
    if (inside) {
      (backdrop.querySelector<HTMLElement>(`[data-sync="${at}"]:enabled`) ?? backdrop.querySelector<HTMLElement>("#sync-close"))?.focus();
    }
  };

  const act = async (action: string) => {
    if (action === "delete") {
      toast("Delete the account and everything synced to it? This device keeps its own copy.", {
        actionLabel: "Delete",
        onAction: () => void act("delete-confirmed"),
      });
      return;
    }
    busy = true;
    render();
    try {
      if (action === "sign-in") {
        await signIn();
        toast("Signed in");
      } else if (action === "create") {
        await createAccount();
        toast("Account created. Sign in with the same passkey on your other devices.", { durationMs: 5200 });
      } else if (action === "now") {
        await syncNow(true);
      } else if (action === "add") {
        await addPasskey();
        toast("Added a passkey on this device");
      } else if (action === "sign-out") {
        await signOut();
        toast("Signed out. Your reading and words stay on this device.");
      } else if (action === "delete-confirmed") {
        await deleteAccount();
        toast("Deleted the account. Your reading and words stay on this device.");
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : String(err), { durationMs: 5200 });
    } finally {
      busy = false;
      if (backdrop.isConnected) render();
    }
  };

  const unsubscribe = onSyncStatus(() => {
    if (backdrop.isConnected) render();
  });
  const release = holdFocus(backdrop);
  const close = (giveBack: boolean) => {
    if (closeActiveSync === close) closeActiveSync = null;
    unsubscribe();
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("hashchange", leave);
    release(giveBack);
    backdrop.remove();
  };
  const leave = () => close(false);
  closeActiveSync = close;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") close(true);
  };

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close(true);
  });
  document.addEventListener("keydown", onKey);
  window.addEventListener("hashchange", leave);
  render();
  document.body.append(backdrop);
  backdrop.querySelector<HTMLElement>("#sync-close")?.focus();
}
