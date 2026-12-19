// Eddas manuscript theme — 13th-century Icelandic Codex Regius (GKS 2365 4to) & Snorra Edda,
// Junicode 2 medievalist Old Norse typography, 7 Viking-Age woodcut plates, and Ramsund + SÁM 66 historical figures.
import eddaGylfi from "../assets/manuscript/edda-gylfi.webp?url";
import eddaNiflungs from "../assets/manuscript/edda-niflungs.webp?url";
import eddaOdin from "../assets/manuscript/edda-odin.webp?url";
import eddaSigurd from "../assets/manuscript/edda-sigurd.webp?url";
import eddaSkald from "../assets/manuscript/edda-skald.webp?url";
import eddaThor from "../assets/manuscript/edda-thor.webp?url";
import eddaYggdrasill from "../assets/manuscript/edda-yggdrasill.webp?url";
import histGylfi from "../assets/manuscript/hist/hist-edda-gylfi.webp?url";
import histRamsund from "../assets/manuscript/hist/hist-edda-ramsund.webp?url";
import { esc } from "../render";
import { decorateOpeningInitial, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HistoricalFigureSpec, PlateSpec } from "./types";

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

const THOR_SLUGS = new Set(["hymiskvida", "thrymskvida", "lokasenna", "alvissmal", "grottasongr"]);
const ODIN_SLUGS = new Set(["havamal", "harbardsljod", "skirnismal", "rigsthula", "hyndluljod", "svipdagsmal"]);
const SIGURD_SLUGS = new Set([
  "volundarkvida",
  "helgakvida-hjorvardssonar",
  "helgakvida-hundingsbana-i",
  "helgakvida-hundingsbana-ii",
  "fra-dauda-sinfjotla",
  "gripisspa",
  "reginsmal",
  "fafnismal",
  "sigrdrifumal",
]);

const PLATES = {
  yggdrasill: {
    src: eddaYggdrasill,
    alt: "Carved Norse woodcut of Yggdrasill, the World-Ash, with an eagle in its branches, roots descending over Urd's well, Nidhogg coiled beneath, and sun and crescent moon above",
    rubric: "Eddukvæði · Mythological Poems",
    blurb: "Cosmogony, wisdom, and divine contests from the thirteenth-century Codex Regius (GKS 2365 4to): Völuspá, Hávamál, Þórr’s journeys, and Loki’s flyting.",
  },
  odin: {
    src: eddaOdin,
    alt: "Carved Norse woodcut of Huginn and Muninn perched atop a knotwork-carved standing stone beside a drinking horn of mead and a traveler's staff under northern stars",
    rubric: "Eddukvæði · Counsel & Lore of the High One",
  },
  thor: {
    src: eddaThor,
    alt: "Carved Norse woodcut of a dragon-prowed Viking longboat riding wave-scrolls as Thor's ox-head line hooks the Midgard serpent beneath storm clouds and Mjolnir",
    rubric: "Eddukvæði · Þórr, Giants & the Sea",
  },
  sigurd: {
    src: eddaSigurd,
    alt: "Carved Norse woodcut inspired by the Ramsund rock carving: Sigurd thrusting Gram upward from a pit into the arching dragon Fafnir, flanked by two speaking birds, Regin's anvil, and Andvari's ring",
    rubric: "Eddukvæði · Heroic Poems (Völsungs & Niflungs)",
    blurb: "Völundr the smith, the Helgi lays, Sigurðr’s slaying of Fáfnir, Brynhildr, and Guðrún’s vengeance in the burning hall of Atli.",
  },
  niflungs: {
    src: eddaNiflungs,
    alt: "Carved Norse woodcut of a dragon-gabled Nordic mead-hall wreathed in flames atop dark crags, with a Norse lyre in the foreground and two circling ravens",
    rubric: "Eddukvæði · Guðrún & the Fall of the Niflungs",
  },
  gylfi: {
    src: eddaGylfi,
    alt: "Carved Norse woodcut of the cloaked traveler Gangleri standing inside a shield-roofed pillared hall before the three crowned kings High, Just-as-High, and Third on stacked thrones",
    rubric: "Snorra Edda · Gylfaginning",
    blurb: "Snorri Sturluson’s thirteenth-century handbook of myth and skaldic craft: the Prologue, Gylfaginning, Skáldskaparmál, and Háttatal.",
  },
  skald: {
    src: eddaSkald,
    alt: "Carved Norse woodcut of a soaring eagle carrying drops of the poetic mead above three carved Nordic vessels flanked by symmetrical Urnes ribbon interlace",
    rubric: "Snorra Edda · Skáldskaparmál & Háttatal",
  },
} as const satisfies Record<string, PlateSpec>;

