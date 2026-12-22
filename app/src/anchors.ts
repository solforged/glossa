// Keeps saved phrases, cards, bookmarks and reading places on their words when a text is rebuilt with other rows or
// tokens. Each stores the words it was saved on with a little of the text around them, and is found again by those.
// A phrase saved on a translation is kept the same way, by word numbers in that side's text.
// Zero DOM or Web Worker dependencies.
import { decodeTokenStream, UNIT_SEP } from "../../src/lib/pack-codec";
import { MAX_HIGHLIGHT_ROWS } from "./highlights";

/** The words an item was saved on, and the text on either side. */
export interface TextQuote {
  before: string;
  exact: string;
  after: string;
}

/** A span of a work: its first token and its last, each by row citation and index in the row. */
export interface Anchor {
  startCite: string;
  startTok: number;
  endCite: string;
  endTok: number;
}

/** One row of a work as a quote sees it: the original as stored in a corpus pack, or one side of its translation. */
export interface AnchorRow {
  cite: string;
  text: string;
  /** The original's tokens. A translation has none of its own: its words are its runs of letters. */
  tokBlob?: Uint8Array;
}

/** Characters of context kept on each side of a quote. */
const CONTEXT_CHARS = 48;
/** Letters of context that must agree before a quote counts as found: fewer could be chance. */
const MIN_CONTEXT = 4;
/** Letters of context needed on both sides to find a word whose own spelling was corrected. */
const MIN_FRAME = 10;

export function encodeQuote(q: TextQuote): string {
  return JSON.stringify([q.before, q.exact, q.after]);
}

/** A stored or synced quote, or null when there is none or it is malformed. */
export function parseQuote(json: unknown): TextQuote | null {
  if (typeof json !== "string") return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length !== 3 || !parsed.every((p) => typeof p === "string") || !parsed[1]) return null;
  const [before, exact, after] = parsed as [string, string, string];
  return { before, exact, after };
}

const LETTERS = /[\p{L}\p{M}\p{N}]+/gu;
const lettersOf = (s: string): string => (s.match(LETTERS) ?? []).join("");

/** The words of a translation, as its phrases are numbered. */
export function wordSpans(text: string): { start: number; length: number }[] {
  return Array.from(text.matchAll(LETTERS), (m) => ({ start: m.index, length: m[0].length }));
}

const tokensOf = (row: AnchorRow) => row.tokBlob ? decodeTokenStream(row.tokBlob) : wordSpans(row.text);

/** Calls of footnotes as a translation prints them, which the page shows as buttons rather than words. */
export const TR_CALLS = /[⁰¹²³⁴⁵⁶⁷⁸⁹]+|\[\d+\]/g;

/** One side of a row's translation as the page reads it: without note calls and the bar that marks a caesura. */
export function translationText(stored: string): string {
  return stored.replace(TR_CALLS, " ").replaceAll(" | ", " ").replace(/ {2,}/g, " ");
}

/** Consecutive rows as one string of letters, so spacing, punctuation and row breaks do not matter to a search. */
export interface LetterText {
  rows: readonly AnchorRow[];
  letters: string;
  /** Per UTF-16 unit of `letters`: its row, and its offset in that row's text. */
  rowOf: number[];
  offsetOf: number[];
}

export function letterText(rows: readonly AnchorRow[]): LetterText {
  const parts: string[] = [];
  const rowOf: number[] = [];
  const offsetOf: number[] = [];
  rows.forEach((row, r) => {
    for (const m of row.text.matchAll(LETTERS)) {
      parts.push(m[0]);
      for (let k = 0; k < m[0].length; k++) {
        rowOf.push(r);
        offsetOf.push(m.index + k);
      }
    }
  });
  return { rows, letters: parts.join(""), rowOf, offsetOf };
}

/** The words of `anchor` and the text around them, or null when it names no tokens of `rows`. */
export function quoteAnchor(rows: readonly AnchorRow[], anchor: Anchor): TextQuote | null {
  const first = rows.findIndex((r) => r.cite === anchor.startCite);
  const last = rows.findIndex((r) => r.cite === anchor.endCite);
  if (first < 0 || last < first) return null;
  const start = tokensOf(rows[first]!)[anchor.startTok];
  const end = tokensOf(rows[last]!)[anchor.endTok];
  if (!start || !end) return null;
  let text = "";
  let from = 0;
  let to = 0;
  rows.forEach((row, r) => {
    if (r === first) from = text.length + start.start;
    if (r === last) to = text.length + end.start + end.length;
    text += `${row.text}\n`;
  });
  if (to <= from) return null;
  const clean = (s: string) => s.replaceAll(UNIT_SEP, "\n");
  return {
    before: clean(text.slice(Math.max(0, from - CONTEXT_CHARS), from)),
    exact: clean(text.slice(from, to)),
    after: clean(text.slice(to, to + CONTEXT_CHARS).trimEnd()),
  };
}

