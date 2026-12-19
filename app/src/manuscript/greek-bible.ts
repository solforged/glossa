// Greek Bible — seven canonical realms share two inks: Septuagint ochre and New Testament porphyry.
import histAlexandrinus1John from "../assets/manuscript/hist/hist-gnt-alexandrinus-1john.webp?url";
import histAlexandrinusLuke from "../assets/manuscript/hist/hist-gnt-alexandrinus-luke.webp?url";
import histSinaiticus from "../assets/manuscript/hist/hist-gnt-sinaiticus.webp?url";
import histVaticanus from "../assets/manuscript/hist/hist-lxx-vaticanus.webp?url";
import histViennaGenesis from "../assets/manuscript/hist/hist-lxx-vienna-genesis.webp?url";
import { esc } from "../render";
import { decorateOpeningInitial, memoizeCssLoader, noDivider, renderExplicitHtml } from "./helpers";
import type { ContentsGroupSpec, EditionVisuals, HeadSpec, WitnessSpec } from "./types";

type Realm = "law" | "histories" | "wisdom" | "prophets" | "gospels" | "epistles" | "revelation";

const LAW = new Set(["genesis", "exodus", "leviticus", "numbers", "deuteronomy"]);
const HISTORIES = new Set([
  "joshua", "joshua-alexandrinus", "judges", "judges-alexandrinus", "ruth",
  "1-kingdoms", "2-kingdoms", "3-kingdoms", "4-kingdoms",
  "1-chronicles", "2-chronicles", "1-esdras", "2-esdras",
  "esther", "judith", "tobit", "tobit-sinaiticus",
  "1-maccabees", "2-maccabees", "3-maccabees", "4-maccabees",
]);
const WISDOM = new Set([
  "psalms", "odes", "proverbs", "ecclesiastes", "song-of-songs",
  "job", "wisdom", "sirach", "psalms-of-solomon",
]);
const PROPHETS = new Set([
  "hosea", "amos", "micah", "joel", "obadiah", "jonah",
  "nahum", "habakkuk", "zephaniah", "haggai", "zechariah", "malachi",
  "isaiah", "jeremiah", "baruch", "lamentations", "letter-of-jeremiah", "ezekiel",
  "susanna", "susanna-theodotion", "daniel", "daniel-theodotion", "bel", "bel-theodotion",
]);
const GOSPELS_ACTS = new Set(["matthew", "mark", "luke", "john", "acts"]);
const PAUL = new Set([
  "romans", "1-corinthians", "2-corinthians", "galatians", "ephesians",
  "philippians", "colossians", "1-thessalonians", "2-thessalonians",
  "1-timothy", "2-timothy", "titus", "philemon",
]);
const GENERAL = new Set(["hebrews", "james", "1-peter", "2-peter", "1-john", "2-john", "3-john", "jude"]);

const HEADS = {
  law: {
    rubric: "Ὁ Νόμος · The Pentateuch in Alexandria",
    blurb: "Genesis through Deuteronomy as translated in Ptolemaic Alexandria — the Greek Torah quoted throughout the New Testament and the early Church.",
  },
  histories: {
    rubric: "Τὰ Ἱστορικά · The Histories & Four Books of Maccabees",
    blurb: "Joshua and Judges in Rahlfs’s twin Vaticanus and Alexandrinus texts, Kingdoms, Chronicles, Esdras, Judith, Tobit, Esther, and 1–4 Maccabees.",
  },
  wisdom: {
    rubric: "Ψαλμοὶ καὶ Σοφία · Psalms, Odes & Wisdom",
    blurb: "The 151 Greek Psalms, the liturgical Odes, Proverbs, Ecclesiastes, Song of Songs, Job, Wisdom of Solomon, Sirach, and the Psalms of Solomon.",
  },
  prophets: {
    rubric: "Οἱ Προφῆται · The Twelve & Major Prophets",
    blurb: "The Twelve Minor Prophets, Isaiah, the shorter Greek Jeremiah, Baruch, Lamentations, Ezekiel, and both Old Greek and Theodotion texts of Daniel.",
  },
  gospels: {
    rubric: "Τὰ Εὐαγγέλια καὶ Πράξεις · Gospels & Acts",
    blurb: "The four Gospels and the Acts of the Apostles in Tischendorf’s eighth critical edition of Koine Greek beside the 1611 King James Version.",
  },
  epistles: {
    rubric: "Αἱ Ἐπιστολαί · Epistles of Paul & General Epistles",
    blurb: "Paul’s letters across the Aegean and Mediterranean churches alongside Hebrews and the General Epistles of James, Peter, John, and Jude.",
  },
  revelation: {
    rubric: "Ἀποκάλυψις Ἰωάννου · Revelation on Patmos",
    blurb: "The Apocalypse of John: the seven churches of Asia, the seven seals and trumpets, and the descent of the New Jerusalem.",
  },
} as const satisfies Record<string, HeadSpec>;

