// Aligns Greenough's Latin of the Aeneid to LASLA by line and to Williams's English by paragraph, one work per book;
// builds the Eclogues and Georgics 4 from Greenough's Latin and LASLA beside the reader's own English
// (lib/translated.ts), each eclogue or book a passage aligned to LASLA's tokens of the same eclogue or book.
import { join } from "node:path";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { laslaWords, readLasla, repairLasla, type LaslaWord } from "../../../../packs/lat/build/lasla";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { cached, type CollectionBuild } from "../common";
import { buildTranslated, fixMisprints, perseusDivisions, type Passage } from "../lib/translated";
import { AENEID_BOOKS, aeneidFile } from "../sources";
import { alignBook, OMITTED, READINGS, SHIFTED, UNEVEN } from "./alignment";
import { parseEnglish, parseLatin, type LatinLine } from "./lib/perseus";
import { vergil } from "./site";
import { ECLOGUES_LASLA, ECLOGUES_LATIN, GEORGICS_LATIN, georgicsLasla } from "./sources";

const read = cached("vergil");

/** A work in the reader's own English: its Latin and LASLA files, Perseus's division of it, and the misprints fixed. */
interface Translated {
  slug: string;
  latin: string;
  lasla: string;
  /** Perseus's division ("poem" for an eclogue), and which of them the work holds, if not all. */
  subtype: string;
  only?: string;
  /** Misprints in Perseus's transcription of Greenough, by "division.line": [as Perseus has it, as printed]. */
  fixes: Readonly<Record<string, readonly [string, string]>>;
}

const TRANSLATED: readonly Translated[] = [
  {
    slug: "eclogues", latin: ECLOGUES_LATIN, lasla: ECLOGUES_LASLA, subtype: "poem",
    fixes: {
      "2.24": ["Aracimtho", "Aracyntho"],
      "7.3": ["Trhyrsis", "Thyrsis"],
      "8.5": ["Illonis", "Damonis"],
      "9.1": ["te, Moeri", "Quo te, Moeri"],
      "9.39": ["`huc", "huc"],
    },
  },
  { slug: "georgics-4", latin: GEORGICS_LATIN, lasla: georgicsLasla(4), subtype: "book", only: "4", fixes: {} },
];

/**
 * A work's LASLA source. LASLA cites the Eclogues by "Ecloga_3,Versus_12", read as a book of lines; its refrain at
 * 8.28a, which Greenough does not print, is read as the line before it, as packs/lat/build/lasla.ts reads only numbers.
 */
const translatedSource = async (work: Translated): Promise<string> => repairLasla((await read(work.lasla))
  .replace(/\bEcloga_(?=\d)/gu, "Liber_")
  .replace(/Versus_(\d+)[a-z]+(?=[|\t])/gu, "Versus_$1")).source;

async function buildOwn(work: Translated, annotator: LatinAnnotator): Promise<{ work: Work; summary: string }> {
  const source = await translatedSource(work);
  const lasla = readLasla(source);
  const fixed = new Set<string>();
  const divisions = perseusDivisions(await read(work.latin), work.subtype).filter(({ n }) => !work.only || n === work.only);
  const passages = divisions.map(({ n, lines }): Passage => {
    const tokens = lasla.filter((line) => line.book === Number(n)).flatMap((line) => line.tokens);
    if (!tokens.length) throw new Error(`${work.slug} ${n}: LASLA has no such ${work.subtype}`);
    return { prefix: n, tokens, lines: fixMisprints(n, lines, work.fixes, fixed) };
  });
  const unfixed = Object.keys(work.fixes).filter((key) => !fixed.has(key));
  if (unfixed.length) throw new Error(`${work.slug}: misprint fixes not used: ${unfixed.join(", ")}`);
  if (new Set(lasla.map((line) => line.book)).size !== passages.length) throw new Error(`${work.slug}: LASLA's divisions are not Greenough's`);
  const info = vergil.works.find(({ slug }) => slug === work.slug)!;
  return buildTranslated({ info, passages, laslaSource: source, english: join(import.meta.dir, `${work.slug}.en.md`), noteKey: "tr" }, annotator);
}