function commonSuffix(text: string, end: number, wanted: string): number {
  let n = 0;
  while (n < wanted.length && n < end && text[end - 1 - n] === wanted[wanted.length - 1 - n]) n++;
  return n;
}

function commonPrefix(text: string, start: number, wanted: string): number {
  let n = 0;
  while (n < wanted.length && start + n < text.length && text[start + n] === wanted[n]) n++;
  return n;
}

/** The tokens holding the letters [from, to), or null when no token does or the span crosses too many rows. */
function anchorAt(text: LetterText, from: number, to: number): Anchor | null {
  const startRow = text.rowOf[from]!;
  const endRow = text.rowOf[to - 1]!;
  if (endRow - startRow >= MAX_HIGHLIGHT_ROWS) return null;
  const startTok = tokensOf(text.rows[startRow]!).findIndex((t) => t.start + t.length > text.offsetOf[from]!);
  const endTok = tokensOf(text.rows[endRow]!).findLastIndex((t) => t.start <= text.offsetOf[to - 1]!);
  if (startTok < 0 || endTok < 0 || (startRow === endRow && endTok < startTok)) return null;
  return { startCite: text.rows[startRow]!.cite, startTok, endCite: text.rows[endRow]!.cite, endTok };
}

/** Whether the quote's words, with all the context it kept, are at `anchor`. */
export function quoteHolds(rows: readonly AnchorRow[], anchor: Anchor, quote: TextQuote): boolean {
  const here = quoteAnchor(rows, anchor);
  return here !== null
    && lettersOf(here.exact) === lettersOf(quote.exact)
    && lettersOf(here.before).endsWith(lettersOf(quote.before))
    && lettersOf(here.after).startsWith(lettersOf(quote.after));
}

/**
 * Finds a quote in a whole work: the occurrence whose surroundings agree best with the ones kept. Null when none
 * agrees, or when two agree equally well, since marking the wrong one is worse than marking none.
 */
export function findQuote(text: LetterText, quote: TextQuote): Anchor | null {
  const exact = lettersOf(quote.exact);
  const before = lettersOf(quote.before);
  const after = lettersOf(quote.after);
  if (!exact) return null;

  let best = -1;
  let bestScore = -1;
  let tied = false;
  for (let i = text.letters.indexOf(exact); i >= 0; i = text.letters.indexOf(exact, i + 1)) {
    const score = commonSuffix(text.letters, i, before) + commonPrefix(text.letters, i + exact.length, after);
    tied = score === bestScore;
    if (score > bestScore) {
      best = i;
      bestScore = score;
    }
  }
  if (best >= 0 && !tied && bestScore >= Math.min(MIN_CONTEXT, before.length + after.length)) {
    return anchorAt(text, best, best + exact.length);
  }

  // The words themselves were corrected: what stood on both sides still frames them.
  const lead = before.slice(-MIN_FRAME);
  const tail = after.slice(0, MIN_FRAME);
  if (lead.length < MIN_FRAME || tail.length < MIN_FRAME) return null;
  const longest = Math.ceil(exact.length * 1.5) + 2;
  let framed: [number, number] | null = null;
  for (let i = text.letters.indexOf(lead); i >= 0; i = text.letters.indexOf(lead, i + 1)) {
    const from = i + lead.length;
    const to = text.letters.indexOf(tail, from + 1);
    if (to < 0 || to - from > longest) continue;
    if (framed) return null;
    framed = [from, to];
  }
  return framed && anchorAt(text, ...framed);
}

/**
 * The translation a quote was saved on, for a phrase that lost its side: the one side holding it at `at`, else the one
 * side where it can be found. Null when none or several do.
 */
export function findSide(
  sides: readonly { id: string; around: readonly AnchorRow[]; whole: () => LetterText }[], at: Anchor, quote: TextQuote,
): { side: string; at: Anchor } | null {
  const holding = sides.filter((s) => quoteHolds(s.around, at, quote));
  if (holding.length) return holding.length === 1 ? { side: holding[0]!.id, at } : null;
  const found = sides.flatMap((s) => {
    const there = findQuote(s.whole(), quote);
    return there ? [{ side: s.id, at: there }] : [];
  });
  return found.length === 1 ? found[0]! : null;
}

/** The opening words of a row, by which a bookmark or a reading place is found again. */
export function rowOpening(srcText: string): string {
  return srcText.replaceAll(UNIT_SEP, "\n").trimStart().slice(0, CONTEXT_CHARS * 2).trimEnd();
}

export function rowOpensWith(srcText: string, opening: string): boolean {
  return lettersOf(srcText).startsWith(lettersOf(opening));
}

/** The row in which `opening` now stands, or null when it is nowhere or in several places. */
export function findOpening(text: LetterText, opening: string): AnchorRow | null {
  const wanted = lettersOf(opening);
  if (!wanted) return null;
  const at = text.letters.indexOf(wanted);
  if (at < 0 || text.letters.indexOf(wanted, at + 1) >= 0) return null;
  return text.rows[text.rowOf[at]!]!;
}