const VIENNA_GENESIS_WITNESS: WitnessSpec = {
  id: "lxx-vienna-genesis",
  shelfmark: "Österreichische Nationalbibliothek, Cod. theol. gr. 31 (6th c.)",
  workSlug: "genesis",
  title: "Vienna Genesis — Rebecca and Eliezer at the Well (ÖNB Cod. theol. gr. 31, fol. 7r, 6th c.)",
  caption: "One of the oldest surviving illustrated Greek biblical codices (Syria, 6th century): the Septuagint text of Genesis 24 is penned in silver uncial ink on calfskin dyed Tyrian purple above a continuous painted miniature showing Rebecca drawing water for Abraham’s servant Eliezer and his camels.",
  credit: "Österreichische Nationalbibliothek, Vienna, Cod. theol. gr. 31 (Vienna Genesis), 6th c. · Public domain via Wikimedia Commons.",
  src: histViennaGenesis,
  alt: "Sixth-century purple-parchment manuscript folio from the Vienna Genesis with silver Greek uncial lines above a painted scene of Rebecca offering water to Eliezer and camels",
  kind: "color",
};

const VATICANUS_WITNESS: WitnessSpec = {
  id: "lxx-codex-vaticanus",
  shelfmark: "Biblioteca Apostolica Vaticana, Vat. gr. 1209 (4th c.)",
  workSlug: "joshua",
  title: "Codex Vaticanus (Biblioteca Apostolica Vaticana, MS Vat. gr. 1209, 4th c.)",
  caption: "Written in neat three-column Greek biblical majuscule on fine parchment in the mid-fourth century, Codex Vaticanus (siglum B) is one of the great uncial pandects of the Greek Bible and the foundation of Alfred Rahlfs’s Septuagint text.",
  credit: "Biblioteca Apostolica Vaticana, MS Vat. gr. 1209 (Codex Vaticanus, 4th c.) · Public domain via Wikimedia Commons.",
  src: histVaticanus,
  alt: "Fourth-century parchment opening of Codex Vaticanus displaying crisp three-column Greek uncial script without word spaces",
  kind: "color",
};

const SINAITICUS_WITNESS: WitnessSpec = {
  id: "gnt-codex-sinaiticus",
  shelfmark: "British Library, Add MS 43725 (4th c.)",
  workSlug: "matthew",
  title: "Codex Sinaiticus — Matthew 6:4–32 (British Library Add MS 43725, 4th c.)",
  caption: "Discovered by Constantin von Tischendorf at St. Catherine’s Monastery on Mount Sinai (1844–1859) and made the cornerstone of his eighth critical edition (the exact Greek text of this reader), Codex Sinaiticus preserves the oldest complete New Testament in four-column biblical uncial script.",
  credit: "British Library, Add MS 43725 (Codex Sinaiticus, 4th c.) · Public domain via Wikimedia Commons.",
  src: histSinaiticus,
  alt: "Fourth-century Greek uncial manuscript columns from Codex Sinaiticus showing the Sermon on the Mount and the Lord's Prayer in Matthew 6",
  kind: "color",
};

const ALEXANDRINUS_LUKE_WITNESS: WitnessSpec = {
  id: "gnt-alexandrinus-luke",
  shelfmark: "British Library, Royal MS 1 D VIII, fol. 41v (5th c.)",
  workSlug: "luke",
  title: "Codex Alexandrinus — End of the Gospel of Luke (British Library Royal MS 1 D VIII, fol. 41v, 5th c.)",
  caption: "From the fifth-century Alexandrian pandect brought to England in 1627 as a gift from Patriarch Cyril Lucaris: crisp two-column biblical majuscule with enlarged marginal initial letters and an inked coronis tailpiece framing the colophon ΕΥΑΓΓΕΛΙΟΝ ΚΑΤΑ ΛΟΥΚΑΝ.",
  credit: "British Library, Royal MS 1 D VIII (Codex Alexandrinus), fol. 41v (5th c.) · Public domain via Wikimedia Commons.",
  src: histAlexandrinusLuke,
  alt: "Fifth-century parchment folio from Codex Alexandrinus showing two columns of Greek uncial script ending the Gospel of Luke with an ornate geometric tailpiece",
  kind: "color",
};

