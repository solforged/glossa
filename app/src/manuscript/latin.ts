// Latin manuscript theme — Augustan red, Republican porphyry, Ravenna lapis, and scholastic rubric.
import { roman } from "../../../src/lib/cite";
import histAquinasSumma from "../assets/manuscript/hist/hist-lat-aquinas-summa.webp?url";
import histBoethiusFortune from "../assets/manuscript/hist/hist-lat-boethius-fortune.webp?url";
import histVergiliusCarthage from "../assets/manuscript/hist/hist-lat-vergilius-carthage.webp?url";
import histVergiliusDido from "../assets/manuscript/hist/hist-lat-vergilius-dido.webp?url";
import { esc } from "../render";
import { decorateOpeningInitial, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { EditionVisuals, HeadSpec, WitnessSpec } from "./types";

const HEADS = {
  vergilVoyage: {
    rubric: "P. Vergilius Maro · Aeneid I–VI (The Voyage & Carthage)",
    blurb: "From the burning towers of Troy across the Mediterranean to Dido’s Carthage, Sicily, and the descent to the Underworld at Cumae.",
  },
  vergilItaly: {
    rubric: "P. Vergilius Maro · Aeneid VII–XII (Latium & the Shield of Rome)",
    blurb: "The landing at the mouth of the Tiber, King Latinus, Evander on the future hills of Rome, the shield of Vulcan, and the single combat with Turnus.",
  },
  horace: {
    rubric: "Q. Horatius Flaccus · Carmina (Odes I–IV)",
    blurb: "All 103 lyric odes across four books: Sabine tranquility, carpe diem, civic duty, and monuments more lasting than bronze.",
  },
  cicero: {
    rubric: "M. Tullius Cicero · Orationes & Dialogi",
    blurb: "The four consular speeches against Catiline alongside Cicero’s philosophical dialogues On Old Age (Cato Maior) and On Friendship (Laelius).",
  },
  seneca: {
    rubric: "L. Annaeus Seneca · Epistulae Morales ad Lucilium",
    blurb: "All 124 moral letters to Lucilius on time, mortality, self-command, and the daily practice of Roman Stoicism.",
  },
  boethius: {
    rubric: "A. M. S. Boethius · Philosophiae Consolatio",
    blurb: "Written in prison at Pavia (c. 524 CE): five books of alternating prose and meter in which Lady Philosophy weighs fortune, providence, and true happiness.",
  },
  aquinasSt: {
    rubric: "Thomas de Aquino · Summa Theologiae",
    blurb: "The Prima Pars and the Treatise on Law (I–II, qq. 90–108), structured by medieval scholastic quaestiones, objections, and replies.",
  },
  aquinasScg: {
    rubric: "Thomas de Aquino · Summa contra Gentiles & Opuscula",
    blurb: "All four books of the Summa contra Gentiles alongside Thomas’s foundational metaphysical treatises De ente et essentia and De principiis naturae.",
  },
} as const satisfies Record<string, HeadSpec>;

const VERGILIUS_CARTHAGE_WITNESS: WitnessSpec = {
  id: "lat-vergilius-carthage",
  shelfmark: "Biblioteca Apostolica Vaticana, Vat. lat. 3225, fol. 13r (c. 400)",
  workSlug: "aeneid-1",
  title: "Vergilius Vaticanus — Aeneas & Achates Overlooking Carthage (Vat. lat. 3225, fol. 13r, c. 400 CE)",
  caption: "From the oldest surviving illuminated manuscript of Vergil (Rome, c. 400 CE): Aeneas and Achates look down from the rocky ridge (top left) while Tyrian builders dress ashlar blocks, haul columns by crane, and raise the arched gates of Carthage (Aen. 1.418–440).",
  credit: "Biblioteca Apostolica Vaticana, MS Vat. lat. 3225, fol. 13r (c. 400 CE) · Public domain via Wikimedia Commons.",
  src: histVergiliusCarthage,
  alt: "Late-antique Roman manuscript painting from Vergilius Vaticanus showing Aeneas and Achates on a hill watching builders construct the walls and arched gate of Carthage",
  kind: "color",
};

const VERGILIUS_DIDO_WITNESS: WitnessSpec = {
  id: "lat-vergilius-dido",
  shelfmark: "Biblioteca Apostolica Vaticana, Vat. lat. 3225, fol. 41r (c. 400)",
  workSlug: "aeneid-4",
  title: "Vergilius Vaticanus — The Death of Dido (Vat. lat. 3225, fol. 41r, c. 400 CE)",
  caption: "Illuminated folio of Aeneid Book IV (c. 400 CE), preserving five lines of Vergil’s Latin in late-antique Roman rustic capitals (DIXERAT ATQ ILLAM MEDIA INTER TALIA FERRO / CONLABSAM ASPICIUNT…) directly beneath the framed red-bordered miniature.",
  credit: "Biblioteca Apostolica Vaticana, MS Vat. lat. 3225, fol. 41r (c. 400 CE) · Public domain via Wikimedia Commons.",
  src: histVergiliusDido,
  alt: "Late-antique miniature from Vergilius Vaticanus depicting Dido reclining on her couch surrounded by grieving attendants above five lines of Roman rustic capitals",
  kind: "color",
};

const BOETHIUS_FORTUNE_WITNESS: WitnessSpec = {
  id: "lat-boethius-fortune",
  shelfmark: "J. Paul Getty Museum, MS Ludwig XV 5 (c. 1460–1470)",
  workSlug: "consolation-2",
  title: "Fortune Turning the Wheel — Consolation of Philosophy (Coëtivy Master, c. 1460–1470)",
  caption: "French illuminated miniature illustrating Book II’s central emblem: Lady Fortune turns the gilded wheel carrying mortals upward to crown and throne, then tumbling downward — the exact image Philosophy invokes in Cons. 2.p2.",
  credit: "Coëtivy Master (c. 1460–1470), J. Paul Getty Museum, MS Ludwig XV 5 · Public domain via Wikimedia Commons.",
  src: histBoethiusFortune,
  alt: "Fifteenth-century illuminated miniature showing Lady Fortune in scarlet robes turning a giant golden wheel bearing rising, crowned, and falling figures",
  kind: "color",
};

const AQUINAS_SUMMA_WITNESS: WitnessSpec = {
  id: "lat-aquinas-summa-basel",
  shelfmark: "Universitätsbibliothek Basel, A I 14, fol. 112v (15th c.)",
  workSlug: "summa-theologiae-i",
  title: "Thomas Aquinas, Summa Theologiae, Prima Pars (Basel UB, MS A I 14, fol. 112v, 15th c.)",
  caption: "A scholastic university codex of the Prima Pars from the library of Johannes de Lapide, displaying the classic two-column Gothic bookhand articulated by alternating vermilion and ultramarine pilcrows (¶) and penwork initials marking each article’s objections and replies (Ad primum, Ad secundum, Respondeo).",
  credit: "Universitätsbibliothek Basel, MS A I 14, fol. 112v · Public domain via Wikimedia Commons.",
  src: histAquinasSumma,
  alt: "Fifteenth-century parchment manuscript leaf of Aquinas's Summa Theologiae written in two columns of Gothic script with alternating red and blue rubricated initials",
  kind: "color",
};

function aeneidBookNum(slug?: string): number {
  const m = /^aeneid-(\d+)$/.exec(slug ?? "");
  return m ? Number(m[1]) : 0;
}

function resolveLatinSection(col?: string, slug?: string): "augustan" | "republic" | "ravenna" | "scholastic" | "index" {
  if (col === "aquinas" || slug?.startsWith("summa-") || slug?.startsWith("de-ente") || slug?.startsWith("de-principiis")) return "scholastic";
  if (col === "boethius" || slug?.startsWith("consolation")) return "ravenna";
  if (col === "lucretius" || col === "catullus" || col === "cicero" || col === "caesar" || col === "sallust" || col === "seneca" || col === "tacitus" || col === "juvenal" || slug?.startsWith("in-catilinam") || slug === "de-senectute" || slug === "de-amicitia" || slug?.startsWith("epistula")) return "republic";
  if (col === "vergil" || col === "horace" || col === "tibullus" || col === "propertius" || col === "ovid" || slug?.startsWith("aeneid") || slug?.startsWith("odes")) return "augustan";
  return "index";
}

function renderLatinTailpiece(workTitle: string, section: string): string {
  const label = section === "ravenna" || section === "scholastic" ? "EXPLICIT" : "FINIS";
  return renderExplicitHtml(`${label} · ${esc(workTitle)}`, { mark: "diamond" });
}

export const latinEdition: EditionVisuals = {
  theme: "latin",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-latin.css")),
  resolveSection: resolveLatinSection,
  headingForWork: (slug) => {
    const book = aeneidBookNum(slug);
    if (!book) return;
    const numeral = roman(book);
    return { kicker: "P. Vergili Maronis", title: `Aeneis · Liber ${numeral}`, running: `Aeneid ${numeral}` };
  },
  headForCollection: (col) => {
    if (col === "vergil") return HEADS.vergilVoyage;
    if (col === "aquinas") return HEADS.aquinasSt;
    if (col === "horace" || col === "cicero" || col === "seneca" || col === "boethius") return HEADS[col];
    return undefined;
  },
  groupsForCollection: (col) => {
    if (col === "vergil") {
      return [
        { id: "eclogues", title: "Eclogues", section: "augustan", match: (slug) => slug === "eclogues" },
        { id: "georgics", title: "Georgics", section: "augustan", match: (slug) => slug.startsWith("georgics") },
        {
          id: "voyage",
          title: "Books I–VI · The Voyage & Carthage",
          section: "augustan",
          match: (slug) => aeneidBookNum(slug) >= 1 && aeneidBookNum(slug) <= 6,
          head: HEADS.vergilVoyage,
        },
        {
          id: "latium",
          title: "Books VII–XII · War in Latium",
          section: "augustan",
          match: (slug) => aeneidBookNum(slug) >= 7,
          head: HEADS.vergilItaly,
        },
      ];
    }
    if (col === "aquinas") {
      return [
        {
          id: "summa-theologiae",
          title: "Summa Theologiae",
          section: "scholastic",
          match: (slug) => slug.startsWith("summa-theologiae"),
          head: HEADS.aquinasSt,
        },
        {
          id: "scg-opuscula",
          title: "Summa contra Gentiles & Opuscula",
          section: "scholastic",
          match: (slug) => !slug.startsWith("summa-theologiae"),
          head: HEADS.aquinasScg,
        },
      ];
    }
    return undefined;
  },
  witnessesForWork: (slug) => {
    if (slug === "aeneid-1") return [VERGILIUS_CARTHAGE_WITNESS];
    if (slug === "aeneid-4") return [VERGILIUS_DIDO_WITNESS];
    if (slug === "consolation-2") return [BOETHIUS_FORTUNE_WITNESS];
    if (slug === "summa-theologiae-i") return [AQUINAS_SUMMA_WITNESS];
    return [];
  },
  renderDivider: noDivider,
  renderTailpiece: renderLatinTailpiece,
  decorateText: (textEl) => decorateOpeningInitial(textEl, {
    selector: ".stanza:first-of-type .l:first-child",
  }),
};
