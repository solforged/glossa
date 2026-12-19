// Hebrew Bible (Tanakh) Manuscript Mode — Masoretic Tiberian codex (Leningrad & Aleppo)
// and Sephardi micrographic illumination: aniconic engraving plates for Torah, Nevi’im
// and Ketuvim, framed opening words, and three public-domain historical folios.
import histAleppoDeut from "../assets/manuscript/hist/hist-tan-aleppo-deut.webp?url";
import histIsaiahScroll from "../assets/manuscript/hist/hist-tan-isaiah-scroll.webp?url";
import histLeningradCarpet from "../assets/manuscript/hist/hist-tan-leningrad-carpet.webp?url";
import tanKetuvim from "../assets/manuscript/tan-ketuvim.webp?url";
import tanNeviim from "../assets/manuscript/tan-neviim.webp?url";
import tanTorah from "../assets/manuscript/tan-torah.webp?url";
import { esc } from "../render";
import { decorateOpeningWord, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { ContentsGroupSpec, EditionVisuals, HistoricalFigureSpec, PlateSpec } from "./types";

const TORAH = new Set(["genesis", "exodus", "leviticus", "numbers", "deuteronomy"]);
const FORMER_PROPHETS = new Set(["joshua", "judges", "1-samuel", "2-samuel", "1-kings", "2-kings"]);
const LATTER_PROPHETS = new Set(["isaiah", "jeremiah", "ezekiel"]);
const TWELVE_PROPHETS = new Set([
  "hosea", "joel", "amos", "obadiah", "jonah", "micah",
  "nahum", "habakkuk", "zephaniah", "haggai", "zechariah", "malachi",
]);
const SIFREI_EMET = new Set(["psalms", "proverbs", "job"]);
const FIVE_SCROLLS = new Set(["song-of-songs", "ruth", "lamentations", "ecclesiastes", "esther"]);
const LATE_WRITINGS = new Set(["daniel", "ezra", "nehemiah", "1-chronicles", "2-chronicles"]);

const PLATES = {
  torah: {
    src: tanTorah,
    alt: "Strictly aniconic Sephardi-Masoretic monochrome engraving of the seven-branched Temple Menorah flanked by crowned Torah scrolls and olive boughs beneath a starred arch inside an interlaced geometric strapwork border",
    rubric: "Torah · Chamishah Chumshei Torah (The Five Books of Moses)",
    blurb: "Bereshit, Shemot, Vayikra, Bemidbar, and Devarim — the Westminster Leningrad Codex vocalized with the Open Scriptures Hebrew Bible alongside the 1917 JPS English.",
  },
  neviim: {
    src: tanNeviim,
    alt: "Strictly aniconic monochrome architectural engraving of twin Solomonic Temple pillars with pomegranate capitals framing terraced stone Jerusalem on Mount Zion, cypresses, and cedars inside a geometric strapwork border",
    rubric: "Nevi’im · Former, Latter & Twelve Prophets",
    blurb: "From Joshua and the histories of the kings through Isaiah, Jeremiah, Ezekiel, and the Twelve Minor Prophets.",
  },
  ketuvim: {
    src: tanKetuvim,
    alt: "Strictly aniconic monochrome Sephardi-Masoretic engraving of a ten-stringed kinnor lyre-harp on a stone table flanked by rolled megillot scrolls, pomegranates, grapevines, and wheat sheaves inside an interlaced geometric border",
    rubric: "Ketuvim · Psalms, Wisdom, Five Scrolls & Chronicles",
    blurb: "Tehillim, Mishlei, and Job; the Five Megillot read on the festivals; and Daniel, Ezra, Nehemiah, and Chronicles.",
  },
} as const satisfies Record<string, PlateSpec>;

const LENINGRAD_CARPET_FIGURE: HistoricalFigureSpec = {
  id: "tan-leningrad-carpet",
  workSlug: "genesis",
  inColophon: true,
  title: "Leningrad Codex — Micrographic Carpet Page (Firkovich B 19A, fol. 474a, Cairo 1008 CE)",
  summary: "Leningrad Codex (1008 CE) Star-of-David micrographic carpet page — the manuscript behind this text",
  caption: "Copied in Cairo in 1008 CE by Samuel ben Jacob from the Masoretic tradition of Aaron ben Moses ben Asher, the Leningrad Codex is the oldest complete manuscript of the Hebrew Bible and the direct base text of this reader. Its closing carpet pages weave Masoretic blessings in minute Hebrew script (micrography) into interlaced geometric stars in gold and lapis.",
  credit: "National Library of Russia, St. Petersburg, MS Firkovich B 19A (Leningrad Codex), fol. 474a (1008 CE) · Public domain via Wikimedia Commons.",
  src: histLeningradCarpet,
  alt: "Illuminated geometric carpet page from the 1008 CE Leningrad Codex featuring an interlaced six-pointed star and rosette painted in gold, blue, and crimson with micrographic Hebrew script",
  kind: "color",
};

const ALEPPO_DEUT_FIGURE: HistoricalFigureSpec = {
  id: "tan-aleppo-deuteronomy",
  workSlug: "deuteronomy",
  cite: "5.6",
  inColophon: true,
  title: "Aleppo Codex — The Ten Commandments in Deuteronomy (Tiberias, c. 930 CE)",
  summary: "10th-century Aleppo Codex leaf showing the Ten Commandments in three Masoretic columns",
  caption: "Written by Solomon ben Buyaʿa and vocalized by Aaron ben Asher in Tiberias around 930 CE, the Crown of Aleppo (Keter Aram Tzova) was hailed by Maimonides as the supreme standard of biblical text. Notice its crisp three-column Tiberian square script flanked by marginal Masorah parva notes and top/bottom Masorah magna apparatus.",
  credit: "Aleppo Codex (Tiberias, c. 930 CE), Shrine of the Book, Israel Museum, Jerusalem · Public domain via Wikimedia Commons.",
  src: histAleppoDeut,
  alt: "Tenth-century parchment folio from the Aleppo Codex written in three neat columns of pointed Hebrew script with Masoretic notes along the margins",
  kind: "color",
};

const GREAT_ISAIAH_SCROLL_FIGURE: HistoricalFigureSpec = {
  id: "tan-great-isaiah-scroll",
  workSlug: "isaiah",
  inColophon: true,
  title: "The Great Isaiah Scroll (1QIsaᵃ, Qumran Cave 1, c. 125 BCE)",
  summary: "Dead Sea Scrolls Great Isaiah Scroll (1QIsaᵃ, c. 125 BCE) — oldest complete biblical book",
  caption: "Discovered in Qumran Cave 1 in 1947 and dated to c. 125 BCE, 1QIsaᵃ preserves all 66 chapters of Isaiah across seventeen stitched parchment sheets — over a thousand years older than the Leningrad and Aleppo codices, written in unvocalized Hasmonean square script.",
  credit: "Dead Sea Scrolls, 1QIsaᵃ (Qumran, c. 125 BCE), Shrine of the Book, Israel Museum, Jerusalem · Public domain via Wikimedia Commons.",
  src: histIsaiahScroll,
  alt: "Ancient stitched leather columns of the Great Isaiah Scroll from Qumran written in unpointed Hebrew square script",
  kind: "color",
};

function resolveTanakhSection(col?: string, slug?: string): "torah" | "neviim" | "ketuvim" | "index" {
  if (col === "torah" || (slug && TORAH.has(slug))) return "torah";
  if (col === "neviim" || (slug && (FORMER_PROPHETS.has(slug) || LATTER_PROPHETS.has(slug) || TWELVE_PROPHETS.has(slug)))) return "neviim";
  if (col === "ketuvim" || (slug && (SIFREI_EMET.has(slug) || FIVE_SCROLLS.has(slug) || LATE_WRITINGS.has(slug)))) return "ketuvim";
  return "index";
}

function tanakhPlateForWork(col?: string, slug?: string): PlateSpec | undefined {
  const sec = resolveTanakhSection(col, slug);
  if (sec === "torah") return PLATES.torah;
  if (sec === "neviim") return PLATES.neviim;
  if (sec === "ketuvim") return PLATES.ketuvim;
  return undefined;
}

const NEVIIM_GROUPS: readonly ContentsGroupSpec[] = [
  {
    id: "former-prophets",
    title: "Former Prophets · Nevi’im Rishonim",
    section: "neviim",
    match: (slug) => FORMER_PROPHETS.has(slug),
    plate: PLATES.neviim,
  },
  {
    id: "latter-prophets",
    title: "Latter Prophets · Nevi’im Acharonim",
    section: "neviim",
    match: (slug) => LATTER_PROPHETS.has(slug),
  },
  {
    id: "twelve-prophets",
    title: "The Twelve · Trei Asar",
    section: "neviim",
    match: (slug) => TWELVE_PROPHETS.has(slug),
  },
];

const KETUVIM_GROUPS: readonly ContentsGroupSpec[] = [
  {
    id: "sifrei-emet",
    title: "Psalms, Proverbs & Job · Sifrei Emet",
    section: "ketuvim",
    match: (slug) => SIFREI_EMET.has(slug),
    plate: PLATES.ketuvim,
  },
  {
    id: "five-scrolls",
    title: "The Five Scrolls · Chamesh Megillot",
    section: "ketuvim",
    match: (slug) => FIVE_SCROLLS.has(slug),
  },
  {
    id: "late-writings",
    title: "Daniel, Ezra, Nehemiah & Chronicles",
    section: "ketuvim",
    match: (slug) => LATE_WRITINGS.has(slug),
  },
];

export const tanakhEdition: EditionVisuals = {
  theme: "tanakh",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-tanakh.css")),
  resolveSection: resolveTanakhSection,
  plateForWork: tanakhPlateForWork,
  plateForCollection: (col) => tanakhPlateForWork(col, col),
  groupsForCollection: (col) => {
    if (col === "neviim") return NEVIIM_GROUPS;
    if (col === "ketuvim") return KETUVIM_GROUPS;
    return undefined;
  },
  figuresForWork: (slug) => {
    if (slug === "genesis") return [LENINGRAD_CARPET_FIGURE];
    if (slug === "deuteronomy") return [ALEPPO_DEUT_FIGURE];
    if (slug === "isaiah") return [GREAT_ISAIAH_SCROLL_FIGURE];
    return [];
  },
  renderDivider: noDivider,
  renderTailpiece: (workTitle) => renderExplicitHtml(`<span lang="hbo" dir="rtl">חָזָק</span> · ${esc(workTitle)}`),
  decorateText: (textEl) => decorateOpeningWord(textEl, {
    selector: ".stanza:first-of-type .l:first-child, .prose:first-of-type",
  }),
};
