// Builds the Greek New Testament for the Greek Bible reader (corpora/grc/greek-bible/build.ts).
//
// The Greek is Tischendorf's eighth edition with the lemmas and Robinson's tags of Sandborg-Petersen's digital text
// (lib/tischendorf.ts, packs/grc/build/robinson.ts), one work per book and one row per King James verse (alignment.ts).
// Tischendorf's paragraphs open with ¶. Each lemma's dictionary record holds the entries of Dodson's lexicon that its
// words' Strong's numbers name, then the Middle Liddell's and the LSJ's (packs/grc/build/lookup.ts).
import { join } from "node:path";
import type { Article } from "../../../../src/lib/dict";
import { pack as greek } from "../../../../packs/grc";
import { DodsonLexicon } from "../../../../packs/grc/build/equivalents";
import { lookUpLemmas } from "../../../../packs/grc/build/lookup";
import { robinsonMorph } from "../../../../packs/grc/build/robinson";
import { GRC_CACHE, LSJ_PARTS, lsjFile } from "../../../../packs/grc/build/sources";
import { lemmaSpelling, letters } from "../../../../packs/grc/build/spellings";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { parseKjvNt } from "../../../../scripts/core/kjv";
import type { Row, TextUnit, Work } from "../../../../scripts/core/types";
import { type BibleState, cached, type CollectionBuild, type Names } from "../common";
import { CARRIED, JOINED, OMITTED, RENUMBER, RENUMBERED } from "./alignment";
import { NO_ENTRY } from "./annotation";
import { BOOKS } from "./books";
import { readBook, versePieces, type TischWord } from "./lib/tischendorf";
import { tischendorfFile } from "./sources";

/** Share of tokens other than names whose lemma must have a dictionary entry. */
const MIN_COVERAGE = 0.999;

const read = cached("new-testament");

const INTRO = [
  "Constantin von Tischendorf found the Codex Sinaiticus, the oldest complete manuscript of the New Testament, at St " +
    "Catherine’s Monastery on Mount Sinai, and gave it great weight in the eighth edition of his <i>Novum Testamentum " +
    "Graece</i> (Leipzig, 1869–72). The Greek here is that edition as Ulrik Sandborg-Petersen published it digitally, " +
    "each word with its lemma and its grammar after Maurice A. Robinson’s analysis. The paragraphs are Tischendorf’s.",
  "The English is the King James Version (1611), which translates the Greek of the sixteenth-century printed editions; " +
    "the two differ in wording, and now and then in what a verse holds. Rows are the King James verses.",
];

