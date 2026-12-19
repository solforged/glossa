// Latin Vulgate — vermilion and lapis inks, uncial openings, and rubricated chapter citations.
import histAmiatinusEzra from "../assets/manuscript/hist/hist-vulg-amiatinus-ezra.webp?url";
import histDurerCandlesticks from "../assets/manuscript/hist/hist-vulg-durer-candlesticks.webp?url";
import histGutenbergGenesis from "../assets/manuscript/hist/hist-vulg-gutenberg-genesis.webp?url";
import histKellsChiRho from "../assets/manuscript/hist/hist-vulg-kells-chirho.webp?url";
import { esc } from "../render";
import { decorateOpeningInitial, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { ContentsGroupSpec, EditionVisuals, HeadSpec, WitnessSpec } from "./types";

const PENTATEUCH = new Set(["genesis", "exodus", "leviticus", "numbers", "deuteronomy"]);
const HISTORIES = new Set([
  "joshua", "judges", "ruth", "1-samuel", "2-samuel", "1-kings", "2-kings",
  "1-chronicles", "2-chronicles", "ezra", "nehemiah", "tobit", "judith", "esther",
  "1-maccabees", "2-maccabees",
]);
const WISDOM = new Set(["job", "psalms", "proverbs", "ecclesiastes", "song-of-songs", "wisdom", "sirach"]);
const PROPHETS = new Set([
  "isaiah", "jeremiah", "lamentations", "baruch", "ezekiel", "daniel",
  "hosea", "joel", "amos", "obadiah", "jonah", "micah", "nahum", "habakkuk",
  "zephaniah", "haggai", "zechariah", "malachi",
]);
const GOSPELS = new Set(["matthew", "mark", "luke", "john"]);
const EPISTLES = new Set([
  "acts", "romans", "1-corinthians", "2-corinthians", "galatians", "ephesians",
  "philippians", "colossians", "1-thessalonians", "2-thessalonians",
  "1-timothy", "2-timothy", "titus", "philemon", "hebrews",
  "james", "1-peter", "2-peter", "1-john", "2-john", "3-john", "jude",
]);

const HEADS = {
  pentateuch: {
    rubric: "Pentateuchus · Quinque Libri Moysi",
    blurb: "Creation, the patriarchs, the Exodus from Egypt, and the Law given on Sinai — Jerome’s Latin of Genesis through Deuteronomy.",
  },
  histories: {
    rubric: "Libri Historici & Machabaeorum",
    blurb: "From the crossing of the Jordan under Josue through David, Solomon, the Exile, Tobias, Judith, Esther, and the revolt of the Machabees.",
  },
  wisdom: {
    rubric: "Libri Sapientiales · Psalterium & Sapientia",
    blurb: "Job, Jerome’s Gallican Psalter, Proverbs, Ecclesiastes, the Canticle of Canticles, Wisdom, and Ecclesiasticus.",
  },
  prophets: {
    rubric: "Prophetae Maiores & Minores",
    blurb: "Isaias, Ieremias, Lamentations, Baruch, Ezechiel, Daniel, and the Twelve Minor Prophets from Osee to Malachias.",
  },
  gospels: {
    rubric: "Quattuor Evangelia · Mattheus, Marcus, Lucas, Iohannes",
    blurb: "Jerome’s revision of the four Latin Gospels, the centerpiece of medieval Western scriptoria from Lindisfarne and Kells to Paris and Mainz.",
  },
  epistles: {
    rubric: "Actus Apostolorum & Epistulae",
    blurb: "The Acts of the Apostles, the fourteen Epistles of Paul, and the seven Catholic Epistles of James, Peter, John, and Jude.",
  },
  apocalypse: {
    rubric: "Apocalypsis Iohannis · Visio in Patmos",
    blurb: "The Revelation to John on Patmos: the seven churches, the seven seals and trumpets, the celestial combat, and the New Jerusalem.",
  },
} as const satisfies Record<string, HeadSpec>;

const GUTENBERG_GENESIS_WITNESS: WitnessSpec = {
  id: "vulg-gutenberg-genesis",
  shelfmark: "Staatsbibliothek zu Berlin: Gutenberg Bible, fol. 5r (c. 1455)",
  workSlug: "genesis",
  title: "42-Line Gutenberg Bible — Opening of Genesis (Mainz, c. 1455, fol. 5r)",
  caption: "The opening folio of Genesis in Johann Gutenberg’s 42-line Latin Vulgate (Staatsbibliothek zu Berlin copy, illuminated on vellum): Gothic textura in two columns framed by hand-painted foliate marginalia and a tall historiated I running down the left margin for ‘In principio creavit Deus caelum et terram’.",
  credit: "Johann Gutenberg & illuminators (Mainz, c. 1455), Staatsbibliothek zu Berlin, fol. 5r · Public domain via Wikimedia Commons.",
  src: histGutenbergGenesis,
  alt: "Illuminated vellum folio of the 1455 Gutenberg Bible opening Genesis with a tall gold and lapis I initial, floral marginal vines, and two columns of blackletter Latin text",
  kind: "color",
};

const AMIATINUS_EZRA_WITNESS: WitnessSpec = {
  id: "vulg-amiatinus-ezra",
  shelfmark: "Biblioteca Medicea Laurenziana, Amiatino 1, fol. Vr (c. 700)",
  workSlug: "ezra",
  title: "Codex Amiatinus — Ezra the Scribe (Wearmouth–Jarrow, c. 700, fol. Vr)",
  caption: "Copied in Northumbria at Wearmouth–Jarrow under Abbot Ceolfrith as a gift for Rome, the Codex Amiatinus (MS Amiatino 1) is the oldest surviving complete manuscript of Jerome’s Latin Vulgate. Its frontispiece depicts Ezra restoring the sacred books before an open wooden armarium holding the nine volumes of Scripture.",
  credit: "Biblioteca Medicea Laurenziana, Florence, MS Amiatino 1, fol. Vr (c. 700 CE) · Public domain via Wikimedia Commons.",
  src: histAmiatinusEzra,
  alt: "Eighth-century painted miniature from Codex Amiatinus showing Ezra the Scribe writing in a codex before an open cupboard stacked with nine bound volumes of Scripture",
  kind: "color",
};

const KELLS_CHIRHO_WITNESS: WitnessSpec = {
  id: "vulg-kells-chirho",
  shelfmark: "Trinity College Library, Dublin, MS 58, fol. 34r (c. 800)",
  workSlug: "matthew",
  title: "Book of Kells — Chi-Rho Incipit of Matthew 1:18 (Trinity College Dublin MS 58, fol. 34r, c. 800)",
  caption: "The pinnacle of Insular Vulgate illumination: an entire folio devoted to the Greek-derived Christogram XPI (‘Christi autem generatio sic erat’, Matt. 1:18), woven from spiral triskeles, knotwork, angels, moths, and cats chasing mice around a Eucharistic host.",
  credit: "Trinity College Library, Dublin, MS 58 (Book of Kells), fol. 34r (c. 800 CE) · Public domain via Wikimedia Commons.",
  src: histKellsChiRho,
  alt: "Illuminated Chi-Rho monogram folio from the Book of Kells filled with intricate Celtic spirals, interlaced knotwork, and tiny figurative details in gold, lapis, and vermilion",
  kind: "color",
};

const DURER_CANDLESTICKS_WITNESS: WitnessSpec = {
  id: "vulg-durer-candlesticks",
  shelfmark: "National Gallery of Art, Washington: Dürer, Apocalypse (1498)",
  workSlug: "apocalypse",
  title: "Albrecht Dürer — The Vision of the Seven Candlesticks (Apocalipsis cum figuris, 1498)",
  caption: "From Dürer’s monumental Nuremberg edition of the Latin Vulgate Apocalypse (Apocalipsis cum figuris, 1498): St. John kneels on Patmos before the Son of Man enthroned on clouds amid the seven golden lampstands, holding seven stars with the two-edged sword proceeding from his mouth (Apoc. 1:12–16).",
  credit: "Albrecht Dürer (Nuremberg, c. 1496–1498), National Gallery of Art, Washington (NGA 848) · CC0 / Public domain via Wikimedia Commons.",
  src: histDurerCandlesticks,
  alt: "Albrecht Dürer woodcut showing St. John kneeling before the radiant figure amid seven tall ornate candlesticks and seven stars on swirling clouds",
  kind: "monochrome",
};

function resolveVulgateSection(col?: string, slug?: string): "law" | "wisdom" | "prophets" | "gospels" | "apocalypse" | "index" {
  if (slug === "apocalypse") return "apocalypse";
  if (slug && (GOSPELS.has(slug) || EPISTLES.has(slug))) return "gospels";
  if (slug && PROPHETS.has(slug)) return "prophets";
  if (slug && WISDOM.has(slug)) return "wisdom";
  if (slug && (PENTATEUCH.has(slug) || HISTORIES.has(slug))) return "law";
  if (col === "new-testament") return "gospels";
  if (col === "old-testament") return "law";
  return "index";
}

const OT_GROUPS: readonly ContentsGroupSpec[] = [
  {
    id: "pentateuch",
    title: "Pentateuch · Quinque Libri Moysi",
    section: "law",
    match: (slug) => PENTATEUCH.has(slug),
    head: HEADS.pentateuch,
  },
  {
    id: "histories",
    title: "Historical Books & Machabees",
    section: "law",
    match: (slug) => HISTORIES.has(slug),
    head: HEADS.histories,
  },
  {
    id: "wisdom",
    title: "Psalter & Wisdom Books",
    section: "wisdom",
    match: (slug) => WISDOM.has(slug),
    head: HEADS.wisdom,
  },
  {
    id: "prophets",
    title: "The Prophets",
    section: "prophets",
    match: (slug) => PROPHETS.has(slug),
    head: HEADS.prophets,
  },
];

const NT_GROUPS: readonly ContentsGroupSpec[] = [
  {
    id: "gospels",
    title: "Quattuor Evangelia · The Four Gospels",
    section: "gospels",
    match: (slug) => GOSPELS.has(slug),
    head: HEADS.gospels,
  },
  {
    id: "epistles",
    title: "Acts & the Epistles",
    section: "gospels",
    match: (slug) => EPISTLES.has(slug),
    head: HEADS.epistles,
  },
  {
    id: "apocalypse",
    title: "Apocalypsis Iohannis · Revelation",
    section: "apocalypse",
    match: (slug) => slug === "apocalypse",
    head: HEADS.apocalypse,
  },
];

export const vulgateEdition: EditionVisuals = {
  theme: "vulgate",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-vulgate.css")),
  resolveSection: resolveVulgateSection,
  headForCollection: (col) => {
    if (col === "new-testament") return HEADS.gospels;
    if (col === "old-testament") return HEADS.pentateuch;
    return undefined;
  },
  groupsForCollection: (col) => {
    if (col === "old-testament") return OT_GROUPS;
    if (col === "new-testament") return NT_GROUPS;
    return undefined;
  },
  witnessesForWork: (slug) => {
    if (slug === "genesis") return [GUTENBERG_GENESIS_WITNESS];
    if (slug === "ezra") return [AMIATINUS_EZRA_WITNESS];
    if (slug === "matthew") return [KELLS_CHIRHO_WITNESS];
    if (slug === "apocalypse") return [DURER_CANDLESTICKS_WITNESS];
    return [];
  },
  renderDivider: noDivider,
  renderTailpiece: (workTitle) => renderExplicitHtml(`EXPLICIT · ${esc(workTitle)}`, { mark: "cross" }),
  decorateText: (textEl) => decorateOpeningInitial(textEl, {
    selector: ".prose:first-of-type, .stanza:first-of-type .l:first-child",
  }),
};
