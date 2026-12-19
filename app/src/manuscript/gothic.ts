// Gothic Bible Manuscript Mode — 6th-century Ostrogothic Codex Argenteus (silver & gold ink
// on Tyrian purple-dyed parchment for the Gospels) and Bobbio Ambrosian Palimpsests (Epistles),
// with Ravenna canon-table arcade engraving, script-toggle-safe opening incipit framing, and
// two public-domain Codex Argenteus folios from Uppsala University Library.
import histArgenteusJohn from "../assets/manuscript/hist/hist-got-argenteus-john.webp?url";
import histArgenteusMark from "../assets/manuscript/hist/hist-got-argenteus-mark.webp?url";
import gotArgenteus from "../assets/manuscript/got-argenteus.webp?url";
import gotEpistles from "../assets/manuscript/got-epistles.webp?url";
import { esc } from "../render";
import { decorateOpeningWord, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HistoricalFigureSpec, PlateSpec } from "./types";

const GOSPELS = new Set(["matthew", "mark", "luke", "john"]);

const PLATES = {
  argenteus: {
    src: gotArgenteus,
    alt: "Late-antique Ravenna triple-arch canon-table engraving with four fluted and spiral columns framing a jeweled cross above an open Gospel codex and twin peacocks beside chalices",
    rubric: "Codex Argenteus · The Silver Bible of Ravenna",
    blurb: "What survives of Bishop Wulfila’s fourth-century Gothic Gospels, copied in sixth-century Ostrogothic Italy in silver and gold ink on calfskin dyed Tyrian purple.",
  },
  epistles: {
    src: gotEpistles,
    alt: "Early-medieval monastic engraving inside a Lombardic braided-knotwork arch showing a stone scriptorium desk with an unrolled parchment palimpsest, scraping knife, quill pen, inkhorn, and tied epistle scrolls",
    rubric: "Codices Ambrosiani · The Bobbio Palimpsests",
    blurb: "Paul’s Epistles in Wulfila’s Gothic, recovered from undertexts scraped and overwritten in Latin at the monastery of Bobbio in northern Italy.",
  },
} as const satisfies Record<string, PlateSpec>;

const ARGENTEUS_MARK_FIGURE: HistoricalFigureSpec = {
  id: "got-argenteus-mark",
  workSlug: "mark",
  cite: "3.26",
  inColophon: true,
  title: "Codex Argenteus — Mark 3:26–32 (Uppsala University Library, MS DG 1, fol. 16v, 6th c.)",
  summary: "6th-century Codex Argenteus leaf (Mark 3:26–32) in silver & gold Gothic script on purple parchment",
  caption: "A folio of the Silver Bible written in Ravenna around 520 CE under Ostrogothic rule: Wulfila’s Gothic text of Mark 3:26–32 gleams in silver ink (with gold ink opening lines and sacred abbreviations) on purple-dyed vellum above the signature four-arch silver Eusebian canon arcade at the foot of the page.",
  credit: "Uppsala University Library, MS DG 1 (Codex Argenteus), fol. 16v (6th c.) · Public domain via Wikimedia Commons.",
  src: histArgenteusMark,
  alt: "Sixth-century purple-dyed parchment leaf from Codex Argenteus written in silver and gold Gothic uncial letters above a four-arch architectural arcade",
  kind: "color",
};

const ARGENTEUS_JOHN_FIGURE: HistoricalFigureSpec = {
  id: "got-argenteus-john",
  workSlug: "john",
  cite: "12.37",
  inColophon: true,
  title: "Codex Argenteus — John 12:37–43 (Uppsala University Library, MS DG 1, 6th c.)",
  summary: "Codex Argenteus purple-vellum leaf preserving John 12:37–43 in silver uncials",
  caption: "An opening of John 12 in the Codex Argenteus showing how Gothic scribes ruled single-column pages of imperial luxury, setting section openings in gold and the body of the Gospel in metallic silver over rich Tyrian purple.",
  credit: "Uppsala University Library, MS DG 1 (Codex Argenteus, 6th c.) · CC0 / Public domain via Wikimedia Commons.",
  src: histArgenteusJohn,
  alt: "Deep purple parchment leaf from the Codex Argenteus with shimmering silver Gothic letters and gilded section marks",
  kind: "color",
};

function resolveGothicSection(col?: string, slug?: string): "argenteus" | "palimpsest" {
  if (col === "epistles" || (slug && !GOSPELS.has(slug) && slug !== "gospels")) return "palimpsest";
  return "argenteus";
}

function gothicPlateForWork(col?: string, slug?: string): PlateSpec | undefined {
  return resolveGothicSection(col, slug) === "palimpsest" ? PLATES.epistles : PLATES.argenteus;
}

export const gothicEdition: EditionVisuals = {
  theme: "gothic",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-gothic.css")),
  resolveSection: resolveGothicSection,
  plateForWork: gothicPlateForWork,
  plateForCollection: (col) => gothicPlateForWork(col, col),
  figuresForWork: (slug) => {
    if (slug === "mark") return [ARGENTEUS_MARK_FIGURE];
    if (slug === "john") return [ARGENTEUS_JOHN_FIGURE];
    return [];
  },
  renderDivider: noDivider,
  renderTailpiece: (workTitle) => renderExplicitHtml(`USTAUH · ${esc(workTitle)}`, { mark: "cross" }),
  // Frame the opening word token without splitting its Text node so toggling Latin <-> Gothic script stays intact.
  decorateText: (textEl) => decorateOpeningWord(textEl, {
    selector: ".prose:first-of-type, .stanza:first-of-type .l:first-child",
  }),
};
