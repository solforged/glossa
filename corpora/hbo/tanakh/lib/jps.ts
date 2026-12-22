// Parses the JPS 1917 translation as eBible.org publishes it in USFM: `\c 1` opens a chapter, `\v 1 text` a verse (the
// translation has no paragraphs, poetry or notes inside the verses). eBible numbers the verses as the King James
// Version does and marks where each verse of the Hebrew (Masoretic) numbering begins, which the print follows: "(32-1)"
// before Genesis 32:1. hebrewVerses() cuts the text at those marks.

export interface JpsVerse {
  chapter: number;
  verse: number;
  text: string;
}

export interface JpsBook {
  /** The verses in the Hebrew numbering. */
  verses: JpsVerse[];
  /** The headings the print sets at the head of a chapter, by chapter: the five books of the Psalms ("Book II"). */
  headings: Map<number, string>;
}

/** Corrections to eBible's marks of the Hebrew verses (alignment.ts), by eBible's (KJV) verse numbers. */
export interface JpsFixes {
  /** Ranges of verses ("20.14", "20.26") whose marks are left out, so that they keep their own numbers. */
  unmarked?: readonly (readonly [from: string, to: string])[];
  /** Marks eBible lacks, by verse: the Hebrew verse ("70.2") and the words it begins with ("" at the verse's start). */
  marks?: Readonly<Record<string, readonly (readonly [verse: string, words: string])[]>>;
  /** eBible's misprints, by verse: what it prints and what the printed book has. */
  misprints?: Readonly<Record<string, readonly [printed: string, meant: string]>>;
}

/** Marker lines that carry no verse text. */
const HEADER = new Set(["id", "h", "toc1", "toc2", "toc3", "mt1", "p"]);

