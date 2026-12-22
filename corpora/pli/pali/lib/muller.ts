// Max Müller's Dhammapada (Sacred Books of the East 10, 1881) as Project Gutenberg prints it: a heading for each
// chapter, then a paragraph for each verse, or for two verses he renders as one ("58, 59. …").

export interface MullerVerse {
  /** The Pali verses it renders, in order. */
  verses: number[];
  text: string;
}

export interface MullerChapter {
  title: string;
  verses: MullerVerse[];
}

/** Straight quotes, the grave accent that opens some quotations, and double hyphens as printed type has them. */
const typography = (text: string): string =>
  text.replace(/--/gu, "—").replace(/`/gu, "‘")
    .replace(/(^|[\s(—])"/gu, "$1“").replace(/"/gu, "”")
    .replace(/(^|[\s(—“])'/gu, "$1‘").replace(/'/gu, "’");

export function muller(file: string): MullerChapter[] {
  const text = file.replace(/\r\n/gu, "\n");
  const start = text.indexOf("Chapter I. The Twin");
  const end = text.indexOf("*** END OF THE PROJECT GUTENBERG", start);
  if (start < 0 || end < 0) throw new Error("Müller: no chapters found");
  const chapters: MullerChapter[] = [];
  for (const paragraph of text.slice(start, end).split(/\n\s*\n/u)) {
    const flat = paragraph.replace(/\s+/gu, " ").trim();
    if (!flat) continue;
    const chapter = /^Chapter [IVXL]+\.? (.+?)\.?$/u.exec(flat);
    if (chapter) {
      chapters.push({ title: chapter[1]!, verses: [] });
      continue;
    }
    const verse = /^(\d+(?:, ?\d+)*)\. (.+)$/u.exec(flat);
    if (!verse || !chapters.length) throw new Error(`Müller: neither heading nor verse: ${flat}`);
    chapters.at(-1)!.verses.push({ verses: verse[1]!.split(",").map(Number), text: typography(verse[2]!) });
  }
  return chapters;
}
