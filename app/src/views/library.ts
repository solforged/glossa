// Library, reader contents, and downloads.
import { formatCite, type CiteWork } from "../../../src/lib/cite";
import type { CatalogCollection } from "../../../src/lib/pack-codec";
import { PACK_CODES, resolvePackId } from "../../../src/sites/registry";
import { authorsFor, periodFor } from "../authors";
import {
    claimStorageWithFeedback, editionMatterHtml, languageLineHtml, matterLineHtml, openStorageModal,
    readerHasForms, renderTopbar, wireTopbar,
} from "../chrome";
import { db } from "../db.client";
import { firstWordHtml, languageFirstWordHtml } from "../first-words";
import {
    collectionContents,
    hasManuscript,
    manuscriptGroupsForCollection,
    manuscriptSectionAttr,
    manuscriptUnitLabel,
    readerContents,
    renderCollectionHead,
    renderHeadNote,
    wireManuscriptInteractions,
} from "../manuscript";
import type { ContentsGroupSpec } from "../manuscript/types";
import { applyDisplayScript, loadLanguagePack } from "../packs";
import type { InstallProgress, ProgressRecord, ReaderHomeData } from "../protocol";
import { esc, escInlineHtml, formatBytes } from "../render";
import { seriesFor } from "../series";
import {
    appState,
    collectionHash,
    collectionUpdateBytes,
    downloadBytes,
    findCatalogReader,
    findCollectionForWork,
    go,
    hasCollectionPages,
    installCollectionPack,
    installReaderPack,
    isCatalogSchemaIncompatible,
    isCollectionInstalled,
    isReaderInstalled,
    isStorageLocked,
    isWorkInstalled,
    languageCrumbs,
    languageHash,
    libraryCrumbs,
    packIdForReader,
    readerUpdateBytes,
    reloadAppShell,
    removeCollectionPack,
    savedLabel,
    toast,
    wireReadingScroll,
    workHash,
} from "../state";
import { isRtlLang, READABLE_NOW_COVERAGE, scriptLangForText } from "../study";
import type { ViewHost } from "../view-host";
import { collectionLabel, libraryEntries, renderDirectory, type LibraryEntry } from "./directory";

function languageEntries(packId: string): LibraryEntry[] {
  return libraryEntries(appState.catalog?.readers.filter((r) => r.pack === packId) ?? []);
}

/** Keep editorial headings (Epic & Lyric, for example) without requiring a detour through an edition index. */
function languageGroups(entries: LibraryEntry[]): [string, LibraryEntry[]][] {
  const shared = entries.some((e) => e.reader !== entries[0]!.reader);
  return [...Map.groupBy(entries, ({ reader, collection }) =>
    collection?.group ?? (shared && collection ? reader.name : ""))];
}

/** All entries in a batch use the same dictionary. Count its transfer only on the first download. */
function batchBytes(entries: readonly LibraryEntry[]): number {
  return entries.reduce((sum, { reader, collection }, i) =>
    sum + (i ? (collection ?? reader).zstBytes : downloadBytes(reader, collection)), 0);
}

const isRtlTitle = (title: string): boolean => /[\u0590-\u06FF]/u.test(title);

function compactWorkTitle(title: string, english?: string): string {
  return english && isRtlTitle(title) ? english : title;
}

/**
 * Titles without the words every title of a series begins with, for a list under a heading that names the series:
 * "Odes 1.1", "Odes 1.2" read "1.1", "1.2"; "Iliad, book 1" reads "1". Titles sharing no whole word stay as they are.
 */
function seriesTitles(titles: readonly string[]): readonly string[] {
  if (titles.length < 2) return titles;
  let prefix = titles[0]!;
  for (const t of titles) {
    while (!t.startsWith(prefix)) prefix = prefix.slice(0, -1);
  }
  const cut = prefix.lastIndexOf(" ") + 1;
  return cut < 3 ? titles : titles.map((t) => t.slice(cut));
}

/** Collections under their index headings, in the order the headings first come; one untitled run if none has one. */
function byIndexHeading<T extends { group?: string }>(cols: readonly T[]): [string, T[]][] {
  return cols.every((c) => c.group) ? [...Map.groupBy(cols, (c) => c.group!)] : [["", [...cols]]];
}

const frontMatter = /(?:^|-)(dedication|introduction|preface|prologue)$/;

/** Name short runs of works, not every numbered book of a series. Longer lists keep the editor's subtitle. */
function collectionSummary(
  readerId: string,
  { title, subtitle, works }: { title: string; subtitle?: string; works: readonly { slug: string; title: string; english: string }[] },
): string | undefined {
  const titles = new Set<string>();
  for (const w of works) {
    if (frontMatter.test(w.slug)) continue;
    titles.add(seriesFor(readerId, w.slug)?.title ?? compactWorkTitle(w.title, w.english));
    if (titles.size > 3) return subtitle;
  }
  return titles.size && !titles.has(title) ? [...titles].join(" · ") : subtitle;
}

