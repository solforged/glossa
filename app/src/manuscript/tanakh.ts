// Hebrew Bible (Tanakh) — framed opening words and witnesses from the Masoretic codices and Dead Sea Scrolls.
import histAleppoDeut from "../assets/manuscript/hist/hist-tan-aleppo-deut.webp?url";
import histIsaiahScroll from "../assets/manuscript/hist/hist-tan-isaiah-scroll.webp?url";
import histLeningradCarpet from "../assets/manuscript/hist/hist-tan-leningrad-carpet.webp?url";
import { esc } from "../render";
import { decorateOpeningWord, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { ContentsGroupSpec, EditionVisuals, HeadSpec, WitnessSpec } from "./types";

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

const HEADS = {
  torah: {
    rubric: "Torah · Chamishah Chumshei Torah (The Five Books of Moses)",
    blurb: "Bereshit, Shemot, Vayikra, Bemidbar, and Devarim — the Westminster Leningrad Codex vocalized with the Open Scriptures Hebrew Bible alongside the 1917 JPS English.",
  },
  neviim: {
    rubric: "Nevi’im · Former, Latter & Twelve Prophets",
    blurb: "From Joshua and the histories of the kings through Isaiah, Jeremiah, Ezekiel, and the Twelve Minor Prophets.",
  },
  ketuvim: {
    rubric: "Ketuvim · Psalms, Wisdom, Five Scrolls & Chronicles",
    blurb: "Tehillim, Mishlei, and Job; the Five Megillot read on the festivals; and Daniel, Ezra, Nehemiah, and Chronicles.",
  },
} as const satisfies Record<string, HeadSpec>;

const LENINGRAD_CARPET_WITNESS: WitnessSpec = {
  id: "tan-leningrad-carpet",
  workSlug: "genesis",
  shelfmark: "National Library of Russia, Firkovich B 19A, fol. 474a (1008)",
  title: "Leningrad Codex — Micrographic Carpet Page (Firkovich B 19A, fol. 474a, Cairo 1008 CE)",
  caption: "Copied in Cairo in 1008 CE by Samuel ben Jacob from the Masoretic tradition of Aaron ben Moses ben Asher, the Leningrad Codex is the oldest complete manuscript of the Hebrew Bible and the direct base text of this reader. Its closing carpet pages weave Masoretic blessings in minute Hebrew script (micrography) into interlaced geometric stars in gold and lapis.",
  credit: "National Library of Russia, St. Petersburg, MS Firkovich B 19A (Leningrad Codex), fol. 474a (1008 CE) · Public domain via Wikimedia Commons.",
  src: histLeningradCarpet,
  alt: "Illuminated geometric carpet page from the 1008 CE Leningrad Codex featuring an interlaced six-pointed star and rosette painted in gold, blue, and crimson with micrographic Hebrew script",
  kind: "color",
};

const ALEPPO_DEUT_WITNESS: WitnessSpec = {
  id: "tan-aleppo-deuteronomy",
  workSlug: "deuteronomy",
  shelfmark: "Israel Museum, Jerusalem: Aleppo Codex (c. 930)",
  title: "Aleppo Codex — The Ten Commandments in Deuteronomy (Tiberias, c. 930 CE)",
  caption: "Written by Solomon ben Buyaʿa and vocalized by Aaron ben Asher in Tiberias around 930 CE, the Crown of Aleppo (Keter Aram Tzova) was hailed by Maimonides as the supreme standard of biblical text. Notice its crisp three-column Tiberian square script flanked by marginal Masorah parva notes and top/bottom Masorah magna apparatus.",
  credit: "Aleppo Codex (Tiberias, c. 930 CE), Shrine of the Book, Israel Museum, Jerusalem · Public domain via Wikimedia Commons.",
  src: histAleppoDeut,
  alt: "Tenth-century parchment folio from the Aleppo Codex written in three neat columns of pointed Hebrew script with Masoretic notes along the margins",
  kind: "color",
};

const GREAT_ISAIAH_SCROLL_WITNESS: WitnessSpec = {
  id: "tan-great-isaiah-scroll",
  workSlug: "isaiah",
  shelfmark: "Israel Museum, Jerusalem: 1QIsaᵃ (c. 125 BCE)",
  title: "The Great Isaiah Scroll (1QIsaᵃ, Qumran Cave 1, c. 125 BCE)",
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

const NEVIIM_GROUPS: readonly ContentsGroupSpec[] = [
  {
    id: "former-prophets",
    title: "Former Prophets · Nevi’im Rishonim",
    section: "neviim",
    match: (slug) => FORMER_PROPHETS.has(slug),
    head: HEADS.neviim,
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
    head: HEADS.ketuvim,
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
  headForCollection: (col) => {
    const section = resolveTanakhSection(col);
    return section === "index" ? undefined : HEADS[section];
  },
  groupsForCollection: (col) => {
    if (col === "neviim") return NEVIIM_GROUPS;
    if (col === "ketuvim") return KETUVIM_GROUPS;
    return undefined;
  },
  witnessesForWork: (slug) => {
    if (slug === "genesis") return [LENINGRAD_CARPET_WITNESS];
    if (slug === "deuteronomy") return [ALEPPO_DEUT_WITNESS];
    if (slug === "isaiah") return [GREAT_ISAIAH_SCROLL_WITNESS];
    return [];
  },
  renderDivider: noDivider,
  renderTailpiece: (workTitle) => renderExplicitHtml(`<span lang="hbo" dir="rtl">חָזָק</span> · ${esc(workTitle)}`),
  decorateText: (textEl) => decorateOpeningWord(textEl, {
    selector: ".stanza:first-of-type .l:first-child, .prose:first-of-type",
  }),
};
