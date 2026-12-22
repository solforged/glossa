// Aligns the Clementine Old Testament (data/clementine/) with the Septuagint word by word (align.ts), for the word
// panel: the Greek word of the parallel verse that each Latin word stands for, with its gloss. Writes
// data/septuagint.json.gz, which sources.ts pins (SEPTUAGINT_SHA) and build.ts reads. Run `READER=greek-bible bun run
// fetch` first: the Greek is lxx-morph's analysis of Rahlfs's Septuagint with the Greek Bible reader's corrections
// (corpora/grc/greek-bible/septuagint/), and the glosses are that edition's, from the Middle Liddell and the LSJ.
// Usage: bun corpora/lat/vulgate/tools/septuagint.ts
//
// Jerome translated most of the Old Testament from the Hebrew, so the Latin does not translate the Greek: the two
// translate one text (the Greek itself only in the Psalms, which Jerome revised from the Greek, and in the books the
// Vulgate keeps in the Old Latin). The Greek orders, divides or numbers whole passages otherwise (Jeremiah, 3 Kingdoms,
// Sirach, the end of Exodus). The Greek article, which the Latin lacks, takes no part.
import { join } from "node:path";
import { lookUpLemmas } from "../../../../packs/grc/build/lookup";
import { lxxHeadwords } from "../../../../packs/grc/build/lxxmorph";
import { GRC_CACHE, LSJ_PARTS, lsjFile } from "../../../../packs/grc/build/sources";
import { cached } from "../../../grc/greek-bible/common";
import { MOVES, UNPRINTED } from "../../../grc/greek-bible/septuagint/alignment";
import { fixWord } from "../../../grc/greek-bible/septuagint/annotation";
import { readLxxMorph } from "../../../grc/greek-bible/septuagint/lib/lxxmorph";
import { lxxMorphFile } from "../../../grc/greek-bible/septuagint/sources";
import { BOOKS, OLD_TESTAMENT } from "../books";
import { SEPTUAGINT } from "../fetch";
import { align, latinVerses, writeAlignment, type ParallelVerse } from "./align";

/**
 * The Greek of each book of the Old Testament: lxx-morph's files (corpora/grc/greek-bible/septuagint/books.ts), each with the Greek
 * chapters taken (all by default) and what to add to their numbers for the Latin's. Joshua and Judges are Codex
 * Vaticanus's text, as in the Greek Bible reader's Septuagint; Tobit the longer text of Codex Sinaiticus, nearer the Vulgate's;
 * Daniel, Susanna and Bel Theodotion's, which the Vulgate's additions translate. Esdras and Nehemias are 2 Esdras,
 * and Baruch 6 is the Letter of Jeremiah.
 */
const GREEK: Readonly<Record<string, readonly { file: string; chapters?: readonly [number, number]; offset?: number }[]>> = {
  GEN: [{ file: "genesis" }],
  EXO: [{ file: "exodus" }],
  LEV: [{ file: "leviticus" }],
  NUM: [{ file: "numbers" }],
  DEU: [{ file: "deuteronomy" }],
  JOS: [{ file: "joshua-vaticanus-b" }],
  JDG: [{ file: "judges-vaticanus-b" }],
  RUT: [{ file: "ruth" }],
  "1SA": [{ file: "1-samuel" }],
  "2SA": [{ file: "2-samuel" }],
  "1KI": [{ file: "1-kings" }],
  "2KI": [{ file: "2-kings" }],
  "1CH": [{ file: "1-chronicles" }],
  "2CH": [{ file: "2-chronicles" }],
  EZR: [{ file: "2-esdras", chapters: [1, 10] }],
  NEH: [{ file: "2-esdras", chapters: [11, 23], offset: -10 }],
  TOB: [{ file: "tobit-sinaiticus" }],
  JDT: [{ file: "judith" }],
  EST: [{ file: "esther-greek" }],
  JOB: [{ file: "job-lxx" }],
  PSA: [{ file: "psalms-lxx" }],
  PRO: [{ file: "proverbs" }],
  ECC: [{ file: "ecclesiastes" }],
  SOL: [{ file: "song-of-solomon" }],
  WIS: [{ file: "wisdom" }],
  SIR: [{ file: "sirach" }],
  ISA: [{ file: "isaiah" }],
  JER: [{ file: "jeremiah-lxx" }],
  LAM: [{ file: "lamentations" }],
  BAR: [{ file: "baruch" }, { file: "letter-of-jeremiah", offset: 5 }],
  EZE: [{ file: "ezekiel" }],
  DAN: [
    { file: "daniel-theodotion" }, { file: "susanna-theodotion", offset: 12 },
    { file: "bel-and-the-dragon-theodotion", offset: 13 },
  ],
  HOS: [{ file: "hosea" }],
  JOE: [{ file: "joel" }],
  AMO: [{ file: "amos" }],
  OBA: [{ file: "obadiah" }],
  JON: [{ file: "jonah" }],
  MIC: [{ file: "micah" }],
  NAH: [{ file: "nahum" }],
  HAB: [{ file: "habakkuk" }],
  ZEP: [{ file: "zephaniah" }],
  HAG: [{ file: "haggai" }],
  ZEC: [{ file: "zechariah" }],
  MAL: [{ file: "malachi" }],
  "1MA": [{ file: "1-maccabees" }],
  "2MA": [{ file: "2-maccabees" }],
};

const oldTestament = BOOKS.filter((book) => (OLD_TESTAMENT as readonly string[]).includes(book.group));
const missing = oldTestament.filter((book) => !GREEK[book.code]);
if (missing.length) throw new Error(`No Greek for ${missing.map((book) => book.code).join(", ")}`);

const septuagint = cached("septuagint");
const greek = new Map<string, ParallelVerse[]>();
for (const book of oldTestament) {
  const verses: ParallelVerse[] = [];
  for (const { file, chapters, offset = 0 } of GREEK[book.code]!) {
    for (const verse of readLxxMorph(await septuagint(lxxMorphFile(file)), file, MOVES[file] ?? [])) {
      const [chapter, number] = verse.ref.split(":") as [string, string];
      if (chapters && (Number(chapter) < chapters[0] || Number(chapter) > chapters[1])) continue;
      const unprinted = UNPRINTED[`${file} ${verse.ref}`];
      const at = unprinted === undefined ? -1 : verse.words.findIndex((word) => word.surface === unprinted);
      const words = at < 0 ? verse.words : verse.words.toSpliced(at, 1);
      verses.push({
        ref: `${file} ${verse.ref}`,
        number: `${Number(chapter) + offset}.${number}`,
        lemmas: words.map((word) => fixWord(file, verse.ref, word).lemma).filter((lemma) => lemma !== "ὁ"),
      });
    }
  }
  greek.set(book.code, verses);
}

const { verses, lemmaTokens } = align(await latinVerses(oldTestament.map((book) => book.code)), greek);
const { glosses } = await lookUpLemmas({
  lemmaTokens, read: (rel) => Bun.file(join(GRC_CACHE, rel)).text(), homeric: new Map(), noEntry: {}, minCoverage: 0,
  // Any lemma may lack an entry: it is shown without a gloss.
  names: () => true, related: lxxHeadwords,
  files: { liddell: "middle-liddell.xml", lsj: lsjFile, lsjParts: LSJ_PARTS },
});
const glossed = [...lemmaTokens.keys()].sort().flatMap((lemma) => {
  const gloss = glosses.get(lemma);
  return gloss ? [[lemma, gloss] as const] : [];
});
await writeAlignment(SEPTUAGINT, { verses, glosses: Object.fromEntries(glossed) }, "SEPTUAGINT_SHA");
