// Ancient Greek manuscript theme — terracotta for verse and slate for the Stoa.
import grcAnna from "../assets/manuscript/grc-anna.webp?url";
import grcEpictetus from "../assets/manuscript/grc-epictetus.webp?url";
import grcHerodotus from "../assets/manuscript/grc-herodotus.webp?url";
import grcHesiod from "../assets/manuscript/grc-hesiod.webp?url";
import grcIliad from "../assets/manuscript/grc-iliad.webp?url";
import grcMarcus from "../assets/manuscript/grc-marcus.webp?url";
import grcOdyssey from "../assets/manuscript/grc-odyssey.webp?url";
import grcPindar from "../assets/manuscript/grc-pindar.webp?url";
import grcPlutarch from "../assets/manuscript/grc-plutarch.webp?url";
import grcThucydides from "../assets/manuscript/grc-thucydides.webp?url";
import grcXenophon from "../assets/manuscript/grc-xenophon.webp?url";
import histAlexios from "../assets/manuscript/hist/hist-grc-alexios-i.webp?url";
import histThucydidesMosaic from "../assets/manuscript/hist/hist-grc-thucydides-mosaic.webp?url";
import histTownleyIliad from "../assets/manuscript/hist/hist-grc-townley-iliad.webp?url";
import { esc } from "../render";
import { decorateOpeningInitial, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HistoricalFigureSpec, PlateSpec } from "./types";

const HISTORY_COLS = new Set(["herodotus", "thucydides", "xenophon", "diodorus", "strabo", "philo", "josephus", "plutarch"]);
const STOA_COLS = new Set(["plato", "aristotle", "epictetus", "marcus"]);

const PLATES = {
  iliad: {
    src: grcIliad,
    alt: "Classical Greek engraving inside a meander border showing beaked Achaean ships lined along the Trojan shore beneath Mount Ida, with a crested Corinthian helmet, Argive shield, and spear in the foreground",
    rubric: "Ὅμηρος · Ἰλιάς (Iliad)",
    blurb: "The Achaean ships on the shore at Troy.",
  },
  odyssey: {
    src: grcOdyssey,
    alt: "Classical Greek engraving inside a meander border of a black-prowed Greek pentekonter ship sailing past steep Aegean cliffs with leaping dolphins, crescent moon, and Athena's owl aloft",
    rubric: "Ὅμηρος · Ὀδύσσεια (Odyssey)",
    blurb: "A black-prowed ship passes the Aegean cliffs.",
  },
  hesiod: {
    src: grcHesiod,
    alt: "Classical Greek engraving of the Boeotian slopes of Mount Helicon beneath stars and crescent moon, with gnarled olive trees, wooden ox-plow, grain sheaves, and a laurel lyre beside a spring",
    rubric: "Ἡσίοδος · Ἔργα καὶ Ἡμέραι · Θεογονία",
    blurb: "Archaic Boeotian hexameter poetry from Mount Helicon: the birth of the gods in the Theogony and the farmer’s calendar of Works and Days.",
  },
  pindar: {
    src: grcPindar,
    alt: "Classical Greek engraving of a four-horse quadriga chariot racing between fluted Doric temple columns of Olympia beneath a seven-stringed kithara lyre and twin olive victory wreaths",
    rubric: "Πίνδαρος · Ἐπίνικοι (Victory Odes)",
    blurb: "Choral lyric odes celebrating victors at the Olympian, Pythian, Nemean, and Isthmian games.",
  },
  herodotus: {
    src: grcHerodotus,
    alt: "Classical Greek engraving uniting an Ionic Greek portico and trireme, an Egyptian obelisk with Nile palms and papyrus, Persian Persepolis bull columns, and an unrolled scroll",
    rubric: "Ἡρόδοτος · Ἱστορίαι (Histories)",
    blurb: "The complete nine books of Herodotus’s inquiry into the peoples of the Mediterranean, Egypt, and Persia, culminating in the Persian Wars.",
  },
  thucydides: {
    src: grcThucydides,
    alt: "Classical Greek engraving of the Athenian Acropolis and Parthenon with Long Walls descending to a harbor of triremes and foreground hoplite spears and shields",
    rubric: "Θουκυδίδης · Ἱστορίαι (The Peloponnesian War)",
    blurb: "All eight books of Thucydides’ austere history of Athens and Sparta, written as a possession for all time (κτῆμα ἐς αἰεί).",
  },
  xenophon: {
    src: grcXenophon,
    alt: "Classical Greek engraving of Greek hoplites in crested helmets climbing a rugged Anatolian mountain ridge and raising spears in triumph as the Black Sea appears on the horizon",
    rubric: "Ξενοφῶν · Ἑλληνικά · Ἀνάβασις",
    blurb: "Xenophon’s continuation of Thucydides in the Hellenica and the march of the Ten Thousand back to the sea in the Anabasis.",
  },
  plutarch: {
    src: grcPlutarch,
    alt: "Classical engraving of twin laureate portrait busts facing each other — a bearded Greek statesman and a Roman consul — flanking a laurel-wreathed stele and tied papyrus scrolls",
    rubric: "Πλούταρχος · Βίοι Παράλληλοι (Parallel Lives)",
    blurb: "All sixty-eight texts of Plutarch’s paired Greek and Roman biographies, weighing character, fortune, and statesmanship side by side.",
  },
  epictetus: {
    src: grcEpictetus,
    alt: "Classical Greek engraving of a fluted Greek stoa opening onto olive trees, with a lit terracotta oil lamp, a parted iron chain link, and a wooden writing tablet on a stone bench",
    rubric: "Ἐπίκτητος · Διατριβαί · Ἐγχειρίδιον",
    blurb: "The freedman Stoic’s Discourses and Handbook (Enchiridion) as recorded by his pupil Arrian at Nicopolis.",
  },
  marcus: {
    src: grcMarcus,
    alt: "Classical engraving of a Roman frontier military pavilion tent beside northern pines and a wide river under a starry night sky, with an open codex, stylus, and crested helmet on a camp table",
    rubric: "Μάρκος Αὐρήλιος · Τὰ εἰς ἑαυτόν (Meditations)",
    blurb: "Twelve books of private Stoic self-examination written in Greek on campaign along the Danube frontier.",
  },
  anna: {
    src: grcAnna,
    alt: "Byzantine copperplate engraving inside a vine-scroll border crowned by an imperial orb and cross: eleventh-century Hagia Sophia behind Constantinople's crenellated walls overlooking the Golden Horn and dromon ships",
    rubric: "Ἄννα Κομνηνή · Ἀλεξιάς (The Alexiad)",
    blurb: "The Byzantine princess Anna Komnene’s Atticizing Greek history of her father Emperor Alexios I Komnenos, the First Crusade, and the imperial court of Constantinople.",
  },
} as const satisfies Record<string, PlateSpec>;

