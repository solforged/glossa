// Builds Homer's works for the Ancient Greek reader (corpora/grc/greek/build.ts): the books of the Iliad and the Odyssey
// that site.ts lists. Perseus's Greek is the text; each printed word takes GLAUx's annotation of the same word
// (lib/glaux.ts align), repaired where annotation.ts says. Murray's English is paged as the Loeb is (Perseus's "cards",
// which name the Greek line they open at and begin at sentence starts), and rows.ts cuts each page into rows of a
// paragraph or so; within a row the Greek runs in Allen's (or Murray's) paragraphs.
import { readGlaux, type GlauxWord } from "../../../../packs/grc/build/glaux";
import { searchKey } from "../../../../packs/grc/spelling";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { analysis, cached, countLemma, type CollectionBuild } from "../common";
import { align, segments, type AlignedWord } from "../lib/glaux";
import { lineRange, outlined } from "../lib/outline";
import { CLASS_FIXES, FORM_FIXES, LEMMA_FIXES, MISSING, NO_ENTRY, TAG_PATCHES, TOKEN_FIXES, untagged } from "./annotation";
import { HEADINGS } from "./headings";
import { parseEnglish, parseGreek } from "./lib/perseus";
import { cutPage, type PageRow } from "./rows";
import { homer } from "./site";

export interface Poem {
  /** The poem's name in work slugs and cache paths. */
  name: "iliad" | "odyssey";
  /** The abbreviation that keys annotation.ts. */
  abbr: "Il." | "Od.";
  /** Murray's Iliad file breaks paragraphs with a new line; the Odyssey file wraps its lines. */
  newlines: "paragraphs" | "spaces";
}
export const POEMS: readonly Poem[] = [
  { name: "iliad", abbr: "Il.", newlines: "paragraphs" },
  { name: "odyssey", abbr: "Od.", newlines: "spaces" },
];
const read = cached("homer");

/**
 * Loeb pages that Perseus's Greek opens at another line than Murray's English, by work: the Greek's line → the English's.
 * Il. 3: Murray's page opens "But him Aphrodite snatched up" (381); the Greek's milestone stands two lines later.
 */
const CARD_FIXES: Readonly<Record<string, Readonly<Record<number, number>>>> = {
  "iliad-3": { 383: 381 },
};

/**
 * Loeb pages whose card names another line than the one they open at, in both of Perseus's files unless noted, by
 * work: the line named → the line the page opens at.
 * Od. 6: the page of "Nay, stranger, do thou quickly hearken" (ξεῖνε, σὺ δʼ ὦκʼ, 289) is named 288.
 * Od. 7: the pages of "So saying, flashing-eyed Athena departed" (ὣς ἄρα φωνήσασʼ, 78), "For as the Phaeacian men"
 * (ὅσσον Φαίηκες, 108), "So saying he sat down on the hearth" (ὣς εἰπὼν κατʼ ἄρʼ ἕζετʼ, 153) and "But if he is one
 * of the immortals" (εἰ δέ τις ἀθανάτων, 199) are each named a line early.
 * Il. 11, Il. 12 and Od. 11: the pages of "So long the missiles of either side struck home" (τόφρα μάλʼ, Il. 11.85),
 * "For the men above kept hurling stones" (οἳ δʼ ἄρα χερμαδίοισιν, Il. 12.154), "Then again Alcinous made answer"
 * (Od. 11.362), "So I spoke, and he straightway made answer" (487) and "There then I saw Minos" (568), likewise.
 * Il. 13: Murray's page of "On this wise spake they" (ὣς οἳ μὲν τοιαῦτα, 81) is named 82; the Greek's is right.
 * Il. 14: the page of "Now Hera of the golden throne" (Ἥρη δʼ εἰσεῖδε, 153) is named a line late.
 * Od. 14: Murray's pages of "Then the much-enduring, goodly Odysseus answered him" (148) and "But when Zeus, whose
 * voice is borne afar" (235) are named a line early; the Greek's are right.
 * Il. 16 and 17: the pages of "So saying he made for the warrior Cebriones" (ὣς εἰπὼν ἐπὶ Κεβριόνῃ, 751), named a line
 * early, and "So saying, he smote upon his shield" (ὣς εἰπὼν οὔτησε, 17.43), named a line late.
 * Il. 20: the page of "So spake the son of Cronos" (ὣς ἔφατο Κρονίδης, 31) is named a line early.
 * Od. 23: the page of "And now the bodies are all gathered together" (νῦν δʼ οἱ μὲν δὴ πάντες, 48) is named 49, a line
 * the edition leaves out.
 */
