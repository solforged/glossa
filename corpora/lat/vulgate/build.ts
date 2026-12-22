// Builds the Vulgate edition into generated/vulgate/. Run `READER=vulgate bun run fetch` first.
// The New Testament from the PROIEL treebank, a row per verse of the Douay-Rheims; the verses the treebank lacks, and
// the whole Old Testament, are the Clementine's, as tools/tag.ts tagged them, and the Old Testament's words have the
// Hebrew's and the Septuagint's words tools/hebrew.ts and tools/septuagint.ts aligned with them
// (scripts/core/proiel-bible.ts).
import { join } from "node:path";
import { pack } from "../../../packs/lat";
import { GLOSSARY } from "../../../packs/lat/build/glossary";
import { capitalize, LatinLemmas } from "../../../packs/lat/build/lemma";
import { fold } from "../../../packs/lat/spelling";
import { parseProiel } from "../../../scripts/core/proiel";
import { buildBibleReader, type SupplementToken } from "../../../scripts/core/proiel-bible";
import { Wiktionary } from "../../../scripts/core/wiktionary";
import { cached as classical } from "../latin/common";
import { CLEMENTINE_ROWS, clementineRows, DOUAY_PASSAGES, douayRows, JOINED, PARTIAL, RENUMBER } from "./alignment";
import { BOOKS, collectionOf, type NEW_TESTAMENT, type VulgateBook } from "./books";
import { CACHE, clementineVerses, HEBREW, parallelAlignment, SEPTUAGINT, WIKTIONARY } from "./fetch";
import { lemmaOf, numbered, RULES } from "./latin";
import { parseVpl } from "./lib/vpl";
import { MISTAGGED } from "./mistagged";
import { NAMES } from "./names";
import { site } from "./site";
import { CLEMENTINE, DOUAY, HEBREW_SHA, SEPTUAGINT_SHA } from "./sources";

const read = (rel: string) => Bun.file(join(CACHE, rel)).text();

const TREEBANK = "The Latin is the treebank PROIEL’s, which gives each word its lemma and grammar, reviewed by a " +
  "second annotator, and for many words the Greek word it translates. Its text is the electronic Vulgate of the Bible " +
  "Foundation and On-Line Book Initiative, as Perseus published it, without punctuation and with capitals only for " +
  "names and for God.";
const INTRO: Readonly<Record<(typeof NEW_TESTAMENT)[number], string>> = {
  "Gospels": "Jerome revised the Old Latin Gospels against the Greek in Rome in 383–384, at the request of Pope " +
    "Damasus; his revision became the Gospels of the Vulgate, the Bible of the Latin Church for a thousand years.",
  "Acts": "The Acts of the Vulgate, like the rest of its New Testament after the Gospels, is not Jerome’s but a lighter " +
    "revision of the Old Latin made about his time, perhaps by Rufinus the Syrian.",
  "Epistles of Paul": "The Epistles of the Vulgate are not Jerome’s but a revision of the Old Latin made about his " +
    "time, perhaps by Rufinus the Syrian; the Latin Church counted Hebrews among the letters of Paul.",
  "Catholic Epistles": "The Catholic Epistles, the letters to the whole Church, are in the Vulgate a revision of the " +
    "Old Latin made about Jerome’s time, perhaps by Rufinus the Syrian.",
  "Apocalypse": "The Apocalypse of the Vulgate is a revision of the Old Latin made about Jerome’s time, perhaps by " +
    "Rufinus the Syrian.",
};
const ENGLISH = "The English is the Douay-Rheims, the New Testament the English College at Rheims translated from the " +
  "Vulgate in 1582, as Bishop Challoner revised it (1749–52), in the American edition of 1899. Rows are its verses; " +
  "where it divides a verse otherwise than the treebank, two verses share a row.";

/** Where the Latin of a book of the Old Testament comes from, by slug; the rest Jerome translated from the Hebrew. */
const FROM_HEBREW = "Jerome translated this book from the Hebrew in Bethlehem, between about 390 and 405, and his translation " +
  "is the Vulgate’s.";
