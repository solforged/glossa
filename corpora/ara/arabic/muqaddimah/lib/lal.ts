// Reads the OpenITI file of ʿAbd al-Laṭīf al-Baghdādī's Kitāb al-Ifāda wa-l-iʿtibār (sources.ts TEXTS.ifada) into works
// and rows, as lib/openiti.ts reads the Muqaddimah's.
//
// The file is Tim Mackintosh-Smith's edition for the Library of Arabic Literature (NYU Press, 2021), converted from LAL's
// TEI to mARkdown and cleaned of its paratext by OpenITI. The edition numbers its sections ([1.4.58]: Book One, chapter
// 4, section 58; the preface's are [0.1] to [0.4]), and its English translation and Arabic print cite them, so a section
// is a row and its number is the row's number: no section is long enough to cut (the longest has 184 words). What the
// file does, and what this parser does about it:
//
//   ### | 1 title, ### || 1.4 title   a book (the preface's is "0") and a chapter heading. A chapter is a work; the
//                                      preface's two chapters (0.1, 0.2) are one, as its sections run on through both.
//                                      The headings are not rows: a chapter's is its work's title.
//   ### |PARATEXT|                     the end of Book One and the author's colophon, outside any section. Dropped.
//   # [1.4.58]                         opens a section; the sections of a chapter are numbered 1, 2, 3 … in order.
//   # text                             a line of the section: its lines are joined by a space, but for a list (the
//                                      table of contents, 0.4: one line per item, "* " before each chapter) and verse.
//   # ~~text, ~~text                   continues the line over the wrapped line.
//   hemistich %~% hemistich            a line of verse (one in the book, 1.4.58), which closes its section: the row is
//                                      prose with a verse line after it. The hemistichs are written " ... " apart, as
//                                      in the Muqaddimah.
//   [البسيط]                           the editor's name for the meter of the verse after it. Dropped.
//   @QUR@06 {…}                        a quotation from the Qur'an. The marker is dropped and the braces become « ».
//   ms05, PageV01P000                  a folio of the manuscript, a page. Dropped.
//
// Anything else throws: a line that is none of these, a character outside the Arabic letters (with ڣ, of the Persian
// word أسڣست in 1.2), digits and the punctuation of the text, a section out of order, a chapter heading where
// IFADA_WORKS does not expect it.
import type { OitiRow, OitiWork } from "./openiti";

/** The works: the preface (sections 0.1–0.4) and the nine chapters of the two books. The English titles are this project's own. */
export const IFADA_WORKS: readonly { slug: string; chapter: string; titleEn: string }[] = [
  { slug: "ifada-preface", chapter: "0", titleEn: "The Author's Preface" },
  { slug: "ifada-1-1", chapter: "1.1", titleEn: "Book One, Chapter 1: The Properties of Egypt in General" },
  { slug: "ifada-1-2", chapter: "1.2", titleEn: "Book One, Chapter 2: The Plants of Egypt" },
  { slug: "ifada-1-3", chapter: "1.3", titleEn: "Book One, Chapter 3: The Animals of Egypt" },
  { slug: "ifada-1-4", chapter: "1.4", titleEn: "Book One, Chapter 4: The Ancient Monuments" },
  { slug: "ifada-1-5", chapter: "1.5", titleEn: "Book One, Chapter 5: Remarkable Buildings and Boats" },
  { slug: "ifada-1-6", chapter: "1.6", titleEn: "Book One, Chapter 6: Remarkable Foods" },
  { slug: "ifada-2-1", chapter: "2.1", titleEn: "Book Two, Chapter 1: The Nile and Its Rise" },
  { slug: "ifada-2-2", chapter: "2.2", titleEn: "Book Two, Chapter 2: The Events of the Year 597" },
  { slug: "ifada-2-3", chapter: "2.3", titleEn: "Book Two, Chapter 3: The Events of the Year 598" },
];

const HEADER_END = "#META#Header#End#";
const BOOK = /^### \| (\d+)(?: (.+))?$/u;
const CHAPTER = /^### \|\| (\d+\.\d+)(?: (.+))?$/u;
const PARATEXT = "### |PARATEXT|";
const SECTION = /^# \[(\d+(?:\.\d+){1,2})\]$/u;
const MARKERS = /\s*(?:\bms\d+\b|PageV\d+P\d+|@QUR@\d+)\s*/gu;
const METER = /\s*\[[\u0621-\u064A]+\]/gu;
const HEMISTICHS = " %~% ";

/** Arabic letters with ڣ, digits, space and the text's punctuation. */
const ALLOWED = /^[\u0621-\u064A\u06A3 0-9.،؛؟:!«»()\-]+$/u;

/** A line of the file without its markers, the Qur'an's braces as « », single-spaced. */
function clean(raw: string, where: string): string {
  const text = raw.replace(MARKERS, " ").replace(METER, "").replaceAll("{", "«").replaceAll("}", "»").replace(/\s+/gu, " ").trim();
  const bare = text.replaceAll(" %~% ", " ").replace(/^\* /u, "");
  if (bare && !ALLOWED.test(bare)) {
    const bad = [...bare].find((ch) => !ALLOWED.test(ch))!;
    throw new Error(`${where}: unexpected character ${JSON.stringify(bad)} (U+${bad.codePointAt(0)!.toString(16)}) in ${JSON.stringify(text)}`);
  }
  return text;
}