/** The printed book's single quotes: ASCII ' opens a quotation after a space or a dash, and closes it or apostrophizes elsewhere. */
const typographic = (text: string): string => text.replace(/(^|[\s(—-])'/gu, "$1‘").replace(/'/gu, "’");

/**
 * Two capital words or more at the start of a verse: the print opens each book in small capitals, and eBible copies
 * them as capitals ("IN THE beginning"). The single capital words of LORD and GOD (the Tetragrammaton) do not count.
 */
const CAPITALS = /^[A-Z]{2,}[,;:]?(?: [A-Z]{2,}[,;:]?)+(?= [a-z])/u;
/** The heading of one of the five books of the Psalms, at the start of its first psalm. */
const PSALTER_BOOK = /^BOOK ([IV]+) /u;
/** Where a verse of the Hebrew numbering begins. */
const HEBREW_VERSE = /\((\d+)-(\d+)\) ?/gu;
const MARKED = /\(\d+-\d+\)/u;

/** The verses in eBible's (KJV) numbering; throws on a marker it does not know or on a verse that is not the next one. */
function kjvVerses(usfm: string): JpsVerse[] {
  const verses: JpsVerse[] = [];
  let chapter = 0;
  let verse = 0;
  let text: string[] = [];
  const close = () => {
    if (!verse) return;
    verses.push({ chapter, verse, text: text.join(" ").replace(/\s+/gu, " ").trim() });
    verse = 0;
    text = [];
  };
  for (const line of usfm.replace(/^\uFEFF/u, "").split("\n")) {
    const marker = /^\\(\w+)\s*(.*)$/u.exec(line.trimEnd());
    if (!marker) {
      if (line.trim()) {
        if (!verse) throw new Error(`JPS text outside a verse: ${line}`);
        text.push(line.trim());
      }
      continue;
    }
    const [, name, rest] = marker;
    if (name === "c") {
      close();
      if (Number(rest) !== chapter + 1) throw new Error(`JPS chapter ${rest} follows ${chapter}`);
      chapter = Number(rest);
      verse = 0;
      continue;
    }
    if (name === "v") {
      close();
      const number = /^(\d+)\s+(.*)$/u.exec(rest!);
      if (!number) throw new Error(`JPS verse without a number: ${line}`);
      const previous = verses.at(-1);
      const expected = previous && previous.chapter === chapter ? previous.verse + 1 : 1;
      if (Number(number[1]) !== expected) throw new Error(`JPS verse ${chapter}:${number[1]} follows ${previous?.chapter}:${previous?.verse}`);
      verse = Number(number[1]);
      text = [number[2]!];
      continue;
    }
    if (!HEADER.has(name!)) throw new Error(`JPS: unknown marker \\${name}`);
    close();
  }
  close();
  return verses;
}

/**
 * One book in the Hebrew verse numbering. `opening` is the book's first words as eBible copies the small capitals and
 * as the reader prints them (["IN THE", "In the"]); the parser throws when the book does not open with them or when
 * another verse opens with capitals. A verse of eBible's text, or its text before the first mark, keeps its own number;
 * text whose number is the Hebrew verse just begun carries that verse on (Isa 63:19, which eBible divides in two).
 */
export function parseJps(usfm: string, opening: readonly [string, string], fixes: JpsFixes = {}): JpsBook {
  const verses: JpsVerse[] = [];
  const headings = new Map<number, string>();
  const order = (id: string) => id.split(".").map(Number) as [number, number];
  const within = (c: number, v: number, [from, to]: readonly [string, string]) => {
    const [[fc, fv], [tc, tv]] = [order(from), order(to)];
    return (c > fc || (c === fc && v >= fv)) && (c < tc || (c === tc && v <= tv));
  };
  const usedMarks = new Set<string>();
  const usedRanges = new Set<number>();
  const usedMisprints = new Set<string>();
  const add = (chapter: number, verse: number, text: string) => {
    const last = verses.at(-1);
    if (last?.chapter === chapter && last.verse === verse) last.text += ` ${text}`;
    else verses.push({ chapter, verse, text });
  };
  for (const kjv of kjvVerses(usfm)) {
    let text = kjv.text;
    const id = `${kjv.chapter}.${kjv.verse}`;
    const misprint = fixes.misprints?.[id];
    if (misprint) {
      if (!text.includes(misprint[0])) throw new Error(`JPS ${id}: no “${misprint[0]}”`);
      text = text.replace(misprint[0], misprint[1]);
      usedMisprints.add(id);
    }
    const range = (fixes.unmarked ?? []).findIndex((r) => within(kjv.chapter, kjv.verse, r));
    if (range >= 0) {
      if (MARKED.test(text)) usedRanges.add(range);
      text = text.replace(HEBREW_VERSE, "");
    }
    for (const [verse, words] of fixes.marks?.[id] ?? []) {
      const at = words ? text.indexOf(words) : 0;
      if (at < 0 || MARKED.test(text)) throw new Error(`JPS ${id}: the mark of ${verse} does not apply`);
      text = `${text.slice(0, at)}(${verse.replace(".", "-")}) ${text.slice(at)}`;
      usedMarks.add(`${id} ${verse}`);
    }
    const book = PSALTER_BOOK.exec(text);
    if (book) {
      if (kjv.verse !== 1) throw new Error(`JPS ${kjv.chapter}:${kjv.verse}: a book heading inside a chapter`);
      headings.set(kjv.chapter, `Book ${book[1]}`);
      text = text.slice(book[0].length);
    }
    if (kjv.chapter === 1 && kjv.verse === 1) {
      if (!text.startsWith(`${opening[0]} `)) throw new Error(`JPS 1:1 no longer opens with “${opening[0]}” (${text.slice(0, 30)})`);
      text = opening[1] + text.slice(opening[0].length);
    }
    const marks = [...text.matchAll(HEBREW_VERSE)];
    const before = text.slice(0, marks[0]?.index ?? text.length).trim();
    if (before) add(kjv.chapter, kjv.verse, before);
    marks.forEach((mark, i) => {
      const end = marks[i + 1]?.index ?? text.length;
      add(Number(mark[1]), Number(mark[2]), text.slice(mark.index + mark[0].length, end).trim());
    });
  }
  const unusedMarks = Object.entries(fixes.marks ?? {}).flatMap(([id, list]) => list.map(([verse]) => `${id} ${verse}`))
    .filter((key) => !usedMarks.has(key));
  const unusedRanges = (fixes.unmarked ?? []).filter((_, i) => !usedRanges.has(i));
  const unusedMisprints = Object.keys(fixes.misprints ?? {}).filter((id) => !usedMisprints.has(id));
  if (unusedMarks.length || unusedRanges.length || unusedMisprints.length) {
    throw new Error(`JPS: unused fixes ${[...unusedMarks, ...unusedRanges, ...unusedMisprints].join(", ")}`);
  }
  for (const verse of verses) {
    if (!verse.text) throw new Error(`JPS ${verse.chapter}:${verse.verse} is empty`);
    if (CAPITALS.test(verse.text) && !(verse.chapter === 1 && verse.verse === 1)) {
      throw new Error(`JPS ${verse.chapter}:${verse.verse} opens with capitals (${verse.text.slice(0, 30)})`);
    }
    verse.text = typographic(verse.text);
  }
  return { verses, headings };
}
