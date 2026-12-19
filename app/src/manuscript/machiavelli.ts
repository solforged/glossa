// Machiavelli Cinquecento Florentine & Roman humanist press edition (1521 Giunta & 1532 Antonio Blado lineage),
// plus five historical tactical diagrams for Dell'arte della guerra.
import histBattalion from "../assets/manuscript/hist/hist-mach-battalion.webp?url";
import histBattle from "../assets/manuscript/hist/hist-mach-battle.webp?url";
import histCamp from "../assets/manuscript/hist/hist-mach-camp.webp?url";
import histHorns from "../assets/manuscript/hist/hist-mach-horns.webp?url";
import histSquare from "../assets/manuscript/hist/hist-mach-square.webp?url";
import { esc } from "../render";
import { memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HeadSpec, WitnessSpec } from "./types";

const HEADS = {
  principe: {
    rubric: "Il Principe · Florentine Statecraft",
    blurb: "Written in 1513 at Sant’Andrea in Percussina and printed in Rome by Antonio Blado (1532): how principalities are won, held, and defended by one’s own arms and virtù.",
  },
  arte: {
    rubric: "Dell’arte della guerra · Orti Oricellari",
    blurb: "Printed by the Giunti in Florence (1521): Fabrizio Colonna’s seven-book dialogue on citizen militia, Roman battle order, marching squares, and fortified encampments, with five historical diagrams.",
  },
  discorsi1: {
    rubric: "Discorsi sopra la prima deca di Tito Livio",
    blurb: "<i>Discorsi sopra la prima deca di Tito Livio</i>: Machiavelli’s discourses on the first ten books of Livy’s history of Rome, written in the 1510s and printed in 1531, after his death. Book I is what Rome did within the city, Book II how it grew its empire, Book III how single men made it great. The Italian is Mario Martelli’s text; the English is Ninian Hill Thomson’s translation of 1883, which leaves out the dedication.",
  },
} as const satisfies Record<string, HeadSpec>;

const ARTE_WITNESSES: readonly WitnessSpec[] = [
  {
    id: "mach-arte-battalion",
    shelfmark: "Opere di Niccolò Machiavelli, vol. II, p. 251 (after Giunta, 1521)",
    workSlug: "arte-della-guerra",
    title: "Figure I · Battalion Marching & Doubling Ranks (Book II)",
    caption: "Historical typographic plan illustrating Fabrizio’s method of marching an ordinary battalion in five-man files and doubling ranks to turn the pikes toward either flank (o = shield-bearers, n = pikemen, C = centurions).",
    credit: "After the 1521 Giunta diagrams, Opere di Niccolò Machiavelli, vol. II, p. 251 · Public domain via Wikimedia Commons.",
    src: histBattalion,
    alt: "Historical typographic tactical diagram showing Machiavelli's infantry battalion marching in column and doubling ranks on the flank",
    kind: "monochrome",
  },
  {
    id: "mach-arte-horns",
    shelfmark: "Opere di Niccolò Machiavelli, vol. II, p. 259 (after Giunta, 1521)",
    workSlug: "arte-della-guerra",
    cite: "2.21",
    title: "Figure II · Horned Battalion & Hollow Square (Book II)",
    caption: "How a single battalion deploys with two projecting wings (due corna) to shelter artillery or baggage, and closes into a hollow square (con piazza in mezzo) when surrounded.",
    credit: "After the 1521 Giunta diagrams, Opere di Niccolò Machiavelli, vol. II, p. 259 · Public domain via Wikimedia Commons.",
    src: histHorns,
    alt: "Historical typographic tactical diagram showing a horned infantry battalion and a hollow square formation with central piazza",
    kind: "monochrome",
  },
  {
    id: "mach-arte-battle",
    shelfmark: "Opere di Niccolò Machiavelli, vol. II, pp. 280–281 (after Giunta, 1521)",
    workSlug: "arte-della-guerra",
    cite: "3.8",
    title: "Figure III · Full Consular Army in Order of Battle (Book III)",
    caption: "Machiavelli’s model Roman-inspired order of battle combining two regiments (battaglioni) in three lines, flanked by heavy men-at-arms (r), light horse (e), pikemen, and forward artillery (θ) with the baggage train (Carriaggi) behind.",
    credit: "After the 1521 Giunta diagrams, Opere di Niccolò Machiavelli, vol. II, pp. 280–281 · Public domain via Wikimedia Commons.",
    src: histBattle,
    alt: "Historical typographic diagram of Machiavelli's full consular army drawn up in three lines with cavalry flanks and artillery",
    kind: "monochrome",
  },
  {
    id: "mach-arte-square",
    shelfmark: "Opere di Niccolò Machiavelli, vol. II, p. 324 (after Giunta, 1521)",
    workSlug: "arte-della-guerra",
    cite: "5.1",
    title: "Figure IV · Hollow Marching Square (Book V)",
    caption: "The quadrangular marching formation for moving safely through hostile territory, enclosing the baggage train (Carriaggi) and unarmed followers inside four armed faces able to meet attack from any direction.",
    credit: "After the 1521 Giunta diagrams, Opere di Niccolò Machiavelli, vol. II, p. 324 · Public domain via Wikimedia Commons.",
    src: histSquare,
    alt: "Historical typographic diagram of Machiavelli's hollow square marching army with baggage train protected in the center",
    kind: "monochrome",
  },
  {
    id: "mach-arte-camp",
    shelfmark: "Opere di Niccolò Machiavelli, vol. II, p. 333 (engraved 1782 after Giunta, 1521)",
    workSlug: "arte-della-guerra",
    cite: "6.3",
    title: "Figure V · Plan of the Fortified Roman Encampment (Book VI)",
    caption: "Engraved plan of Fabrizio’s standardized square Roman encampment for 24,000 infantry and 2,000 horse, showing the via capitanea, via traversa, central Piazza, provisions (munizioni da vivere), armory, artillery ramparts, and four gates.",
    credit: "Engraved by Gio. Canocchi (1782) after the 1521 Giunta camp layout, Opere di Niccolò Machiavelli, vol. II, p. 333 · Public domain via Wikimedia Commons.",
    src: histCamp,
    alt: "18th-century copperplate engraving of Machiavelli's fortified square Roman military encampment with tents, streets, central piazza, and perimeter artillery",
    kind: "monochrome",
  },
];

function resolveMachiavelliSection(_col?: string, slug?: string): "principe" | "arte" | "discorsi" | "index" {
  if (slug === "arte-della-guerra") return "arte";
  if (slug?.startsWith("discorsi")) return "discorsi";
  if (slug === "principe") return "principe";
  return "index";
}

export const machiavelliEdition: EditionVisuals = {
  theme: "machiavelli",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-machiavelli.css")),
  resolveSection: resolveMachiavelliSection,
  groupsForCollection: (col) => (col === "machiavelli"
    ? [
        {
          id: "principe",
          title: "Il Principe",
          section: "principe",
          match: (slug) => slug === "principe",
          head: HEADS.principe,
        },
        {
          id: "arte",
          title: "Dell’arte della guerra",
          section: "arte",
          match: (slug) => slug === "arte-della-guerra",
          head: HEADS.arte,
        },
        {
          id: "discorsi",
          title: "Discorsi",
          section: "discorsi",
          match: (slug) => slug.startsWith("discorsi"),
          head: HEADS.discorsi1,
        },
      ]
    : undefined),
  witnessesForWork: (slug) => (slug === "arte-della-guerra" ? ARTE_WITNESSES : []),
  renderDivider: noDivider,
  renderTailpiece: (workTitle) => renderExplicitHtml(`FINIS · ${esc(workTitle)}`),
};
