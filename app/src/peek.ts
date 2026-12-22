// The passage a citation names, at the foot of the page over whatever the panel there holds, with a way back to it: the
// original and the English, with a link that opens the place in the reader, or the download that brings the text.

import { formatCite } from "../../src/lib/cite";
import { db } from "./db.client";
import { choiceBytes, installChoice, progressText, type EditionChoice } from "./editions";
import { applyDisplayScript, loadLanguagePack } from "./packs";
import { esc, formatBytes, renderRowHtml } from "./render";
import { findCatalogReader, findCollectionForWork, isWorkInstalled, packIdForReader } from "./state";

export interface PeekTarget {
  readerId: string;
  slug: string;
  cite: string;
}

/** A passage, or a list of passages to choose from. */
export type PeekView = PeekTarget | { title: string; items: readonly (PeekTarget & { label: string })[] };

let panel: HTMLElement | null = null;
let views: PeekView[] = [];
let opener: HTMLElement | null = null;
let seq = 0;

export const peekHref = ({ readerId, slug, cite }: PeekTarget): string =>
  `#/${encodeURIComponent(readerId)}/read/${encodeURIComponent(slug)}?cite=${encodeURIComponent(cite)}`;

/** The place a reader link names, or null for any other link. */
export function peekTarget(href: string): PeekTarget | null {
  const match = /^#\/([^/?]+)\/read\/([^/?]+)\?cite=([^&]+)$/.exec(href);
  if (!match) return null;
  const [, readerId, slug, cite] = match as unknown as [string, string, string, string];
  return { readerId: decodeURIComponent(readerId), slug: decodeURIComponent(slug), cite: decodeURIComponent(cite) };
}

export function closePeek(restoreFocus = false): void {
  if (!panel) return;
  seq++;
  panel.remove();
  panel = null;
  views = [];
  if (restoreFocus && opener?.isConnected) opener.focus({ preventScroll: true });
  opener = null;
}

/** Shows `view` over what the peek already shows, which "Back" returns to. */
export function openPeek(view: PeekView, from: HTMLElement): void {
  if (!panel) {
    opener = from;
    panel = document.createElement("aside");
    panel.className = "scholia peek no-print";
    panel.setAttribute("aria-label", "Cited passage");
    panel.innerHTML = `<div class="scholia-head">
      <button class="scholia-back" type="button" data-peek-back>‹ Back</button>
      <h2></h2>
      <a class="text-action peek-open">Open</a>
      <button class="scholia-close" type="button" data-peek-close aria-label="Close cited passage">×</button>
    </div>
    <div class="scholia-body" tabindex="-1"></div>`;
    document.body.append(panel);
    // A mark low on the page must not end up under the peek it opened.
    const covered = from.getBoundingClientRect().bottom - panel.getBoundingClientRect().top;
    if (covered > 0 && !from.closest(".scholia")) window.scrollBy({ top: covered + 16 });
  }
  views.push(view);
  void show();
}

function back(): void {
  views.pop();
  if (views.length) void show();
  else closePeek(true);
}

