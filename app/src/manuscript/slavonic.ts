// Old Church Slavonic Gospels — a Monomakh initial in Mark and leaves from Codex Marianus and the Ostromir Gospels.
import histMarianus from "../assets/manuscript/hist/hist-ocs-marianus.webp?url";
import histOstromir from "../assets/manuscript/hist/hist-ocs-ostromir.webp?url";
import { esc } from "../render";
import { decorateOpeningInitial, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HeadSpec, WitnessSpec } from "./types";

const HEADS = {
  gospels: {
    rubric: "Codex Marianus · Old Church Slavonic Four Gospels",
    blurb: "The Gospels of Matthew, Mark, Luke, and John from the Glagolitic Codex Marianus (c. 1000), transcribed into early Cyrillic in Vatroslav Jagić’s edition beside the King James Version.",
  },
} as const satisfies Record<string, HeadSpec>;

const MARIANUS_FOLIO_WITNESS: WitnessSpec = {
  id: "ocs-codex-marianus-36r",
  workSlug: "mark",
  shelfmark: "Russian State Library, Grig. 6, fol. 36r (c. 1000)",
  title: "Codex Marianus — Glagolitic Gospel Folio (Russian State Library, MS Grig. 6, fol. 36r, c. 1000)",
  caption: "Discovered in 1845 by Viktor Grigorovich at the Skete of the Virgin Mary (hence ‘Marianus’) on Mount Athos: this parchment folio displays the rounded Old Church Slavonic Glagolitic script of about the year 1000, which Vatroslav Jagić transcribed into early Cyrillic in 1883.",
  credit: "Russian State Library, Moscow, MS Grig. 6 (Codex Marianus), fol. 36r (c. 1000) · Public domain via Wikimedia Commons.",
  src: histMarianus,
  alt: "Eleventh-century parchment folio from Codex Marianus written in rounded Glagolitic script with rubricated initial marks",
  kind: "color",
};

const OSTROMIR_WITNESS: WitnessSpec = {
  id: "ocs-ostromir-gospels",
  workSlug: "luke",
  shelfmark: "National Library of Russia, F.p.I.5 (1056–1057)",
  title: "Ostromir Gospels — Illuminated Slavonic Gospel Leaf (National Library of Russia, 1056–1057)",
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

export const slavonicEdition: EditionVisuals = {
  theme: "slavonic",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-slavonic.css")),
  resolveSection: resolveSlavonicSection,
  headForCollection: () => HEADS.gospels,
  witnessesForWork: (slug) => {
    if (slug === "mark") return [MARIANUS_FOLIO_WITNESS];
    if (slug === "luke") return [OSTROMIR_WITNESS];
    return [];
  },
  renderDivider: noDivider,
  renderTailpiece: (workTitle) => renderExplicitHtml(`<span lang="cu">КОНЬЦЬ</span> · ${esc(workTitle)}`),
  decorateText: (textEl, workSlug) => {
    if (workSlug === "mark") decorateOpeningInitial(textEl, { cite: "1.1", selector: ".prose:first-of-type" });
  },
};
