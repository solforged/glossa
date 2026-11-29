// Dante Manuscript Mode: Pentiment-inspired Trecento/1491 Venetian woodcut & glossa ordinaria presentation.
// Kept self-contained and scoped to Dante so clean critical-edition reading remains one click away.
import infernoWoodcut from "./assets/manuscript/inferno.webp?url";
import paradisoWoodcut from "./assets/manuscript/paradiso.webp?url";
import purgatorioWoodcut from "./assets/manuscript/purgatorio.webp?url";
import { esc } from "./render";
import { getManuscriptEnabled, setManuscriptEnabled } from "./state";

export type DanteCantica = "inferno" | "purgatorio" | "paradiso" | "index";

let activeCantica: DanteCantica = "index";

const WOODCUTS: Readonly<Record<"inferno" | "purgatorio" | "paradiso", { src: string; alt: string; rubric: string }>> = {
  inferno: {
    src: infernoWoodcut,
    alt: "Venetian-style woodcut of Dante at the edge of the dark forest facing the leopard, lion, and she-wolf before the flaming gate",
    rubric: "Cantica Prima · Inferno",
  },
  purgatorio: {
    src: purgatorioWoodcut,
    alt: "Venetian-style woodcut of the seven-terraced mountain of Purgatory rising from the sea beneath four bright stars",
    rubric: "Cantica Seconda · Purgatorio",
  },
  paradiso: {
    src: paradisoWoodcut,
    alt: "Venetian-style woodcut of the concentric celestial spheres encircling the radiant mystic white rose",
    rubric: "Cantica Terza · Paradiso",
  },
};

export function hasManuscript(readerId: string | undefined): boolean {
  return readerId === "dante";
}

export function normalizeCantica(id: string | undefined): DanteCantica {
  if (id === "inferno" || id === "purgatorio" || id === "paradiso") return id;
  return "index";
}

export function applyManuscriptAttrs(readerId: string | undefined, enabled: boolean, cantica?: string): void {
  const html = document.documentElement;
  activeCantica = normalizeCantica(cantica);
  if (hasManuscript(readerId) && enabled) {
    html.dataset.manuscript = "dante";
    html.dataset.cantica = activeCantica;
  } else {
    delete html.dataset.manuscript;
    delete html.dataset.cantica;
  }
}

export function toggleManuscript(readerId: string | undefined): boolean {
  if (!hasManuscript(readerId)) return false;
  const next = !getManuscriptEnabled();
  setManuscriptEnabled(next);
  applyManuscriptAttrs(readerId, next, activeCantica);
  document.getElementById("tb-manuscript")?.setAttribute("aria-pressed", String(next));
  const menuBtn = document.getElementById("tb-menu-manuscript");
  if (menuBtn) {
    menuBtn.setAttribute("aria-pressed", String(next));
    const stateEl = menuBtn.querySelector(".tb-menu-state");
    if (stateEl) stateEl.textContent = next ? "On" : "Off";
  }
  return next;
}

export function clearManuscriptAttrs(): void {
  activeCantica = "index";
  delete document.documentElement.dataset.manuscript;
  delete document.documentElement.dataset.cantica;
}

/** Framed woodcut vignette for a Dante canto colophon (hidden automatically when Manuscript mode is off). */
export function renderCantoWoodcut(cantica: string | undefined): string {
  const key = normalizeCantica(cantica);
  if (key === "index") return "";
  const art = WOODCUTS[key];
  return `<figure class="ms-only ms-woodcut-frame">
    <img class="ms-woodcut" src="${art.src}" alt="${esc(art.alt)}" decoding="async" />
  </figure>`;
}

/** Illuminated cantica plate shown on #/dante above each cantica's canto list. */
export function renderCanticaPlate(canticaId: string, intro: string | undefined): string {
  const key = normalizeCantica(canticaId);
  if (key === "index") return "";
  const art = WOODCUTS[key];
  return `<div class="ms-only ms-cantica-plate" data-cantica="${key}">
    <figure class="ms-woodcut-frame ms-cantica-woodcut">
      <img class="ms-woodcut" src="${art.src}" alt="${esc(art.alt)}" loading="lazy" decoding="async" />
    </figure>
    <div class="ms-cantica-note">
      <p class="ms-cantica-rubric">${esc(art.rubric)}</p>
      ${intro ? `<p class="ms-cantica-intro">${esc(intro)}</p>` : ""}
    </div>
  </div>`;
}

