// A work's text before annotation: its rows' Latin and English, in reading order.
export interface Passage {
  /** Row id, "book.chapter.section". */
  id: string;
  /** Sections of the edition the row holds with its first. */
  holds?: string[];
  /** The row carries on the chapter of the row before it. */
  continues?: true;
  la: string;
  en: string[];
  /** A note on the English (HTML). */
  note?: string;
}

export interface WorkText {
  slug: string;
  passages: Passage[];
  /** The work's contents, one entry per chapter. */
  outline: { cite: string; num: string; text: string }[];
}

/** "chapter<TAB>heading" lines of a headings file, by chapter ("1.4"). */
export async function readHeadings(path: string): Promise<Map<string, string>> {
  const headings = new Map<string, string>();
  for (const line of (await Bun.file(path).text()).split("\n")) {
    if (!line || line.startsWith("#")) continue;
    const [chapter, text] = line.split("\t");
    if (!chapter || !text || headings.has(chapter)) throw new Error(`${path}: bad or repeated line "${line}"`);
    headings.set(chapter, text);
  }
  return headings;
}

/** The outline of chapters in order, each opening at its first row; every chapter has a heading and every heading a chapter. */
export function outlineOf(passages: readonly Passage[], headings: ReadonlyMap<string, string>, book: number): WorkText["outline"] {
  const outline: WorkText["outline"] = [];
  let previous = "";
  for (const { id } of passages) {
    const chapter = id.slice(0, id.lastIndexOf("."));
    if (chapter === previous) continue;
    previous = chapter;
    const text = headings.get(chapter);
    if (!text) throw new Error(`Chapter ${chapter} has no heading`);
    outline.push({ cite: id, num: chapter.endsWith(".pr") ? "Preface" : chapter, text });
  }
  const used = new Set(passages.map(({ id }) => id.slice(0, id.lastIndexOf("."))));
  for (const chapter of headings.keys()) {
    if (chapter.startsWith(`${book}.`) && !used.has(chapter)) throw new Error(`A heading for chapter ${chapter}, which has no rows`);
  }
  return outline;
}
