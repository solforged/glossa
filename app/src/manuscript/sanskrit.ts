// Indic tāḍapatra palm-leaf & classical woodblock plates for the Sanskrit reader's collections: the Ṛgveda, the
// Bhagavadgītā, and the Principal Upaniṣads.
import gitaAshvattha from "../assets/manuscript/gita-ashvattha.webp?url";
import gitaKurukshetra from "../assets/manuscript/gita-kurukshetra.webp?url";
import gitaVishvarupa from "../assets/manuscript/gita-vishvarupa.webp?url";
import rvAgni from "../assets/manuscript/rv-agni.webp?url";
import rvDawn from "../assets/manuscript/rv-dawn.webp?url";
import rvIndra from "../assets/manuscript/rv-indra.webp?url";
import rvSoma from "../assets/manuscript/rv-soma.webp?url";
import upChandogya from "../assets/manuscript/up-chandogya.webp?url";
import upKatha from "../assets/manuscript/up-katha.webp?url";
import upMundaka from "../assets/manuscript/up-mundaka.webp?url";
import { esc } from "../render";
import { memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, PlateSpec } from "./types";

/**
 * What each plate says where it heads a group of a collection's page (inline HTML): of the Maṇḍala or the Upaniṣads
 * it opens, and the Family Books' plate of all six of them. Each work's own summary stands on its row.
 */
const BLURBS = {
  agni: "Opens with Madhucchandas’s invocation of Agni (1.1) and gathers cycles by Gotama, Kutsa, Kakṣīvat, Agastya, and Dīrghatamas—including Indra’s slaying of Vṛtra (1.32), the Dawn hymns to Uṣas (1.113), and the cosmic riddle hymn Asya Vāmasya (1.164).",
  indra: "The oldest core of the Rigveda, preserved by six priestly lineages—Gṛtsamada, Viśvāmitra, Vāmadeva, Atri, Bharadvāja, and Vasiṣṭha—from the Gāyatrī (3.62.10) to Varuṇa’s prayers (7.86).",
  soma: "Dedicated wholly to Soma Pavamāna—the sacred plant pressed on stones and clarifying in radiant streams through the sheep’s-wool filter into the wooden vats of the sacrifice.",
  dawn: "The youngest and most diverse Maṇḍala: dialogues (Yama and Yamī 10.10, Purūravas and Urvaśī 10.95), the Gambler’s Lament (10.34), wedding and funeral hymns (10.14–18, 10.85), Puruṣasūkta (10.90), Hiraṇyagarbha (10.121), Vāc (10.125), and the Creation Hymn Nāsadīya (10.129).",
  katha: "Three concise, luminous Upaniṣads—Kena, Kaṭha, and Muṇḍaka—tracing the inquiry from Vedic ritual into the imperishable Self, paired with Friedrich Max Müller’s Oxford translations and footnotes.",
  chandogya: "One of the two great early prose Upaniṣads (Sāmaveda), complete across all eight Prapāṭhakas—from meditation on Oṃ and Śāṇḍilya’s Vidyā to Satyakāma Jābāla, Uddālaka Āruṇi’s ‘Tat tvam asi’, and Indra’s study with Prajāpati.",
} as const;

const RV_PLATES: Readonly<Record<"agni" | "indra" | "soma" | "dawn", PlateSpec>> = {
  agni: {
    src: rvAgni,
    alt: "Monochrome Indian woodblock engraving of a tiered Vedic brick fire altar with rising sacred flames, ritual ladles, and lotus buds under a crescent moon",
    rubric: "Ṛgveda · Agni & the Sacred Fire",
  },
  indra: {
    src: rvIndra,
    alt: "Monochrome Indian woodblock engraving of Indra's radiant diamond vajra above parted mountain peaks and flowing Vedic rivers entering lotus waves",
    rubric: "Ṛgveda · The Family Books (Maṇḍalas II–VII)",
  },
  soma: {
    src: rvSoma,
    alt: "Monochrome Indian woodblock engraving of mountain Soma stalks and pressing stones pouring a braided stream into a carved lotus vat beneath moon and stars",
    rubric: "Ṛgveda · Maṇḍala IX · Soma Pavamāna",
  },
  dawn: {
    src: rvDawn,
    alt: "Monochrome Indian woodblock engraving of a twelve-spoked solar wheel rising over primordial cosmic waters and blooming lotuses",
    rubric: "Ṛgveda · Maṇḍala X · Dawn & Cosmogony",
  },
};