/** Subtle inline SVG folio ornament separating the canto colophon from the opening tercet. */
export function renderManuscriptDivider(cantica: string | undefined): string {
  const key = normalizeCantica(cantica);
  // Three subtle realm motifs in the center of the hairline rule: diamond fleuron, 4-point star, mystic rosette.
  const center = key === "purgatorio"
    ? `<path d="M120 3 L122.4 8.6 L128 11 L122.4 13.4 L120 19 L117.6 13.4 L112 11 L117.6 8.6 Z" fill="currentColor" opacity="0.82"/>
       <circle cx="102" cy="11" r="1.4" fill="currentColor" opacity="0.55"/>
       <circle cx="138" cy="11" r="1.4" fill="currentColor" opacity="0.55"/>`
    : key === "paradiso"
      ? `<circle cx="120" cy="11" r="5.2" fill="none" stroke="currentColor" stroke-width="1.1" opacity="0.82"/>
         <circle cx="120" cy="11" r="1.7" fill="currentColor" opacity="0.85"/>
         <path d="M120 3.2 V5.6 M120 16.4 V18.8 M112.2 11 H114.6 M125.4 11 H127.8" stroke="currentColor" stroke-width="1" opacity="0.72"/>
         <circle cx="103" cy="11" r="1.3" fill="currentColor" opacity="0.55"/>
         <circle cx="137" cy="11" r="1.3" fill="currentColor" opacity="0.55"/>`
      : `<path d="M120 5 L125.5 11 L120 17 L114.5 11 Z" fill="none" stroke="currentColor" stroke-width="1.15" opacity="0.82"/>
         <circle cx="120" cy="11" r="1.7" fill="currentColor" opacity="0.85"/>
         <path d="M103 11 Q107 7.5 111 11 Q107 14.5 103 11 Z M129 11 Q133 7.5 137 11 Q133 14.5 129 11 Z" fill="currentColor" opacity="0.45"/>`;
  return `<div class="ms-only ms-divider" aria-hidden="true">
    <svg viewBox="0 0 240 22" width="240" height="22">
      <line x1="8" y1="11" x2="94" y2="11" stroke="currentColor" stroke-width="0.9" opacity="0.38"/>
      <line x1="146" y1="11" x2="232" y2="11" stroke="currentColor" stroke-width="0.9" opacity="0.38"/>
      ${center}
    </svg>
  </div>`;
}

/** Delicate folio explicit finial at the bottom of a canto. */
export function renderExplicitTailpiece(workTitle: string): string {
  return `<div class="ms-only ms-tailpiece" aria-hidden="true">
    <svg viewBox="0 0 180 20" width="180" height="20">
      <line x1="14" y1="10" x2="66" y2="10" stroke="currentColor" stroke-width="0.85" opacity="0.35"/>
      <path d="M90 4.5 L94.5 10 L90 15.5 L85.5 10 Z" fill="none" stroke="currentColor" stroke-width="1.1" opacity="0.72"/>
      <circle cx="90" cy="10" r="1.4" fill="currentColor" opacity="0.8"/>
      <circle cx="76" cy="10" r="1.2" fill="currentColor" opacity="0.48"/>
      <circle cx="104" cy="10" r="1.2" fill="currentColor" opacity="0.48"/>
      <line x1="114" y1="10" x2="166" y2="10" stroke="currentColor" stroke-width="0.85" opacity="0.35"/>
    </svg>
    <span class="ms-explicit-label">Explicit ${esc(workTitle)}</span>
  </div>`;
}

// Minified single-line SVG (no whitespace text nodes inside `.w` so readOriginalText stays exact).
const FILIGREE_SVG = '<svg class="ms-only ms-init-filigree" viewBox="0 0 18 80" aria-hidden="true">'
  + '<path d="M16 14 C9 14, 11 4, 5 6 C2 7, 3 12, 7 11 M16 22 C7 23, 6 32, 12 35 C7 38, 8 48, 16 49 M16 56 C9 58, 11 68, 6 73 C4 75, 7 78, 10 75" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linecap="round" opacity="0.6"/>'
  + '<circle cx="5" cy="18" r="1.2" fill="currentColor" opacity="0.48"/>'
  + '<circle cx="7" cy="42" r="1.2" fill="currentColor" opacity="0.48"/>'
  + '<circle cx="9" cy="64" r="1.15" fill="currentColor" opacity="0.44"/>'
  + "</svg>";

/**
 * Decorates the very first letter of row ord=0 inside its `.w` token so it renders as a Trecento fleuronné
 * drop-cap in Manuscript mode while remaining a single plain word token for clicks, drag-select, and Critical mode.
 */
export function decorateOpeningDropCap(textEl: HTMLElement): void {
  const firstLine = textEl.querySelector<HTMLElement>('.row[data-ord="0"] .col.source .stanza:first-child .l:first-child');
  if (!firstLine || firstLine.querySelector(".ms-init")) return;

  const firstWord = firstLine.querySelector<HTMLElement>(".w");
  if (!firstWord) return;

  // Handle opening quotation marks like «Per me si va... (Inferno III) sitting right before the first `.w`.
  const prev = firstWord.previousSibling;
  if (prev && prev.nodeType === Node.TEXT_NODE && prev.textContent && /[«“‘"']/.test(prev.textContent)) {
    const qSpan = document.createElement("span");
    qSpan.className = "ms-init-punct";
    qSpan.textContent = prev.textContent;
    prev.parentNode?.replaceChild(qSpan, prev);
  }

  // Find the first text node inside the first `.w` token and split off its opening character.
  const walker = document.createTreeWalker(firstWord, NodeFilter.SHOW_TEXT);
  const firstText = walker.nextNode() as Text | null;
  if (!firstText || !firstText.data.length) return;

  const chars = [...firstText.data];
  const initial = chars[0]!;
  const rest = chars.slice(1).join("");

  const wrap = document.createElement("span");
  wrap.className = "ms-init";
  wrap.innerHTML = `<span class="ms-init-box"><span class="ms-init-letter">${esc(initial)}</span></span>${FILIGREE_SVG}`;

  firstText.data = rest;
  firstText.parentNode?.insertBefore(wrap, firstText);
}
