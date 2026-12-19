// Codex Marianus (Old Church Slavonic) Manuscript Mode — Early Slavonic Glagolitic–Cyrillic
// Gospel book (c. 1000): cinnabar rubrics, braided Slavonic pletenka interlace plates,
// a Monomakh opening initial in Mark, and two public-domain
// historical manuscript folios (Codex Marianus fol. 36r & Ostromir Gospels).
import histMarianus from "../assets/manuscript/hist/hist-ocs-marianus.webp?url";
import histOstromir from "../assets/manuscript/hist/hist-ocs-ostromir.webp?url";
import ocsEvangelists from "../assets/manuscript/ocs-evangelists.webp?url";
import ocsGospels from "../assets/manuscript/ocs-gospels.webp?url";
import { esc } from "../render";
import { decorateOpeningInitial, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HistoricalFigureSpec, PlateSpec } from "./types";

const PLATES = {
  gospels: {
    src: ocsGospels,
    alt: "Early Slavonic engraving framed in braided pletenka knotwork depicting a Byzantine-Slavonic cross rising above an open Gospel codex flanked by two heraldic peacocks amid interlaced foliage",
    rubric: "Codex Marianus · Old Church Slavonic Four Gospels",
    blurb: "The Gospels of Matthew, Mark, Luke, and John from the Glagolitic Codex Marianus (c. 1000), transcribed into early Cyrillic in Vatroslav Jagić’s edition beside the King James Version.",
  },
  evangelists: {
    src: ocsEvangelists,
    alt: "Early Slavonic braided pletenka arched engraving showing a draped lectern with an open Gospel book beneath a hanging sanctuary lampada and cross, flanked by cypresses and waves of the Sea of Galilee",
    rubric: "Лука и Їѡаннъ · Luke & John in Codex Marianus",
    blurb: "The complete Gospel of Luke and the Gospel of John from John the Baptist’s witness to the risen Christ by the Sea of Tiberias.",
  },
} as const satisfies Record<string, PlateSpec>;

const MARIANUS_FOLIO_FIGURE: HistoricalFigureSpec = {
  id: "ocs-codex-marianus-36r",
  workSlug: "mark",
  inColophon: true,
  title: "Codex Marianus — Glagolitic Gospel Folio (Russian State Library, MS Grig. 6, fol. 36r, c. 1000)",
  summary: "Original c. 1000 Glagolitic leaf of the Codex Marianus (fol. 36r) — the manuscript behind this text",
  caption: "Discovered in 1845 by Viktor Grigorovich at the Skete of the Virgin Mary (hence ‘Marianus’) on Mount Athos: this parchment folio displays the rounded Old Church Slavonic Glagolitic script of about the year 1000, which Vatroslav Jagić transcribed into early Cyrillic in 1883.",
  credit: "Russian State Library, Moscow, MS Grig. 6 (Codex Marianus), fol. 36r (c. 1000) · Public domain via Wikimedia Commons.",
  src: histMarianus,
  alt: "Eleventh-century parchment folio from Codex Marianus written in rounded Glagolitic script with rubricated initial marks",
  kind: "color",
};

const OSTROMIR_FIGURE: HistoricalFigureSpec = {
  id: "ocs-ostromir-gospels",
  workSlug: "luke",
  inColophon: true,
  title: "Ostromir Gospels — Illuminated Slavonic Gospel Leaf (National Library of Russia, 1056–1057)",
  summary: "1056–1057 Ostromir Gospels — earliest dated East Slavic illuminated Cyrillic Gospel book",
  caption: "Copied by Deacon Gregory for Posadnik Ostromir of Novgorod (1056–1057), the Ostromir Gospels is the oldest dated manuscript in East Slavic Cyrillic bookhand (ustav), showcasing the rich cinnabar kinovar, gold leaf, and Byzantine-Slavonic enamel ornament that shaped Slavonic Gospel codices.",
  credit: "National Library of Russia, St. Petersburg, MS F.p.I.5 (Ostromir Gospels, 1056–1057) · Public domain via Wikimedia Commons.",
  src: histOstromir,
  alt: "Illuminated eleventh-century Cyrillic manuscript page from the Ostromir Gospels with ornate gold, crimson, and lapis headpiece and large decorated initial",
  kind: "color",
};

function resolveSlavonicSection(_col?: string, slug?: string): "synoptic" | "johannine" {
  if (slug === "luke" || slug === "john") return "johannine";
  return "synoptic";
}

function slavonicPlateForWork(_col?: string, slug?: string): PlateSpec | undefined {
  if (slug === "luke" || slug === "john") return PLATES.evangelists;
  return PLATES.gospels;
}

export const slavonicEdition: EditionVisuals = {
  theme: "slavonic",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-slavonic.css")),
  resolveSection: resolveSlavonicSection,
  plateForWork: slavonicPlateForWork,
  plateForCollection: () => PLATES.gospels,
  figuresForWork: (slug) => {
    if (slug === "mark") return [MARIANUS_FOLIO_FIGURE];
    if (slug === "luke") return [OSTROMIR_FIGURE];
    return [];
  },
  renderDivider: noDivider,
  renderTailpiece: (workTitle) => renderExplicitHtml(`<span lang="cu">КОНЬЦЬ</span> · ${esc(workTitle)}`),
  decorateText: (textEl, workSlug) => {
    if (workSlug === "mark") decorateOpeningInitial(textEl, { cite: "1.1", selector: ".prose:first-of-type" });
  },
};
