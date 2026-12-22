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

/** A Latin text's loose spacing: none before a stop (but in a lacuna's dots), one after it, words broken by a hyphen joined. */
export const tidyLatin = (text: string): string =>
  text.replace(/(?<![.†]) +(?=[,;:?!)]|\.(?! ?\.))/gu, "").replace(/([,;:?!])(?=\p{L})/gu, "$1 ").replace(/(?<=\p{Ll})- (?=\p{Ll})/gu, "");

/** What no printed page has: loose or missing spaces at stops and quotation marks, doubled stops, split words, scan junk. */
const PRINT_FAULTS = new RegExp([
  /[\p{L}\p{N}] (?:[,;:?!]|\.(?![ .]?\.))/u, /\p{Ll}[,;]\p{L}/u, /,,|;;|[,;]{2}|(?<!\.)\.\.(?!\.)|(?<!viz|i\.e)\.,(?= \p{Lu})/u,
  /\b\d+[oOlI]+\b/u, /\p{Ll}- \p{Ll}|\p{L}--\p{L}/u, /[{}|~\\<>_*+□■�]/u, /“ | ”|(?<=^|[ (])”/u,
].map((pattern) => pattern.source).join("|"), "u");

/** The text around the first print fault in a row's side, if it has one. */
export function printFault(text: string): string | undefined {
  const found = PRINT_FAULTS.exec(text);
  return found ? text.slice(Math.max(0, found.index - 20), found.index + 20) : undefined;
}

/**
 * Moves the English of the rows of one book so that each row `opens` names starts on its words: the alignment leaves a
 * sentence in the row before or after the one it translates where the two are too short to be told apart by length.
 */
export function reopen(passages: Passage[], opens: Readonly<Record<string, string>>): void {
  const english = passages.map((p) => p.en[0]!);
  const full = english.join(" ");
  const starts: number[] = [];
  let at = 0;
  for (const text of english) {
    starts.push(at);
    at += text.length + 1;
  }
  passages.forEach(({ id }, i) => {
    const words = opens[id];
    if (words === undefined) return;
    // The words stand within the row or those beside it.
    const found = full.indexOf(words, starts[i - 1] ?? 0);
    if (found < 0 || found >= (starts[i + 2] ?? full.length)) throw new Error(`${id}: no "${words}" beside the row`);
    starts[i] = found;
  });
  passages.forEach((p, i) => {
    const text = full.slice(starts[i], starts[i + 1]).trim();
    if (!text) throw new Error(`${p.id}: no English left to the row`);
    p.en = [text];
  });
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
