// Builds the Bhagavadgītā's eighteen chapters, with the DCS annotation and Besant's English, for the Sanskrit reader
// (corpora/san/sanskrit/build.ts). Chapters 1–2 use Besant's sandhied Sanskrit; the remaining chapters retain DCS surface
// tokens and lines.
import { join } from "node:path";
import { pack as sanskrit } from "../../../../packs/san";
import type { DcsToken } from "../../../../packs/san/build/conllu";
import { dcsMorph } from "../../../../packs/san/build/morph";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { sourceUnits, type SourceUnit, type Piece, type Work } from "../../../../scripts/core/types";
import type { CollectionBuild, Dictionaries, LemmaRows } from "../common";
import { readDcsChapter } from "./alignment";
import { alignEnglish } from "./english-alignment";
import { parseBesant } from "./lib/besant";
import { parseBesantSanskrit } from "./lib/besant-sanskrit";
import { gita } from "./site";
import { CACHE, CHAPTERS, SOURCES } from "./sources";
import { alignBesantSanskrit } from "./surface-alignment";

export async function build({ dcs: dictionary }: Dictionaries): Promise<CollectionBuild> {
  const lemmaRows: LemmaRows = new Map();
  const labelledMorphs = new Set<string>();
  let grammaticalWords = 0;
  let multiwordTokens = 0;
  let unanalysedTokens = 0;

  function piecesFor(tokens: readonly DcsToken[], context: string, table: AnalysisTable): Piece[] {
    const pieces: Piece[] = [];
    for (const token of tokens) {
      if (pieces.length) pieces.push(" ");
      const multiword = token.words.length > 1;
      if (multiword) multiwordTokens++;
      const ids = token.words.map((word) => {
        grammaticalWords++;
        const key = sanskrit.fold(word.lemma);
        const matches = word.misc.LemmaId
          ? [dictionary.byId.get(word.misc.LemmaId)]
          : dictionary.byWord.get(key) ?? [];
        if (word.misc.LemmaId && !matches[0]) throw new Error(`Unknown DCS LemmaId ${word.misc.LemmaId}`);
        const records = lemmaRows.get(key) ?? new Map();
        for (const match of matches) if (match) records.set(match.id, match);
        lemmaRows.set(key, records);
        const morph = dcsMorph(word.upos, word.features);
        if (!labelledMorphs.has(morph)) {
          sanskrit.describeMorph(morph); // Throws on any word class, feature or value without an English label.
          labelledMorphs.add(morph);
        }
        // The word as DCS segments it, when sandhi changes the written form or the token joins several words.
        const unsandhied = (word.misc.Unsandhied || word.form).normalize("NFC");
        return table.add(multiword || unsandhied !== token.form.normalize("NFC")
          ? [word.lemma, morph, "e", unsandhied]
          : [word.lemma, morph, "e"]);
      });
      if (!ids.length) {
        if (!token.unanalysed) throw new Error(`Unanalysed Sanskrit surface token in ${context}: ${token.form}`);
        unanalysedTokens++;
      }
      pieces.push([token.form, ids]);
    }
    return pieces;
  }

  const works: Work[] = [];
  const chapterCounts: string[] = [];
  let sanskritVerses = 0;
  let englishVerses = 0;
  const tables = new Map<string, AnalysisTable>();
  for (const source of CHAPTERS) {
    const chapter = source.chapter;
    const definition = gita.works.find((work) => work.slug === `bhagavad-gita-${chapter}`);
    if (!definition) throw new Error(`Missing Gītā chapter ${chapter} site definition`);
    const supplementFile = `chapter-${chapter}-parsed.conllu`;
    const supplement = Object.hasOwn(SOURCES, supplementFile)
      ? await Bun.file(join(CACHE, supplementFile)).text()
      : undefined;
    const dcs = readDcsChapter(chapter, await Bun.file(join(CACHE, `chapter-${chapter}.conllu`)).text(), supplement);
    const pageWiki = await Promise.all(source.pages.map(([page]) => Bun.file(join(CACHE, "besant", `${page}.wiki`)).text()));
    const besant = parseBesant(
      await Bun.file(join(CACHE, `discourse-${chapter}.wiki`)).text(),
      pageWiki,
      chapter,
    );
    if (besant.title !== definition.english) {
      throw new Error(`Besant chapter ${chapter} colophon differs from the site: ${besant.title}`);
    }
    const sanskritDisplay = chapter <= 2 ? parseBesantSanskrit(chapter, pageWiki) : undefined;
    const table = new AnalysisTable();
    tables.set(definition.slug, table);
    const on = new Map<number, SourceUnit[]>();
    for (const [verse, sourceVerse] of dcs) {
      if (sanskritDisplay) {
        const display = sanskritDisplay.get(verse);
        if (!display) throw new Error(`Missing Besant Sanskrit verse ${chapter}.${verse}`);
        const aligned = alignBesantSanskrit(chapter, verse, sourceVerse, display);
        const stanzaLines = aligned.filter((unit) => unit.kind === "stanza").reduce((count, unit) => count + unit.lines.length, 0);
        let lineNumber = 0;
        let labelled = false;
        on.set(verse, aligned.map((unit, index): SourceUnit => {
          const lines = unit.lines.map((tokens) => {
            const pieces = piecesFor(tokens, `${chapter}.${verse}`, table);
            if (unit.kind === "head") pieces.push("\u00A0|");
            else {
              lineNumber++;
              pieces.push(lineNumber < stanzaLines ? "\u00A0|" : "\u00A0||");
            }
            return pieces;
          });
          const label = unit.kind === "stanza" && !labelled ? String(verse) : undefined;
          if (label) labelled = true;
          return { key: `besant-sa-${verse}-${index + 1}`, kind: unit.kind, ...(label ? { label } : {}), lines };
        }));
        continue;
      }
      const units: SourceUnit[] = sourceVerse.heads.map((head) => ({
        key: `dcs-${head.id}`, kind: "head", lines: [piecesFor(head.tokens, head.id, table)],
      }));
      const lines = sourceVerse.lines.map((line, index) => [
        ...piecesFor(line.tokens, line.id, table), index === sourceVerse.lines.length - 1 ? "\u00A0||" : "\u00A0|",
      ]);
      if (!lines.length) throw new Error(`DCS verse ${chapter}.${verse} has no Sanskrit lines`);
      units.push({
        key: `dcs-${sourceVerse.lines.map((line) => line.id).join("-")}`,
        kind: "stanza", label: String(verse), lines,
      });
      on.set(verse, units);
    }
    const rows = alignEnglish(chapter, on, besant.verses);
    works.push({ slug: definition.slug, rows, analyses: table.list, notes: {} });
    sanskritVerses += dcs.size;
    englishVerses += besant.verses.size;
    chapterCounts.push(`chapter ${String(chapter).padStart(2)}: DCS ${dcs.size}, Besant ${besant.verses.size}, rows ${rows.length}`);
  }
  if (works.length !== 18 || gita.works.length !== 18) throw new Error("The Gītā requires eighteen chapter works");

  // Words with no analysis of their own (Besant's extra speaker captions in chapter 1, the second half of the verb he
  // splits at 2.67, the four unannotated chapter 13 words) get candidate analyses ("a"): those DCS gives the same
  // written form as a single word elsewhere in the Gītā, most frequent first. Speaker captions look first among other
  // captions, where a name is nominative rather than the vocative of the verses.
  type Tally = Map<string, { lemma: string; morph: string; count: number }>;
  const attested = { head: new Map<string, Tally>(), any: new Map<string, Tally>() };
  function eachWord(work: Work, visit: (piece: [string, number[]], head: boolean) => void): void {
    for (const row of work.rows) for (const unit of sourceUnits(row, "sa")) for (const line of unit.lines) {
      for (const piece of line) if (typeof piece !== "string") visit(piece as [string, number[]], unit.kind === "head");
    }
  }
  for (const work of works) {
    eachWord(work, ([form, ids], head) => {
      const analysis = ids.length === 1 ? work.analyses[ids[0]!]! : undefined;
      if (!analysis || analysis[2] !== "e") return;
      const key = sanskrit.fold(form);
      for (const index of head ? [attested.head, attested.any] : [attested.any]) {
        const tally = index.get(key) ?? new Map();
        const entry = tally.get(`${analysis[0]}\t${analysis[1]}`) ?? { lemma: analysis[0], morph: analysis[1], count: 0 };
        entry.count++;
        tally.set(`${analysis[0]}\t${analysis[1]}`, entry);
        index.set(key, tally);
      }
    });
  }
  let candidateTokens = 0;
  for (const work of works) {
    const table = tables.get(work.slug)!;
    eachWord(work, (piece, head) => {
      if (piece[1].length) return;
      const key = sanskrit.fold(piece[0]);
      const tally = (head ? attested.head.get(key) : undefined) ?? attested.any.get(key);
      if (!tally) return;
      piece[1] = [...tally.values()].sort((a, b) => b.count - a.count).map((c) => table.add([c.lemma, c.morph, "a"]));
      candidateTokens++;
      unanalysedTokens--;
    });
  }

  return {
    works,
    lemmaRows,
    summary: [
      ...chapterCounts,
      `verses: DCS ${sanskritVerses}, Besant ${englishVerses}; works: ${works.length}`,
      `DCS: ${grammaticalWords} grammatical words, ${multiwordTokens} multiword tokens; labelled morphologies: ${labelledMorphs.size}`,
      `source forms without analyses: ${candidateTokens} with candidates attested elsewhere, ${unanalysedTokens} without`,
    ],
  };
}
