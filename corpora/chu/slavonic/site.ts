// Codex Marianus: the four Gospels of the Codex Marianus, a Glagolitic manuscript of about 1000, in
// Jagić's Cyrillic transcription, with the PROIEL treebank's reviewed annotation, a row for each verse beside the
// King James Version.
import type { ReaderSite } from "../../../src/sites/types";

const GROUPS = ["Gospels"] as const;
const LEVELS = [{ name: "Chapter", list: true, opening: true }, { name: "Verse" }] as const;
const SOURCE = "PROIEL (CC BY-NC-SA 4.0); Jagić’s transcription (1883) of the Codex Marianus";
const KJV = "King James Version (1611), verse by verse";

const ocs = (text: string) => `<span lang="cu">${text}</span>`;

export const site: ReaderSite = {
  id: "slavonic",
  name: "Codex Marianus",
  shortName: "Codex Marianus",
  eyebrow: "Codex Marianus · Old Church Slavonic",
  lede: "The Gospels as the first Slavonic translators gave them, in a Glagolitic manuscript of about the year 1000, " +
    "each verse beside the King James Version. Click any word for its lemma and grammar, the Greek word it translates " +
    "there and elsewhere, and its Wiktionary entry.",
  credits: "Old Church Slavonic text and annotation: the PROIEL treebank’s Codex Marianus (Eckhoff, Majer and others), " +
    "after Vatroslav Jagić’s edition (1883) as the Corpus Cyrillo-Methodianum Helsingiense transcribed it, " +
    '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>: this reader’s Old Church ' +
    "Slavonic data may be reused only non-commercially and under the same licence. The Greek each word translates comes " +
    "from PROIEL’s alignment with its Greek New Testament (same licence), glossed from Jeffrey Dodson’s lexicon " +
    "(public domain). English: the King James Version " +
    "(1611), public domain, via Project Gutenberg. Dictionary: Wiktionary’s Old Church Slavonic entries, " +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  corpus: "the Codex Marianus",
  searchHint: `Case, titlos and breathings are ignored, and the manuscript’s variant letters are one (${ocs("ꙇ")} and ` +
    `${ocs("и")}, ${ocs("ѹ")} and ${ocs("оу")}, ${ocs("ѡ")} and ${ocs("о")}). Type Cyrillic, or Latin letters as Wiktionary romanizes ` +
    `them without diacritics: <i>bogu</i> finds ${ocs("богъ")}, <i>ja</i> is ${ocs("ꙗ")}, <i>y</i> is ${ocs("ꙑ")}, <i>x</i> is ` +
    `${ocs("х")}, and ${ocs("оу")} is <i>ou</i>. Words the manuscript abbreviates under a titlo are found as ` +
    `written: ${ocs("г҃ла")} (<i>glagola</i>) by <i>gla</i>; the lexicon’s concordance finds every form of a lemma.`,
  searchPlaceholder: "e.g. слово, glagola, “царьство небесьное”, kingdom",
  countNote: "Counts use the PROIEL treebank’s lemmas, without its homograph numbers. A written form that joins two " +
    "words counts once for each. Glosses come from Wiktionary (CC BY-SA 4.0) or, for words it lacks, the Greek word the " +
    "lemma most often translates, glossed from Dodson’s lexicon.",
  sides: [{ id: "cu", role: "source", label: "Old Church Slavonic" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: [{ id: "codex-marianus", title: "Codex Marianus" }],
  groups: GROUPS,
  works: [{
    slug: "matthew",
    abbr: "OCS Mt",
    title: "The Gospel of Matthew",
    english: "The Gospel according to Matthew in the Codex Marianus",
    summary: "From the Sermon on the Mount on: the Marianus has lost its first leaves and begins in the middle of " +
      "Matthew 5. Jesus’s teaching in Galilee, the parables, the road to Jerusalem, the Passion and the Resurrection.",
    collection: "codex-marianus",
    group: "Gospels",
    levels: LEVELS,
    sources: { cu: SOURCE, en: KJV },
  }, {
    slug: "mark",
    abbr: "OCS Mk",
    title: "The Gospel of Mark",
    english: "The Gospel according to Mark in the Codex Marianus",
    summary: "The shortest Gospel, whole: the baptism, the ministry in Galilee, the road to Jerusalem, the crucifixion " +
      "and the empty tomb, with the longer ending.",
    collection: "codex-marianus",
    group: "Gospels",
    levels: LEVELS,
    sources: { cu: SOURCE, en: KJV },
  }, {
    slug: "luke",
    abbr: "OCS Lk",
    title: "The Gospel of Luke",
    english: "The Gospel according to Luke in the Codex Marianus",
    summary: "The longest Gospel, whole: the births of John and Jesus, the parables of the Good Samaritan and the " +
      "Prodigal Son, the Passion and the road to Emmaus.",
    collection: "codex-marianus",
    group: "Gospels",
    levels: LEVELS,
    sources: { cu: SOURCE, en: KJV },
  }, {
    slug: "john",
    abbr: "OCS Jn",
    title: "The Gospel of John",
    english: "The Gospel according to John in the Codex Marianus",
    summary: "From John the Baptist’s witness on: the prologue is lost, and the manuscript breaks off in the last " +
      "chapter. The signs, the long discourses, the Passion and the risen Christ by the Sea of Tiberias.",
    collection: "codex-marianus",
    group: "Gospels",
    levels: LEVELS,
    sources: { cu: SOURCE, en: KJV },
  }],
  sourceNotes: {},
};
