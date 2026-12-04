// Reads eBible's verse-per-line files: "MAT 1:1 Liber generationis Jesu Christi …", a verse to a line under eBible's
// book codes (books.ts). The Vulgate edition reads two: the Douay-Rheims (engDRA) and the Clementine Vulgate (latVUC).

export interface VplVerse {
  chapter: number;
  verse: number;
  text: string;
}

/** The verses of each book, by eBible's code. Throws unless each book runs from 1:1, a verse after the one before. */
export function parseVpl(source: string): Map<string, VplVerse[]> {
  const books = new Map<string, VplVerse[]>();
  for (const line of source.split(/\r?\n/u)) {
    if (!line.trim()) continue;
    const [, code, chapter, verse, text] = /^(\w+) (\d+):(\d+) (.+)$/u.exec(line) ?? [];
    if (!code || !text) throw new Error(`VPL: unexpected line "${line.slice(0, 80)}"`);
    const verses = books.get(code) ?? [];
    books.set(code, verses);
    const [c, v] = [Number(chapter), Number(verse)];
    const last = verses.at(-1) ?? { chapter: 0, verse: 0 };
    if (!((c === last.chapter && v === last.verse + 1) || (c === last.chapter + 1 && v === 1))) {
      throw new Error(`VPL: ${code} ${c}:${v} follows ${last.chapter}:${last.verse}`);
    }
    verses.push({ chapter: c, verse: v, text: text.trim() });
  }
  return books;
}

/**
 * A verse of the Clementine as the reader prints it: in the letters of the treebank's text (i for j, ae and oe for the
 * ligatures), without the square brackets eBible's text sets around quotations of the Old Testament and passages of
 * poetry, its space before a mark of punctuation, or the heading "Prologus" it sets in the first verse of
 * Lamentations and of Ecclesiasticus, before their prologues.
 */
export const clementineText = (text: string): string =>
  text.replace(/^Prologus /u, "").replace(/[[\]]/gu, "").replace(/æ/gu, "ae").replace(/Æ/gu, "Ae").replace(/œ/gu, "oe")
    .replace(/Œ/gu, "Oe").replace(/j/gu, "i").replace(/J/gu, "I").replace(/\s+/gu, " ").replace(/ ([,.:;?!)])/gu, "$1")
    .trim();