/** Edition and language indexes share the same order controls, but a language can cross several editions. */
function orderedIndex<T extends { title: string }>(
  sections: T[],
  groups: [string, T[]][],
  order: string | null | undefined,
  period: (section: T) => { order: number; label: string } | undefined,
  href: (key: string) => string,
) {
  const modes: [string, string][] = [["", groups.length > 1 ? "By genre" : "Contents"]];
  if (sections.length > 2) modes.push(["az", "A–Z"]);
  if (sections.some(period)) modes.push(["date", "Chronological"]);
  const selected = modes.find(([key]) => key === order)?.[0] ?? "";
  if (selected === "az") {
    groups = [["", sections.toSorted((a, b) => a.title.localeCompare(b.title, "en", { numeric: true, sensitivity: "base" }))]];
  } else if (selected === "date") {
    const dated = sections.map((sec) => ({ sec, period: period(sec) }));
    dated.sort((a, b) => (a.period?.order ?? Infinity) - (b.period?.order ?? Infinity));
    groups = [...Map.groupBy(dated, (item) => item.period?.label ?? "Undated")]
      .map(([label, items]) => [label, items.map((item) => item.sec)]);
  }
  const tabs = `<nav class="index-tabs" aria-label="Order collections">${modes.map(([key, label]) =>
    `<a href="${href(key)}"${selected === key ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav>`;
  return { groups, tabs, selected };
}

/** Some editions prefix a part or a preface with the book title in both languages. */
function bookTitle(title: string): string {
  const cut = title.indexOf(" — ");
  return cut < 0 ? title : title.slice(0, cut);
}

function indexBook(lang: string, title: string, english?: string): string {
  return `<span class="index-book" lang="${esc(lang)}">${esc(title)}${english && english !== title
    ? `<i lang="en">${esc(english)}</i>` : ""}</span>`;
}

/** Keep the catalog order in one list on phones; stack alternate entries independently on desktop. */
function wireShortIndex(root: HTMLElement): () => void {
  const phone = matchMedia("(max-width: 760px)");
  const lists = Array.from(root.querySelectorAll(".short-index .index-group > ul"), (list) => ({
    list, items: Array.from(list.children), right: document.createElement("ul"),
  }));
  const layout = () => {
    for (const { list, items, right } of lists) {
      if (!phone.matches) {
        for (let i = 1; i < items.length; i += 2) right.append(items[i]!);
        list.after(right);
      } else if (right.isConnected) {
        for (let i = 1; i < items.length; i += 2) items[i - 1]!.after(items[i]!);
        right.remove();
      }
    }
  };
  layout();
  phone.addEventListener("change", layout);
  return () => phone.removeEventListener("change", layout);
}

/** A numbered line may be inside the first row. Only a title row's "t" stands for the start. */
const resumeLabel = (p: Pick<ProgressRecord, "lastCite">, work: CiteWork | undefined): string =>
  p.lastCite === "t" ? "Start" : work ? formatCite(work, p.lastCite) : p.lastCite;

/** Shared monotonic progress handler supporting single- and multi-file ("Pack X of Y") installs. */
function makeProgressHandler(
  fill: HTMLElement | null | undefined,
  label: HTMLElement | null | undefined,
  isActive: () => boolean = () => true,
  batchSize = 1,
): (p: InstallProgress, index?: number) => void {
  let maxPct = 0;
  return (p, index = 0) => {
    if (!isActive() || !fill || !label) return;
    const total = p.packCount ?? 1;
    const idx = p.packIndex ?? 1;
    const pct = p.total > 0 ? Math.min(100, Math.round((p.loaded / p.total) * 100)) : 0;
    const phasePct = p.phase === "download"
      ? Math.round(pct * 0.72)
      : p.phase === "decompress" ? 80 : p.phase === "verify" ? 88 : p.phase === "import" ? 95 : 100;
    const overallPct = Math.min(100, Math.round((index * 100 + ((idx - 1) * 100 + phasePct) / total) / batchSize));
    maxPct = Math.max(maxPct, overallPct);
    fill.style.width = `${maxPct}%`;

    const prefix = (batchSize > 1 ? `Collection ${index + 1} of ${batchSize} · ` : "")
      + (total > 1 ? `Pack ${idx} of ${total} · ` : "");
    label.textContent = p.phase === "download"
      ? `${prefix}Downloading ${p.file} (${formatBytes(p.loaded)} / ${formatBytes(p.total)})`
      : p.phase === "decompress" ? `${prefix}Decompressing ${p.file}…`
        : p.phase === "verify" ? `${prefix}Verifying ${p.file}…`
          : p.phase === "import" ? `${prefix}Saving to local storage…`
            : `${prefix}Ready`;
  };
}

/** The download bar under a catalogue card, shown, and the progress callback that fills it. */
function cardProgress(
  slot: HTMLElement | null,
  isActive: () => boolean = () => true,
  batchSize = 1,
): (p: InstallProgress, index?: number) => void {
  const fill = slot?.querySelector<HTMLElement>(".cat-dl-fill");
  const label = slot?.querySelector<HTMLElement>(".cat-dl-label");
  if (fill) fill.style.width = "0%";
  if (label) {
    label.removeAttribute("role");
    label.textContent = "Preparing…";
  }
  if (slot) slot.hidden = false;
  return makeProgressHandler(fill, label, isActive, batchSize);
}

const dlSlot = (readerId: string) => `<div class="cat-dl-slot" data-dl-slot="${esc(readerId)}" hidden>
    <div class="cat-dl-bar"><span class="cat-dl-fill" style="width:0%"></span></div>
    <div class="cat-dl-label">Preparing…</div>
  </div>`;

/** Install one entry at a time so completed collections stay available if the next download fails. */
function wireDownload(
  root: HTMLElement,
  btn: HTMLButtonElement,
  entries: readonly LibraryEntry[],
  targetHash?: string,
): void {
  const seq = appState.routeSeq;
  const stillHere = () => seq === appState.routeSeq && btn.isConnected;
  btn.addEventListener("click", async () => {
    if (appState.activeInstallReader) {
      toast("Another text is currently downloading…");
      return;
    }
    btn.disabled = true;
    const slot = btn.parentElement!.querySelector<HTMLElement>(".cat-dl-slot")!;
    const report = cardProgress(slot, stillHere, entries.length);
    for (const [i, { reader, collection, title }] of entries.entries()) {
      const progress = (p: InstallProgress) => report(p, i);
      const ok = collection
        ? await installCollectionPack(reader, collection, progress)
        : await installReaderPack(reader, progress);
      if (ok) continue;
      if (!stillHere()) return;
      btn.disabled = false;
      let failedSlot: HTMLElement | null = slot;
      if (i) {
        // Recalculate the remaining size, links and retry queue after a partial success.
        const hash = location.hash;
        await appState.renderRoute();
        if (location.hash !== hash) return;
        failedSlot = root.querySelector<HTMLElement>(`[data-dl-slot="${CSS.escape(slot.dataset.dlSlot!)}"]`);
      }
      if (failedSlot) {
        failedSlot.hidden = false;
        const label = failedSlot.querySelector<HTMLElement>(".cat-dl-label")!;
        label.setAttribute("role", "alert");
        label.textContent = isCatalogSchemaIncompatible() ? "Reload to update Glossa before downloading."
          : `Could not download ${title}.${i ? " Earlier collections are ready to read." : ""} Try again.`;
      }
      return;
    }
    if (!stillHere()) return;
    toast(`Downloaded ${entries.length === 1 ? entries[0]!.title : `${entries.length} collections`}`);
    if (targetHash) go(targetHash);
    else void appState.renderRoute();
  });
}

function coverageEntries(readerId: string, language: boolean): LibraryEntry[] {
  const reader = findCatalogReader(readerId);
  return reader ? language ? languageEntries(reader.pack) : libraryEntries([reader]) : [];
}

/** A language scope includes missing texts from editions that have not been installed at all. */
export function partialCoverageHtml(readerId: string, options?: { requireLemmas?: boolean; language?: boolean }): string {
  const entries = coverageEntries(readerId, Boolean(options?.language));
  const missing = entries.filter((e) => !e.installed);
  if (!missing.length) return "";
  const noRemainingLemmas = options?.requireLemmas && missing.every((e) => (e.collection ?? e.reader).lemmas === 0);
  const explanation = noRemainingLemmas
    ? ` The remaining ${missing.length} ${missing.length === 1 ? "collection has" : "collections have"} text and translation only (no indexed lemmas).`
    : "";
  return `<div class="partial-coverage" role="note">
    <details>
      <summary>${entries.length - missing.length}/${entries.length} collections</summary>
      <p>Not yet downloaded: ${esc(missing.map((e) => e.title).join(", "))}.${explanation}</p>
    </details>
    ${noRemainingLemmas ? "" : `<button class="text-action" type="button" id="partial-install"${options?.language ? " data-language" : ""}>Download the rest · ${formatBytes(batchBytes(missing))}</button>
    ${dlSlot("__partial__")}`}
  </div>`;
}

export function wirePartialCoverage(root: HTMLElement, readerId: string): void {
  const btn = root.querySelector<HTMLButtonElement>("#partial-install");
  if (!btn) return;
  const missing = coverageEntries(readerId, btn.hasAttribute("data-language")).filter((e) => !e.installed);
  if (missing.length) wireDownload(root, btn, missing);
}

// Iliad 1.1, with the readings of the Greek edition. No dictionary download for the example.
const opening = [
  ["μῆνιν", "μῆνις", "wrath, anger", "Noun · accusative singular"],
  ["ἄειδε", "ἀείδω", "sing", "Verb · present active imperative · 2nd singular"],
  ["θεὰ", "θεά", "goddess", "Noun · vocative singular"],
  ["Πηληϊάδεω", "Πηληϊάδης", "son of Peleus", "Name · genitive singular"],
  ["Ἀχιλῆος", "Ἀχιλλεύς", "Achilles", "Name · genitive singular"],
] as const;

function gloss(i: number): string {
  const [, lemma, meaning, grammar] = opening[i]!;
  return `<strong lang="grc">${lemma}</strong> <span>${meaning}</span><div>${grammar}</div>`;
}

/** A language with review cards due, by pack id. */
interface DueLanguage {
  id: string;
  due: number;
}

/**
 * The desk atop the library: the works being read, each at its citation, then what is due today; the catalogue follows.
 * A first visit, with no reading history at all, gets a sample of the Iliad instead.
 */
function readingDesk(offline: boolean, due: readonly DueLanguage[]): string {
  const info = appState.bootInfo;
  const history = info.recentProgress ?? (info.latestProgress ? [info.latestProgress] : []);
  if (!history.length) {
    const reader = findCatalogReader("greek");
    const work = reader?.works.find((w) => w.slug === "iliad-1");
    const installed = isWorkInstalled("greek", "iliad-1");
    if (!reader || !work || (offline && !installed)) return "";
    const bytes = downloadBytes(reader, findCollectionForWork(reader, work.slug));
    return `<section class="reading-strip sample" aria-label="Iliad 1.1">
      <div>
        <h2 class="lib-kicker">Homer · Iliad 1.1</h2>
        <p lang="grc" class="sample-verse">${opening.map(([word], i) =>
          `<button type="button" data-sample="${i}" aria-pressed="${i === 0}">${word}</button>`).join(" ")}</p>
        <p class="reading-sub">The wrath sing, goddess, of Peleus’ son, Achilles…</p>
        <a class="reading-cta" href="${workHash(reader.id, work.slug, "1.1")}">Read the Iliad →</a>
        ${installed ? "" : `<small>download ${formatBytes(bytes)}</small>`}
      </div>
      <div class="reading-side">
        <h2 class="lib-kicker">Select a Greek word</h2>
        <div class="sample-gloss" aria-live="polite" aria-atomic="true">${gloss(0)}</div>
      </div>
    </section>`;
  }
  const dueHtml = due.length
    ? `<h2 class="lib-kicker">Due today</h2>
      <ul class="ribbon-list">${due.map((d) => `<li><a class="ribbon-link" href="#/review/${esc(d.id)}">
        <span class="ribbon-title">${esc(appState.catalog?.languages[d.id]?.name ?? d.id)}</span>
        <span class="ribbon-cite">${d.due.toLocaleString("en")} ${d.due === 1 ? "card" : "cards"} →</span>
      </a></li>`).join("")}</ul>`
    : "";
  const recent = history.filter((p) => isWorkInstalled(p.corpusId, p.workSlug));
  if (!recent.length) return dueHtml ? `<section class="reading-strip" aria-label="Your desk"><div>${dueHtml}</div></section>` : "";
  const [current, ...others] = recent.map((p) => {
    const reader = findCatalogReader(p.corpusId);
    const work = reader?.works.find((w) => w.slug === p.workSlug);
    const rawTitle = work ? compactWorkTitle(work.title, work.english) : reader?.shortName ?? p.workSlug;
    const pid = reader ? resolvePackId(reader.pack) : undefined;
    const lang = scriptLangForText(rawTitle, pid ? PACK_CODES[pid] : undefined);
    return {
      href: workHash(p.corpusId, p.workSlug, p.lastCite),
      title: esc(rawTitle),
      langAttr: lang ? ` lang="${esc(lang)}"` : "",
      cite: esc(resumeLabel(p, work)),
      subtitle: esc([reader?.language, work?.english !== work?.title && !isRtlTitle(work?.title ?? "") && work?.english].filter(Boolean).join(" · ")),
    };
  });
  return `<section class="reading-strip" aria-label="Your desk">
    <div>
      <a class="reading-lead" href="${current!.href}">
        <h2 class="lib-kicker">Continue reading</h2>
        <div class="reading-title"><bdi${current!.langAttr}>${current!.title}</bdi></div>
        <p class="reading-sub">${current!.subtitle}</p>
        <span class="reading-cta">${current!.cite} →</span>
      </a>
      ${others.length ? `<h2 class="lib-kicker desk-also">Also reading</h2>
      <ul class="ribbon-list">${others.map((item) => `<li><a class="ribbon-link" href="${item.href}">
        <bdi class="ribbon-title"${item.langAttr}>${item.title}</bdi><span class="ribbon-cite">${item.cite} →</span>
      </a></li>`).join("")}</ul>` : ""}
    </div>
    ${dueHtml ? `<div class="reading-side">${dueHtml}</div>` : ""}
  </section>`;
}

export async function renderLibrary(host: ViewHost, params = new URLSearchParams()): Promise<() => void> {
  const { root } = host;
  document.title = "Glossa";
  appState.paletteContext = {};
  const catalog = appState.catalog;
  const installed = appState.bootInfo.installed.filter((p) => p.kind === "corpus");
  const updates = installed.map((p) => {
    const reader = findCatalogReader(p.packId);
    const bytes = reader && readerUpdateBytes(reader);
    return reader && bytes ? `<div><button class="text-action" data-update="${esc(reader.id)}">Update ${esc(reader.shortName)} · ${formatBytes(bytes)}</button>${dlSlot(reader.id)}</div>` : "";
  }).join("");
  const directory = catalog?.readers.length ? renderDirectory(catalog, params)
    : installed.length ? `<h1>${savedLabel()}</h1>${installed.map((p) =>
      `<a class="directory-link" href="#/${encodeURIComponent(p.packId)}">${esc(p.packId)} <small>${formatBytes(p.bytes)}</small></a>`).join("")}`
    : `<p class="muted">Catalogue unavailable. No texts saved on this device.</p>`;

  // What is due, by language; only asked for when something is.
  const showDesk = !params.has("view") || params.get("view") === "languages";
  const due: DueLanguage[] = showDesk && appState.bootInfo.dueReviewCount > 0
    ? (await db.call("getLanguageSummary")).flatMap((s) => {
      const id = resolvePackId(s.lang);
      return id && s.due > 0 ? [{ id, due: s.due }] : [];
    }).sort((a, b) => b.due - a.due)
    : [];

  host.commit(`${renderTopbar({ library: true, crumbs: [] })}
    <main class="library-home">
      ${showDesk ? readingDesk(params.has("offline"), due) : ""}
      ${directory}
      ${updates ? `<section class="library-updates"><h2 class="lib-kicker">Available updates</h2>${updates}</section>` : ""}
    </main>`);

  const words = root.querySelectorAll<HTMLButtonElement>("[data-sample]");
  words.forEach((btn, index) => btn.addEventListener("click", () => {
    words.forEach((word) => word.setAttribute("aria-pressed", String(word === btn)));
    root.querySelector(".sample-gloss")!.innerHTML = gloss(index);
  }));

  // Keep the expanded reader on Back without adding an entry for each disclosure.
  root.querySelectorAll<HTMLButtonElement>("[data-expand]").forEach((btn) => {
    const more = btn.parentElement!.querySelectorAll<HTMLElement>("[data-extra]");
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Less" : `+${more.length}`;
      more.forEach((link) => { link.hidden = !open; });
      if (open) params.set("expand", btn.dataset.expand!);
      else if (params.get("expand") === btn.dataset.expand) params.delete("expand");
      history.replaceState(null, "", params.size ? `#/?${params}` : "#/");
    });
  });
  root.querySelectorAll<HTMLDetailsElement>("details[data-section], details[data-guide]").forEach((el) => {
    el.querySelector("summary")!.addEventListener("click", () => {
      const key = el.dataset.guide ? "guide" : "section";
      if (el.open) params.delete(key);
      else params.set(key, el.dataset[key]!);
      history.replaceState(null, "", params.size ? `#/?${params}` : "#/");
    });
  });

  let active = true;
  const isActive = () => active;

  root.querySelectorAll<HTMLButtonElement>("[data-update]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const reader = findCatalogReader(btn.dataset.update!);
      if (!reader) return;
      if (appState.activeInstallReader) {
        toast("Another text is currently downloading…");
        return;
      }
      btn.disabled = true;
      const slot = btn.parentElement!.querySelector<HTMLElement>(".cat-dl-slot");
      const ok = await installReaderPack(reader, cardProgress(slot, isActive), { onlyInstalled: true });
      if (!active) return;
      if (ok) {
        toast(`Updated ${reader.shortName}`);
        void appState.renderRoute();
      } else {
        btn.disabled = false;
        if (slot) slot.hidden = true;
      }
    });
  });
  const unwireBar = wireTopbar({});
  return () => {
    active = false;
    unwireBar();
  };
}

