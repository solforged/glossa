// Builds Pindar's 45 victory odes for the Ancient Greek reader (corpora/grc/greek/build.ts).
// Perseus's Greek is the text; each printed word takes GLAUx's annotation of the same word (alignment.ts). Each row is
// a strophe, antistrophe or epode of the Greek, beside the passages of Svarlien's English that fall in it.
import type { AgdtWord } from "../../../../packs/grc/build/agdt";
import { readGlaux, type GlauxWord } from "../../../../packs/grc/build/glaux";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { sourceUnits, type Piece, type Row, type SourceUnit, type TextUnit, type Work } from "../../../../scripts/core/types";
import { analysis, cached, countLemma, type CollectionBuild } from "../common";
import { align, crasis, segments, type AlignedWord } from "../lib/glaux";
import { LEMMA_FIXES, NO_ENTRY, TAG_PATCHES, TEXT_FIXES, untagged, VARIANTS } from "./annotation";
import { lineRange, withHeadings } from "../lib/outline";
import { cut, fixText, textOf, type Part, type Text, type Word } from "../lib/text";
import { parseEnglish, parseGreek, type EnglishPassage, type GreekLine, type Ode } from "./lib/perseus";
import { pindar } from "./site";
import { BOOKS, englishFile, glauxFile, greekFile, type Book } from "./sources";

const read = cached("pindar");

