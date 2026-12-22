// Builds the Gothic Bible edition into generated/gothic/. Run `READER=gothic bun run fetch` first.
// The Gothic Bible's Gospels and Epistles from the PROIEL treebank, a row per King James verse
// (scripts/core/proiel-bible.ts).
import { join } from "node:path";
import { pack } from "../../../packs/got";
import { fold } from "../../../packs/got/spelling";
import { gothicToLatin } from "../../../packs/got/script";
import { parseKjvNt } from "../../../scripts/core/kjv";
import { buildBibleReader, type BibleBook, recut } from "../../../scripts/core/proiel-bible";
import type { ProielRules } from "../../../scripts/core/proiel-morph";
import { Wiktionary } from "../../../scripts/core/wiktionary";
import { HEADINGS, JOINED, LACUNAE, PASSAGES, RENUMBER } from "./alignment";
import { CACHE, WIKTIONARY } from "./fetch";
import { lemmaOf } from "./lemmas";
import { NAMES } from "./names";
import { site } from "./site";

/** Gothic for the tag conversion: wisan "be" is the auxiliary and copula (wisan#2 is "feast"). */
const RULES: ProielRules = {
  name: "Gothic",
  aux: (lemma) => lemma === "wisan#1",
  possessors: {
    meins: ["1", "Sing"], þeins: ["2", "Sing"], unsar: ["1", "Plur"], izwar: ["2", "Plur"], ugkar: ["1", "Dual"],
    iggqar: ["2", "Dual"],
  },
  negative: { ni: true },
  voices: "ap",
};

const GOSPEL = [
  "Wulfila, bishop of the Goths, translated the Bible from the Greek in the fourth century, and devised an alphabet to " +
    "write it in. The Gospels survive in the Codex Argenteus, written in silver and gold on purple parchment in " +
    "Ostrogothic Italy about 520 and now in Uppsala; 188 of its 336 leaves are left. The Gothic here is Wilhelm " +
    "Streitberg’s edition (1919) as annotated in the PROIEL treebank, which gives each word its lemma, grammar and the " +
    "Greek word it translates.",
];
const EPISTLE = [
  "Wulfila, bishop of the Goths, translated the Bible from the Greek in the fourth century. The Epistles of Paul " +
    "survive in the Codices Ambrosiani, Gothic manuscripts of the sixth century whose leaves were washed and written " +
    "over with Latin in the monastery of Bobbio, and are now in Milan and Turin. The Gothic here is Wilhelm Streitberg’s " +
    "edition (1919) as annotated in the PROIEL treebank, which gives each word its lemma, grammar and the Greek word it " +
    "translates.",
];
const ENGLISH = "The English is the King James Version, which translates a Greek text close to the one Wulfila followed; " +
  "the two still differ in wording. Rows are the King James verses of each chapter, from the first verse the Gothic " +
  "has to the last. Where the manuscripts have lost up to three verses, only the English shows; a longer loss is left " +
  "out, and a line says which verses are lost. An ellipsis in the Gothic marks where a verse breaks off.";

const books: BibleBook[] = [
  ["matthew", "MATT"], ["mark", "MARK"], ["luke", "LUKE"], ["john", "JOHN"], ["romans", "ROM"], ["1-corinthians", "1COR"],
  ["2-corinthians", "2COR"], ["galatians", "GAL"], ["ephesians", "EPH"], ["philippians", "PHIL"], ["colossians", "COL"],
  ["1-thessalonians", "1THESS"], ["2-thessalonians", "2THESS"], ["1-timothy", "1TIM"], ["2-timothy", "2TIM"],
  ["titus", "TIT"], ["philemon", "PHILEM"],
].map(([slug, code], i) => ({ slug: slug!, code: code!, intro: [...(i < 4 ? GOSPEL : EPISTLE), ENGLISH] }));

/** Wiktionary's headwords and head lines in Streitberg's letters, without the romanization that then repeats them. */
const display = (text: string): string => gothicToLatin(text).replace(/^(\S+) • \(\1\)/u, "$1");

const kjv = await Bun.file(join(CACHE, "kjv.txt")).text();

await buildBibleReader({
  site, pack, side: "got", books,
  read: (rel) => Bun.file(join(CACHE, rel)).text(),
  files: { treebank: "proiel/gothic-nt.xml", greek: "proiel/greek-nt.xml", dodson: "dodson.xml" },
  english: { key: "kjv", verses: (code) => recut(code, parseKjvNt(kjv, code), PASSAGES) },
  headings: HEADINGS,
  rules: RULES,
  lemma: (lemma) => lemmaOf(lemma),
  wiktionary: new Wiktionary(await Bun.file(WIKTIONARY).text(), { fold, display, lemmasOnly: true }),
  names: NAMES,
  renumber: RENUMBER,
  joined: JOINED,
  lacunae: LACUNAE,
  minCoverage: 0.99,
});