interface Section {
  number: string;
  /** The section's lines, each with its wrapped continuations joined. */
  lines: string[];
  first: number;
  last: number;
}

/** The row of a section: prose, prose that ends in verse (1.4.58), or a list of lines (0.4). */
function rowOf(section: Section, work: string, n: number): OitiRow {
  const where = `[${section.number}]`;
  const verse = section.lines.filter((line) => line.includes(HEMISTICHS)).map((line) => line.replace(HEMISTICHS, " ... "));
  if (verse.length && !section.lines.at(-1)!.includes(HEMISTICHS)) throw new Error(`${where}: prose after a verse line`);
  const list = section.lines.some((line) => line.startsWith("* "));
  const base = { pid: `${work}.${n}`, work, n, source: [section.first, section.last] as [number, number] };
  if (list) {
    const lines = section.lines.map((line) => line.replace(/^\* /u, ""));
    return { ...base, kind: "verse", text: lines.join(" "), lines };
  }
  const prose = section.lines.slice(0, section.lines.length - verse.length).join(" ");
  if (!prose) throw new Error(`${where}: no prose`);
  return { ...base, kind: "prose", text: [prose, ...verse].join(" "), ...(verse.length ? { lines: verse } : {}) };
}

export function parseLAL(markdown: string): OitiWork[] {
  const file = markdown.split("\n");
  const start = file.indexOf(HEADER_END);
  if (start < 0) throw new Error(`the file has no "${HEADER_END}" line`);

  const chapters: { number: string; title: string; line: number; sections: Section[] }[] = [];
  let section: Section | undefined;
  let paratext = false;
  for (let no = start + 2; no <= file.length; no++) {
    const raw = file[no - 1]!;
    const where = `line ${no}`;
    if (!raw.trim()) continue;
    const book = BOOK.exec(raw);
    const chapter = CHAPTER.exec(raw);
    const opening = SECTION.exec(raw);
    if (raw === PARATEXT) {
      paratext = true;
      section = undefined;
    } else if (book) {
      paratext = false;
      section = undefined;
    } else if (chapter) {
      paratext = false;
      section = undefined;
      // The preface's chapters are one work: its second (0.2) carries on the first's sections.
      if (chapter[1]!.startsWith("0.") && chapters.at(-1)?.number === "0") continue;
      chapters.push({ number: chapter[1]!.startsWith("0.") ? "0" : chapter[1]!, title: clean(chapter[2] ?? "", where), line: no, sections: [] });
    } else if (paratext) {
      if (!raw.startsWith("# ") && !raw.startsWith("~~")) throw new Error(`${where}: not a line of the paratext: ${JSON.stringify(raw.slice(0, 60))}`);
    } else if (opening) {
      const current = chapters.at(-1);
      if (!current) throw new Error(`${where}: a section before any chapter`);
      section = { number: opening[1]!, lines: [], first: no, last: no };
      current.sections.push(section);
    } else if (raw.startsWith("# ") || raw.startsWith("~~")) {
      if (!section) throw new Error(`${where}: text outside a section: ${JSON.stringify(raw.slice(0, 60))}`);
      const wrapped = raw.startsWith("~~") || raw.startsWith("# ~~");
      const text = clean(raw.replace(/^# /u, "").replace(/^~~/u, ""), where);
      section.last = no;
      if (!text) continue;
      if (wrapped && section.lines.length) section.lines[section.lines.length - 1] += ` ${text}`;
      else section.lines.push(text);
    } else {
      throw new Error(`${where}: not a heading, section, line or continuation: ${JSON.stringify(raw.slice(0, 60))}`);
    }
  }

  if (chapters.map((chapter) => chapter.number).join() !== IFADA_WORKS.map((work) => work.chapter).join()) {
    throw new Error(`the file's chapters are ${chapters.map((chapter) => chapter.number).join(" ")}, not those IFADA_WORKS lists`);
  }
  return IFADA_WORKS.map((spec, w): OitiWork => {
    const chapter = chapters[w]!;
    const rows = chapter.sections.map((part, k) => {
      if (part.number !== `${spec.chapter}.${k + 1}`) throw new Error(`[${part.number}] stands where [${spec.chapter}.${k + 1}] belongs`);
      return rowOf(part, spec.slug, k + 1);
    });
    if (!rows.length) throw new Error(`${spec.chapter}: no sections`);
    const first = chapter.line;
    const last = chapter.sections.at(-1)!.last;
    return {
      slug: spec.slug, titleEn: spec.titleEn, first, last, opening: { line: first, level: 2 },
      // The edition gives the preface no heading: the reader titles it as the Muqaddimah's preface is titled.
      titleAr: chapter.title || "مقدمة المؤلف", rows,
    };
  });
}