/** The pack, not a particular reader, owns this index. Each entry opens its contents or standalone text. */
export async function renderLanguage(host: ViewHost, packId: string, params: URLSearchParams): Promise<() => void> {
  const { root } = host;
  const entries = languageEntries(packId);
  if (!entries.length) throw new Error("This language is not available in the catalogue.");
  const pack = await loadLanguagePack(packId);
  const name = appState.catalog!.languages[packId]!.name;
  const saved = entries.filter((e) => e.installed);
  const offline = params.has("offline");
  const visible = offline ? saved : entries;
  const missing = offline ? [] : entries.filter((e) => !e.installed);
  const readerId = (saved[0] ?? entries[0])!.reader.id;
  const base = `#/${encodeURIComponent(readerId)}`;
  const href = (onlySaved: boolean, order: string) => languageHash(packId, onlySaved)
    + (order ? `${onlySaved ? "&amp;" : "?"}order=${order}` : "");
  const { groups, tabs, selected } = orderedIndex(visible, languageGroups(visible), params.get("order"),
    (e) => e.collection ? periodFor(e.reader.id, e.collection.id) : undefined, (key) => href(offline, key));
  const row = ({ reader, collection, title, href, installed }: LibraryEntry) => {
    const summary = collection ? collectionSummary(reader.id, collection) : undefined;
    const lang = summary && scriptLangForText(summary, pack.code);
    return `<li>
      <a class="directory-link" href="${href}"><span>${esc(title)}</span>${installed ? `<small>${savedLabel()}</small>` : ""}
        ${summary ? `<bdi class="index-sub" dir="auto"${lang ? ` lang="${esc(lang)}"` : ""}>${esc(summary)}</bdi>` : ""}
      </a>
      ${installed ? "" : `<button type="button" class="text-action" data-download-entry="${href}" aria-label="Download ${esc(title)}">Download · ${formatBytes(downloadBytes(reader, collection))}</button>
        ${dlSlot(href)}`}
    </li>`;
  };
  const counts = `${entries.length} collection${entries.length === 1 ? "" : "s"}`
    + (saved.length ? ` · ${saved.length} ${savedLabel().toLowerCase()}` : "");
  host.commit(`${renderTopbar({ lang: packId, pack, crumbs: [...libraryCrumbs(), { label: name }] })}
    <main class="library-home reader-index language-index">
      <header class="index-title">
        <div><h1>${esc(name)}</h1><p>${counts}</p></div>
        ${languageFirstWordHtml(packId)}
      </header>
      <nav class="language-matter" aria-label="${esc(name)} reference and study">
        ${matterLineHtml([
          { href: `${base}/glossary?scope=language`, label: "Glossary", on: false },
          { href: `${base}/search?scope=language`, label: "Search", on: false },
        ])}
        ${languageLineHtml(packId)}
      </nav>
      <div class="directory-heading">
        ${tabs}
        ${missing.length && entries.length > 1
          ? `<button class="text-action" type="button" id="language-install">Download ${saved.length ? "remaining" : "all"} ${esc(name)} · ${formatBytes(batchBytes(missing))}</button>
            ${dlSlot("__language__")}` : ""}
        <a class="offline-filter" href="${href(!offline, selected)}"${offline ? ' aria-current="true"' : ""}>${savedLabel()} only</a>
      </div>
      ${visible.length ? `<div class="directory-columns">${groups.map(([heading, group]) =>
        `<section class="index-group${heading ? " grouped" : ""}">${heading ? `<h2>${esc(heading)}</h2>` : ""}
          <ul>${group.map(row).join("")}</ul>
        </section>`).join("")}</div>`
        : `<p class="muted">No ${esc(name)} texts downloaded. <a href="${href(false, selected)}">Show all texts</a></p>`}
    </main>`);
  document.title = `${name} · Glossa`;
  appState.paletteContext = { readerId };
  const all = root.querySelector<HTMLButtonElement>("#language-install");
  if (all) wireDownload(root, all, missing);
  for (const entry of missing) {
    const btn = root.querySelector<HTMLButtonElement>(`[data-download-entry="${CSS.escape(entry.href)}"]`)!;
    wireDownload(root, btn, [entry]);
  }
  const display = () => applyDisplayScript(root, readerId, pack);
  display();
  return wireTopbar({ readerId, pack, onScriptChange: display });
}

