// Shared helpers for lazy edition CSS, edition initials, closing marks, and historical figures.
import { esc } from "../render";
import type { HistoricalFigureSpec } from "./types";

/** Memoizes a lazy CSS import and clears the cache on rejection so transient offline failures can retry. */
export function memoizeCssLoader(load: () => Promise<unknown>): () => Promise<unknown> {
  let cssPromise: Promise<unknown> | undefined;
  return () => (cssPromise ??= load().catch((err) => {
    cssPromise = undefined;
    throw err;
  }));
}

const RESOLVED_CSS = Promise.resolve();
export const noExtraCss = (): Promise<unknown> => RESOLVED_CSS;
export const noDivider = (): string => "";

export type ExplicitMark = "knot" | "cross" | "diamond" | "key" | "star" | "sun" | "rosette" | "dot";

const EXPLICIT_MARKS: Record<ExplicitMark, string> = {
  knot: '<path fill="none" stroke="currentColor" stroke-width="1.5" d="M6.5 9.5 5 11C0 15 0 1 5 5l6 6C16 15 16 1 11 5L9.5 6.5"/>',
  cross: '<path d="M6 1h4L9 5h2l3-1v4l-3-1H9v5l1 3H6l1-3V7H5L2 8V4l3 1h2Z"/>',
  diamond: '<path fill-rule="evenodd" d="m8 1 6 7-6 7-6-7Zm0 3L5 8l3 4 3-4Z"/>',
  key: '<path fill="none" stroke="currentColor" stroke-width="1.5" d="M0 13h10V6H6v3H2V3h12v10h2"/>',
  star: '<path d="m8 0 1.5 5L14 2l-3 4.5L16 8l-5 1.5 3 4.5-4.5-3L8 16l-1.5-5L2 14l3-4.5L0 8l5-1.5L2 2l4.5 3Z"/>',
  sun: '<circle cx="8" cy="8" r="4"/><path stroke="currentColor" stroke-width="1.5" d="M8 0v2.5M8 16v-2.5M0 8h2.5M16 8h-2.5M2 2l2 2m8 8 2 2M2 14l2-2m8-8 2-2"/>',
  rosette: '<path fill-rule="evenodd" d="M6 3Q8-2 10 3q5-2 3 3 5 2 0 4 2 5-3 3-2 5-4 0-5 2-3-3-5-2 0-4-2-5 3-3Zm0 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0"/>',
  dot: '<circle cx="8" cy="8" r="3"/>',
};

/** Closing block: optional small ink mark above the explicit label. */
export function renderExplicitHtml(labelHtml: string, options?: { mark?: ExplicitMark; attrs?: string }): string {
  const mark = options?.mark;
  const icon = mark
    ? `<span class="ms-mark ms-mark-${mark}"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">${EXPLICIT_MARKS[mark]}</svg></span>`
    : "";
  return `<div class="ms-only ms-tailpiece" aria-hidden="true">${icon}<span class="ms-explicit-label"${options?.attrs ? ` ${options.attrs}` : ""}>${labelHtml}</span></div>`;
}

/** Scope each alternative to the same source row, even when earlier passages are loaded later. */
function openingWord(textEl: HTMLElement, selector: string, cite?: string): HTMLElement | undefined {
  const row = cite === undefined ? '.row[data-ord="0"]' : `.row[data-cite="${CSS.escape(cite)}"]`;
  const scoped = selector.split(",").map((part) => `${row} .col.source ${part.trim()}`).join(", ");
  const target = textEl.querySelector<HTMLElement>(scoped);
  if (!target || target.querySelector(".ms-init, .ms-init-word, :scope > .speaker") || target.matches(".stanza > .speaker ~ .l")) return;
  const firstWord = target.querySelector<HTMLElement>(".w");
  if (!firstWord) return;

  const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
  let leading = "";
  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (firstWord.contains(node)) break;
    leading += node.textContent;
  }
  if (!/\.{2,}|…/.test(leading)) return firstWord;
}