const MISNAMED_CARDS: Readonly<Record<string, Readonly<Record<number, number>>>> = {
  "odyssey-6": { 288: 289 },
  "iliad-11": { 84: 85 },
  "iliad-12": { 153: 154 },
  "iliad-13": { 82: 81 },
  "iliad-14": { 154: 153 },
  "iliad-16": { 750: 751 },
  "iliad-17": { 44: 43 },
  "iliad-20": { 30: 31 },
  "odyssey-7": { 77: 78, 107: 108, 152: 153, 198: 199 },
  "odyssey-11": { 361: 362, 486: 487, 567: 568 },
  "odyssey-14": { 147: 148, 234: 235 },
  "odyssey-23": { 49: 48 },
};

/**
 * Greek card milestones that stand before another line than the one they name, where Murray's page opens at the line
 * named, by work: the line named → the line it stands before.
 * Il. 15: the milestone of "Then among them spake Thoas" (281) stands before τάρβησαν (280).
 */
const MISPLACED_CARDS: Readonly<Record<string, Readonly<Record<number, number>>>> = {
  "iliad-15": { 281: 280 },
};

/**
 * Lines the edition leaves out with no note, as GLAUx does, by work: Il. 11.543 (which Aristotle quotes), Il. 14.269
 * (nearly 14.276), Od. 10.456 (the same as 10.488), Od. 16.101 and Od. 23.49.
 */
const OMITTED_LINES: Readonly<Record<string, readonly number[]>> = {
  "iliad-11": [543],
  "iliad-14": [269],
  "odyssey-10": [456],
  "odyssey-16": [101],
  "odyssey-23": [49],
};

/** The books site.ts lists, as [poem, book], in its order. */
export const books = (): [Poem, number][] => homer.works.map((work) => {
  const [, name, book] = /^(iliad|odyssey)-(\d+)$/u.exec(work.slug) ?? [];
  const poem = POEMS.find((p) => p.name === name);
  if (!poem) throw new Error(`Homer: no poem for work ${work.slug}`);
  return [poem, Number(book)];
});

/** GLAUx's tokens of a poem, words only, by book, with annotation.ts's TOKEN_FIXES; `used` collects the fixes made. */
export async function glauxBooks(poem: Poem, used: Set<string>): Promise<Map<number, GlauxWord[]>> {
  const out = new Map<number, GlauxWord[]>();
  for (const raw of readGlaux(await read(`glaux-${poem.name}.xml`))) {
    if (!/\p{L}/u.test(raw.form)) continue;
    const key = `${poem.abbr} ${raw.line} ${raw.form}`;
    const fix = TOKEN_FIXES[key];
    if (fix !== undefined) {
      if (used.has(key)) throw new Error(`Homer: TOKEN_FIXES ${key} is ambiguous`);
      used.add(key);
      if (fix === null) continue;
    }
    const token = fix ? { ...raw, ...fix } : raw;
    const book = Number(token.line.split(".")[0]);
    const list = out.get(book);
    if (list) list.push(token);
    else out.set(book, [token]);
  }
  return out;
}

export async function lemmas(): Promise<Set<string>> {
  return new Set((await build()).lemmaTokens.keys());
}

/** A book's printed lines, in printed order (as GLAUx's tokens run), each word paired with GLAUx's tokens. */
export async function alignBook(poem: Poem, book: number, tokens: readonly GlauxWord[]) {
  const text = parseGreek(await read(`${poem.name}-greek.xml`), book, {
    misnamed: { ...MISNAMED_CARDS[`${poem.name}-${book}`], ...MISPLACED_CARDS[`${poem.name}-${book}`] },
    omitted: OMITTED_LINES[`${poem.name}-${book}`],
  });
  const lines = text.lines.map((line) => {
    const words: { surface: string; at: string }[] = [];
    const parts = line.text.split(/([\p{L}\p{M}]+)/u).filter(Boolean)
      .map((part) => (/^[\p{L}\p{M}]/u.test(part) ? words.push({ surface: part, at: `${poem.abbr} ${book}.${line.n}` }) - 1 : part));
    return { ...line, parts, words };
  });
  const aligned = align(lines.flatMap((line) => line.words), tokens, {
    variant: () => false,
    missing: (at, surface) => {
      const analysis = MISSING[`${at} ${surface}`];
      return analysis && { ...analysis, at: `${at} (not in GLAUx)`, form: surface, relation: "", line: at.split(" ")[1]! };
    },
  });
  let next = 0;
  // A misplaced milestone's page opens at the line it names.
  const misplaced = new Map(Object.entries(MISPLACED_CARDS[`${poem.name}-${book}`] ?? {}).map(([named, at]) => [at, Number(named)]));
  const cards = text.cards.map((line) => misplaced.get(line) ?? line);
  return { cards, lines: lines.map((line) => ({ ...line, aligned: aligned.slice(next, next += line.words.length) })) };
}