const ALEXANDRINUS_1JOHN_WITNESS: WitnessSpec = {
  id: "gnt-alexandrinus-1john",
  shelfmark: "British Library, Royal MS 1 D VIII, fol. 84b (5th c.)",
  workSlug: "1-john",
  title: "Codex Alexandrinus — Transition from 2 Peter to 1 John (Royal MS 1 D VIII, fol. 84b, 5th c.)",
  caption: "An opening leaf of the Catholic Epistles in Codex Alexandrinus, showcasing the transition from the Second Epistle of Peter to 1 John with characteristic enlarged ekthesis initials projecting into the left margin.",
  credit: "British Library, Royal MS 1 D VIII (Codex Alexandrinus), fol. 84b (5th c.) · Public domain via Wikimedia Commons.",
  src: histAlexandrinus1John,
  alt: "Fifth-century parchment folio from Codex Alexandrinus in two columns of Greek uncial letters transitioning from 2 Peter to 1 John",
  kind: "color",
};

/** The realm of a book of the Septuagint or the New Testament; undefined for any other slug. */
function realmOfBook(slug?: string): Realm | undefined {
  if (!slug) return undefined;
  if (LAW.has(slug)) return "law";
  if (HISTORIES.has(slug)) return "histories";
  if (WISDOM.has(slug)) return "wisdom";
  if (PROPHETS.has(slug)) return "prophets";
  if (slug === "revelation") return "revelation";
  if (PAUL.has(slug) || GENERAL.has(slug)) return "epistles";
  if (GOSPELS_ACTS.has(slug)) return "gospels";
  return undefined;
}

/** A book's realm; any other page of the New Testament is the Gospels', and any other the Septuagint's Law's. */
function resolveGreekBibleSection(col?: string, slug?: string): Realm {
  return realmOfBook(slug) ?? (col === "new-testament" ? "gospels" : "law");
}

const LXX_GROUPS: readonly ContentsGroupSpec[] = [
  { id: "law", title: "The Law · Ὁ Νόμος", section: "law", match: (slug) => LAW.has(slug), head: HEADS.law },
  { id: "histories", title: "The Histories · Τὰ Ἱστορικά", section: "histories", match: (slug) => HISTORIES.has(slug), head: HEADS.histories },
  { id: "wisdom", title: "The Poetic & Wisdom Books · Ψαλμοὶ καὶ Σοφία", section: "wisdom", match: (slug) => WISDOM.has(slug), head: HEADS.wisdom },
  { id: "prophets", title: "The Prophets · Οἱ Προφῆται", section: "prophets", match: (slug) => PROPHETS.has(slug), head: HEADS.prophets },
];

const GNT_GROUPS: readonly ContentsGroupSpec[] = [
  { id: "gospels-acts", title: "Gospels & Acts · Εὐαγγέλια καὶ Πράξεις", section: "gospels", match: (slug) => GOSPELS_ACTS.has(slug), head: HEADS.gospels },
  { id: "paul", title: "Epistles of Paul · Ἐπιστολαὶ Παύλου", section: "epistles", match: (slug) => PAUL.has(slug), head: HEADS.epistles },
  { id: "general", title: "Hebrews & the General Epistles", section: "epistles", match: (slug) => GENERAL.has(slug) },
  { id: "revelation", title: "Revelation · Ἀποκάλυψις Ἰωάννου", section: "revelation", match: (slug) => slug === "revelation", head: HEADS.revelation },
];

export const greekBibleEdition: EditionVisuals = {
  theme: "greek-bible",
  sectionAttr: "realm",
  loadCss: memoizeCssLoader(() => import("../manuscript-greek-bible.css")),
  resolveSection: resolveGreekBibleSection,
  headForCollection: (col) => HEADS[resolveGreekBibleSection(col, col)],
  groupsForCollection: (col) => (col === "septuagint" ? LXX_GROUPS : col === "new-testament" ? GNT_GROUPS : undefined),
  witnessesForWork: (slug) => {
    if (slug === "genesis") return [VIENNA_GENESIS_WITNESS];
    if (slug === "joshua") return [VATICANUS_WITNESS];
    if (slug === "matthew") return [SINAITICUS_WITNESS];
    if (slug === "luke") return [ALEXANDRINUS_LUKE_WITNESS];
    if (slug === "1-john") return [ALEXANDRINUS_1JOHN_WITNESS];
    return [];
  },
  renderDivider: noDivider,
  renderTailpiece: (workTitle, section) => renderExplicitHtml(`ΤΕΛΟΣ · ${esc(workTitle)}`, {
    mark: section === "gospels" || section === "epistles" || section === "revelation" ? "cross" : "diamond",
  }),
  decorateText: (textEl) => decorateOpeningInitial(textEl, {
    selector: ".prose:first-of-type, .stanza:first-of-type .l:first-child",
  }),
};