/** Wrap the initial and its combining marks inside the original clickable word. */
export function decorateOpeningInitial(textEl: HTMLElement, options: { selector: string; cite?: string }): void {
  const word = openingWord(textEl, options.selector, options.cite);
  if (!word) return;
  const text = document.createTreeWalker(word, NodeFilter.SHOW_TEXT).nextNode() as Text | null;
  const initial = text?.data.match(/^\p{L}\p{M}*/u)?.[0];
  if (!text || !initial) return;

  const prev = word.previousSibling;
  if (prev instanceof Text && /^\s*[«‹“‘„‚"']+\s*$/.test(prev.data)) {
    const punct = document.createElement("span");
    punct.className = "ms-init-punct";
    prev.replaceWith(punct);
    punct.append(prev);
  }
  const span = document.createElement("span");
  span.className = "ms-init";
  span.textContent = initial;
  text.deleteData(0, initial.length);
  text.before(span);
}

/**
 * Marks the opening word token in row ord=0 as a whole-word initial panel (Tanakh teivat peticha
 * and Gothic incipit). Keeps the word a single clickable `.w` token without splitting combining
 * marks or display-script text nodes, skips lacuna-prefixed openings (e.g. Gothic Matt 5:15 `...ak`),
 * and marks words directly followed by a Hebrew maqaf (`־`) so no gap opens before it.
 */
export function decorateOpeningWord(
  textEl: HTMLElement,
  options: { selector: string },
): void {
  const firstWord = openingWord(textEl, options.selector);
  if (!firstWord) return;

  firstWord.classList.add("ms-init-word");
  const next = firstWord.nextSibling;
  if (next?.nodeType === Node.TEXT_NODE && next.textContent?.startsWith("\u05BE")) {
    firstWord.classList.add("has-maqaf");
  }
}

/**
 * Flags Dante tercet-opening lines whose first letter is uppercase for alternating red/blue
 * rubrication via `::first-letter`, without splitting `.w` text nodes or coloring lowercase starts.
 */
export function decorateTercetInitials(textEl: HTMLElement): void {
  for (const line of textEl.querySelectorAll<HTMLElement>(".row .col.source .stanza .l:first-child")) {
    if (line.classList.contains("ms-tercet-a") || line.classList.contains("ms-tercet-b")) continue;
    const match = (line.textContent ?? "").match(/\p{L}/u);
    if (!match || !/\p{Lu}/u.test(match[0])) continue;
    const ord = Number(line.closest<HTMLElement>(".row")?.dataset.ord ?? 0);
    line.classList.add(ord % 2 === 0 ? "ms-tercet-a" : "ms-tercet-b");
  }
}

/** Renders a compact expandable `<details class="hist-figure">` disclosure for a historical plate or map. */
export function renderHistoricalFigureHtml(fig: HistoricalFigureSpec, inline: boolean): string {
  const monoCls = fig.kind === "monochrome" ? " is-mono" : "";
  const rotateBtn = fig.rotatable
    ? `<button type="button" class="hist-fig-btn hist-fig-rotate" data-fig-rotate="${esc(fig.id)}" data-label-a="${esc(fig.rotatable.initialLabel)}" data-label-b="${esc(fig.rotatable.rotatedLabel)}" aria-pressed="false">${esc(fig.rotatable.initialLabel)}</button>`
    : "";
  return `<details class="hist-figure${inline ? " hist-figure-inline" : ""}" dir="ltr" data-hist-fig="${esc(fig.id)}">
    <summary>
      <span class="hist-fig-caret" aria-hidden="true">▸</span>
      <span class="hist-fig-label"><span class="hist-fig-title">${esc(fig.summary)}</span></span>
    </summary>
    <div class="hist-fig-body">
      <figure class="hist-fig-frame">
        <img class="hist-fig-img${monoCls}" src="${fig.src}" alt="${esc(fig.alt)}" loading="lazy" decoding="async"
          data-zoom-src="${fig.src}" data-zoom-title="${esc(fig.title)}" data-zoom-caption="${esc(fig.caption)}"
          data-zoom-credit="${esc(fig.credit)}" data-zoom-kind="${fig.kind}"${fig.rotatable ? ` data-zoom-rotate-a="${esc(fig.rotatable.initialLabel)}" data-zoom-rotate-b="${esc(fig.rotatable.rotatedLabel)}"` : ""} />
      </figure>
      <div class="hist-fig-meta">
        <div>
          <p class="hist-fig-caption">${esc(fig.caption)}</p>
          <p class="hist-fig-credit">${esc(fig.credit)}</p>
        </div>
        <div class="hist-fig-actions">
          ${rotateBtn}
          <button type="button" class="hist-fig-btn hist-fig-zoom" data-fig-zoom="${esc(fig.id)}">Enlarge</button>
        </div>
      </div>
    </div>
  </details>`;
}
