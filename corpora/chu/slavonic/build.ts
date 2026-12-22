// Builds the Codex Marianus edition into generated/slavonic/. Run `READER=slavonic bun run fetch` first.
// The Codex Marianus's four Gospels from the PROIEL treebank, a row per King James verse (scripts/core/proiel-bible.ts).
import { join } from "node:path";
import { pack } from "../../../packs/chu";
import { fold } from "../../../packs/chu/spelling";
import { parseKjvNt } from "../../../scripts/core/kjv";
import { buildBibleReader } from "../../../scripts/core/proiel-bible";
import type { ProielRules } from "../../../scripts/core/proiel-morph";
import { Wiktionary } from "../../../scripts/core/wiktionary";
import { JOINED, LACUNAE, RENUMBER } from "./alignment";
import { CACHE, WIKTIONARY } from "./fetch";
import { lemmaOf } from "./lemmas";
import { site } from "./site";

/** Old Church Slavonic for the tag conversion: бꙑти (and its negated не бꙑти) is the auxiliary and copula. */
const RULES: ProielRules = {
  name: "Old Church Slavonic",
  aux: (lemma) => lemma === "бꙑти" || lemma === "не бꙑти",
  possessors: { "мои": ["1", "Sing"], "твои": ["2", "Sing"], "нашь": ["1", "Plur"], "вашь": ["2", "Plur"] },
  negative: { "не": true, "ни": true },
  voices: "ap",
};

const INTRO = (book: string) => [
  `The Codex Marianus is a Glagolitic manuscript of the four Gospels, written in Macedonia or Bulgaria about the year ` +
    `1000 and now in Moscow. The Old Church Slavonic here is Vatroslav Jagić’s Cyrillic transcription (1883) as ` +
    `annotated in the PROIEL treebank, which gives each word its lemma, grammar and the Greek word it translates. ${book}`,
  "The English is the King James Version, which translates a Greek text close to the one the Slavonic follows; the two " +
    "still differ in wording, and now and then in what a verse holds. Rows are the King James verses. Where the " +
    "manuscript lacks a verse or two, only the English shows (an ellipsis marks a verse it has only in part); a lost leaf is left out, and the verse numbers jump.",
];

const kjv = await Bun.file(join(CACHE, "kjv.txt")).text();

await buildBibleReader({
  site, pack, side: "cu",
  books: [
    { slug: "matthew", code: "MATT", intro: INTRO("Its first leaves are lost: Matthew begins at 5:24.") },
    { slug: "mark", code: "MARK", intro: INTRO("Mark is whole.") },
    { slug: "luke", code: "LUKE", intro: INTRO("Luke is whole.") },
    { slug: "john", code: "JOHN", intro: INTRO("John begins at 1:23 and breaks off at 21:17, where the manuscript ends.") },
  ],
  read: (rel) => Bun.file(join(CACHE, rel)).text(),
  files: { treebank: "proiel/marianus.xml", greek: "proiel/greek-nt.xml", dodson: "dodson.xml" },
  english: { key: "kjv", verses: (code) => parseKjvNt(kjv, code) },
  rules: RULES,
  lemma: lemmaOf,
  wiktionary: new Wiktionary(await Bun.file(WIKTIONARY).text(), { fold, lemmasOnly: true }),
  renumber: RENUMBER,
  joined: JOINED,
  lacunae: LACUNAE,
  minCoverage: 0.99,
});
