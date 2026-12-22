// The rows of the reader's works: one sentence of the edition each, cited by the papyrus line it begins on. Sinuhe is
// read from papyrus Berlin P 3022 (B), whose beginning is lost, so R (P 10499) supplies the lines before B takes over.
import type { TeiItem, TeiSentence } from "./tei";

export interface SentenceRow {
  /** The line the sentence begins on, lettered where several do ("22", "22b"). */
  id: string;
  /** Lines that begin inside this sentence and open no row of their own. */
  holds: string[];
  items: TeiItem[];
  de: string;
}

/** The last line of R read: with R 24 ("there was a call to one of them") papyrus B begins. */
const R_ENDS = 23;

/** The sentences a work reads of its text. */
export function workSentences(slug: string, sentences: readonly TeiSentence[]): readonly TeiSentence[] {
  if (slug === "sinuhe-r") {
    const end = sentences.findIndex((s) => Number(s.line) > R_ENDS);
    return sentences.slice(0, end);
  }
  if (slug === "sinuhe-b") {
    // Before B 1 stand only the scraps of the Amherst fragments, which R has whole.
    const start = sentences.findIndex((s) => s.line === "1" || s.items.some((item) => item.kind === "line" && item.line === "1"));
    return sentences.slice(start);
  }
  return sentences;
}

/** A line the reader cites: a number, not a fragment of another papyrus ("Aq"). */
const numbered = (line: string): boolean => /^\d+$/u.test(line);

export function sentenceRows(sentences: readonly TeiSentence[]): SentenceRow[] {
  const rows: SentenceRow[] = [];
  /** Sentences begun on each line so far. */
  const begun = new Map<string, number>();
  for (const sentence of sentences) {
    let items = sentence.items;
    let line = sentence.line;
    if (!numbered(line)) {
      // The sentence that runs from the last fragment into B 1 is B 1's.
      const at = items.findIndex((item) => item.kind === "line");
      const next = items[at];
      if (next?.kind !== "line" || !numbered(next.line)) throw new Error(`Sentence ${sentence.id} has no numbered line`);
      line = next.line;
      items = items.toSpliced(at, 1);
    }
    const count = begun.get(line) ?? 0;
    begun.set(line, count + 1);
    rows.push({ id: count ? `${line}${"abcdefghij"[count]}` : line, holds: [], items, de: sentence.de });
  }
  for (const row of rows) {
    for (const item of row.items) {
      if (item.kind === "line" && !begun.has(item.line)) {
        row.holds.push(item.line);
        begun.set(item.line, 0);
      }
    }
  }
  return rows;
}