/** LASLA's books, repaired from the whole poem: Aeneid 7 never has the quando of its quandoquidem alone. */
async function readBooks(): Promise<string[]> {
  const books: string[] = [];
  for (let book = 1; book <= AENEID_BOOKS; book++) books.push(await cached()(aeneidFile(book)));
  const poem = books.join("\n");
  return books.map((source) => repairLasla(source, poem).source);
}

export async function words(): Promise<LaslaWord[]> {
  const own = await Promise.all(TRANSLATED.map(translatedSource));
  return [...own.flatMap(laslaWords), ...(await readBooks()).flatMap(laslaWords)];
}

/** A paragraph's Latin lines as units of consecutive lines: Greenough prints 10.717–718 before 714–716. */
function latinUnits(lines: readonly LatinLine[], pieces: ReadonlyMap<LatinLine, Piece[]>): SourceUnit[] {
  const runs: LatinLine[][] = [];
  for (const line of lines) {
    const run = runs.at(-1);
    if (run && line.n === run.at(-1)!.n + 1) run.push(line);
    else runs.push([line]);
  }
  return runs.map((run) => ({
    key: `gr-${run[0]!.n}-${run.at(-1)!.n}`, kind: "stanza", firstLine: run[0]!.n, lines: run.map((line) => pieces.get(line)!),
  }));
}

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const greenough = await read("greenough.xml");
  const williams = await read("williams.xml");
  const books = await readBooks();
  const used = new Set<string>();
  const works: Work[] = [];
  const summary: string[] = [];
  for (const work of TRANSLATED) {
    const built = await buildOwn(work, annotator);
    works.push(built.work);
    summary.push(built.summary);
  }
  for (let book = 1; book <= AENEID_BOOKS; book++) {
    const cards = parseLatin(greenough, book);
    const english = parseEnglish(williams, book);
    if (english.map((card) => card.start).join() !== cards.map((card) => card.start).join()) {
      throw new Error(`Book ${book}: Williams's paragraphs (${english.map((c) => c.start).join()}) differ from Greenough's (${cards.map((c) => c.start).join()})`);
    }
    const lines = cards.flatMap((card) => card.lines);
    const lasla = readLasla(books[book - 1]!);
    // LASLA prefixes book 1 with the four spurious lines "Ille ego qui quondam…" (cited 1*–4*), which Greenough omits.
    const numbers = new Set(lines.map((line) => String(line.n)));
    const outside = lasla.filter((line) => !numbers.has(line.line)).map((line) => line.line);
    if (outside.join() !== (book === 1 ? "1*,2*,3*,4*" : "")) throw new Error(`Book ${book}: LASLA has lines Greenough lacks: ${outside.join()}`);

    const table = new AnalysisTable();
    const aligned = alignBook(book, lines, new Map(lasla.map((line) => [line.line, line.tokens])), used);
    const pieces = new Map(lines.map((line, i) => {
      let next = 0;
      return [line, line.text.split(/(\p{L}+)/u).filter(Boolean)
        .map((part): Piece => (/^\p{L}/u.test(part) ? [part, annotator.wordIds(aligned[i]![next++]!, table)] : part))];
    }));
    const rows: Row[] = cards.map((card, i) => ({
      id: `${book}.${card.start}`,
      sides: {
        la: latinUnits(card.lines, pieces),
        // Williams's own paragraphs inside a card are its stanzas.
        en: english[i]!.paragraphs.map((paragraph, p): TextUnit => ({
          key: p ? `wi-${card.start}-${p + 1}` : `wi-${card.start}`, kind: "stanza", stichic: true, lines: paragraph,
        })),
      },
    }));
    works.push({ slug: `aeneid-${book}`, rows, analyses: table.list, notes: {} });
    const translated = english.reduce((n, card) => n + card.paragraphs.flat().length, 0);
    summary.push(`book ${book}: ${new Set(lines.map((line) => line.n)).size} lines in ${rows.length} paragraphs; Williams ${translated} lines`);
  }
  const unused = [...Object.keys(READINGS), ...OMITTED, ...Object.keys(UNEVEN), ...SHIFTED].filter((key) => !used.has(key));
  if (unused.length) throw new Error(`Alignment entries not found in the text: ${unused.join(", ")}`);
  return { works, summary };
}