export async function build(state: BibleState): Promise<CollectionBuild & { names: Names }> {
  const kjvSource = await read("kjv.txt");
  const dodson = new DodsonLexicon(await read("dodson.xml"));
  /** Lemma → tokens; lemma → Strong's number → tokens. */
  const lemmaTokens = new Map<string, number>();
  const strongs = new Map<string, Map<number, number>>();
  const usedRenumber = new Set<string>();
  const usedCarried = new Set<string>();
  const works: Work[] = [];

  for (const book of BOOKS) {
    const words = readBook(await read(tischendorfFile(book.file)), book.file);
    const analyses = new AnalysisTable();
    const analyze = (word: TischWord, form: string): number => {
      const lemma = lemmaSpelling(word.lemma);
      const morph = robinsonMorph(word.tag, word.lemma);
      if (!state.labelled.has(morph)) {
        greek.describeMorph(morph); // Throws on any word class, feature or value without an English label.
        state.labelled.add(morph);
      }
      lemmaTokens.set(lemma, (lemmaTokens.get(lemma) ?? 0) + 1);
      const numbers = strongs.get(lemma) ?? new Map<number, number>();
      numbers.set(word.strong, (numbers.get(word.strong) ?? 0) + 1);
      strongs.set(lemma, numbers);
      const analysis: [string, string, "e"] = [lemma, morph, "e"];
      state.paradigms.use(analysis);
      state.paradigms.attest(form, [analysis]);
      return analyses.add(analysis);
    };

    // Each Tischendorf verse's words, under the King James row it stands in.
    const greekRows = new Map<string, TischWord[]>();
    for (const word of words) {
      const verse = `${word.chapter}.${word.verse}`;
      const at = `${book.code} ${verse}`;
      if (Object.hasOwn(RENUMBER, at)) usedRenumber.add(at);
      const id = RENUMBER[at] ?? verse;
      greekRows.set(id, [...greekRows.get(id) ?? [], word]);
    }

    const kjv = parseKjvNt(kjvSource, book.code);
    const rows: Row[] = [];
    const omitted: string[] = [];
    let carried = "";
    for (const verse of kjv) {
      const id = `${verse.chapter}.${verse.verse}`;
      // The verse's own first letter continues the sentence the carried words began, but for the pronoun.
      let text = carried && !/^I\b/.test(verse.text) ? carried + verse.text[0]!.toLowerCase() + verse.text.slice(1) : carried + verse.text;
      carried = "";
      const from = CARRIED[`${book.code} ${id}`];
      if (from) {
        usedCarried.add(`${book.code} ${id}`);
        const at = text.indexOf(from);
        if (at < 0) throw new Error(`${book.code} ${id} has no words "${from}" to carry over`);
        carried = `${text.slice(at)} `;
        text = text.slice(0, at).trimEnd();
      }
      const english: TextUnit = { key: `kjv-${verse.chapter}-${verse.verse}`, kind: "prose", lines: [text] };
      const tokens = greekRows.get(id);
      greekRows.delete(id);
      if (JOINED.includes(`${book.code} ${id}`)) {
        const before = rows.at(-1);
        if (!before || tokens) throw new Error(`${book.code} ${id} is joined to the verse before but stands alone`);
        (before.sides.en as TextUnit[]).push(english);
        continue;
      }
      if (!tokens) omitted.push(id);
      rows.push({
        id,
        sides: {
          grc: tokens ? [{ key: `grc-${verse.chapter}-${verse.verse}`, kind: "prose", lines: [versePieces(tokens, analyze)] }] : [],
          en: [english],
        },
        ...tokens?.[0]?.opens ? {} : { continues: true as const },
      });
    }
    if (greekRows.size) throw new Error(`${book.code} verses without a King James row: ${[...greekRows.keys()].join(", ")}`);
    const expected = OMITTED[book.code] ?? [];
    if (omitted.join() !== expected.join()) {
      throw new Error(`${book.code} lacks ${omitted.join(", ") || "no verse"}; OMITTED lists ${expected.join(", ") || "none"}`);
    }

    const notes = [
      ...expected.length
        ? [`Tischendorf’s text leaves out ${expected.length === 1 ? "verse" : "verses"} ` +
          `${new Intl.ListFormat("en").format(expected.map((id) => id.replace(".", ":")))}, which the King James Version ` +
          "translates; there the English stands alone."]
        : [],
      ...RENUMBERED[book.code] ? [RENUMBERED[book.code]!] : [],
    ];
    works.push({
      slug: book.slug, rows, analyses: analyses.list, notes: {},
      intro: notes.length ? [INTRO[0]!, `${INTRO[1]} ${notes.join(" ")}`] : INTRO,
    });
  }
  const unusedRenumber = Object.keys(RENUMBER).filter((at) => !usedRenumber.has(at));
  if (unusedRenumber.length) throw new Error(`Renumbered verses that no verse used: ${unusedRenumber.join(", ")}`);
  const unusedCarried = Object.keys(CARRIED).filter((at) => !usedCarried.has(at));
  if (unusedCarried.length) throw new Error(`Carried English that no verse used: ${unusedCarried.join(", ")}`);

  // Dodson's entries for the Strong's numbers each lemma's words carry, the most frequent first.
  const own = new Map<string, { entries: Record<string, Article[]>; gloss: string }>();
  for (const [lemma, numbers] of strongs) {
    const found = [...numbers].sort((a, b) => b[1] - a[1]).flatMap(([strong]) => dodson.entries(strong));
    if (!found.length) continue;
    const glosses = [...new Set(found.map((entry) => entry.gloss))];
    own.set(lemma, { entries: { dodson: found.map((entry) => entry.article) }, gloss: glosses.join("; ") });
  }
  const lookups = await lookUpLemmas({
    lemmaTokens, read: (rel) => Bun.file(join(GRC_CACHE, rel)).text(), homeric: new Map(), noEntry: NO_ENTRY,
    minCoverage: MIN_COVERAGE, names: true, own,
    files: { liddell: "middle-liddell.xml", lsj: lsjFile, lsjParts: LSJ_PARTS },
  });

  // The names the Septuagint's unaccented ones are matched to: the text's lemmas, then Dodson's other headwords. Two
  // names of the same letters name neither.
  const names = new Map<string, { lemma: string; own?: { entries: Record<string, Article[]>; gloss: string } }>();
  const shared = new Set<string>();
  for (const lemma of lemmaTokens.keys()) {
    if (!/^\p{Lu}/u.test(lemma)) continue;
    const key = letters(lemma);
    if (names.has(key)) shared.add(key);
    names.set(key, { lemma });
  }
  for (const key of shared) names.delete(key);
  for (const [head, entries] of dodson.names()) {
    const key = letters(head);
    if (names.has(key) || shared.has(key)) continue;
    const gloss = [...new Set(entries.map((entry) => entry.gloss))].join("; ");
    names.set(key, { lemma: head, own: { entries: { dodson: entries.map((entry) => entry.article) }, gloss } });
  }

  return {
    works,
    lookups,
    names,
    summary: [
      `Dodson entries: ${own.size} lemmas; verses Tischendorf leaves out: ${Object.values(OMITTED).flat().length}`,
    ],
  };
}
