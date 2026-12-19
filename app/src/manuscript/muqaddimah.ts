// Ibn Khaldūn Muqaddimah manuscript theme — 14th-century Marinid Fez (al-Qarawiyyīn) & Mamluk Cairo
// strictly aniconic tadhhīb geometric illumination, RTL jadwāl ruling, and al-Idrīsī's rotatable world map.
import histIdrisi from "../assets/manuscript/hist/hist-muq-idrisi.webp?url";
import { esc } from "../render";
import { memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HeadSpec, WitnessSpec } from "./types";

const HEADS = {
  shamsa: {
    rubric: "al-Muqaddima · Marinid Royal Library at al-Qarawiyyīn",
    blurb: "Ibn Khaldūn’s 1377 Author’s Preface and Introduction on the merit of history, the craft of historical criticism, and the errors of transmitters.",
  },
  umran: {
    rubric: "Kitāb al-ʿIbar · ʿIlm al-ʿUmrān (Book One)",
    blurb: "The foundations of the new science of human civilization: the preface to Book One and six prefatory discussions on society, the Seven Climes, climate, sustenance, and prophecy.",
  },
} as const satisfies Record<string, HeadSpec>;

const IDRISI_MAP_WITNESS: WitnessSpec = {
  id: "muq-idrisi-world-map",
  shelfmark: "Bodleian Library, MS. Pococke 375, fols. 3v–4r (Cairo, 1456)",
  workSlug: "discussion-2",
  title: "Al-Idrīsī’s Circular World Map (Nuzhat al-mushtāq, Bodleian MS. Pococke 375)",
  caption: "Immediately following Muq. 1.2.19 (“let us draw the picture of the geography as the author of the Book of Roger drew it”), manuscripts of the Muqaddimah reproduce al-Idrīsī’s 1154 circular map. True to medieval Islamic cartography, South sits at the top (showing the Mountains of the Moon and sources of the Nile above the Mediterranean and Maghrib); use the button to rotate North-Up.",
  credit: "Copied in Cairo (1456) by ʿAlī ibn Ḥasan al-Ḥūfī al-Qāsimī, Bodleian Library, Oxford, MS. Pococke 375, fols. 3v–4r · Public domain via Wikimedia Commons.",
  src: histIdrisi,
  alt: "Al-Idrisi's illuminated circular world map from Bodleian MS Pococke 375 in lapis blue, gold, and red clime arcs, oriented south-up",
  kind: "color",
  rotatable: {
    initialLabel: "Rotate North-Up",
    rotatedLabel: "Restore South-Up (original)",
  },
};

function resolveMuqaddimahSection(col?: string, slug?: string): "history" | "climes" | "spirit" | "index" {
  if (slug === "discussion-1" || slug === "discussion-2" || slug === "discussion-3") return "climes";
  if (slug === "discussion-4" || slug === "discussion-5" || slug === "discussion-6") return "spirit";
  if (slug === "preface" || slug === "introduction" || slug === "book-one" || col === "muqaddimah") return "history";
  return "index";
}

export const muqaddimahEdition: EditionVisuals = {
  theme: "muqaddimah",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-muqaddimah.css")),
  resolveSection: resolveMuqaddimahSection,
  headForCollection: (col) => (col === "muqaddimah" ? HEADS.shamsa : undefined),
  groupsForCollection: (col) => (col === "muqaddimah"
    ? [
        {
          id: "preface-intro",
          title: "Preface & Introduction",
          section: "history",
          match: (slug) => slug === "preface" || slug === "introduction",
          head: HEADS.shamsa,
        },
        {
          id: "book-one",
          title: "Book One · Human Civilization",
          section: "climes",
          match: (slug) => slug !== "preface" && slug !== "introduction",
          head: HEADS.umran,
        },
      ]
    : undefined),
  witnessesForWork: (slug) => (slug === "discussion-2" ? [IDRISI_MAP_WITNESS] : []),
  renderDivider: noDivider,
  renderTailpiece: (workTitle) => renderExplicitHtml(esc(workTitle), { mark: "rosette", attrs: 'lang="ar" dir="rtl"' }),
};