/** The lemmas of the odes: GLAUx's, with the build's repairs (annotation.ts); the Wiktionary extract's lemmas. */
export async function lemmas(): Promise<Set<string>> {
  const out = new Set<string>([...Object.values(LEMMA_FIXES),
    ...Object.values(TAG_PATCHES).flat().flatMap((patch) => (patch?.lemma ? [patch.lemma] : []))]);
  for (const book of BOOKS) for (const { lemma } of readGlaux(await read(glauxFile(book)))) if (lemma) out.add(lemma);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// 1. The text: each ode's lines, repaired (annotation.ts TEXT_FIXES), cut into printed words, checked against the
// English's strophes.

const usedTextFixes = new Set<string>();
function lineText(line: GreekLine, cite: string): Text {
  const text = textOf(line.spans);
  for (const [from, to] of TEXT_FIXES[cite] ?? []) {
    fixText(text, from, to, cite);
    usedTextFixes.add(cite);
  }
  return text;
}

interface Line {
  n: number;
  parts: Part[];
}
/** What a line may print besides its words. */
const PUNCTUATION = /[ ,.;·:!?—]/gu;

/** The Greek and the English agree strophe by strophe, and each English passage lies in its strophe's lines. */
function checkStrophes(book: Book, ode: Ode<GreekLine>, english: Ode<EnglishPassage> | undefined): void {
  const what = `${book.abbr} ${ode.n}`;
  if (!english || english.n !== ode.n) throw new Error(`${what}: no English ode`);
  if (english.strophes.length !== ode.strophes.length) throw new Error(`${what}: ${ode.strophes.length} strophes, Svarlien ${english.strophes.length}`);
  ode.strophes.forEach((strophe, i) => {
    const other = english.strophes[i]!;
    if (other.kind !== strophe.kind || (other.n !== strophe.n && !Number.isNaN(other.n))) {
      throw new Error(`${what}: ${strophe.kind} ${strophe.n} is ${other.kind} ${other.n} in the English`);
    }
    const first = strophe.items[0]!.n;
    const last = strophe.items.at(-1)!.n;
    for (const passage of other.items) {
      if (passage.n < first || passage.n > last) throw new Error(`${what}: English passage ${passage.n} outside ${strophe.kind} ${strophe.n} (${first}–${last})`);
    }
  });
}

interface BookData {
  book: Book;
  odes: { greek: Ode<Line>; english: Ode<EnglishPassage> }[];
  words: Word[];
  aligned: AlignedWord[];
}

/** Builds the odes: their works, and the tokens of each lemma. */
export async function build(): Promise<CollectionBuild> {
  const usedVariants = new Set<string>();
  const books: BookData[] = [];
  for (const book of BOOKS) {
    const greekOdes = parseGreek(await read(greekFile(book)), book.name);
    const englishOdes = parseEnglish(await read(englishFile(book)), book.name);
    if (englishOdes.length !== greekOdes.length) throw new Error(`${book.name}: ${greekOdes.length} odes, Svarlien ${englishOdes.length}`);
    const words: Word[] = [];
    const odes = greekOdes.map((ode, i) => {
      checkStrophes(book, ode, englishOdes[i]);
      const strophes = ode.strophes.map((strophe) => ({
        ...strophe,
        items: strophe.items.map((line): Line => {
          const at = `${book.abbr} ${ode.n}.${line.n}`;
          return { n: line.n, parts: cut(lineText(line, at), at, words, PUNCTUATION) };
        }),
      }));
      return { greek: { n: ode.n, strophes }, english: englishOdes[i]! };
    });
    const tokens = readGlaux(await read(glauxFile(book)));
    const aligned = align(words, tokens, {
      variant: (at, surface, token) => {
        const key = `${at} ${surface}`;
        if (VARIANTS[key] !== token.form) return false;
        usedVariants.add(key);
        return true;
      },
    });
    books.push({ book, odes, words, aligned });
  }
  const unusedTextFixes = Object.keys(TEXT_FIXES).filter((cite) => !usedTextFixes.has(cite));
  if (unusedTextFixes.length) throw new Error(`TEXT_FIXES not used: ${unusedTextFixes.join(", ")}`);
  const unusedVariants = Object.keys(VARIANTS).filter((key) => !usedVariants.has(key));
  if (unusedVariants.length) throw new Error(`VARIANTS not used: ${unusedVariants.join(", ")}`);

  // 2. The tokens of each word, repaired where GLAUx is incomplete or wrong.

  const usedPatches = new Set<string>();
  const usedFixes = new Set<string>();
  const counts = { tokens: 0, words: 0, divided: 0, crasis: 0, patched: 0 };
  const lemmaTokens = new Map<string, number>();
  /** Each book's words' repaired tokens, by word index. */
  const repaired = new Map<Book, AgdtWord[][]>();
  for (const { book, words, aligned } of books) {
    repaired.set(book, aligned.map(({ surface, tokens }, i) => {
      if (!tokens.length) return [];
      const key = `${words[i]!.at} ${surface}`;
      const patches = TAG_PATCHES[key];
      if (patches) {
        if (patches.length !== tokens.length) throw new Error(`${key}: ${patches.length} patches for ${tokens.length} tokens`);
        usedPatches.add(key);
      }
      counts.words++;
      if (tokens.length > 1) counts.divided++;
      if (tokens.some(crasis)) counts.crasis++;
      return tokens.map((token: GlauxWord, k): AgdtWord => {
        const patch = patches?.[k];
        if (patch) counts.patched++;
        const patched = { ...token, ...patch };
        if (untagged(patched)) throw new Error(`${key}: ${token.form} (GLAUx ${token.at}) has no lemma or tag and no patch`);
        const lemma = LEMMA_FIXES[patched.lemma] ?? patched.lemma;
        if (patched.lemma in LEMMA_FIXES) usedFixes.add(patched.lemma);
        counts.tokens++;
        countLemma(lemmaTokens, lemma);
        return { at: patched.at, form: patched.form, lemma, postag: patched.postag, relation: patched.relation };
      });
    }));
  }
  const unusedPatches = Object.keys(TAG_PATCHES).filter((key) => !usedPatches.has(key));
  if (unusedPatches.length) throw new Error(`TAG_PATCHES not found in the text: ${unusedPatches.join(", ")}`);
  const unusedFixes = Object.keys(LEMMA_FIXES).filter((lemma) => !usedFixes.has(lemma));
  if (unusedFixes.length) throw new Error(`LEMMA_FIXES not found in the annotation: ${unusedFixes.join(", ")}`);

  // 3. Analyses, pieces and rows: one work per ode.
  const works: Work[] = [];
  let noteCount = 0;
  for (const { book, odes, words, aligned } of books) {
    const tokensOf = repaired.get(book)!;
    for (const { greek: ode, english } of odes) {
      const slug = `${book.name.toLowerCase()}-${ode.n}`;
      const table = new AnalysisTable();
      const piece = (part: Part): Piece => {
        if (typeof part === "string") return part;
        const word = words[part]!;
        const tokens = tokensOf[part]!;
        if (!tokens.length) return word.surface; // deleted by the editor, and not annotated
        const parts = tokens.length > 1 ? segments(word.surface, aligned[part]!.tokens) : [undefined];
        const ids = tokens.map((token, i) => table.add(analysis(token, parts[i])));
        return word.supplied ? [word.surface, ids, 1] : [word.surface, ids];
      };
      const notes: Record<string, string> = {};
      const rows: Row[] = ode.strophes.map((strophe, i): Row => {
        const first = strophe.items[0]!.n;
        const lines = strophe.items.map((line) => line.parts.map(piece));
        const passages = english.strophes[i]!.items;
        const keys: string[] = [];
        for (const passage of passages) {
          passage.notes.forEach((note, k) => {
            const key = `sv-${passage.n}-${k + 1}`;
            notes[key] = note;
            keys.push(key);
          });
        }
        noteCount += keys.length;
        const unit: TextUnit = { key: `sv-${first}`, kind: "prose", lines: passages.map((p) => p.text), ...(keys.length ? { notes: keys } : {}) };
        const { key, name } = KINDS[strophe.kind]!;
        const label = `${name} ${strophe.n}`;
        const source: SourceUnit = { key: `${key}${strophe.n}-${first}`, kind: "stanza", label, firstLine: first, lines };
        return { id: `${ode.n}.${first}`, sides: { grc: [source], en: [unit] } };
      });
      // The contents name the strophes, one to a row.
      const headings = rows.map((row) => [row.id, sourceUnits(row, "grc")[0]!.label!] as const);
      works.push(withHeadings({ slug, rows, analyses: table.list, notes }, headings, lineRange));
    }
  }
  if (pindar.works.map((w) => w.slug).join() !== works.map((w) => w.slug).join()) throw new Error("Pindar lists other works than the odes built");
  return {
    works, lemmaTokens, noEntry: NO_ENTRY,
    summary: [`  tokens: ${counts.tokens} in ${counts.words} printed words (${counts.divided} divided by GLAUx, ` +
      `${counts.crasis} of them crases), ${counts.patched} patched; Svarlien's notes: ${noteCount}`],
  };
}

/** Perseus's milestone kinds: the key prefix of a strophe's unit, and its name over the Greek. */
const KINDS: Readonly<Record<string, { key: string; name: string }>> = {
  "str.": { key: "s", name: "Strophe" }, "ant.": { key: "a", name: "Antistrophe" }, epode: { key: "e", name: "Epode" },
};