const TOWNLEY_ILIAD_FIGURE: HistoricalFigureSpec = {
  id: "grc-townley-iliad",
  workSlug: "iliad-1",
  inColophon: true,
  title: "The Townley Homer — Iliad I.1–26 with Byzantine Scholia (Burney MS 86, fol. 1r, 1059 CE)",
  summary: "11th-century Byzantine Iliad manuscript (Townley Homer, BL Burney MS 86, fol. 1r)",
  caption: "Opening folio of the Townley Homer (dated 1059 CE), showing the first twenty-six lines of Iliad Book I (Μῆνιν ἄειδε θεὰ Πηληϊάδεω Ἀχιλῆος…) framed on three sides by dense medieval Greek marginal scholia preserving ancient Alexandrian commentary.",
  credit: "British Library, Burney MS 86, fol. 1r (1059 CE) · Public domain via Wikimedia Commons.",
  src: histTownleyIliad,
  alt: "Eleventh-century Byzantine parchment folio of Iliad Book 1 opening lines surrounded by dense Greek marginal scholia in British Library Burney MS 86",
  kind: "color",
};

const THUCYDIDES_MOSAIC_FIGURE: HistoricalFigureSpec = {
  id: "grc-thucydides-mosaic",
  workSlug: "thucydides-1",
  inColophon: true,
  title: "Roman Mosaic Portrait of Thucydides (ΘΟΥΚΥΔΙΔΗΣ, Gerasa, 3rd c. CE)",
  summary: "3rd-century Roman floor mosaic inscribed ΘΟΥΚΥΔΙΔΗΣ (Pergamon Museum)",
  caption: "Late-Roman floor mosaic panel from Gerasa (modern Jerash, Jordan), naming the Athenian historian in monumental Greek capitals (ΘΟΥΚΥΔΙΔΗΣ) above a garlanded portrait bust.",
  credit: "Roman mosaic from Gerasa, 3rd century CE, Pergamon Museum, Berlin · Public domain via Wikimedia Commons.",
  src: histThucydidesMosaic,
  alt: "Third-century Roman stone tesserae mosaic portrait of bearded Thucydides framed by garlands and inscribed THOUKYDIDES in Greek capitals",
  kind: "color",
};

