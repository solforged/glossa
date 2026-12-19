// Ibn Khaldūn Muqaddimah manuscript theme — 14th-century Marinid Fez (al-Qarawiyyīn) & Mamluk Cairo
// strictly aniconic tadhhīb geometric illumination, RTL jadwāl ruling, and al-Idrīsī's rotatable world map.
import histIdrisi from "../assets/manuscript/hist/hist-muq-idrisi.webp?url";
import muqAstrolabe from "../assets/manuscript/muq-astrolabe.webp?url";
import muqBalance from "../assets/manuscript/muq-balance.webp?url";
import muqClimes from "../assets/manuscript/muq-climes.webp?url";
import muqShamsa from "../assets/manuscript/muq-shamsa.webp?url";
import muqUmran from "../assets/manuscript/muq-umran.webp?url";
import { esc } from "../render";
import { memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HistoricalFigureSpec, PlateSpec } from "./types";

const PLATES = {
  shamsa: {
    src: muqShamsa,
    alt: "Monochrome Islamic geometric illumination of a 12-pointed Marinid-Andalusian royal shamsa solar rosette radiating into interlaced girih star polygons and botanical arabesques",
    rubric: "al-Muqaddima · Marinid Royal Library at al-Qarawiyyīn",
    blurb: "Ibn Khaldūn’s 1377 Author’s Preface and Introduction on the merit of history, the craft of historical criticism, and the errors of transmitters.",
    frame: "unframed",
  },
  umran: {
    src: muqUmran,
    alt: "Aniconic Islamic architectural engraving of twin Maghribi horseshoe arches framing a Fez madrasa courtyard, domes, and minarets opposite desert sand dunes and date palms beneath crescent and stars",
    rubric: "Kitāb al-ʿIbar · ʿIlm al-ʿUmrān (Book One)",
    blurb: "The foundations of the new science of human civilization: the preface to Book One and six prefatory discussions on society, the Seven Climes, climate, sustenance, and prophecy.",
  },
  climes: {
    src: muqClimes,
    alt: "Monochrome engraved circular world-map diagram encircled by an ocean wave ring, crossed by seven clime arcs, stylized mountain ranges, rivers, and corner compass rosettes",
    rubric: "Al-Aqālīm al-Sabʿa · The Inhabited Earth & Seven Climes",
  },
  balance: {
    src: muqBalance,
    alt: "Monochrome Islamic geometric and botanical plate showing an interlaced eight-pointed star framing a brass balance scale in equilibrium flanked by olive branches, palm fronds, and wheat sheaves",
    rubric: "Book One · Air, Sustenance & Human Temperament",
  },
  astrolabe: {
    src: muqAstrolabe,
    alt: "Monochrome scientific manuscript engraving of an ornate Maghribi-Andalusian brass planispheric astrolabe with pierced star-pointer rete flanked by eight-pointed stars and crescent moons",
    rubric: "Sixth Discussion · Perception of the Unseen, Dreams & Revelation",
  },
} as const satisfies Record<string, PlateSpec>;

const IDRISI_MAP_FIGURE: HistoricalFigureSpec = {
  id: "muq-idrisi-world-map",
  workSlug: "discussion-2",
  cite: "19",
  inColophon: true,
  title: "Al-Idrīsī’s Circular World Map (Nuzhat al-mushtāq, Bodleian MS. Pococke 375)",
  summary: "Al-Idrīsī’s circular world map of the Seven Climes (MS. Pococke 375, Cairo 1456)",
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

function muqaddimahPlateForWork(_col?: string, slug?: string): PlateSpec | undefined {
  if (slug === "preface" || slug === "introduction") return PLATES.shamsa;
  if (slug === "book-one" || slug === "discussion-1") return PLATES.umran;
  if (slug === "discussion-2" || slug === "discussion-3") return PLATES.climes;
  if (slug === "discussion-4" || slug === "discussion-5") return PLATES.balance;
  if (slug === "discussion-6") return PLATES.astrolabe;
  return undefined;
}

export const muqaddimahEdition: EditionVisuals = {
  theme: "muqaddimah",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-muqaddimah.css")),
  resolveSection: resolveMuqaddimahSection,
  shortCredit: (role, credit) => {
    if (role === "source") {
      const edition = credit.match(/^(.+?)’s edition, revised by (.+?) \(Beirut, (\d{4})\)/);
      if (edition) return `${edition[1]} · rev. ${edition[2]} (${edition[3]})`;
    } else if (credit.includes("with AI assistance, reviewed by a second reader against the Arabic")) {
      return "AI-assisted translation · reviewed against the Arabic";
    }
    return undefined;
  },
  plateForWork: muqaddimahPlateForWork,
  plateForCollection: (col) => (col === "muqaddimah" ? PLATES.shamsa : undefined),
  groupsForCollection: (col) => (col === "muqaddimah"
    ? [
        {
          id: "preface-intro",
          title: "Preface & Introduction",
          section: "history",
          match: (slug) => slug === "preface" || slug === "introduction",
          plate: PLATES.shamsa,
        },
        {
          id: "book-one",
          title: "Book One · Human Civilization",
          section: "climes",
          match: (slug) => slug !== "preface" && slug !== "introduction",
          plate: PLATES.umran,
        },
      ]
    : undefined),
  figuresForWork: (slug) => (slug === "discussion-2" ? [IDRISI_MAP_FIGURE] : []),
  renderDivider: noDivider,
  renderTailpiece: (workTitle) => renderExplicitHtml(esc(workTitle), { mark: "rosette", attrs: 'lang="ar" dir="rtl"' }),
};
