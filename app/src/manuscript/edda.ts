// Eddas manuscript theme — 13th-century Icelandic Codex Regius (GKS 2365 4to) & Snorra Edda,
// Junicode 2 medievalist Old Norse typography, with witnesses from Ramsund and SÁM 66.
import histGylfi from "../assets/manuscript/hist/hist-edda-gylfi.webp?url";
import histRamsund from "../assets/manuscript/hist/hist-edda-ramsund.webp?url";
import { esc } from "../render";
import { decorateOpeningInitial, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HeadSpec, WitnessSpec } from "./types";

const SNORRI_SLUGS = new Set(["prologue", "gylfaginning", "skaldskaparmal", "hattatal"]);

const HERO_SLUGS = new Set([
  "volundarkvida",
  "helgakvida-hjorvardssonar",
  "helgakvida-hundingsbana-i",
  "helgakvida-hundingsbana-ii",
  "fra-dauda-sinfjotla",
  "gripisspa",
  "reginsmal",
  "fafnismal",
  "sigrdrifumal",
  "brot-af-sigurdarkvidu",
  "gudrunarkvida-i",
  "sigurdarkvida-in-skamma",
  "helreid-brynhildar",
  "drap-niflunga",
  "gudrunarkvida-ii",
  "gudrunarkvida-iii",
  "oddrunargratr",
  "atlakvida",
  "atlamal",
  "gudrunarhvot",
  "hamdismal",
]);

const HEADS = {
  yggdrasill: {
    rubric: "Eddukvæði · Mythological Poems",
    blurb: "Cosmogony, wisdom, and divine contests from the thirteenth-century Codex Regius (GKS 2365 4to): Völuspá, Hávamál, Þórr’s journeys, and Loki’s flyting.",
  },
  sigurd: {
    rubric: "Eddukvæði · Heroic Poems (Völsungs & Niflungs)",
    blurb: "Völundr the smith, the Helgi lays, Sigurðr’s slaying of Fáfnir, Brynhildr, and Guðrún’s vengeance in the burning hall of Atli.",
  },
  gylfi: {
    rubric: "Snorra Edda · Gylfaginning",
    blurb: "Snorri Sturluson’s thirteenth-century handbook of myth and skaldic craft: the Prologue, Gylfaginning, Skáldskaparmál, and Háttatal.",
  },
} as const satisfies Record<string, HeadSpec>;

const RAMSUND_WITNESS: Omit<WitnessSpec, "workSlug"> = {
  id: "edda-ramsund-sigurd",
  shelfmark: "Ramsund carving, Sö 101 (c. 1030), drawing of 1911",
  title: "The Ramsund Sigurd Carving (Sö 101, Södermanland, c. 1030)",
  caption: "Early 11th-century Swedish runestone relief illustrating the exact sequence of Reginsmál and Fáfnismál: Sigurðr piercing the runic serpent Fáfnir from below (lower right), sucking his burned thumb while roasting the heart, the two speaking nuthatches in the tree beside his horse Grani, and Regin’s forge tools and headless body (left).",
  credit: "Line drawing from Encyclopædia Britannica (11th ed., 1911), after Sö 101 · Public domain via Wikimedia Commons.",
  src: histRamsund,
  alt: "Historical line drawing of the c. 1030 Ramsund rock carving showing Sigurd stabbing Fafnir from beneath the runic band, roasting the heart, speaking birds in a tree, Grani, and Regin's forge",
  kind: "color",
};

const SAM66_GYLFI_WITNESS: WitnessSpec = {
  id: "edda-sam66-gylfi",
  shelfmark: "Árni Magnússon Institute, Reykjavík, SÁM 66, fol. 78r (18th c.)",
  workSlug: "gylfaginning",
  title: "Gangleri before Hár, Jafnhár, and Þriði (SÁM 66, fol. 78r)",
  caption: "Icelandic parchment illustration by Jakob Sigurðsson (1765–66) depicting the disguised King Gylfi (Gangleri) marveling at the three stacked high seats of Hár (High), Jafnhár (Just-as-High), and Þriði (Third).",
  credit: "MS SÁM 66, fol. 78r, Árni Magnússon Institute for Icelandic Studies, Reykjavík · Public domain via Wikimedia Commons.",
  src: histGylfi,
  alt: "18th-century Icelandic manuscript painting from SÁM 66 showing Gangleri gesturing upward toward the three stacked thrones labeled Haar, Jafnhar, and Thridie",
  kind: "color",
};

function resolveEddaSection(col?: string, slug?: string): "myth" | "hero" | "snorri" | "index" {
  if (col === "prose-edda" || (slug && SNORRI_SLUGS.has(slug))) return "snorri";
  if (slug && HERO_SLUGS.has(slug)) return "hero";
  if (col === "poetic-edda" || (slug && slug !== "index")) return "myth";
  return "index";
}

export const eddaEdition: EditionVisuals = {
  theme: "edda",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-edda.css")),
  resolveSection: resolveEddaSection,
  headForCollection: (col) => {
    if (col === "poetic-edda") return HEADS.yggdrasill;
    if (col === "prose-edda") return HEADS.gylfi;
    return undefined;
  },
  groupsForCollection: (col) => (col === "poetic-edda"
    ? [
        {
          id: "myth",
          title: "Mythological Poems",
          section: "myth",
          match: (slug) => !HERO_SLUGS.has(slug),
          head: HEADS.yggdrasill,
        },
        {
          id: "hero",
          title: "Heroic Poems",
          section: "hero",
          match: (slug) => HERO_SLUGS.has(slug),
          head: HEADS.sigurd,
        },
      ]
    : undefined),
  witnessesForWork: (slug) => {
    if (slug === "reginsmal" || slug === "fafnismal") return [{ ...RAMSUND_WITNESS, workSlug: slug }];
    if (slug === "gylfaginning") return [SAM66_GYLFI_WITNESS];
    return [];
  },
  renderDivider: noDivider,
  renderTailpiece: (workTitle) => renderExplicitHtml(`Hér lýkr · ${esc(workTitle)}`, { mark: "knot" }),
  decorateText: (textEl, workSlug) => {
    // The translated title has its own row before the first section.
    if (workSlug === "gylfaginning") decorateOpeningInitial(textEl, { cite: "1", selector: ".prose:first-of-type" });
  },
};
