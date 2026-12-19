// Ancient Greek manuscript theme — terracotta for verse and slate for the Stoa.
import histAlexios from "../assets/manuscript/hist/hist-grc-alexios-i.webp?url";
import histThucydidesMosaic from "../assets/manuscript/hist/hist-grc-thucydides-mosaic.webp?url";
import histTownleyIliad from "../assets/manuscript/hist/hist-grc-townley-iliad.webp?url";
import { esc } from "../render";
import { decorateOpeningInitial, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HeadSpec, WitnessSpec } from "./types";

const HISTORY_COLS = new Set(["herodotus", "thucydides", "xenophon", "diodorus", "strabo", "philo", "josephus", "plutarch"]);
const STOA_COLS = new Set(["plato", "aristotle", "epictetus", "marcus"]);

const HEADS = {
  iliad: {
    rubric: "Ὅμηρος · Ἰλιάς (Iliad)",
  },
  odyssey: {
    rubric: "Ὅμηρος · Ὀδύσσεια (Odyssey)",
  },
  hesiod: {
    rubric: "Ἡσίοδος · Ἔργα καὶ Ἡμέραι · Θεογονία",
    blurb: "Archaic Boeotian hexameter poetry from Mount Helicon: the birth of the gods in the Theogony and the farmer’s calendar of Works and Days.",
  },
  pindar: {
    rubric: "Πίνδαρος · Ἐπίνικοι (Victory Odes)",
    blurb: "Choral lyric odes celebrating victors at the Olympian, Pythian, Nemean, and Isthmian games.",
  },
  herodotus: {
    rubric: "Ἡρόδοτος · Ἱστορίαι (Histories)",
    blurb: "The complete nine books of Herodotus’s inquiry into the peoples of the Mediterranean, Egypt, and Persia, culminating in the Persian Wars.",
  },
  thucydides: {
    rubric: "Θουκυδίδης · Ἱστορίαι (The Peloponnesian War)",
    blurb: "All eight books of Thucydides’ austere history of Athens and Sparta, written as a possession for all time (κτῆμα ἐς αἰεί).",
  },
  xenophon: {
    rubric: "Ξενοφῶν · Ἑλληνικά · Ἀνάβασις",
    blurb: "Xenophon’s continuation of Thucydides in the Hellenica and the march of the Ten Thousand back to the sea in the Anabasis.",
  },
  plutarch: {
    rubric: "Πλούταρχος · Βίοι Παράλληλοι (Parallel Lives)",
    blurb: "All sixty-eight texts of Plutarch’s paired Greek and Roman biographies, weighing character, fortune, and statesmanship side by side.",
  },
  epictetus: {
    rubric: "Ἐπίκτητος · Διατριβαί · Ἐγχειρίδιον",
    blurb: "The freedman Stoic’s Discourses and Handbook (Enchiridion) as recorded by his pupil Arrian at Nicopolis.",
  },
  marcus: {
    rubric: "Μάρκος Αὐρήλιος · Τὰ εἰς ἑαυτόν (Meditations)",
    blurb: "Twelve books of private Stoic self-examination written in Greek on campaign along the Danube frontier.",
  },
  anna: {
    rubric: "Ἄννα Κομνηνή · Ἀλεξιάς (The Alexiad)",
    blurb: "The Byzantine princess Anna Komnene’s Atticizing Greek history of her father Emperor Alexios I Komnenos, the First Crusade, and the imperial court of Constantinople.",
  },
} as const satisfies Record<string, HeadSpec>;

const TOWNLEY_ILIAD_WITNESS: WitnessSpec = {
  id: "grc-townley-iliad",
  shelfmark: "British Library, Burney MS 86, fol. 1r (1059)",
  workSlug: "iliad-1",
  title: "The Townley Homer — Iliad I.1–26 with Byzantine Scholia (Burney MS 86, fol. 1r, 1059 CE)",
  caption: "Opening folio of the Townley Homer (dated 1059 CE), showing the first twenty-six lines of Iliad Book I (Μῆνιν ἄειδε θεὰ Πηληϊάδεω Ἀχιλῆος…) framed on three sides by dense medieval Greek marginal scholia preserving ancient Alexandrian commentary.",
  credit: "British Library, Burney MS 86, fol. 1r (1059 CE) · Public domain via Wikimedia Commons.",
  src: histTownleyIliad,
  alt: "Eleventh-century Byzantine parchment folio of Iliad Book 1 opening lines surrounded by dense Greek marginal scholia in British Library Burney MS 86",
  kind: "color",
};

const THUCYDIDES_MOSAIC_WITNESS: WitnessSpec = {
  id: "grc-thucydides-mosaic",
  shelfmark: "Pergamon Museum, Berlin: mosaic from Gerasa (3rd c.)",
  workSlug: "thucydides-1",
  title: "Roman Mosaic Portrait of Thucydides (ΘΟΥΚΥΔΙΔΗΣ, Gerasa, 3rd c. CE)",
  caption: "Late-Roman floor mosaic panel from Gerasa (modern Jerash, Jordan), naming the Athenian historian in monumental Greek capitals (ΘΟΥΚΥΔΙΔΗΣ) above a garlanded portrait bust.",
  credit: "Roman mosaic from Gerasa, 3rd century CE, Pergamon Museum, Berlin · Public domain via Wikimedia Commons.",
  src: histThucydidesMosaic,
  alt: "Third-century Roman stone tesserae mosaic portrait of bearded Thucydides framed by garlands and inscribed THOUKYDIDES in Greek capitals",
  kind: "color",
};

const ALEXIOS_WITNESS_BASE: Omit<WitnessSpec, "workSlug"> = {
  id: "grc-alexios-komnenos",
  shelfmark: "Biblioteca Apostolica Vaticana, Vat. gr. 666, fol. 2r (c. 1110–1118)",
  title: "Emperor Alexios I Komnenos (Biblioteca Apostolica Vaticana, Vat. gr. 666, c. 1110–1118)",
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

export const greekEdition: EditionVisuals = {
  theme: "greek",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-greek.css")),
  resolveSection: resolveGreekSection,
  headForCollection: (col) => {
    if (col === "homer") return HEADS.iliad;
    return Object.hasOwn(HEADS, col) ? HEADS[col as keyof typeof HEADS] : undefined;
  },
  groupsForCollection: (col) => (col === "homer"
    ? [
        { id: "iliad", title: "Iliad", section: "archaic", match: (slug) => slug.startsWith("iliad"), head: HEADS.iliad },
        { id: "odyssey", title: "Odyssey", section: "archaic", match: (slug) => slug.startsWith("odyssey"), head: HEADS.odyssey },
      ]
    : undefined),
  witnessesForWork: (slug) => {
    if (slug === "iliad-1") return [TOWNLEY_ILIAD_WITNESS];
    if (slug === "thucydides-1") return [THUCYDIDES_MOSAIC_WITNESS];
    if (slug === "alexiad-prologue" || slug === "alexiad-1") return [{ ...ALEXIOS_WITNESS_BASE, workSlug: slug }];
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