const OLD_LATIN = "the Vulgate keeps the Old Latin, translated from the Greek before his time";
const ORIGIN: Readonly<Record<string, string>> = {
  "tobit": "Jerome translated Tobias from an Aramaic text in a single day, he says, as a helper put it into Hebrew " +
    "for him to dictate in Latin.",
  "judith": "Jerome translated Judith from an Aramaic text in a night’s work, he says, rendering sense for sense " +
    "rather than word for word.",
  "esther": "Jerome translated Esther from the Hebrew, and the passages only the Greek has from the Greek, setting " +
    "them after the end of the Hebrew book, where the Vulgate keeps them (10:4–16:24).",
  "psalms": "The Psalms of the Vulgate are not Jerome’s translation from the Hebrew but his earlier revision of the " +
    "Old Latin Psalter against the Greek of Origen’s Hexapla, made in the late 380s and called the Gallican Psalter " +
    "because Gaul first sang it. It numbers the psalms as the Greek does, from the 10th mostly one behind the Hebrew, " +
    "and counts a psalm’s title as its first verse.",
  "wisdom": `Jerome did not translate Wisdom, which was written in Greek: ${OLD_LATIN}.`,
  "sirach": `Jerome did not translate Ecclesiasticus: ${OLD_LATIN}. Its first verse begins with the prologue of the ` +
    "Greek translator, the author’s grandson.",
  "lamentations": `${FROM_HEBREW} Its first verse begins with the sentence the Greek sets before the laments (Et factum ` +
    "est, postquam in captivitatem redactus est Israel), which eBible’s Douay-Rheims leaves out; the Hebrew letters " +
    "that head the verses of the first four laments are the alphabet their verses follow.",
  "baruch": `Jerome did not translate Baruch, which the Hebrew Bible lacks: ${OLD_LATIN}, with the letter of ` +
    "Jeremias as its sixth chapter.",
  "daniel": "Jerome translated Daniel from the Hebrew and Aramaic, and from Theodotion’s Greek the passages they " +
    "lack: the prayer of Azarias and the canticle of the three children (3:24–90), Susanna (13) and Bel and the " +
    "dragon (14).",
  "1-maccabees": `Jerome did not translate the Machabees: ${OLD_LATIN}.`,
  "2-maccabees": `Jerome did not translate the Machabees: ${OLD_LATIN}.`,
};
const CLEMENTINE_NOTE = "The Latin is the Clementine Vulgate of 1592, the Catholic Church’s text until 1979 and the " +
  "one the Douay-Rheims translates, printed with its punctuation but in the treebank’s letters (i for j, ae for æ). " +
  "Its lemmas and grammar are UDPipe’s, a tagger trained on PROIEL’s Latin, and no one has reviewed them word by " +
  "word. A language model checked a random sample of 2,000 of the Old Testament’s 490,000 " +
  "words: 223 were wrong, most in a case or gender the sentence settles and 52 in the lemma. Those were corrected and " +
  "nouns have since taken their dictionary’s gender, but about one word in ten may still be wrong.";
const ENGLISH_OLD = "The English is the Douay-Rheims, the Old Testament the English College, then at Douai, translated " +
  "from the Vulgate (1609–10), as Bishop Challoner revised it (1749–52), in the American edition of 1899. Rows are its " +
  "verses; where it and the Clementine divide a passage otherwise, two verses share a row.";

const intro = (book: VulgateBook): string[] => {
  if (collectionOf(book.group) === "old-testament") return [ORIGIN[book.slug] ?? FROM_HEBREW, CLEMENTINE_NOTE, ENGLISH_OLD];
  return [`${INTRO[book.group as keyof typeof INTRO]} ${TREEBANK}`, ENGLISH];
};

const douay = parseVpl(await read(DOUAY));
const clementine = parseVpl(await read(CLEMENTINE));
const strays = Object.keys(CLEMENTINE_ROWS).filter((verse) => {
  const [code, id] = verse.split(" ");
  const book = BOOKS.find((b) => b.code === code);
  return !clementine.get(book?.ebible ?? "")?.some((v) => `${v.chapter}.${v.verse}` === id);
});
if (strays.length) throw new Error(`CLEMENTINE_ROWS lists verses the Clementine lacks: ${strays.join(", ")}`);
const unread = DOUAY_PASSAGES.filter((passage) => !BOOKS.some((book) => book.code === passage.code));
if (unread.length) throw new Error(`DOUAY_PASSAGES lists books the edition lacks: ${unread.map((p) => p.code).join(", ")}`);
/** The tagged Clementine verses by book code and row, each checked against the Clementine's text. */
const rowTexts = new Map(BOOKS.map((book) => [book.code, clementineRows(book.code, clementine.get(book.ebible) ?? [])]));
/** The texts aligned with the Old Testament, by dictionary id, in the order their glosses stand in for a lemma's. */
const parallels = [
  { id: "hebrew", alignment: await parallelAlignment(HEBREW, HEBREW_SHA) },
  { id: "lxx", alignment: await parallelAlignment(SEPTUAGINT, SEPTUAGINT_SHA) },
];
const unpaired = new Set(parallels.flatMap(({ id, alignment }) => Object.keys(alignment.verses).map((key) => `${id} ${key}`)));
const supplement = new Map<string, Map<string, readonly SupplementToken[]>>();
const verses = await clementineVerses();
for (const verse of verses) {
  if (rowTexts.get(verse.book)?.get(verse.id) !== verse.text) throw new Error(`${verse.book} ${verse.id} is not the Clementine's verse`);
  const key = `${verse.book} ${verse.id}`;
  const words = verse.tokens.flatMap((token) => token.words).map(() => ({} as Record<string, string>));
  for (const { id, alignment } of parallels) {
    const [, lemmas] = alignment.verses[key] ?? [];
    if (!lemmas) continue;
    unpaired.delete(`${id} ${key}`);
    if (lemmas.length !== words.length) throw new Error(`${key} has ${words.length} words, the ${id} alignment ${lemmas.length}`);
    lemmas.forEach((lemma, k) => {
      if (lemma) words[k]![id] = lemma;
    });
  }
  let k = 0;
  const tokens = verse.tokens.map((token) => ({
    ...token,
    words: token.words.map((word) => {
      const aligned = words[k++]!;
      const [lemma, morph = word.morph] = MISTAGGED[`${word.lemma} ${word.form}`] ?? [numbered(word.lemma, word.form, key)];
      return Object.keys(aligned).length ? { ...word, lemma, morph, parallels: aligned } : { ...word, lemma, morph };
    }),
  }));
  const verses = supplement.get(verse.book) ?? new Map<string, readonly SupplementToken[]>();
  verses.set(verse.id, tokens);
  supplement.set(verse.book, verses);
}
if (unpaired.size) throw new Error(`Alignments pair verses the Clementine lacks: ${[...unpaired].join(", ")}`);