const GITA_PLATES: Readonly<Record<"kurukshetra" | "vishvarupa" | "ashvattha", PlateSpec>> = {
  kurukshetra: {
    src: gitaKurukshetra,
    alt: "Monochrome Indian woodblock engraving of a classical war chariot with spoked wheel, pennant, unstrung bow, and conch shell resting on the plain of Kurukṣetra",
    rubric: "Chapters 1–6 · Kurukṣetra & Karma Yoga",
    blurb: "Eighteen chapters of dialogue between Arjuna and Krishna on the field of Kurukṣetra, in Devanagari and IAST alongside Annie Besant’s English.",
  },
  vishvarupa: {
    src: gitaVishvarupa,
    alt: "Monochrome Indian woodblock engraving of a symmetrical cosmic lotus wheel surrounded by sun, crescent moon, mountains, rivers, and radiating beams",
    rubric: "Chapters 7–12 · Bhakti & the Cosmic Form",
  },
  ashvattha: {
    src: gitaAshvattha,
    alt: "Monochrome Indian woodblock engraving of the inverted cosmic Aśvattha banyan tree with roots rising into clouds and leafy branches descending over a lotus pond",
    rubric: "Chapters 13–18 · Field, Qualities & Renunciation",
  },
};

const UPANISHAD_PLATES: Readonly<Record<"katha" | "mundaka" | "chandogya", PlateSpec>> = {
  katha: {
    src: upKatha,
    alt: "Monochrome Indian woodblock engraving of a tiered Vedic brick fire altar with three calm flames on a pillared terrace beside a spoked chariot wheel under Himalayan ridges and a crescent moon",
    rubric: "Verse Upaniṣads · Kena, Kaṭha & Muṇḍaka",
    frame: "unframed",
  },
  mundaka: {
    src: upMundaka,
    alt: "Monochrome Indian woodblock engraving of two birds perched on a sacred pīpal tree—one tasting fruit, one watching in stillness—above a bow, arrow, and lotus pond",
    rubric: "Upaniṣad · Higher & Lower Knowledge",
    frame: "unframed",
  },
  chandogya: {
    src: upChandogya,
    alt: "Monochrome Indian woodblock engraving of an ancient banyan tree with aerial roots on a riverbank, a split fig on a lotus leaf revealing tiny seeds, and winding rivers flowing into ocean waves",
    rubric: "Sāmaveda · Chāndogya Upaniṣad (Prapāṭhakas I–VIII)",
    frame: "unframed",
  },
};

function upanishadRealm(slug?: string): "agni" | "dawn" | "soma" | "index" {
  if (slug?.startsWith("chandogya-")) return "soma";
  if (slug === "kena" || slug === "mundaka") return "dawn";
  if (slug === "katha") return "agni";
  return "index";
}

function rigvedaRealm(slug?: string): "agni" | "indra" | "soma" | "dawn" | "index" {
  const m = /^mandala-(\d+)$/.exec(slug ?? "");
  if (!m) return "index";
  const n = Number(m[1]);
  if (n === 1 || n === 8) return "agni";
  if (n >= 2 && n <= 7) return "indra";
  if (n === 9) return "soma";
  if (n === 10) return "dawn";
  return "index";
}

function gitaRealm(workSlug?: string): "kurukshetra" | "vishvarupa" | "ashvattha" | "index" {
  const m = /^bhagavad-gita-(\d+)$/.exec(workSlug ?? "");
  if (!m) return "index";
  const ch = Number(m[1]);
  if (ch <= 6) return "kurukshetra";
  if (ch <= 12) return "vishvarupa";
  return "ashvattha";
}

