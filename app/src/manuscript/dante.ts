// Dante’s Trecento manuscript theme and Botticelli’s Map of Hell.
import histBotticelliHell from "../assets/manuscript/hist/hist-dante-botticelli-hell.webp?url";
import { esc } from "../render";
import { decorateOpeningInitial, decorateTercetInitials, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HeadSpec, WitnessSpec } from "./types";

const CANTICA_HEADS = {
  inferno: {
    rubric: "Cantica Prima · Inferno",
    blurb: "Dante, lost in a dark wood in the spring of 1300, is led by Virgil down through the nine circles of Hell, where the damned suffer according to their sins, to Lucifer at the center of the earth.",
  },
  purgatorio: {
    rubric: "Cantica Seconda · Purgatorio",
    blurb: "Virgil and Dante climb the mountain of Purgatory, where souls are cleansed of the seven deadly sins terrace by terrace, to the Earthly Paradise at its summit; there Virgil leaves Dante to Beatrice.",
  },
  paradiso: {
    rubric: "Cantica Terza · Paradiso",
    blurb: "Beatrice leads Dante up through the nine heavens of the planets, the fixed stars and the Primum Mobile to the Empyrean, where Saint Bernard prays to the Virgin for his vision of God.",
  },
} as const satisfies Record<string, HeadSpec>;

const BOTTICELLI_HELL_WITNESS: Omit<WitnessSpec, "workSlug"> = {
  id: "dante-botticelli-hell",
  shelfmark: "Biblioteca Apostolica Vaticana, Reg. lat. 1896 (c. 1480–1495)",
  title: "Sandro Botticelli, Map of Hell (La Carta dell’Inferno, c. 1480–1495)",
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
  groupsForCollection: (col) => (col === "dante"
    ? CANTICHE.map(([cantica, title]) => ({
        id: cantica,
        title,
        section: cantica,
        match: (slug: string) => slug.startsWith(`${cantica}-`),
        head: CANTICA_HEADS[cantica],
      }))
    : undefined),
  witnessesForWork: (slug) => {
    if (slug === "inferno-1" || slug === "inferno-11") return [{ ...BOTTICELLI_HELL_WITNESS, workSlug: slug }];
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
    // The opening initial replaces the first (even-ordinal) tercet's rubrication.
    textEl.querySelector(".ms-init")?.closest(".l")?.classList.remove("ms-tercet-a");
  },
};