const wiktionary = new Wiktionary(await Bun.file(WIKTIONARY).text(), { fold, lemmasOnly: true });
// PROIEL lists the reflexive as se, the classical reader as sui; and it misspells two lemmas.
const PROIEL_LEMMAS: Readonly<Record<string, string>> = { se: "sui", testimentum: "testamentum", reminisco: "reminiscor" };
const treebankLemma = (lemma: string) => PROIEL_LEMMAS[lemma] ?? lemmaOf(lemma, (key) => wiktionary.has(key));
const lemmas = new LatinLemmas([
  ...parseProiel(await read("proiel/latin-nt.xml")).divisions
    .flatMap((d) => d.sentences.flatMap((s) => s.tokens.flatMap((token) => (token.lemma ? [treebankLemma(token.lemma)] : [])))),
  ...verses.flatMap((v) => v.tokens.flatMap((t) => t.words.map((w) => treebankLemma(w.lemma)))),
], { frieze: await classical()("frieze.xml"), lewisShort: await classical()("lewis-short.xml") });

await buildBibleReader({
  site, pack, side: "la",
  books: BOOKS.map((book) => ({ slug: book.slug, code: book.code, intro: intro(book) })),
  read,
  files: { treebank: "proiel/latin-nt.xml", greek: "proiel/greek-nt.xml", dodson: "dodson.xml" },
  english: {
    key: "dr",
    verses: (code) => {
      const verses = douay.get(BOOKS.find((book) => book.code === code)?.ebible ?? "");
      if (!verses) throw new Error(`The Douay-Rheims has no ${code}`);
      return douayRows(code, verses);
    },
  },
  rules: RULES,
  // Spelled as the classical reader spells it, so that the whole-language glossary has one entry for the word. The
  // Clementine's tagger leaves some names' lemmas in lower case.
  lemma: (lemma, upos) => {
    // PROIEL numbers the mouth os#1 and the bone os#2, which only the quantity of the first tells apart.
    if (lemma === "os#1") return "ōs";
    if (lemma === "os#2") return "os";
    const own = treebankLemma(lemma);
    return lemmas.spell(upos === "PROPN" ? capitalize(own) : own, upos);
  },
  wiktionary,
  glossary: GLOSSARY,
  names: NAMES,
  // Every name used this often has a line in names.ts.
  minNameTokens: 5,
  renumber: RENUMBER,
  joined: JOINED,
  lacunae: {},
  partial: PARTIAL,
  supplement: {
    verses: (code) => supplement.get(code) ?? new Map(),
    note: (verses) => `The treebank lacks ${verses.length === 1 && !verses[0]!.includes("–") ? "verse" : "verses"} ` +
      `${verses.join(", ")}, or holds only part of ${verses.length === 1 ? "it" : "them"}. There the Latin is the ` +
      "Clementine Vulgate of 1592, the Catholic Church’s text until 1979 and the one the Douay-Rheims translates, " +
      "printed with its punctuation but in the treebank’s letters (i for j, ae for æ). Its lemmas and grammar are " +
      "UDPipe’s, a tagger trained on PROIEL’s Latin, reviewed by a language model in every word the tagging flagged " +
      "and in a random sample of 1,000 of its words. 65 of the sample were wrong, most in a case or gender the sentence " +
      "settles; the review corrected what it found, and about one word in twenty of the rest may still be wrong.",
    parallels: parallels.map(({ id, alignment }) => ({ id, glosses: new Map(Object.entries(alignment.glosses)) })),
  },
  minCoverage: 0.99,
});