/** The repairs of annotation.ts that a build has made, by key. */
export interface Used {
  patches: Set<string>;
  forms: Set<string>;
  fixes: Set<string>;
  classes: Set<string>;
}
export const emptyUsed = (): Used => ({ patches: new Set(), forms: new Set(), fixes: new Set(), classes: new Set() });

/**
 * A printed word's tokens with annotation.ts's repairs: its TAG_PATCHES (`key` is "poem book.line printed-word"), then
 * FORM_FIXES, LEMMA_FIXES and CLASS_FIXES. Throws on a token left without a lemma or tag.
 */
export function repairWord(key: string, tokens: readonly GlauxWord[], used: Used): GlauxWord[] {
  const patches = TAG_PATCHES[key];
  if (patches) {
    if (patches.length !== tokens.length) throw new Error(`${key}: ${patches.length} patches for ${tokens.length} tokens`);
    used.patches.add(key);
  }
  return tokens.map((token, k): GlauxWord => {
    const patched = { ...token, ...patches?.[k] };
    if (untagged(patched)) throw new Error(`${key}: ${token.form} (GLAUx ${token.at}) has no lemma or tag and no patch`);
    let lemma = patched.lemma;
    let postag = patched.postag;
    const [forms, byForm, degree] = FORM_FIXES[lemma] ?? [];
    if (forms?.test(searchKey(token.form))) {
      used.forms.add(lemma);
      lemma = byForm!;
      if (degree) postag = postag.slice(0, 8) + degree;
    }
    const fix = LEMMA_FIXES[lemma];
    if (fix) used.fixes.add(lemma);
    lemma = fix ?? lemma;
    const wordClass = CLASS_FIXES[lemma];
    if (wordClass) used.classes.add(lemma);
    return { ...patched, lemma, postag: wordClass ? wordClass + postag.slice(1) : postag };
  });
}

