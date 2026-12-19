// Dante Trecento manuscript & 1491 Venetian woodcut edition visuals (13-plate narrative cycle + Botticelli Map of Hell).
import histBotticelliHell from "../assets/manuscript/hist/hist-dante-botticelli-hell.webp?url";
import infCocytus from "../assets/manuscript/inf-cocytus.webp?url";
import infDis from "../assets/manuscript/inf-dis.webp?url";
import infMalebolge from "../assets/manuscript/inf-malebolge.webp?url";
import infUpper from "../assets/manuscript/inf-upper.webp?url";
import infernoWoodcut from "../assets/manuscript/inferno.webp?url";
import parEagle from "../assets/manuscript/par-eagle.webp?url";
import parLadder from "../assets/manuscript/par-ladder.webp?url";
import parSpheres from "../assets/manuscript/par-spheres.webp?url";
import paradisoWoodcut from "../assets/manuscript/paradiso.webp?url";
import purgEden from "../assets/manuscript/purg-eden.webp?url";
import purgFire from "../assets/manuscript/purg-fire.webp?url";
import purgGate from "../assets/manuscript/purg-gate.webp?url";
import purgatorioWoodcut from "../assets/manuscript/purgatorio.webp?url";
import { esc } from "../render";
import { decorateOpeningInitial, decorateTercetInitials, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HistoricalFigureSpec, PlateSpec } from "./types";

/** The cantiche's plates: the headings of the collection's three groups, and the plates of the cantos that open each. */
const CANTICA_PLATES: Readonly<Record<"inferno" | "purgatorio" | "paradiso", PlateSpec>> = {
  inferno: {
    src: infernoWoodcut,
    alt: "Venetian-style woodcut of Dante at the edge of the dark forest facing the leopard, lion, and she-wolf before the flaming gate",
    rubric: "Cantica Prima · Inferno",
    blurb: "Dante, lost in a dark wood in the spring of 1300, is led by Virgil down through the nine circles of Hell, where the damned suffer according to their sins, to Lucifer at the centre of the earth.",
  },
  purgatorio: {
    src: purgatorioWoodcut,
    alt: "Venetian-style woodcut of the seven-terraced mountain of Purgatory rising from the sea beneath four bright stars",
    rubric: "Cantica Seconda · Purgatorio",
    blurb: "Virgil and Dante climb the mountain of Purgatory, where souls are cleansed of the seven deadly sins terrace by terrace, to the Earthly Paradise at its summit; there Virgil leaves Dante to Beatrice.",
  },
  paradiso: {
    src: paradisoWoodcut,
    alt: "Venetian-style woodcut of the concentric celestial spheres encircling the radiant mystic white rose",
    rubric: "Cantica Terza · Paradiso",
    blurb: "Beatrice leads Dante up through the nine heavens of the planets, the fixed stars and the Primum Mobile to the Empyrean, where Saint Bernard prays to the Virgin for his vision of God.",
  },
};

const WORK_PLATES = {
  infSelva: CANTICA_PLATES.inferno,
  infUpper: {
    src: infUpper,
    alt: "Venetian-style woodcut of Dante and Virgil watching Charon ferry souls across the Acheron toward the seven-walled castle of Limbo beneath swirling winds",
    rubric: "Inferno IV–VIII · Limbo & Upper Hell",
  },
  infDis: {
    src: infDis,
    alt: "Venetian-style woodcut of Dante and Virgil before the flaming iron towers, open burning tombs, and gnarled thorn-wood of the City of Dis",
    rubric: "Inferno IX–XVI · The City of Dis",
  },
  infMalebolge: {
    src: infMalebolge,
    alt: "Venetian-style woodcut of winged Geryon gliding above the concentric arched stone trenches of Malebolge as Dante and Virgil look down from a bridge",
    rubric: "Inferno XVII–XXX · Malebolge",
  },
  infCocytus: {
    src: infCocytus,
    alt: "Venetian-style woodcut of Dante and Virgil approaching the fractured ice of frozen Lake Cocytus ringed by towering cliffs around six-winged Lucifer",
    rubric: "Inferno XXXI–XXXIV · Frozen Cocytus",
  },
  purgShore: CANTICA_PLATES.purgatorio,
  purgGate: {
    src: purgGate,
    alt: "Venetian-style woodcut of Dante and Virgil climbing three marble steps toward the Gate of Purgatory guarded by a winged angel with two crossed keys",
    rubric: "Purgatorio IX–XVII · The Gate & Lower Cornices",
  },
  purgFire: {
    src: purgFire,
    alt: "Venetian-style woodcut of Dante and Virgil ascending a steep cliff staircase toward the purifying wall of fire beneath sun and crescent moon",
    rubric: "Purgatorio XVIII–XXVII · Upper Terraces & Wall of Fire",
  },
  purgEden: {
    src: purgEden,
    alt: "Venetian-style woodcut of the Earthly Paradise beside the stream of Lethe, with seven tall lit candlesticks trailing bands of light before a griffin-drawn triumphal chariot",
    rubric: "Purgatorio XXVIII–XXXIII · The Earthly Paradise",
  },
  parSpheres: {
    src: parSpheres,
    alt: "Venetian-style woodcut of the planetary spheres of Paradiso encircling a radiant solar crown of twelve interlocking stars framed by winged clouds",
    rubric: "Paradiso I–XIII · The Planetary Spheres",
  },
  parEagle: {
    src: parEagle,
    alt: "Venetian-style woodcut of the Imperial Eagle of Jupiter formed of clustered stars soaring within the radiant Cross of Mars",
    rubric: "Paradiso XIV–XX · Cross of Mars & Eagle of Jupiter",
  },
  parLadder: {
    src: parLadder,
    alt: "Venetian-style woodcut of the golden celestial ladder of Saturn ascending through scalloped clouds and nine fiery angelic rings toward a blazing star",
    rubric: "Paradiso XXI–XXIX · Ladder of Saturn & Fixed Stars",
  },
  parRose: CANTICA_PLATES.paradiso,
} as const satisfies Record<string, PlateSpec>;

