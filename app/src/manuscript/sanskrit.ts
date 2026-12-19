// Sanskrit reader: the Ṛgveda, Bhagavadgītā, and Principal Upaniṣads.
import { esc } from "../render";
import { memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HeadSpec } from "./types";

const BLURBS = {
  agni: "Opens with Madhucchandas’s invocation of Agni (1.1) and gathers cycles by Gotama, Kutsa, Kakṣīvat, Agastya, and Dīrghatamas—including Indra’s slaying of Vṛtra (1.32), the Dawn hymns to Uṣas (1.113), and the cosmic riddle hymn Asya Vāmasya (1.164).",
  indra: "The oldest core of the Rigveda, preserved by six priestly lineages—Gṛtsamada, Viśvāmitra, Vāmadeva, Atri, Bharadvāja, and Vasiṣṭha—from the Gāyatrī (3.62.10) to Varuṇa’s prayers (7.86).",
  soma: "Dedicated wholly to Soma Pavamāna—the sacred plant pressed on stones and clarifying in radiant streams through the sheep’s-wool filter into the wooden vats of the sacrifice.",
  dawn: "The youngest and most diverse Maṇḍala: dialogues (Yama and Yamī 10.10, Purūravas and Urvaśī 10.95), the Gambler’s Lament (10.34), wedding and funeral hymns (10.14–18, 10.85), Puruṣasūkta (10.90), Hiraṇyagarbha (10.121), Vāc (10.125), and the Creation Hymn Nāsadīya (10.129).",
  katha: "Three concise, luminous Upaniṣads—Kena, Kaṭha, and Muṇḍaka—tracing the inquiry from Vedic ritual into the imperishable Self, paired with Friedrich Max Müller’s Oxford translations and footnotes.",
  chandogya: "One of the two great early prose Upaniṣads (Sāmaveda), complete across all eight Prapāṭhakas—from meditation on Oṃ and Śāṇḍilya’s Vidyā to Satyakāma Jābāla, Uddālaka Āruṇi’s ‘Tat tvam asi’, and Indra’s study with Prajāpati.",
} as const;

const RV_HEADS = {
  agni: {
    rubric: "Ṛgveda · Agni & the Sacred Fire",
    blurb: BLURBS.agni,
  },
  indra: {
    rubric: "Ṛgveda · The Family Books (Maṇḍalas II–VII)",
    blurb: BLURBS.indra,
  },
  soma: {
    rubric: "Ṛgveda · Maṇḍala IX · Soma Pavamāna",
    blurb: BLURBS.soma,
  },
  dawn: {
    rubric: "Ṛgveda · Maṇḍala X · Dawn & Cosmogony",
    blurb: BLURBS.dawn,
  },
} as const satisfies Record<string, HeadSpec>;

const GITA_HEADS = {
  kurukshetra: {
    rubric: "Mahābhārata · Bhīṣmaparvan",
    blurb: "Eighteen chapters of dialogue between Arjuna and Krishna on the field of Kurukṣetra, in Devanagari and IAST alongside Annie Besant’s English.",
  },
} as const satisfies Record<string, HeadSpec>;

const UPANISHAD_HEADS = {
  katha: {
    rubric: "Verse Upaniṣads · Kena, Kaṭha & Muṇḍaka",
    blurb: BLURBS.katha,
  },
  chandogya: {
    rubric: "Sāmaveda · Chāndogya Upaniṣad (Prapāṭhakas I–VIII)",
    blurb: BLURBS.chandogya,
  },
} as const satisfies Record<string, HeadSpec>;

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
    groupsForCollection: (col) => (col === "rigveda"
      ? [
          { id: "mandala-1", title: "Maṇḍala I", section: "agni", head: RV_HEADS.agni, match: (slug: string) => slug === "mandala-1" },
          {
            id: "family-books", title: "Maṇḍalas II–VII", section: "indra", head: RV_HEADS.indra,
            match: (slug: string) => /^mandala-[2-7]$/.test(slug),
          },
          { id: "mandala-8", title: "Maṇḍala VIII", section: "agni", match: (slug: string) => slug === "mandala-8" },
          { id: "mandala-9", title: "Maṇḍala IX", section: "soma", head: RV_HEADS.soma, match: (slug: string) => slug === "mandala-9" },
          { id: "mandala-10", title: "Maṇḍala X", section: "dawn", head: RV_HEADS.dawn, match: (slug: string) => slug === "mandala-10" },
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
    headForCollection: (col) => (col === "gita" ? GITA_HEADS.kurukshetra : undefined),
    renderDivider: noDivider,
    renderTailpiece: renderSanskritTailpiece,
  },
  upanishads: {
    theme: "sanskrit",
    sectionAttr: "realm",
    loadCss: loadSanskritCss,
    resolveSection: (_col, slug) => upanishadRealm(slug),
    groupsForCollection: (col) => (col === "upanishads"
      ? [
          {
            id: "verse-upanishads", title: "Verse Upaniṣads", section: "agni", head: UPANISHAD_HEADS.katha,
            match: (slug: string) => !slug.startsWith("chandogya-"),
          },
          {
            id: "chandogya", title: "Chāndogya Upaniṣad", section: "soma", head: UPANISHAD_HEADS.chandogya,
            match: (slug: string) => slug.startsWith("chandogya-"),
          },
        ]
      : undefined),
    renderDivider: noDivider,
    renderTailpiece: renderSanskritTailpiece,
  },
};