/** Builds the books: their works, and the tokens of each lemma. */
export async function build(): Promise<CollectionBuild> {
  const usedDifferences = new Set<string>();
  const used = emptyUsed();
  const counts = { words: 0, divided: 0 };
  const lemmaTokens = new Map<string, number>();
  const works: Work[] = [];
  const summary: string[] = [];
  const glaux = new Map<Poem, Map<number, GlauxWord[]>>();

  for (const [poem, book] of books()) {
    if (!glaux.has(poem)) glaux.set(poem, await glauxBooks(poem, usedDifferences));
    const slug = `${poem.name}-${book}`;
    const { cards, lines } = await alignBook(poem, book, glaux.get(poem)!.get(book) ?? []);
    const english = parseEnglish(await read(`${poem.name}-murray.xml`), book, poem.newlines);
    for (const [named, line] of Object.entries(MISNAMED_CARDS[slug] ?? {})) {
      const page = english.find((card) => card.start === Number(named));
      if (!page) throw new Error(`${slug}: no English page named ${named}`);
      page.start = line;
    }
    for (const [greek, murray] of Object.entries(CARD_FIXES[slug] ?? {})) {
      const i = cards.indexOf(Number(greek));
      if (i < 0) throw new Error(`${slug}: no Greek page at ${greek} to move`);
      cards[i] = murray;
    }
    if (english.map((card) => card.start).join() !== cards.join()) {
      throw new Error(`${slug}: Murray's pages (${english.map((c) => c.start).join()}) differ from the Greek's (${cards.join()})`);
    }

    const table = new AnalysisTable();
    const pieces = lines.map((line): Piece[] => line.parts.map((part) => {
      if (typeof part === "string") return part;
      const { surface, tokens } = line.aligned[part]!;
      const key = `${poem.abbr} ${book}.${line.n} ${surface}`;
      if (MISSING[key]) usedDifferences.add(key);
      counts.words++;
      if (tokens.length > 1) counts.divided++;
      const repaired = repairWord(key, tokens, used);
      for (const token of repaired) countLemma(lemmaTokens, token.lemma);
      return [surface, wordIds({ surface, tokens: repaired }, table)];
    }));

    // A page runs from the printed line its card names to the next page's; a Greek paragraph opens where the editor
    // marks one, and where the numbering breaks (a line printed out of its place).
    const opens = english.map((page) => lines.findIndex((line) => line.n === page.start));
    if (opens.some((at, p) => at < 0 || (p > 0 && at <= opens[p - 1]!))) throw new Error(`${slug}: the pages do not open in order`);
    const rows: Row[] = [];
    for (const [p, page] of english.entries()) {
      const pageLines = lines.slice(opens[p], opens[p + 1]);
      const end = english[p + 1]?.start ?? pageLines.at(-1)!.n + 1;
      const cut: PageRow[] = cutPage(pageLines, page, end);
      for (const [r, { from, paragraphs }] of cut.entries()) {
        const first = pageLines[from]!.n;
        const grc: SourceUnit[] = [];
        let unit: SourceUnit | undefined;
        for (let i = opens[p]! + from, to = opens[p]! + (cut[r + 1]?.from ?? pageLines.length); i < to; i++) {
          const line = lines[i]!;
          if (!unit || line.paragraph || unit.firstLine! + unit.lines.length !== line.n) {
            unit = { key: `hg-${line.n}`, kind: "stanza", firstLine: line.n, lines: [] };
            grc.push(unit);
          }
          unit.lines.push(pieces[i]!);
        }
        const en: TextUnit[] = paragraphs.map((text, k) => ({ key: `mu-${first}-${k}`, kind: "prose", lines: [text] }));
        rows.push({ id: `${book}.${first}`, sides: { grc, en } });
      }
    }
    works.push({ slug, rows, analyses: table.list, notes: {} });
    summary.push(`  ${slug}: ${lines.length} lines in ${english.length} pages cut into ${rows.length} rows, ` +
      `${rows.reduce((n, row) => n + row.sides.grc!.length, 0)} Greek paragraphs`);
  }
  const unused = (table: object, used: Set<string>) => Object.keys(table).filter((key) => !used.has(key));
  if (unused(TAG_PATCHES, used.patches).length) throw new Error(`TAG_PATCHES not found in the text: ${unused(TAG_PATCHES, used.patches).join(", ")}`);
  const differences = unused({ ...TOKEN_FIXES, ...MISSING }, usedDifferences);
  if (differences.length) throw new Error(`TOKEN_FIXES or MISSING not found in the text: ${differences.join(", ")}`);
  if (unused(FORM_FIXES, used.forms).length) throw new Error(`FORM_FIXES not found in the annotation: ${unused(FORM_FIXES, used.forms).join(", ")}`);
  if (unused(CLASS_FIXES, used.classes).length) throw new Error(`CLASS_FIXES not found in the annotation: ${unused(CLASS_FIXES, used.classes).join(", ")}`);
  if (unused(LEMMA_FIXES, used.fixes).length) throw new Error(`LEMMA_FIXES not found in the annotation: ${unused(LEMMA_FIXES, used.fixes).join(", ")}`);
  const tokens = [...lemmaTokens.values()].reduce((a, b) => a + b, 0);
  summary.push(`  tokens: ${tokens} in ${counts.words} printed words (${counts.divided} divided by GLAUx: one analysis per part), ${used.patches.size} words patched`);
  // The headings name lines; a row's id opens with its book.
  const cited = Object.fromEntries(Object.entries(HEADINGS).map(([slug, headings]) =>
    [slug, headings.map(([line, title]) => [`${slug.slice(slug.indexOf("-") + 1)}.${line}`, title] as const)]));
  return { works: outlined(works, cited, lineRange), lemmaTokens, noEntry: NO_ENTRY, summary };
}

/**
 * A printed word's analyses: one for each token. A word that GLAUx divides (οὐδέ as οὐ + -δέ) has one analysis for each
 * of its parts, named by the part's letters.
 */
function wordIds(word: AlignedWord, table: AnalysisTable): number[] {
  const { surface, tokens } = word;
  if (tokens.length === 1) return [table.add(analysis(tokens[0]!))];
  const parts = segments(surface, tokens);
  return tokens.map((token, i) => table.add(analysis(token, parts[i])));
}
