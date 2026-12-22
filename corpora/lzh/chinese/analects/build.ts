// Builds the twenty books of the Analects for the Classical Chinese reader (corpora/lzh/chinese/build.ts).
// The Chinese is the Kyoto treebank's own text (amended.tsv puts back what it drops), every token with its lemma, UPOS,
// features and gloss; Legge's Chinese gives the chapters and the punctuation (alignment.ts), his English the
// translation. One work per book, one row per chapter of Legge's, preceded by a row for the book's title.
import { fold } from "../../../../packs/lzh/spelling";
import type { LemmaState } from "../../../../packs/lzh/build/state";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row, SourceUnit, Work } from "../../../../scripts/core/types";
import { amend, cached, type CollectionBuild, KYOTO_FILE } from "../common";
import { alignBook, DIFFERENCES, MISSING_MARKERS, REPEATED, SUBSTITUTES, Used, type AlignedChapter } from "./alignment";
import { parseKyoto, type KyotoToken } from "./lib/conllu";
import { parseLegge } from "./lib/legge";
import { analects, BOOKS } from "./site";
import { CACHE as FILES } from "./sources";
import { markSenses } from "../senses";

/** Legge's English heading in title case, for comparison with BOOKS and display. */
const titleCase = (heading: string): string => heading.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());

/**
 * A token as a word of the text. The treebank lemmatizes to Kanripo's forms (為 → 爲); the reader shows the form the
 * text prints, which is the folded one.
 */
function word(state: LemmaState, token: KyotoToken, table: AnalysisTable): Piece {
  if (fold(token.form) !== token.form) throw new Error(`The text prints ${token.form}, a form the pack folds away`);
  if (token.lemma !== token.form && fold(token.lemma) !== token.form) throw new Error(`Lemma ${token.lemma} of ${token.form} is not a listed variant`);
  return state.word(token.lemma, token, table);
}

/** One chapter's pieces: Kyoto's words with Legge's punctuation, a line to each sentence ending in 。. */
function chapterLines(state: LemmaState, chapter: AlignedChapter, table: AnalysisTable): Piece[][] {
  const lines: Piece[][] = [[]];
  let offset = 0;
  for (const sentence of chapter.sentences) {
    for (const token of sentence.tokens) {
      lines.at(-1)!.push(word(state, token, table));
      offset += token.form.length;
      const mark = chapter.marks.get(offset - 1);
      if (mark) {
        lines.at(-1)!.push(mark);
        if (mark.includes("。")) lines.push([]);
      }
    }
  }
  if (!lines.at(-1)!.length) lines.pop();
  return lines;
}

export async function build(state: LemmaState): Promise<CollectionBuild> {
  const read = cached("analects");
  const books = parseKyoto(await read(KYOTO_FILE));
  await amend("analects", books.flatMap((book) => book.sentences));
  const legge = parseLegge(await read(FILES.legge));

  const used = new Used();
  const works: Work[] = [];
  const alignment = { chapters: 0, same: 0, substituted: 0, differences: 0, marks: 0 };
  legge.forEach((leggeBook, index) => {
    const kyoto = books[index]!;
    const info = BOOKS[index]!;
    const work = analects.works[index]!;
    if (kyoto.book !== leggeBook.book || work.slug !== `analects-${kyoto.book}`) throw new Error(`Book ${index + 1} out of order`);
    if (!kyoto.title.text.startsWith(`${info.zh}篇第`)) throw new Error(`Book ${kyoto.book} is titled ${kyoto.title.text}, not ${info.zh}`);
    if (titleCase(leggeBook.heading) !== info.legge) throw new Error(`Legge heads book ${kyoto.book} "${titleCase(leggeBook.heading)}", not "${info.legge}"`);
    const { chapters, stats } = alignBook(kyoto, leggeBook, used);
    markSenses(work.slug, chapters.flatMap((chapter) => chapter.sentences.flatMap((sentence) => sentence.tokens)));
    for (const key of Object.keys(alignment) as (keyof typeof alignment)[]) alignment[key] += stats[key];

    const table = new AnalysisTable();
    const rows: Row[] = [];
    for (const chapter of chapters) {
      rows.push({
        id: String(chapter.number),
        sides: {
          // A stanza, not prose: the reader joins the lines of a prose unit with spaces, and only a stanza shows its label
          // (the chapter number) in the margin. Each line is one sentence ending in 。.
          lzh: [{ key: `kyoto-${kyoto.book}.${chapter.number}`, kind: "stanza", label: String(chapter.number), lines: chapterLines(state, chapter, table) }],
          // A paragraph to each of Legge's numbered verses, as he prints them.
          en: leggeBook.english[chapter.number - 1]!.map((paragraph, i) => ({
            key: `legge-${kyoto.book}.${chapter.number}${i ? `.${i + 1}` : ""}`, kind: "prose", lines: [paragraph],
          })),
        },
      });
    }
    works.push({ slug: work.slug, rows, analyses: table.list, notes: {} });
    for (const row of rows) {
      for (const unit of row.sides.lzh as SourceUnit[]) {
        for (const line of unit.lines) {
          const space = line.map((piece) => (typeof piece === "string" ? piece : piece[0])).join("").match(/\s/u);
          if (space) throw new Error(`${work.slug} ${row.id}: Chinese text contains whitespace`);
        }
      }
    }
  });
  if (works.length !== analects.works.length) throw new Error("The site lists other works than the twenty books");

  const unused = [
    ...Object.keys(SUBSTITUTES).filter((key) => !used.substitutes.has(key)).map((key) => `SUBSTITUTES ${key}`),
    ...Object.keys(MISSING_MARKERS).filter((key) => !used.markers.has(key)).map((key) => `MISSING_MARKERS ${key}`),
    ...DIFFERENCES.flatMap((entry, i) => (used.differences.has(i) ? [] : [`DIFFERENCES ${entry.book} ${entry.before}`])),
    ...REPEATED.flatMap((entry, i) => (used.repeated.has(i) ? [] : [`REPEATED ${entry.text}`])),
  ];
  if (unused.length) throw new Error(`Alignment exceptions no longer needed: ${unused.join("; ")}`);

  return {
    works,
    summary: [`chapters: ${alignment.chapters} aligned to Legge (${alignment.same.toLocaleString()} characters shared, ` +
      `${alignment.substituted} one-for-one substitutions, ${alignment.differences} listed differences); ${alignment.marks.toLocaleString()} marks of punctuation carried over`],
  };
}
