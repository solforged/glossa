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
/** Maximum distance to search when snapping a truncated snippet boundary to whitespace. */
const MAX_SNAP = 32;
const ARABIC_SCRIPT = /\p{Script=Arabic}/u;
const WORD_CHAR = /[\p{L}\p{M}\u200D]/u;
const COMBINING_MARK = /\p{M}/u;

const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const isHighSurrogate = (code: number) => code >= 0xd800 && code <= 0xdbff;
const isLowSurrogate = (code: number) => code >= 0xdc00 && code <= 0xdfff;

const prevCharStart = (text: string, i: number): number =>
  i >= 2 && isLowSurrogate(text.charCodeAt(i - 1)) && isHighSurrogate(text.charCodeAt(i - 2)) ? i - 2 : i - 1;

const nextCharEnd = (text: string, i: number): number =>
  i + 1 < text.length && isHighSurrogate(text.charCodeAt(i)) && isLowSurrogate(text.charCodeAt(i + 1)) ? i + 2 : i + 1;

function safeBoundaryForward(text: string, i: number): number {
  let pos = i;
  if (pos > 0 && pos < text.length && isLowSurrogate(text.charCodeAt(pos)) && isHighSurrogate(text.charCodeAt(pos - 1))) {
    pos++;
  }
  while (pos < text.length) {
    const next = nextCharEnd(text, pos);
    if (!COMBINING_MARK.test(text.slice(pos, next))) break;
    pos = next;
  }
  return pos;
}

function snapStart(text: string, rawStart: number, limit: number): number {
  if (rawStart <= 0) return 0;
  let i = Math.min(safeBoundaryForward(text, rawStart), limit);
  if (i > 0 && !/\s/.test(text[i - 1]!)) {
    const minBack = Math.max(0, i - Math.min(MAX_SNAP, Math.max(1, limit - rawStart)));
    for (let j = i; j > minBack; j--) {
      if (/\s/.test(text[j - 1]!)) return j;
    }
    if (minBack === 0) return 0;
    const maxForward = Math.min(limit, i + MAX_SNAP);
    for (let j = i; j < maxForward; j++) {
      if (/\s/.test(text[j]!)) {
        while (j < limit && /\s/.test(text[j]!)) j++;
        return j;
      }
    }
    return i;
  }
  while (i < limit && /\s/.test(text[i]!)) i++;
  return i;
}

function snapEnd(text: string, minEnd: number, rawEnd: number, preferForward: boolean): number {
  if (rawEnd >= text.length) return text.length;
  const floor = Math.max(0, minEnd);
  if (rawEnd <= floor) return Math.min(text.length, safeBoundaryForward(text, floor));
  const midWord = !/\s/.test(text[rawEnd - 1]!) && !/\s/.test(text[rawEnd]!);
  if (!midWord) {
    let end = rawEnd;
    while (end > floor && /\s/.test(text[end - 1]!)) end--;
    return end;
  }
  if (preferForward) {
    const maxForward = Math.min(text.length, rawEnd + MAX_SNAP);
    for (let j = rawEnd; j < maxForward; j++) {
      if (/\s/.test(text[j]!)) return j;
    }
    if (maxForward === text.length) return text.length;
  }
  const minBack = Math.max(floor, rawEnd - MAX_SNAP);
  for (let j = rawEnd; j > minBack; j--) {
    if (/\s/.test(text[j - 1]!)) {
      let end = j;
      while (end > floor && /\s/.test(text[end - 1]!)) end--;
      return end;
    }
  }
  return Math.min(text.length, safeBoundaryForward(text, rawEnd));
}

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
      } else if (ARABIC_SCRIPT.test(text.slice(a, b))) {
        // Keep `<mark>` spans around whole Arabic-script words so element boundaries never break cursive joining.
        while (a > 0) {
          const prev = prevCharStart(text, a);
          if (!WORD_CHAR.test(text.slice(prev, a))) break;
          a = prev;
        }
        while (b < text.length) {
          const next = nextCharEnd(text, b);
          if (!WORD_CHAR.test(text.slice(b, next))) break;
          b = next;
        }
      }
      spans.push([a, b]);
    }
  }

  if (!spans.length) {
    if (text.length <= maxChars) return escHtml(text);
    const end = snapEnd(text, 1, maxChars, wholeWords);
    return end < text.length ? `${escHtml(text.slice(0, end).trimEnd())} …` : escHtml(text);
  }

  // Longest span first among those starting together, so a shorter match does not cut a longer mark short.
  spans.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const [firstStart, firstEnd] = spans[0]!;
  const lead = Math.min(LEAD_CONTEXT, Math.floor(maxChars / 3));
  const start = snapStart(text, firstStart - lead, firstStart);
  let rawEnd = Math.min(text.length, start + maxChars);
  if (firstEnd > rawEnd && firstEnd - rawEnd <= MAX_SNAP) rawEnd = Math.min(text.length, firstEnd);
  const end = snapEnd(text, Math.min(rawEnd, firstEnd), rawEnd, wholeWords);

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