const RAMSUND_FIGURE: Omit<HistoricalFigureSpec, "workSlug" | "cite"> = {
  id: "edda-ramsund-sigurd",
  inColophon: true,
  title: "The Ramsund Sigurd Carving (Sö 101, Södermanland, c. 1030)",
  summary: "Viking-Age Ramsund rock carving (c. 1030) depicting Sigurðr and Fáfnir",
  caption: "Early 11th-century Swedish runestone relief illustrating the exact sequence of Reginsmál and Fáfnismál: Sigurðr piercing the runic serpent Fáfnir from below (lower right), sucking his burned thumb while roasting the heart, the two speaking nuthatches in the tree beside his horse Grani, and Regin’s forge tools and headless body (left).",
  credit: "Line drawing from Encyclopædia Britannica (11th ed., 1911), after Sö 101 · Public domain via Wikimedia Commons.",
  src: histRamsund,
  alt: "Historical line drawing of the c. 1030 Ramsund rock carving showing Sigurd stabbing Fafnir from beneath the runic band, roasting the heart, speaking birds in a tree, Grani, and Regin's forge",
  kind: "color",
};

const SAM66_GYLFI_FIGURE: HistoricalFigureSpec = {
  id: "edda-sam66-gylfi",
  workSlug: "gylfaginning",
  cite: "2",
  inColophon: true,
  title: "Gangleri before Hár, Jafnhár, and Þriði (SÁM 66, fol. 78r)",
  summary: "18th-century Icelandic manuscript illumination (SÁM 66) of Gylfi before the three thrones",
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

function eddaPlateForWork(col?: string, slug?: string): PlateSpec | undefined {
  if (!slug || slug === "index") return undefined;
  if (slug === "skaldskaparmal" || slug === "hattatal") return PLATES.skald;
  if (SNORRI_SLUGS.has(slug) || col === "prose-edda") return PLATES.gylfi;
  if (SIGURD_SLUGS.has(slug)) return PLATES.sigurd;
  if (HERO_SLUGS.has(slug)) return PLATES.niflungs;
  if (THOR_SLUGS.has(slug)) return PLATES.thor;
  if (ODIN_SLUGS.has(slug)) return PLATES.odin;
  return PLATES.yggdrasill;
}

export const eddaEdition: EditionVisuals = {
  theme: "edda",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-edda.css")),
  resolveSection: resolveEddaSection,
  plateForWork: eddaPlateForWork,
  plateForCollection: (col) => {
    if (col === "poetic-edda") return PLATES.yggdrasill;
    if (col === "prose-edda") return PLATES.gylfi;
    return undefined;
  },
  groupsForCollection: (col) => (col === "poetic-edda"
    ? [
        {
          id: "myth",
          title: "Mythological Poems",
          section: "myth",
          match: (slug) => !HERO_SLUGS.has(slug),
          plate: PLATES.yggdrasill,
        },
        {
          id: "hero",
          title: "Heroic Poems",
          section: "hero",
          match: (slug) => HERO_SLUGS.has(slug),
          plate: PLATES.sigurd,
        },
      ]
    : undefined),
  figuresForWork: (slug) => {
    if (slug === "fafnismal") return [{ ...RAMSUND_FIGURE, inColophon: false, workSlug: slug, cite: "intro" }];
    if (slug === "reginsmal") return [{ ...RAMSUND_FIGURE, workSlug: slug }];
    if (slug === "gylfaginning") return [SAM66_GYLFI_FIGURE];
    return [];
  },
  renderDivider: noDivider,
  renderTailpiece: (workTitle) => renderExplicitHtml(`Hér lýkr · ${esc(workTitle)}`, { mark: "knot" }),
  decorateText: (textEl, workSlug) => {
    // The translated title has its own row before the first section.
    if (workSlug === "gylfaginning") decorateOpeningInitial(textEl, { cite: "1", selector: ".prose:first-of-type" });
  },
};