/** Seamless auto-install screen when opening a deep link to an uncached reader or collection work. */
export function renderAutoInstall(
  host: ViewHost,
  readerId: string,
  targetHash: string,
  workSlug?: string,
): () => void {
  const reader = findCatalogReader(readerId);
  if (!reader) {
    host.commit(`${renderTopbar({ crumbs: [...libraryCrumbs(), { label: readerId }] })}
      <main class="folio">
        <div class="folio-head"><h1>Text unavailable</h1></div>
        <p class="muted">“${esc(readerId)}” is not installed locally and could not be found in the catalogue.</p>
        <p><a href="#/">Return to catalogue</a></p>
      </main>`);
    return wireTopbar({});
  }

  const targetCol = workSlug ? findCollectionForWork(reader, workSlug) : undefined;
  const heading = targetCol ? `${reader.language} · ${targetCol.title}` : reader.name;
  const crumbs = [...languageCrumbs(reader.pack, reader.language), { label: targetCol?.title ?? reader.shortName }];

  if (isStorageLocked()) {
    let waiting = true;
    let unwireLocked = () => {};
    // A successful takeover re-renders this route (main.ts handleStorageChange); otherwise offer it by hand.
    void db.claimStorage().then((claimed) => {
      if (!waiting || claimed) return;
      host.commit(`${renderTopbar({ crumbs })}
        <main class="folio">
          <div class="folio-head">
            <h1>${esc(heading)}</h1>
            <p class="folio-sub">Offline storage is open in another tab or window.</p>
          </div>
          <p class="muted">Switch storage here before opening or downloading so this window can use your saved texts and keep your place.</p>
          <p style="display:flex;flex-wrap:wrap;align-items:center;gap:0.75rem 1.25rem;margin-top:1.1rem">
            <button class="rule-btn primary" type="button" id="auto-claim-storage">Use storage here</button>
            <a href="#/">Return to catalogue</a>
          </p>
        </main>`);
      unwireLocked = wireTopbar({});
      const claimBtn = document.getElementById("auto-claim-storage") as HTMLButtonElement | null;
      claimBtn?.addEventListener("click", () => void claimStorageWithFeedback(claimBtn));
    });
    return () => {
      waiting = false;
      unwireLocked();
    };
  }

  const bytes = downloadBytes(reader, targetCol);

  host.commit(`${renderTopbar({ crumbs })}
    <main class="folio">
      <div class="folio-head">
        <h1>${esc(heading)}</h1>
        <p class="folio-sub">Downloading ${formatBytes(bytes)}…</p>
      </div>
      <div class="cat-dl-bar"><span class="cat-dl-fill" id="auto-dl-fill" style="width:0%"></span></div>
      <p class="cat-dl-label" id="auto-dl-label">Connecting…</p>
      <p id="auto-dl-actions" hidden></p>
    </main>`);
  const unwire = wireTopbar({});
  let active = true;
  const isActive = () => active;

  const fill = document.getElementById("auto-dl-fill");
  const label = document.getElementById("auto-dl-label");
  const actions = document.getElementById("auto-dl-actions");

  const showFailure = (message: string, mode: "retry" | "reload") => {
    if (!active) return;
    if (label) label.textContent = message;
    if (!actions) return;
    actions.hidden = false;
    actions.innerHTML = mode === "reload"
      ? `<button class="rule-btn" type="button" id="auto-dl-reload">Reload to update</button> <a class="muted" href="#/">Return to catalogue</a>`
      : `<button class="rule-btn" type="button" id="auto-dl-retry">Retry</button> <a class="muted" href="#/">Return to catalogue</a>`;
    actions.querySelector("#auto-dl-retry")?.addEventListener("click", () => void runInstall());
    actions.querySelector("#auto-dl-reload")?.addEventListener("click", () => void reloadAppShell());
  };

  const runInstall = async () => {
    if (!active) return;
    if (actions) actions.hidden = true;
    if (fill) fill.style.width = "0%";
    if (label) label.textContent = "Connecting…";

    await appState.catalogSettled;
    if (!active) return;
    if (isCatalogSchemaIncompatible()) {
      showFailure("A newer version of Glossa is required before downloading this pack.", "reload");
      return;
    }
    if (appState.activeInstallReader) {
      showFailure("Another text is currently downloading.", "retry");
      return;
    }

    const onProgress = makeProgressHandler(fill, label, isActive);
    const ok = targetCol
      ? await installCollectionPack(reader, targetCol, onProgress)
      : await installReaderPack(reader, onProgress);

    if (!active) return;
    if (ok) go(targetHash);
    else if (isCatalogSchemaIncompatible()) showFailure("A newer version of Glossa is required before downloading this pack.", "reload");
    else showFailure("Could not download pack.", "retry");
  };

  void runInstall();
  return () => {
    active = false;
    unwire();
  };
}

/** A reference link opened before any of its texts is on this device. */
export function renderNeedsDownload(
  host: ViewHost,
  readerId: string,
  targetHash: string,
  view: string,
  params: URLSearchParams,
): () => void {
  const reader = findCatalogReader(readerId)!;
  const language = params.get("scope") === "language";
  const entries = language ? languageEntries(reader.pack) : libraryEntries([reader]);
  const name = language ? appState.catalog!.languages[reader.pack]!.name : reader.shortName;
  const contents = language ? languageHash(reader.pack) : `#/${encodeURIComponent(readerId)}`;
  host.commit(`${renderTopbar({
    crumbs: [...libraryCrumbs(), { label: name, href: contents }, { label: view }],
    ...(language ? { lang: reader.pack } : { readerId, hideReaderNav: true }),
  })}
    <main class="folio">
      <div class="folio-head"><h1>${esc(view)} · ${esc(name)}</h1></div>
      <p>${esc(view)} works on the texts on this device. Download a collection to begin.</p>
      <div class="needs-download">
        ${entries.length > 1 ? `<a class="rule-btn" href="${contents}">Choose an author or collection</a>` : ""}
        <button class="${entries.length > 1 ? "text-action" : "rule-btn"}" type="button" id="needs-dl">Download ${entries.length > 1 ? `all (${entries.length})` : esc(entries[0]!.title)} · ${formatBytes(batchBytes(entries))}</button>
        ${dlSlot("__partial__")}
      </div>
    </main>`);
  document.title = `${view} · ${name}`;
  appState.paletteContext = { readerId };
  wireDownload(host.root, host.root.querySelector<HTMLButtonElement>("#needs-dl")!, entries, targetHash);
  return wireTopbar({ readerId });
}

