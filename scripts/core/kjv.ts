// Reads a book of Project Gutenberg's King James Bible (ebook #10): running text with "c:v " before each verse,
// several verses to a line, under the book's title.
export interface KjvVerse {
  chapter: number;
  verse: number;
  text: string;
}

/**
 * The verses of the book titled `title` (as Gutenberg prints it, e.g. "The Gospel According to Saint Mark"), up to the
 * title of the book after it, `next`. Throws unless the verse numbers run from 1:1 in sequence, each a verse after the
 * one before or the first of the next chapter, and, when `chapterVerses` is given, unless each chapter has that many.
 */
export function parseKjvBook(source: string, title: string, next: string, chapterVerses?: readonly number[]): KjvVerse[] {
  const lines = source.split(/\r?\n/u);
  // The book's title occurs once in the table of contents and once before the text itself.
  const starts = lines.flatMap((line, i) => (line === title ? [i] : []));
  const start = starts[1];
  const end = lines.findIndex((line, i) => i > (start ?? Infinity) && line === next);
  if (starts.length !== 2 || start === undefined || end < 0) throw new Error(`KJV: ${title} not found`);
  // eBible misprints "nevertheless" in Galatians 2:20.
  const body = lines.slice(start + 1, end).join(" ").replace(/\s+/gu, " ").replace("neverthless I live", "nevertheless I live").trim();

  const markers = [...body.matchAll(/(?<![\d:])(\d+):(\d+) /gu)];
  const verses: KjvVerse[] = [];
  markers.forEach((marker, i) => {
    const [chapter, verse] = [Number(marker[1]), Number(marker[2])];
    const last = verses.at(-1) ?? { chapter: 0, verse: 0 };
    const follows = (chapter === last.chapter && verse === last.verse + 1) || (chapter === last.chapter + 1 && verse === 1);
    if (!follows) throw new Error(`KJV: ${title} ${chapter}:${verse} follows ${last.chapter}:${last.verse}`);
    if (!i && marker.index !== 0) throw new Error(`KJV: ${title} has text before 1:1`);
    const text = body.slice(marker.index + marker[0].length, markers[i + 1]?.index ?? body.length).trim();
    if (!text) throw new Error(`KJV: ${title} ${chapter}:${verse} is empty`);
    verses.push({ chapter, verse, text });
  });
  if (chapterVerses) {
    const counts = chapterVerses.map((_, c) => verses.filter((v) => v.chapter === c + 1).length);
    if (counts.join() !== chapterVerses.join() || verses.at(-1)?.chapter !== chapterVerses.length) {
      throw new Error(`KJV: ${title} has ${counts.join(", ")} verses to a chapter, expected ${chapterVerses.join(", ")}`);
    }
  }
  return verses;
}

/** The books of the New Testament as Gutenberg titles them, by PROIEL's citation codes, in order. */
export const NEW_TESTAMENT: readonly (readonly [code: string, title: string])[] = [
  ["MATT", "The Gospel According to Saint Matthew"], ["MARK", "The Gospel According to Saint Mark"],
  ["LUKE", "The Gospel According to Saint Luke"], ["JOHN", "The Gospel According to Saint John"],
  ["ACTS", "The Acts of the Apostles"], ["ROM", "The Epistle of Paul the Apostle to the Romans"],
  ["1COR", "The First Epistle of Paul the Apostle to the Corinthians"],
  ["2COR", "The Second Epistle of Paul the Apostle to the Corinthians"],
  ["GAL", "The Epistle of Paul the Apostle to the Galatians"], ["EPH", "The Epistle of Paul the Apostle to the Ephesians"],
  ["PHIL", "The Epistle of Paul the Apostle to the Philippians"],
  ["COL", "The Epistle of Paul the Apostle to the Colossians"],
  ["1THESS", "The First Epistle of Paul the Apostle to the Thessalonians"],
  ["2THESS", "The Second Epistle of Paul the Apostle to the Thessalonians"],
  ["1TIM", "The First Epistle of Paul the Apostle to Timothy"], ["2TIM", "The Second Epistle of Paul the Apostle to Timothy"],
  ["TIT", "The Epistle of Paul the Apostle to Titus"], ["PHILEM", "The Epistle of Paul the Apostle to Philemon"],
  ["HEB", "The Epistle of Paul the Apostle to the Hebrews"], ["JAS", "The General Epistle of James"],
  ["1PET", "The First Epistle General of Peter"], ["2PET", "The Second General Epistle of Peter"],
  ["1JOHN", "The First Epistle General of John"], ["2JOHN", "The Second Epistle General of John"],
  ["3JOHN", "The Third Epistle General of John"], ["JUDE", "The General Epistle of Jude"],
  ["REV", "The Revelation of Saint John the Divine"],
];

/** The line after Revelation, the last book, in Gutenberg's file. */
const END = "*** END OF THE PROJECT GUTENBERG EBOOK THE KING JAMES VERSION OF THE BIBLE ***";

/** The verses of a New Testament book, by its PROIEL code ("MARK"). */
export function parseKjvNt(source: string, code: string): KjvVerse[] {
  const at = NEW_TESTAMENT.findIndex(([c]) => c === code);
  if (at < 0) throw new Error(`KJV: no New Testament book ${code}`);
  return parseKjvBook(source, NEW_TESTAMENT[at]![1], NEW_TESTAMENT[at + 1]?.[1] ?? END);
}
