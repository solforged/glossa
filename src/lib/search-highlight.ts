// Search-key folding and snippet highlighting for the offline app's search (app/src/study.ts). Zero DOM or SQLite
// dependencies.

interface KeyedText {
  key: string;
  start: number[];
  end: number[];
}

export interface SnippetOptions {
  foldFn: (text: string) => string;
  contextFn?: (key: string) => string;
  /** Widen `<mark>` spans and snippet end to whole whitespace-delimited words (needed when converting scripts like Devanagari). */
  wholeWords?: boolean;
  /** Total snippet length cap (default 240). */
  maxChars?: number;
}

/** Characters of leading context before the first match. */
const LEAD_CONTEXT = 70;

const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Plain accent-insensitive lowercase folding for unfolded translation text. */
export const foldTranslation = (text: string): string =>
  text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

/** The search key of `text` with, for each key character, the span of the text it came from. */
function keyCharacters(
  text: string,
  foldFn: (ch: string) => string,
  contextFn?: (key: string) => string,
): KeyedText {
  let key = "";
  const start: number[] = [];
  const end: number[] = [];
  let a = 0;
  for (const c of text) {
    const b = a + c.length;
    const k = /\s/.test(c) ? " " : foldFn(c);
    // A combining mark the key drops (a vowel sign, niqqud) belongs to the letter before it: a match ending on that
    // letter takes the mark too, so the highlight never splits a letter from its signs.
    if (!k && /\p{M}/u.test(c) && end.length && end[end.length - 1] === a) end[end.length - 1] = b;
    for (let j = 0; j < k.length; j++) {
      start.push(a);
      end.push(b);
    }
    key += k;
    a = b;
  }
  return { key: contextFn ? contextFn(key) : key, start, end };
}

/** Highlights folded query terms in `text`; without a match, a leading excerpt. */
export function renderHighlightedSnippet(text: string, terms: readonly string[], options: SnippetOptions): string {
  const { foldFn, contextFn, wholeWords = false, maxChars = 240 } = options;
  const k = keyCharacters(text, foldFn, contextFn);
  const spans: [number, number][] = [];

  for (const term of terms) {
    if (!term) continue;
    for (let at = k.key.indexOf(term); at >= 0; at = k.key.indexOf(term, at + term.length)) {
      let a = k.start[at];
      let b = k.end[at + term.length - 1];
      if (a === undefined || b === undefined) continue;
      if (wholeWords) {
        while (a > 0 && !/\s/.test(text[a - 1]!)) a--;
        while (b < text.length && !/\s/.test(text[b]!)) b++;
      }
      spans.push([a, b]);
    }
  }

  if (!spans.length) {
    return text.length > maxChars ? `${escHtml(text.slice(0, maxChars).trimEnd())} …` : escHtml(text);
  }

  // Longest span first among those starting together, so a shorter match does not cut a longer mark short.
  spans.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const first = spans[0]![0];
  const rawStart = Math.max(0, first - LEAD_CONTEXT);
  const start = rawStart > 0 ? Math.max(0, text.lastIndexOf(" ", rawStart) + 1) : 0;
  let end = Math.min(text.length, start + maxChars);
  if (wholeWords) while (end < text.length && !/\s/.test(text[end]!)) end++;

  let out = start > 0 ? "… " : "";
  let pos = start;
  for (const [a, b] of spans) {
    if (a < pos || a >= end) continue;
    const clippedEnd = Math.min(b, end);
    out += escHtml(text.slice(pos, a)) + `<mark>${escHtml(text.slice(a, clippedEnd))}</mark>`;
    pos = clippedEnd;
  }
  out += escHtml(text.slice(pos, end)) + (end < text.length ? " …" : "");
  return out;
}