const BOTTICELLI_HELL_BASE: Omit<HistoricalFigureSpec, "workSlug" | "cite"> = {
  id: "dante-botticelli-hell",
  inColophon: true,
  title: "Sandro Botticelli, Map of Hell (La Carta dell’Inferno, c. 1480–1495)",
  summary: "Botticelli’s Map of Hell — cross-section of the nine circles (c. 1480–1495)",
  caption: "Sandro Botticelli’s parchment cross-section of the Inferno, showing the funnel-shaped abyss descending from the dark wood and Limbo through the walls of Dis, the ten pouches of Malebolge, and the frozen pit of Cocytus at the earth’s center.",
  credit: "Sandro Botticelli, Codex Reg. lat. 1896, Biblioteca Apostolica Vaticana · Public domain via Wikimedia Commons.",
  src: histBotticelliHell,
  alt: "Sandro Botticelli's Renaissance parchment diagram showing Dante's Inferno as a vast terraced funnel descending through nine circles to Lucifer in frozen Cocytus",
  kind: "color",
};

function parseCanto(slug?: string): { cantica: "inferno" | "purgatorio" | "paradiso" | "index"; canto: number } {
  const m = /^(inferno|purgatorio|paradiso)-(\d+)$/.exec(slug ?? "");
  if (m) return { cantica: m[1] as "inferno" | "purgatorio" | "paradiso", canto: Number(m[2]) };
  return { cantica: "index", canto: 0 };
}

function resolveDanteSection(_col?: string, slug?: string): string {
  const { cantica, canto } = parseCanto(slug);
  if (cantica === "inferno" && canto >= 31) return "cocytus";
  if (cantica === "purgatorio" && canto >= 28) return "eden";
  if (cantica === "paradiso" && canto >= 30) return "empyrean";
  return cantica;
}

function dantePlateForWork(_col?: string, slug?: string): PlateSpec | undefined {
  const { cantica, canto } = parseCanto(slug);
  if (cantica === "inferno") {
    if (canto <= 3) return WORK_PLATES.infSelva;
    if (canto <= 8) return WORK_PLATES.infUpper;
    if (canto <= 16) return WORK_PLATES.infDis;
    if (canto <= 30) return WORK_PLATES.infMalebolge;
    return WORK_PLATES.infCocytus;
  }
  if (cantica === "purgatorio") {
    if (canto <= 8) return WORK_PLATES.purgShore;
    if (canto <= 17) return WORK_PLATES.purgGate;
    if (canto <= 27) return WORK_PLATES.purgFire;
    return WORK_PLATES.purgEden;
  }
  if (cantica === "paradiso") {
    if (canto <= 13) return WORK_PLATES.parSpheres;
    if (canto <= 20) return WORK_PLATES.parEagle;
    if (canto <= 29) return WORK_PLATES.parLadder;
    return WORK_PLATES.parRose;
  }
  return undefined;
}

const CANTICHE = [["inferno", "Inferno"], ["purgatorio", "Purgatorio"], ["paradiso", "Paradiso"]] as const;

export const danteEdition: EditionVisuals = {
  theme: "dante",
  sectionAttr: "cantica",
  loadCss: memoizeCssLoader(() => import("../manuscript-dante.css")),
  resolveSection: resolveDanteSection,
  headingForWork: (_slug, title, abbr) => ({
    kicker: `Dante Alighieri · ${abbr}`,
    title: title.replace(" ", " · Canto "),
    running: title,
  }),
  plateForWork: dantePlateForWork,
  // The cantiche's plates head the collection's groups.
  plateForCollection: () => undefined,
  groupsForCollection: (col) => (col === "dante"
    ? CANTICHE.map(([cantica, title]) => ({
        id: cantica,
        title,
        section: cantica,
        match: (slug: string) => slug.startsWith(`${cantica}-`),
        plate: CANTICA_PLATES[cantica],
      }))
    : undefined),
  figuresForWork: (slug) => {
    if (slug === "inferno-11") return [{ ...BOTTICELLI_HELL_BASE, workSlug: slug, cite: "11.16" }];
    if (slug === "inferno-1") return [{ ...BOTTICELLI_HELL_BASE, workSlug: slug }];
    return [];
  },
  renderDivider: noDivider,
  renderTailpiece: (workTitle, section) => renderExplicitHtml(`Explicit ${esc(workTitle)}`, {
    mark: section === "paradiso" || section === "empyrean" ? "sun"
      : section === "purgatorio" || section === "eden" ? "diamond" : "star",
  }),
  decorateText: (textEl, workSlug) => {
    decorateTercetInitials(textEl);
    if (parseCanto(workSlug).cantica === "index") return;
    decorateOpeningInitial(textEl, { selector: ".stanza:first-child .l:first-child" });
    // The opening uncial replaces the first (even-ordinal) tercet's rubrication.
    textEl.querySelector(".ms-init")?.closest(".l")?.classList.remove("ms-tercet-a");
  },
};