async function show(): Promise<void> {
  const run = ++seq;
  const view = views.at(-1)!;
  const title = panel!.querySelector("h2")!;
  const open = panel!.querySelector<HTMLAnchorElement>(".peek-open")!;
  const body = panel!.querySelector<HTMLElement>(".scholia-body")!;
  body.focus({ preventScroll: true });
  if ("items" in view) {
    title.textContent = view.title;
    open.hidden = true;
    body.innerHTML = `<ul class="peek-list">${view.items.map((item, i) =>
      `<li><a class="peek-item" href="${esc(peekHref(item))}" data-item="${i}">${esc(item.label)}</a></li>`).join("")}</ul>`;
    body.scrollTop = 0;
    return;
  }
  const reader = findCatalogReader(view.readerId);
  const work = reader?.works.find((w) => w.slug === view.slug);
  title.textContent = work ? formatCite(work, view.cite) : view.cite;
  open.hidden = false;
  open.href = peekHref(view);
  body.innerHTML = `<p class="wp-empty">Loading…</p>`;
  try {
    if (!isWorkInstalled(view.readerId, view.slug)) {
      if (!reader || !work) body.innerHTML = `<p class="wp-empty">This text is not on this device.</p>`;
      else offerDownload(body, view, { label: "", editions: [{ readerId: view.readerId, slug: view.slug, label: "", work }] });
      open.hidden = true;
      return;
    }
    const packId = packIdForReader(view.readerId);
    const [pack, meta, found] = await Promise.all([
      loadLanguagePack(packId),
      db.call("getWorkMeta", { readerId: view.readerId, packId, slug: view.slug }),
      db.call("findRowOrd", view),
    ]);
    if (run !== seq) return;
    if (!found) {
      body.innerHTML = `<p class="wp-empty">This passage is not in the copy on this device.</p>`;
      return;
    }
    // The row before and after set the cited one in its place, and show where an old edition counts a section apart.
    const startOrd = Math.max(0, found.ord - 1);
    const chunk = await db.call("getWorkRows", { readerId: view.readerId, slug: view.slug, startOrd, limit: found.ord - startOrd + 2 });
    if (run !== seq) return;
    const source = meta.site.sides.find((s) => s.role === "source")!;
    const translations = meta.site.sides.filter((s) => s.role === "translation");
    const english = translations.filter((s) => !s.lang || s.lang === "en");
    const sides = [source.id, ...(english.length ? english : translations.slice(0, 1)).map((s) => s.id)];
    body.innerHTML = `<div class="peek-rows" style="--cols:${sides.length}">${chunk.rows.map((row) =>
      renderRowHtml(row, meta.site, pack, sides, chunk.analyses, {}, false, meta.work)).join("")}</div>`;
    let cited: Element | null = null;
    body.querySelectorAll<HTMLElement>(".row").forEach((row) => {
      const own = Number(row.dataset.ord) === found.ord;
      row.classList.add(own ? "is-focus" : "is-context");
      row.querySelectorAll(".note-btn, .row-actions, .hist-fig-btn").forEach((el) => el.remove());
      const link = row.querySelector("a.cite")!;
      const label = document.createElement("span");
      label.className = link.className;
      label.textContent = link.textContent;
      link.replaceWith(label);
      if (own) {
        cited = (found.line === undefined ? null : row.querySelector(`.l[data-n="${found.line}"]`)) ?? row;
        if (cited !== row) cited.classList.add("is-focus");
      }
    });
    applyDisplayScript(body, view.readerId, pack);
    (cited as Element | null)?.scrollIntoView({ block: cited!.clientHeight > body.clientHeight ? "start" : "center" });
  } catch (err) {
    if (run !== seq) return;
    body.innerHTML = `<p class="wp-empty">Unable to load the passage: ${esc(err instanceof Error ? err.message : String(err))}</p>`;
  }
}

/** The download that brings a cited text, with its size; the passage follows it. */
function offerDownload(body: HTMLElement, view: PeekTarget, choice: EditionChoice): void {
  const reader = findCatalogReader(view.readerId)!;
  const name = findCollectionForWork(reader, view.slug)?.title ?? reader.name;
  body.innerHTML = `<p class="wp-empty">This text is not on this device.</p>
    <p><button type="button" class="text-action peek-download">Download ${esc(name)} · ${formatBytes(choiceBytes(choice))}</button></p>`;
  const button = body.querySelector<HTMLButtonElement>(".peek-download")!;
  button.addEventListener("click", async () => {
    const run = seq;
    button.disabled = true;
    const done = await installChoice(choice, (p) => { button.textContent = progressText(p); }).catch(() => false);
    if (run !== seq) return;
    if (done) void show();
    else {
      button.disabled = false;
      button.textContent = "Download failed. Try again";
    }
  });
}

document.addEventListener("click", (event) => {
  const target = event.target as Element;
  if (target.closest("[data-peek-back]")) return back();
  if (target.closest("[data-peek-close]")) return closePeek(true);
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
  const item = target.closest<HTMLElement>(".peek-item");
  const link = item ?? target.closest<HTMLElement>("a.cite-ref");
  const place = link && peekTarget(link.getAttribute("href")!);
  if (!place) return;
  event.preventDefault();
  openPeek(place, link);
});
// A click elsewhere on the page puts the peek away before it acts there: the panel it would fill lies under the peek.
document.addEventListener("click", (event) => {
  if (panel && !panel.contains(event.target as Node) && !(event.target as Element).closest("a.cite-ref")) closePeek();
}, true);
window.addEventListener("keydown", (event) => {
  if (!panel || event.key !== "Escape") return;
  event.preventDefault();
  event.stopPropagation();
  back();
}, true);
window.addEventListener("hashchange", () => closePeek());