const loadSanskritCss = memoizeCssLoader(() => import("../manuscript-sanskrit.css"));
const renderSanskritTailpiece = (workTitle: string): string => renderExplicitHtml(`॥ iti · ${esc(workTitle)} ॥`);

/** The edition of each collection, by collection id. */
export const sanskritEditions: Readonly<Record<"rigveda" | "gita" | "upanishads", EditionVisuals>> = {
  rigveda: {
    theme: "sanskrit",
    sectionAttr: "realm",
    loadCss: loadSanskritCss,
    resolveSection: (_col, slug) => rigvedaRealm(slug),
    plateForWork: (_col, slug) => {
      const key = rigvedaRealm(slug);
      return key === "index" ? undefined : RV_PLATES[key];
    },
    // The plates head the collection's groups; their blurbs are the Maṇḍalas' intros.
    plateForCollection: () => undefined,
    groupsForCollection: (col) => (col === "rigveda"
      ? [
          { id: "mandala-1", title: "Maṇḍala I", section: "agni", plate: { ...RV_PLATES.agni, blurb: BLURBS.agni }, match: (slug: string) => slug === "mandala-1" },
          {
            id: "family-books", title: "Maṇḍalas II–VII", section: "indra", plate: { ...RV_PLATES.indra, blurb: BLURBS.indra },
            match: (slug: string) => /^mandala-[2-7]$/.test(slug),
          },
          { id: "mandala-8", title: "Maṇḍala VIII", section: "agni", match: (slug: string) => slug === "mandala-8" },
          { id: "mandala-9", title: "Maṇḍala IX", section: "soma", plate: { ...RV_PLATES.soma, blurb: BLURBS.soma }, match: (slug: string) => slug === "mandala-9" },
          { id: "mandala-10", title: "Maṇḍala X", section: "dawn", plate: { ...RV_PLATES.dawn, blurb: BLURBS.dawn }, match: (slug: string) => slug === "mandala-10" },
        ]
      : undefined),
    renderDivider: noDivider,
    renderTailpiece: renderSanskritTailpiece,
  },
  gita: {
    theme: "sanskrit",
    sectionAttr: "realm",
    loadCss: loadSanskritCss,
    resolveSection: (_col, slug) => gitaRealm(slug),
    plateForWork: (_col, slug) => {
      const key = gitaRealm(slug);
      return key === "index" ? undefined : GITA_PLATES[key];
    },
    plateForCollection: (col) => (col === "gita" ? { ...GITA_PLATES.kurukshetra, rubric: "Mahābhārata · Bhīṣmaparvan" } : undefined),
    renderDivider: noDivider,
    renderTailpiece: renderSanskritTailpiece,
  },
  upanishads: {
    theme: "sanskrit",
    sectionAttr: "realm",
    loadCss: loadSanskritCss,
    resolveSection: (_col, slug) => upanishadRealm(slug),
    plateForWork: (_col, slug) => {
      if (slug?.startsWith("chandogya-")) return UPANISHAD_PLATES.chandogya;
      if (slug === "kena" || slug === "mundaka") return UPANISHAD_PLATES.mundaka;
      if (slug === "katha") return UPANISHAD_PLATES.katha;
      return undefined;
    },
    // The plates head the collection's two groups; their blurbs are the two groups' intros.
    plateForCollection: () => undefined,
    groupsForCollection: (col) => (col === "upanishads"
      ? [
          {
            id: "verse-upanishads", title: "Verse Upaniṣads", section: "agni", plate: { ...UPANISHAD_PLATES.katha, blurb: BLURBS.katha },
            match: (slug: string) => !slug.startsWith("chandogya-"),
          },
          {
            id: "chandogya", title: "Chāndogya Upaniṣad", section: "soma", plate: { ...UPANISHAD_PLATES.chandogya, blurb: BLURBS.chandogya },
            match: (slug: string) => slug.startsWith("chandogya-"),
          },
        ]
      : undefined),
    renderDivider: noDivider,
    renderTailpiece: renderSanskritTailpiece,
  },
};