const ALEXIOS_FIGURE_BASE: Omit<HistoricalFigureSpec, "workSlug"> = {
  id: "grc-alexios-komnenos",
  inColophon: true,
  title: "Emperor Alexios I Komnenos (Biblioteca Apostolica Vaticana, Vat. gr. 666, c. 1110–1118)",
  summary: "Contemporary Byzantine illumination of Emperor Alexios I Komnenos (Vat. gr. 666)",
  caption: "Early twelfth-century Constantinopolitan illumination on gold leaf portraying Anna Komnene’s father, Emperor Alexios I Komnenos (r. 1081–1118), in gold-embroidered imperial vestments and stemmed crown — painted during his lifetime for the Panoplia Dogmatica.",
  credit: "Biblioteca Apostolica Vaticana, MS Vat. gr. 666, fol. 2r · Public domain via Wikimedia Commons.",
  src: histAlexios,
  alt: "Twelfth-century Byzantine manuscript miniature on gold leaf showing Emperor Alexios I Komnenos standing in dark imperial robes patterned with gold fleurons and haloed crown",
  kind: "color",
};

function resolveGreekSection(col?: string, slug?: string): "archaic" | "history" | "stoa" | "byzantine" | "index" {
  if (col === "anna" || slug?.startsWith("alexiad")) return "byzantine";
  if (
    (col && STOA_COLS.has(col))
    || slug?.startsWith("politics")
    || slug === "athenian-constitution"
    || slug?.startsWith("nicomachean-ethics")
    || slug?.startsWith("eudemian-ethics")
    || slug?.startsWith("metaphysics")
    || slug?.startsWith("rhetoric")
    || slug === "poetics"
    || slug?.startsWith("economics")
    || slug?.startsWith("discourses")
    || slug === "enchiridion"
    || slug?.startsWith("meditations")
  ) return "stoa";
  if (
    (col && HISTORY_COLS.has(col))
    || slug?.startsWith("herodotus")
    || slug?.startsWith("thucydides")
    || slug?.startsWith("hellenica")
    || slug?.startsWith("anabasis")
    || slug?.startsWith("library-")
    || slug?.startsWith("geography-")
    || slug?.startsWith("against-flaccus")
    || slug?.startsWith("against-apion")
    || slug?.startsWith("plutarch")
  ) return "history";
  if (col && col !== "index") return "archaic";
  if (slug && slug !== "index") return "archaic";
  return "index";
}

function greekPlateForWork(col?: string, slug?: string): PlateSpec | undefined {
  if (slug?.startsWith("odyssey")) return PLATES.odyssey;
  if (slug?.startsWith("iliad") || col === "homer") return PLATES.iliad;
  if (col === "hesiod" || slug === "works-and-days" || slug === "theogony") return PLATES.hesiod;
  if (col === "pindar" || slug?.startsWith("olympian") || slug?.startsWith("pythian") || slug?.startsWith("nemean") || slug?.startsWith("isthmian")) return PLATES.pindar;
  if (col === "herodotus" || slug?.startsWith("herodotus")) return PLATES.herodotus;
  if (col === "thucydides" || slug?.startsWith("thucydides")) return PLATES.thucydides;
  if (col === "xenophon" || slug?.startsWith("hellenica") || slug?.startsWith("anabasis")) return PLATES.xenophon;
  if (col === "plutarch" || slug?.startsWith("plutarch")) return PLATES.plutarch;
  if (col === "epictetus" || slug?.startsWith("discourses") || slug === "enchiridion") return PLATES.epictetus;
  if (col === "marcus" || slug?.startsWith("meditations")) return PLATES.marcus;
  if (col === "anna" || slug?.startsWith("alexiad")) return PLATES.anna;
  return undefined;
}

export const greekEdition: EditionVisuals = {
  theme: "greek",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-greek.css")),
  resolveSection: resolveGreekSection,
  plateForWork: greekPlateForWork,
  plateForCollection: (col) => greekPlateForWork(col, col),
  groupsForCollection: (col) => (col === "homer"
    ? [
        { id: "iliad", title: "Iliad", section: "archaic", match: (slug) => slug.startsWith("iliad"), plate: PLATES.iliad },
        { id: "odyssey", title: "Odyssey", section: "archaic", match: (slug) => slug.startsWith("odyssey"), plate: PLATES.odyssey },
      ]
    : undefined),
  figuresForWork: (slug) => {
    if (slug === "iliad-1") return [TOWNLEY_ILIAD_FIGURE];
    if (slug === "thucydides-1") return [THUCYDIDES_MOSAIC_FIGURE];
    if (slug === "alexiad-prologue" || slug === "alexiad-1") return [{ ...ALEXIOS_FIGURE_BASE, workSlug: slug }];
    return [];
  },
  renderDivider: noDivider,
  renderTailpiece: (workTitle, section, collection) => collection === "homer"
    ? renderExplicitHtml("Τέλος", { mark: "diamond", attrs: 'lang="grc"' })
    : renderExplicitHtml(`Τέλος · ${esc(workTitle)}`, { mark: section === "stoa" ? "dot" : "key" }),
  decorateText: (textEl) => decorateOpeningInitial(textEl, {
    selector: ".stanza:first-of-type .l:first-child",
  }),
};
