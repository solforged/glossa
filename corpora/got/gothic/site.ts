// Gothic Bible: what survives of Wulfila's Bible, the Gospels from the Codex Argenteus and the Epistles of Paul
// from the Ambrosian palimpsests, in Streitberg's text with the PROIEL treebank's reviewed annotation, a row for each
// verse beside the King James Version.
import type { ReaderSite, WorkInfo } from "../../../src/sites/types";

const GROUPS = ["Gospels", "Epistles of Paul"] as const;
const LEVELS = [{ name: "Chapter", list: true, opening: true }, { name: "Verse" }] as const;
const SOURCES = { got: "PROIEL (CC BY-NC-SA 4.0); Streitberg, Die gotische Bibel (1919)", en: "King James Version (1611), verse by verse" };

/** A book: slug, citation abbreviation after "Got.", English name, and what survives of it. */
const book = (slug: string, abbr: string, name: string, title: string, summary: string, gospel: boolean): WorkInfo => ({
  slug, abbr: `Got. ${abbr}`, title, english: `${name} in Wulfila’s Gothic`, summary,
  collection: gospel ? "gospels" : "epistles", group: gospel ? "Gospels" : "Epistles of Paul", levels: LEVELS, sources: SOURCES,
});

export const site: ReaderSite = {
  id: "gothic",
  name: "Gothic Bible",
  shortName: "Gothic Bible",
  eyebrow: "Gutisk · Gothic",
  lede: "The oldest long text in a Germanic language: Bishop Wulfila’s translation of the Bible from the Greek, made " +
    "in the fourth century and surviving in sixth-century manuscripts from Ostrogothic Italy. Each verse stands beside " +
    "the King James Version. Click any word for its lemma and grammar, the Greek word it translates, and its " +
    "Wiktionary entry; the toggle shows the text in Wulfila’s alphabet.",
  credits: "Gothic text and annotation: the PROIEL treebank’s Gothic Bible (Frotscher, Scheungraber, Majer and others), " +
    "after Wilhelm Streitberg’s edition (1919) as the Wulfila Project digitized it, " +
    '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>: this reader’s Gothic data may be ' +
    "reused only non-commercially and under the same licence. The Greek each word translates comes from PROIEL’s " +
    "alignment with its Greek New Testament (same licence), glossed from Jeffrey Dodson’s lexicon (public domain). " +
    "English: the King James Version (1611), public domain, via Project Gutenberg. Dictionary: Wiktionary’s Gothic " +
    'entries, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.',
  corpus: "the Gothic Bible",
  searchHint: "Case, macrons and the diaeresis are optional, <i>th</i> may be typed for <i>þ</i> and <i>hw</i> for " +
    "<i>ƕ</i>: <i>thata</i> finds <i>þata</i>, <i>hwas</i> finds <i>ƕas</i>. Gothic letters work too.",
  searchPlaceholder: "e.g. guþ, waurd, “atta unsar”, bread",
  countNote: "Counts use the PROIEL treebank’s lemmas, without its homograph numbers; an asterisk marks a lemma whose " +
    "form the texts do not attest. A written form that joins words (<i>sijaiþ-þan</i>) counts once for each. Glosses " +
    "come from Wiktionary (CC BY-SA 4.0) or, for words it lacks, the Greek word the lemma most often translates, " +
    "glossed from Dodson’s lexicon.",
  sides: [{ id: "got", role: "source", label: "Gothic" }, { id: "en", role: "translation", label: "English", lang: "en" }],
  collections: [
    { id: "gospels", title: "The Gospels", subtitle: "Codex Argenteus" },
    { id: "epistles", title: "The Epistles of Paul", subtitle: "The Ambrosian palimpsests" },
  ],
  groups: GROUPS,
  works: [
    book("matthew", "Mt", "Matthew", "Matthew", "Chapters 5–11 and 25–27: the Sermon on the Mount, the healings and the " +
      "sending of the twelve, and the end of the Passion.", true),
    book("mark", "Mk", "Mark", "Mark", "The whole Gospel but for four lost passages (6:31–52, 12:39–13:15, " +
      "13:30–14:3 and 14:17–40); its last verses are on the leaf found at Speyer in 1970.", true),
    book("luke", "Lk", "Luke", "Luke", "Chapters 1–10 and 14–20: the births of John and Jesus, the ministry in Galilee, " +
      "and the parables of the lost sheep and the prodigal son.", true),
    book("john", "Jn", "John", "John", "Chapters 5–19: the signs, the long discourses at the Last Supper and the trial " +
      "before Pilate.", true),
    book("romans", "Rom", "Romans", "Romans", "Fragments of chapters 6–16.", false),
    book("1-corinthians", "1 Cor", "1 Corinthians", "1 Corinthians", "Fragments of chapters 1 and 4–16, among them the " +
      "chapter on love and the resurrection.", false),
    book("2-corinthians", "2 Cor", "2 Corinthians", "2 Corinthians", "The whole letter, with a few gaps.", false),
    book("galatians", "Gal", "Galatians", "Galatians", "Most of the letter.", false),
    book("ephesians", "Eph", "Ephesians", "Ephesians", "Most of the letter.", false),
    book("philippians", "Phil", "Philippians", "Philippians", "Most of the letter.", false),
    book("colossians", "Col", "Colossians", "Colossians", "Most of the letter, with a closing verse the Greek lacks.", false),
    book("1-thessalonians", "1 Thess", "1 Thessalonians", "1 Thessalonians", "From 2:10 to the end.", false),
    book("2-thessalonians", "2 Thess", "2 Thessalonians", "2 Thessalonians", "Most of the letter.", false),
    book("1-timothy", "1 Tim", "1 Timothy", "1 Timothy", "Most of the letter.", false),
    book("2-timothy", "2 Tim", "2 Timothy", "2 Timothy", "Most of the letter.", false),
    book("titus", "Tit", "Titus", "Titus", "1:1–2:1, in fragments.", false),
    book("philemon", "Phlm", "Philemon", "Philemon", "Verses 11–23.", false),
  ],
  sourceNotes: {},
};