/** Reader or collection contents, before and after individual collections are installed. */
export async function renderReaderContents(
  host: ViewHost,
  readerId: string,
  collectionId?: string,
  order?: string | null,
  about = false,
): Promise<() => void> {
  const { root } = host;
  const packId = packIdForReader(readerId);
  const catalogReader = findCatalogReader(readerId);
  const installed = isReaderInstalled(readerId);
  const home: ReaderHomeData | null = installed ? await db.call("getReaderHome", { readerId, packId }) : null;
  if (!home && !catalogReader) {
    host.commit(`${renderTopbar({ crumbs: [...libraryCrumbs(), { label: readerId }] })}
      <main class="folio">
        <div class="folio-head"><h1>Text unavailable</h1></div>
        <p class="muted">“${esc(readerId)}” is not installed locally and could not be found in the catalogue.</p>
        <p><a href="#/">Return to catalogue</a></p>
      </main>`);
    return wireTopbar({});
  }

  const hasVocabProgress = Boolean(home && home.vocab.known + home.vocab.learning > 0);
  const [pack, coverage, inventory] = await Promise.all([
    loadLanguagePack(packId || home?.langCode || ""),
    home && hasVocabProgress ? db.call("getWorkCoverage", { readerId, includePassages: false }) : Promise.resolve([]),
    home ? db.call("getGrammarInventory", { readerId }) : Promise.resolve(undefined),
  ]);
  const covBySlug = new Map(coverage.map((c) => [c.workSlug, c]));
  const homeWorkBySlug = new Map((home?.works ?? []).map((w) => [w.slug, w]));
  const siteColById = new Map((home?.site.collections ?? []).map((c) => [c.id, c]));

  const readerName = home?.site.name ?? catalogReader!.name;
  const readerShortName = home?.site.shortName ?? catalogReader!.shortName;
  const readerLangName = home?.langName ?? catalogReader!.language;
  const readerEyebrow = home?.site.eyebrow ?? catalogReader!.eyebrow;
  const readerLede = home?.site.lede ?? "";
  const readerCredits = home?.site.credits ?? "";
  const readerCountNote = home?.site.countNote ?? "";
  const inlineLangAttr = (text: string, includeDir = false) => {
    const lang = scriptLangForText(text, pack.code);
    if (!lang) return "";
    return ` lang="${esc(lang)}"${includeDir && isRtlLang(lang) ? ' dir="auto"' : ""}`;
  };

  interface DisplayWork {
    slug: string;
    abbr: string;
    title: string;
    english: string;
    levels: readonly { name: string; list?: boolean; opening?: boolean }[];
    group?: string;
    rowCount?: number;
    hasWordHelp?: boolean;
    progress: ReaderHomeData["works"][number]["progress"];
  }
  interface DisplayCollection {
    id: string;
    title: string;
    intro?: string;
    subtitle?: string;
    group?: string;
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
        subtitle: siteCol?.subtitle ?? col.subtitle,
        group: col.group ?? siteCol?.group,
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
            group: w.group ?? hw?.meta.group,
            rowCount: hw?.rowCount,
            hasWordHelp: hw?.hasWordHelp,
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
        subtitle: col.subtitle,
        group: col.group,
        installed: true,
        works: (home?.works ?? [])
          .filter((w) => w.meta.collection === col.id)
          .map((w) => ({
            slug: w.slug,
            abbr: w.meta.abbr,
            title: w.meta.title,
            english: w.meta.english,
            levels: w.meta.levels,
            group: w.meta.group,
            rowCount: w.rowCount,
            hasWordHelp: w.hasWordHelp,
            progress: w.progress,
          })),
      }))
      .filter((g) => g.works.length > 0);
  }

  const isSplit = Boolean(catalogReader?.collections?.length);
  // A collection's page shows that collection; a reader in many opens on an index of them instead of all their works.
  const page = collectionId ? sections.find((s) => s.id === collectionId) : undefined;
  const isIndex = !page && hasCollectionPages(catalogReader);
  const pageSlugs = page ? new Set(page.works.map((w) => w.slug)) : undefined;
  const onPage = (slug: string) => !pageSlugs || pageSlugs.has(slug);
  const indexGroups = byIndexHeading(sections);
  const installedSections = sections.filter((s) => s.installed);
  const recentWorks = (home?.works ?? [])
    .filter((w) => w.progress && onPage(w.slug))
    .sort((a, b) => b.progress!.updatedAt - a.progress!.updatedAt)
    .slice(0, 3);

  // Begin past front matter: at the first work with words to click.
  let firstInstalledWork: DisplayWork | undefined;
  if (!isIndex && !recentWorks.length) {
    for (const sec of installedSections) {
      if (page && page !== sec) continue;
      const annotated = sec.works.find((w) => w.hasWordHelp);
      if (annotated) {
        firstInstalledWork = annotated;
        break;
      }
      firstInstalledWork ??= sec.works[0];
    }
  }
  const readingItems = recentWorks.length
    ? recentWorks.map((w) => ({
      title: compactWorkTitle(w.meta.title, w.meta.english),
      href: workHash(readerId, w.slug, w.progress!.lastCite),
      right: `${resumeLabel(w.progress!, { slug: w.slug, abbr: w.meta.abbr, levels: w.meta.levels })} →`,
    }))
    : (firstInstalledWork
      ? [{
        title: compactWorkTitle(firstInstalledWork.title, firstInstalledWork.english),
        href: workHash(readerId, firstInstalledWork.slug),
        right: "Start →",
      }]
      : []);
  const readingBlockHtml = readingItems.length
    ? `<section class="lib-aside-block">
        <h2 class="lib-kicker">${recentWorks.length ? "Continue reading" : "Begin reading"}</h2>
        <ul class="ribbon-list">
          ${readingItems.map((it) => `<li><a class="ribbon-link" href="${it.href}">
            <bdi class="ribbon-title"${inlineLangAttr(it.title)}>${esc(it.title)}</bdi>
            <span class="ribbon-cite">${esc(it.right)}</span>
          </a></li>`).join("")}
        </ul>
      </section>`
    : "";

  const bookmarks = (home?.bookmarks ?? []).filter((b) => onPage(b.workSlug));
  const bookmarksAsideHtml = bookmarks.length
    ? `<section class="lib-aside-block">
        <h2 class="lib-kicker">Bookmarks</h2>
        <ul class="ribbon-list">
          ${bookmarks.slice(0, 8).map((b) => {
            const w = homeWorkBySlug.get(b.workSlug);
            const title = w ? compactWorkTitle(w.meta.title, w.meta.english) : b.workSlug;
            return `<li><a class="ribbon-link" href="${workHash(readerId, b.workSlug, b.cite)}">
              <bdi class="ribbon-title"${inlineLangAttr(title)}>${esc(title)}</bdi>
              <span class="ribbon-cite">${esc(w ? formatCite({ slug: w.slug, abbr: w.meta.abbr, levels: w.meta.levels }, b.cite) : b.cite)} →</span>
            </a></li>`;
          }).join("")}
        </ul>
      </section>`
    : "";

  const remainingAllBytes = catalogReader && isSplit && !page
    ? batchBytes(libraryEntries([catalogReader]).filter((e) => !e.installed)) : 0;
  const readerUpdate = catalogReader && installed ? readerUpdateBytes(catalogReader) : 0;
  const bulkActionsHtml = isSplit && !page && (remainingAllBytes > 0 || readerUpdate > 0)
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

  const renderWorks = (sec: DisplayCollection, works: readonly DisplayWork[], grouped: boolean) => {
    // A numbered series can share a heading. Never abbreviate unrelated works or descriptive titles.
    const series = grouped && works.length > 1 ? seriesFor(readerId, works[0]!.slug) : undefined;
    const labels = series && works.every((w) => seriesFor(readerId, w.slug)?.title === series.title)
      ? seriesTitles(works.map((w) => w.title)) : undefined;
    const compact = labels?.every((t, i) => t.length <= 8 && t !== works[i]!.title) ? labels : undefined;
    const rows = works.map((w, i) => {
      const cov = covBySlug.get(w.slug);
      const metaBits: string[] = [];
      if (w.progress && w.progress.furthestOrd > 0) metaBits.push(`at ${w.progress.lastCite}`);
      if (hasVocabProgress && cov && cov.totalTokens > 0) metaBits.push(`${Math.round(cov.tokenCoverage * 100)}% known`);
      const readable = hasVocabProgress && cov && cov.totalTokens > 0 && cov.tokenCoverage >= READABLE_NOW_COVERAGE
        ? `<span class="toc-readable" title="You know ${Math.round(READABLE_NOW_COVERAGE * 100)}% of its running words or more">readable now</span>`
        : "";
      if (!compact && !metaBits.length && w.rowCount) metaBits.push(`${w.rowCount} passages`);
      const href = workHash(readerId, w.slug, w.progress?.lastCite);
      const subtitle = w.english && w.english !== w.title ? w.english : "";
      const rowCls = `toc-row${compact ? " is-compact" : ""}`;
      const colAttr = !sec.installed && sec.catalogCol ? ` data-col-open="${esc(sec.id)}"` : "";
      const shownTitle = compact?.[i] ?? w.title;
      const titleLang = scriptLangForText(shownTitle, pack.code);
      const titleLangAttr = titleLang ? ` lang="${esc(titleLang)}" dir="auto"` : "";
      const titleHtml = `<span class="toc-title"${titleLangAttr} title="${esc(w.title)}">${esc(shownTitle)}</span>`;
      const metaHtml = metaBits.length ? `<span class="toc-meta">${esc(metaBits.join(" · "))}</span>` : "";
      const enHtml = subtitle ? `<span class="toc-en"${inlineLangAttr(subtitle, true)} title="${esc(subtitle)}">${esc(subtitle)}</span>` : "";
      return compact
        ? `<li><a class="${rowCls}" href="${href}"${colAttr}>${titleHtml}${enHtml}${readable}${metaHtml}</a></li>`
        : `<li><a class="${rowCls}" href="${href}"${colAttr}>
          <span class="toc-row-top">${titleHtml}${readable}${metaHtml}</span>
          ${enHtml}
        </a></li>`;
    }).join("");
    return `<ul class="toc-list${works.length > 4 ? " toc-grid" : ""}">${rows}</ul>`;
  };
  const wide = !matchMedia("(max-width: 900px)").matches;

  const multiCol = !page && sections.length > 1;
  const isManuscriptReader = hasManuscript(readerId, page?.id);
  const contents = readerContents(readerId);
  const pageContents = page && collectionContents(readerId, page.id);
  const exclusiveGroups = Boolean(pageContents?.exclusiveGroups);
  // Books by the titles' prefix, including unnumbered parts such as the Vorwort.
  const booksByWorks = contents?.bookTitles
    ? new Map(sections.map(({ works }) => [works, Map.groupBy(works, (w) => bookTitle(w.title))]))
    : undefined;
  /** A count of works in the unit the collection's edition names them by (a page's own, else the reader's). */
  const countLabel = (works: DisplayWork[], collectionId = page?.id, scopeWorks?: readonly DisplayWork[]) => {
    const books = booksByWorks?.get(works);
    if (books) {
      for (const parts of books.values()) {
        if (parts.length === 1) return `${books.size} work${books.size === 1 ? "" : "s"}`;
      }
      return `${works.length} parts`;
    }
    const titles = new Set<string>();
    const divisions = new Set<string>();
    let unit = manuscriptUnitLabel(readerId, collectionId);
    let partUnit = "";
    let parts = 0;
    let preliminary = "";
    for (const w of works) {
      const series = seriesFor(readerId, w.slug);
      if (!series && unit === "work") {
        const front = frontMatter.exec(w.slug)?.[1];
        if (front) {
          preliminary += `${front[0]!.toUpperCase()}${front.slice(1)} + `;
          continue;
        }
      }
      titles.add(series?.title ?? w.slug);
      if (series) {
        parts++;
        divisions.add(series.part);
        partUnit = series.unit;
      }
    }
    // A single-entry subgroup from a multi-entry volume (e.g. Michelet "Table des matières") is 1 entry, not 1 volume.
    let partialDivision = false;
    if (scopeWorks && titles.size === 1 && divisions.size === 1 && parts > 0) {
      const [onlyTitle] = titles;
      const [onlyDiv] = divisions;
      let inScope = 0;
      for (const w of scopeWorks) {
        const s = seriesFor(readerId, w.slug);
        if (s && s.title === onlyTitle && s.part === onlyDiv && ++inScope > parts) {
          partialDivision = true;
          break;
        }
      }
    }
    let n = unit === "work" ? titles.size : works.length;
    if (!n || (titles.size === 1 && (divisions.size < parts || partialDivision))) {
      // A preface on its own, or separate entries from the same volume.
      n = works.length;
      unit = "entry";
    } else if (titles.size === 1 && parts) {
      n = parts;
      unit = partUnit;
    }
    const prefix = !scopeWorks && titles.size === 1 && parts ? preliminary : "";
    return `${prefix}${n.toLocaleString("en")} ${unit === "entry" && n > 1 ? "entries" : unit + (n === 1 ? "" : "s")}`;
  };
  // With only a handful of collections, also show the openings of their constituent works.
  const shortIndex = isIndex && sections.length <= 4;
  const groupOpening = (sec: DisplayCollection, title: string, works: DisplayWork[]) =>
    `<li><a href="${workHash(readerId, works[0]!.slug)}"><span>${esc(title)}</span>
      <small>${works.length > 1 ? countLabel(works, sec.id, sec.works) : ""} →</small></a></li>`;

  // Each volume's books, by the index headings that name one: the heading's first capture is the volume.
  const volumeOpenings = (sec: DisplayCollection, bookHeading: RegExp) => {
    const volumes = new Map<string, DisplayWork[]>();
    for (const [heading, works] of byIndexHeading(sec.works)) {
      const volume = bookHeading.exec(heading)?.[1];
      if (volume === undefined) continue;
      const books = volumes.get(volume);
      if (books) books.push(works[0]!);
      else volumes.set(volume, [works[0]!]);
    }
    return `<table class="index-volumes">
      <thead><tr><th scope="col">Volume</th><th scope="col">Book</th></tr></thead>
      <tbody>${Array.from(volumes, ([title, books]) => `<tr>
        <th scope="row" lang="${esc(pack.code)}">${esc(title)}</th>
        <td>${books.map((w, i) =>
          `<a href="${workHash(readerId, w.slug)}" aria-label="${esc(title)}, Book ${i + 1}">${i + 1}</a>`).join("")}</td>
      </tr>`).join("")}</tbody>
    </table>`;
  };

  const openings = (sec: DisplayCollection) => {
    const books = booksByWorks?.get(sec.works);
    if (books) {
      return `<ul class="index-openings">${Array.from(books, ([title, parts]) => {
        const first = parts[0]!;
        const link = `<a href="${workHash(readerId, first.slug)}">${indexBook(pack.code, title, bookTitle(first.english))}<small>→</small></a>`;
        if (parts.length === 1) return `<li>${link}</li>`;
        return `<li><details class="index-parts">
          <summary>${link}<small>${parts.length} parts</small></summary>
          <ul>${parts.map((part) => `<li><a href="${workHash(readerId, part.slug)}">
            ${esc(part.title.slice(title.length + 3))}<small>→</small></a></li>`).join("")}</ul>
        </details></li>`;
      }).join("")}</ul>`;
    }
    const grouped = byIndexHeading(sec.works);
    const entries: [string, DisplayWork[]][] = grouped.length > 1 ? grouped
      : sec.works.map((w) => [compactWorkTitle(w.title, w.english), [w]]);
    return `<ul class="index-openings">${entries.map(([title, works]) => groupOpening(sec, title, works)).join("")}</ul>`;
  };

  const indexAuthors = isIndex && catalogReader ? authorsFor(catalogReader) : [];
  const scholars = isIndex && Boolean(contents?.scholarIndex);
  // A reader split one collection per author gets a phone strip of surnames that reaches every author's block.
  const authorJumps = new Map<string, string>();
  // Work-level bylines (a preface's editor) carry a slug; only the collection's own author names it.
  for (const a of indexAuthors) if (a.collection && !a.slug) authorJumps.set(a.collection, a.sort ?? a.name);
  const jumpByAuthor = sections.length > 1 && sections.every((s) => authorJumps.has(s.id))
    && new Set(authorJumps.values()).size === authorJumps.size;
  const collectionEntry = (sec: DisplayCollection): string => {
    const update = sec.installed && collectionUpdateBytes(catalogReader!, sec.catalogCol!);
    const state = update ? "Update available" : sec.works.some((w) => w.progress) ? "Reading"
      : sec.installed ? savedLabel() : "";
    const label = collectionLabel(readerName, sec.title);
    const firstOpen = () => `${formatBytes(downloadBytes(catalogReader!, sec.catalogCol!))} on first open`;
    let summary = sec.subtitle;
    if (scholars) {
      const first = sec.works[0]!;
      const dated = summary?.startsWith(`${label} (`);
      const dates = dated ? summary!.slice(label.length + 2, -1) : indexAuthors.find((a) => a.collection === sec.id)?.dates;
      const [title, english] = dated ? [bookTitle(first.title), bookTitle(first.english)] : summary!.split(" · ");
      const book = indexBook(pack.code, title!, english);
      const opens = collectionContents(readerId, sec.id)?.divisions;
      const divisions = opens?.kind === "volumes" ? volumeOpenings(sec, opens.heading)
        : opens ? `<ul class="index-openings">${byIndexHeading(sec.works)
          .filter(([heading]) => opens.heading.test(heading))
          .map(([heading, works]) => groupOpening(sec, heading, works)).join("")}</ul>` : "";
      return `<li id="idx-${esc(sec.id)}"><a class="directory-link" href="${collectionHash(readerId, sec.id)}">
        <span class="index-collection-title">${esc(label)}</span><small>${esc(dates ?? "")}</small>
        <span class="index-sub">${countLabel(sec.works, sec.id)} · ${esc(state || firstOpen())}</span>
      </a>${divisions ? book + divisions
        : `<div class="index-openings"><a href="${workHash(readerId, first.slug)}">${book}<small>→</small></a></div>`}</li>`;
    }
    if (shortIndex) {
      // A separate introduction belongs in the count even when the status occupies the right column.
      summary = !state ? firstOpen() : frontMatter.test(sec.works[0]!.slug) ? countLabel(sec.works, sec.id) : "";
    } else if (label === sec.title) {
      summary = collectionSummary(readerId, sec);
    }
    return `<li id="idx-${esc(sec.id)}"><a class="directory-link" href="${collectionHash(readerId, sec.id)}">
      <span class="index-collection-title">${esc(label)}</span><small>${esc(state || countLabel(sec.works, sec.id))}</small>
      ${summary ? `<bdi class="index-sub"${inlineLangAttr(summary)}>${esc(summary)}</bdi>` : ""}
    </a>${shortIndex ? openings(sec) : ""}</li>`;
  };

  const downloads = `<details class="index-downloads"><summary>Downloads</summary><div>
    ${bulkActionsHtml}
    <button class="text-action" type="button" id="toc-storage">Manage downloads</button>
  </div></details>`;

  const renderIndex = () => {
    const { groups, tabs } = orderedIndex(sections, indexGroups, order, (s) => periodFor(readerId, s.id),
      (key) => `#/${encodeURIComponent(readerId)}${key ? `?order=${key}` : ""}`);
    return `<div class="directory-heading">
        ${tabs}
        ${downloads}
      </div>
      ${jumpByAuthor ? `<nav class="index-jumps" aria-label="Authors">${groups.flatMap(([, cols]) => cols).map((sec) =>
        `<button type="button" data-index-jump="idx-${esc(sec.id)}">${esc(authorJumps.get(sec.id)!)}</button>`).join("")}</nav>` : ""}
      <div class="${scholars ? "directory-columns scholar-index" : shortIndex ? "short-index" : "directory-columns"}">${groups.map(([heading, cols]) =>
        `<section class="index-group${heading ? " grouped" : ""}">
          ${heading ? `<h2>${esc(heading)}</h2>` : ""}
          <ul>${cols.map(collectionEntry).join("")}</ul>
        </section>`).join("")}</div>`;
  };

  const jumps: string[] = [];
  let introsHtml = "";
  let pageControls = "";
  const jump = (id: string, title: string, count: string, nested: boolean) =>
    `<li${nested ? ' class="nested"' : ""}><button type="button" class="toc-nav-btn" data-jump="${esc(id)}">
      <span>${esc(title)}</span>${count ? `<small>${esc(count)}</small>` : ""}
    </button></li>`;
  const contentsMainHtml = isIndex ? "" : (page ? [page] : sections).map((sec) => {
    const sectionAttr = manuscriptSectionAttr(readerId, sec.id);
    const workCountLabel = countLabel(sec.works, sec.id);
    let colControlsHtml = `<span class="ui-text muted">${workCountLabel}</span>`;
    if (isSplit && sec.catalogCol && catalogReader) {
      const colUpdate = sec.installed ? collectionUpdateBytes(catalogReader, sec.catalogCol) : 0;
      const parts: string[] = [];
      if (sec.installed) {
        if (colUpdate > 0) {
          parts.push(`<button class="text-action" type="button" data-col-install="${esc(sec.id)}">Update · ${formatBytes(colUpdate)}</button>`);
        } else {
          parts.push(`<span class="ui-text cat-state">${savedLabel()}</span>`);
        }
        parts.push(`<button class="text-action muted-action" type="button" data-col-remove="${esc(sec.id)}">Remove</button>`);
      } else {
        parts.push(`<button class="text-action" type="button" data-col-install="${esc(sec.id)}">Download · ${formatBytes(downloadBytes(catalogReader, sec.catalogCol))}</button>`);
      }
      if (page) {
        const counts = [workCountLabel];
        const partUnit = exclusiveGroups ? seriesFor(readerId, sec.works[0]!.slug)?.unit : undefined;
        if (partUnit) counts.push(`${sec.works.length} ${partUnit}s`);
        if (sec.installed && !colUpdate) {
          // Show the full transfer here, not the size on disk or the cost of an additional collection.
          const language = appState.catalog?.languages[catalogReader.pack];
          const total = sec.catalogCol.zstBytes + (language?.zstBytes ?? 0);
          counts.push(`<span title="Full download including the shared language pack">${formatBytes(total)}</span>`);
        }
        counts.push(sec.catalogCol.lemmas ? `${sec.catalogCol.lemmas.toLocaleString("en")} lemmas` : "no indexed lemmas");
        pageControls = `<div class="toc-page-facts">
          <span>${counts.join(" · ")}</span>
          <span class="toc-col-actions">${parts.join(" · ")}</span>
        </div>${dlSlot(sec.id)}`;
      } else {
        colControlsHtml = `<span class="toc-col-actions">${colControlsHtml} · ${parts.join(" · ")}</span>`;
      }
    }
    // Headings within a collection: the edition's own, with their notes, else the groups its works name.
    const editionGroups = (isManuscriptReader ? manuscriptGroupsForCollection(readerId, sec.id) : undefined)
      ?.map((spec) => ({ id: spec.id, title: spec.title, spec, works: sec.works.filter((w) => spec.match(w.slug)) }))
      .filter((g) => g.works.length > 0);
    let groups: { id: string; title: string; spec?: ContentsGroupSpec; works: DisplayWork[] }[] = [];
    if (editionGroups && editionGroups.length > 1) {
      groups = editionGroups;
    } else if (sec.works.every((w) => w.group)) {
      const byGroup = Map.groupBy(sec.works, (w) => w.group!);
      if (byGroup.size > 1) groups = [...byGroup].map(([title, works], i) => ({ id: `g${i + 1}`, title, works }));
    }
    if (multiCol) jumps.push(jump(`toc-col-${sec.id}`, sec.title, workCountLabel, false));
    const collectionHead = isManuscriptReader && !groups.some((g) => g.spec) ? renderCollectionHead(readerId, sec.id, sec.intro) : "";
    if (!collectionHead && sec.intro) {
      if (multiCol) introsHtml += `<h3 class="lib-kicker">${esc(sec.title)}</h3>`;
      introsHtml += `<p>${sec.intro}</p>`;
    }
    const activeGroup = exclusiveGroups && recentWorks.length
      && groups.find((g) => g.works.some((w) => w.slug === recentWorks[0]!.slug));
    const opens = pageContents?.divisions;
    const firstBook = opens?.kind === "books" ? groups.find((g) => opens.heading.test(g.title)) : undefined;
    const bodyHtml = groups.length
      ? groups.map(({ id, title, spec, works }, i) => {
        const gAttr = spec?.section ? manuscriptSectionAttr(readerId, sec.id, spec.section) : "";
        const gCount = countLabel(works, sec.id, sec.works);
        const gHead = spec?.head
          ? renderHeadNote(readerId, sec.id, spec.head, spec.section ?? sec.id, undefined, true)
          : "";
        const groupId = `toc-grp-${sec.id}-${id}`;
        jumps.push(jump(groupId, title, multiCol ? "" : gCount, multiCol));
        const open = exclusiveGroups ? (activeGroup ? activeGroup.id === id : i === 0)
          : wide || i === 0 || id === firstBook?.id || works.some((w) => w.progress);
        return `<details class="toc-group" id="${esc(groupId)}"${gAttr}${exclusiveGroups ? ` name="toc-${esc(sec.id)}"` : ""}${open ? " open" : ""}>
          <summary class="toc-group-head">
            <h3>${esc(title)}</h3>
            <span class="ui-text muted">${gCount}</span>
          </summary>
          ${gHead}
          ${renderWorks(sec, works, true)}
        </details>`;
      }).join("")
      : renderWorks(sec, sec.works, false);
    return `<section class="toc-section" id="toc-col-${esc(sec.id)}"${sectionAttr}>
      ${page ? "" : `<header class="lib-main-head${multiCol ? " toc-col-head" : ""}">
        <h2>${esc(multiCol ? sec.title : "Contents")}</h2>
        ${colControlsHtml}
      </header>`}
      ${isSplit && !page ? dlSlot(sec.id) : ""}
      ${collectionHead}
      ${bodyHtml}
    </section>`;
  }).join("");

  const edition = introsHtml || readerLede || readerCountNote || readerCredits
    ? `<details class="index-edition"${about ? " open" : ""}><summary>Edition note</summary>
      ${introsHtml}
      ${!page && readerLede ? `<p>${escInlineHtml(readerLede)}</p>` : ""}
      ${readerCountNote ? `<p>${readerCountNote}</p>` : ""}
      ${page ? `<a href="#/${encodeURIComponent(readerId)}?about=1">Reader sources and counting →</a>`
        : readerCredits ? `<p>${readerCredits}</p>` : ""}
    </details>`
    : "";
  // The same neighbors as on the language page, even across physical text databases.
  const siblingGroups = page ? languageGroups(languageEntries(packId)) : [];
  const localSections = page ? new Map(sections.map((s) => [s.id, s])) : undefined;
  const sibling = ({ reader, collection, title, href, installed }: LibraryEntry) => {
    const local = reader.id === readerId && collection ? localSections?.get(collection.id) : undefined;
    const status = installed ? savedLabel() : local ? countLabel(local.works, local.id)
      : formatBytes(downloadBytes(reader, collection));
    return `<li><a class="toc-nav-btn" href="${href}"${local === page ? ' aria-current="page"' : ""}>
      <span>${esc(collectionLabel(reader.name, title))}</span><small>${esc(status)}</small>
    </a></li>`;
  };
  const siblings = siblingGroups.length ? `<details class="toc-siblings"${wide && !jumps.length ? " open" : ""}>
    <summary>Collections</summary>
    ${siblingGroups.map(([heading, cols]) => `${heading ? `<h3 class="lib-kicker">${esc(heading)}</h3>` : ""}
      <ul class="toc-nav">${cols.map(sibling).join("")}</ul>`).join("")}
  </details>` : "";
  const navigation = !isIndex && (jumps.length || siblings || edition) ? `<nav class="contents-nav" aria-label="Contents navigation">
    ${jumps.length ? `<details${wide ? " open" : ""}><summary>On this page<span class="toc-current"></span></summary><ul class="toc-nav">${jumps.join("")}</ul></details>` : ""}
    ${edition}
    ${siblings}
  </nav>` : "";

  const lemmaCount = catalogReader?.lemmas ?? home?.vocab.totalLemmas;
  const facts = [
    !page && readerLangName !== readerName ? readerLangName : "",
    isSplit && !page ? `${sections.length} collections` : "",
    isSplit && !page && installedSections.length ? `${installedSections.length} ${savedLabel().toLowerCase()}` : "",
    !page && lemmaCount ? `${lemmaCount.toLocaleString("en")} lemmas` : "",
    !page && hasVocabProgress && home ? `${home.vocab.known.toLocaleString("en")} known` : "",
  ].filter(Boolean);
  const subtitle = page ? page.subtitle : readerEyebrow && readerEyebrow.length <= 100 ? readerEyebrow : "";

  const hasForms = readerHasForms(pack, inventory);
  const showReference = home && (!page || page.installed);
  host.commit(`${renderTopbar({
    crumbs: [...languageCrumbs(packId, readerLangName), { label: page?.title ?? (readerShortName === readerLangName ? "Contents" : readerShortName) }],
    readerId,
    collectionId: page?.id,
    hideReaderNav: !showReference,
    hasForms,
    pack,
  })}
  <main class="library-home ${isIndex ? "reader-index" : "reader-contents"}">
    <header class="index-title">
      <div>
        <h1>${esc(page?.title ?? readerName)}</h1>
        ${subtitle ? `<div class="index-sub"${inlineLangAttr(subtitle, true)}>${esc(subtitle)}</div>` : ""}
        ${facts.length ? `<p>${esc(facts.join(" · "))}</p>` : ""}
      </div>
      ${firstWordHtml(readerId, page?.id ?? sections[0]?.id)}
      ${pageControls}
    </header>
    ${readingBlockHtml || bookmarksAsideHtml ? `<div class="index-recent">${readingBlockHtml}${bookmarksAsideHtml}</div>` : ""}
    ${pageContents?.notice ? `<p class="toc-draft">${esc(pageContents.notice)}</p>` : ""}
    ${isIndex ? renderIndex() : `<div class="contents-layout">
      ${navigation}
      <div class="contents-main">
        ${multiCol ? `<div class="contents-tools"><h2>Contents</h2>${downloads}</div>` : ""}
        ${contentsMainHtml}
      </div>
    </div>`}
    ${isIndex ? edition : ""}
    ${showReference ? `<nav class="edition-matter" aria-label="Back matter">${editionMatterHtml(readerId, undefined, hasForms, page?.id)}</nav>` : ""}
  </main>`);

  const unwireShortIndex = shortIndex ? wireShortIndex(root) : null;
  root.querySelectorAll<HTMLButtonElement>("[data-index-jump]").forEach((btn) => btn.addEventListener("click", () => {
    const entry = document.getElementById(btn.dataset.indexJump!)!;
    entry.scrollIntoView({ block: "start" });
    entry.querySelector<HTMLElement>(".directory-link")!.focus({ preventScroll: true });
  }));
  document.getElementById("toc-storage")?.addEventListener("click", () => openStorageModal());

  document.title = page ? `${page.title} · ${readerShortName}` : `${readerName} · Glossa`;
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

  const jumpBtns = [...root.querySelectorAll<HTMLButtonElement>("[data-jump]")];
  let unwireToc: (() => void) | undefined;
  if (jumpBtns.length) {
    const current = root.querySelector<HTMLElement>(".toc-current")!;
    const phone = matchMedia("(max-width: 900px)");
    let active: HTMLButtonElement | undefined;
    let jumped = false;
    const setActive = (btn: HTMLButtonElement) => {
      if (active === btn) return;
      active?.removeAttribute("aria-current");
      btn.setAttribute("aria-current", "page");
      current.textContent = ` · ${btn.querySelector("span")!.textContent.split(" · ", 1)[0]}`;
      active = btn;
    };
    const syncTocActive = (byHand: boolean) => {
      // On phones the closed summary is above the target. Keep the selection when the reader returns to it.
      if (byHand && !phone.matches) jumped = false;
      if (jumped) return;
      const atBottom = window.scrollY > 0 && Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight;
      if (atBottom || window.scrollY > 8) {
        // At the bottom a short final section can never reach the usual activation line.
        const line = atBottom ? window.innerHeight : (document.querySelector(".topbar")?.getBoundingClientRect().bottom ?? 0) + 48;
        for (let i = jumpBtns.length - 1; i >= 0; i--) {
          const btn = jumpBtns[i]!;
          const target = document.getElementById(btn.dataset.jump!)!;
          if (target.getBoundingClientRect().top < line) return setActive(btn);
        }
      }
      setActive(jumpBtns[0]!);
    };
    // Exclusive groups have one current heading, even when the folded sibling is in view.
    const scroll = exclusiveGroups ? undefined : wireReadingScroll(syncTocActive);
    unwireToc = scroll?.dispose;
    if (scroll) syncTocActive(false);
    jumpBtns.forEach((btn) => {
      const target = document.getElementById(btn.dataset.jump!)!;
      if (exclusiveGroups) {
        const syncOpen = () => {
          if (target.hasAttribute("open")) setActive(btn);
        };
        syncOpen();
        target.addEventListener("toggle", syncOpen);
      }
      btn.addEventListener("click", () => {
        scroll?.reset();
        jumped = true;
        setActive(btn);
        if (target instanceof HTMLDetailsElement) target.open = true;
        if (phone.matches) btn.closest("details")!.open = false;
        target.querySelector<HTMLElement>("summary, a, button")?.focus({ preventScroll: true });
        target.scrollIntoView({ block: "start" });
      });
    });
  }

  let active = true;
  const isActive = () => active;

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
      const ok = await installCollectionPack(catalogReader, col, cardProgress(slot, isActive));
      if (!active) return;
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
        if (active) btn.disabled = false;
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
        if (!active) return;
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
      const ok = await installReaderPack(catalogReader, cardProgress(slot, isActive));
      if (!active) return;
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
      const ok = await installReaderPack(catalogReader, cardProgress(slot, isActive), { onlyInstalled: true });
      if (!active) return;
      if (ok) {
        toast(`Updated installed collections`);
        void appState.renderRoute();
      } else {
        updateInstBtn.disabled = false;
        if (slot) slot.hidden = true;
      }
    });
  }

  applyDisplayScript(root, readerId, pack);
  const unwireManuscript = isManuscriptReader ? wireManuscriptInteractions(root) : null;
  const unwireTopbar = wireTopbar({
    readerId,
    pack,
    onScriptChange: () => applyDisplayScript(root, readerId, pack),
  });
  if (about) root.querySelector(".index-edition")?.scrollIntoView({ block: "start" });
  return () => {
    active = false;
    unwireToc?.();
    unwireShortIndex?.();
    unwireTopbar();
    unwireManuscript?.();
  };
}
