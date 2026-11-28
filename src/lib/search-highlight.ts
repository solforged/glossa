// Shared search-key folding and snippet highlighting for both the static search page (src/pages/search.astro)
// and the offline-first PWA (app/src/study.ts). Zero DOM or SQLite dependencies.

export type SearchSegment = readonly [start: number, end: number, words: string];

export interface KeyedText {
  key: string;
  start: number[];
  end: number[];
}

export interface SnippetOptions {
  foldFn: (text: string) => string;
  contextFn?: (key: string) => string;
  segments?: readonly SearchSegment[];
  /** Widen `<mark>` spans and snippet end to whole whitespace-delimited words (needed when converting scripts like Devanagari). */
  wholeWords?: boolean;
  /** Return `undefined` unless every non-empty term matches at least once (used by static search). */
  requireAllTerms?: boolean;
  /** Characters of leading context before the first match (default 70). */
  leadContext?: number;
  /** Total snippet length cap (default 240). When `tailContext` is given, end is `first + tailContext` instead. */
  maxChars?: number;
  tailContext?: number;
  /** Leading prefix offset to skip when computing start (e.g. static search rows beginning with " / "). */
  leadOffset?: number;
}

const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Plain accent-insensitive lowercase folding for unfolded translation text. */
export const foldTranslation = (text: string): string =>
  text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

/** Fast flat search key (zero parallel offset arrays) for bulk scanning. */
export function flatSearchKey(
  text: string,
  foldFn: (text: string) => string,
  contextFn?: (key: string) => string,
): string {
  const folded = text.replace(/\S+/gu, (tok) => foldFn(tok)).replace(/\s/gu, " ");
  return contextFn ? contextFn(folded) : folded;
}

/** Replaces each segmented written form with its space-separated edition words. */
export function applySegments(text: string, segments: readonly SearchSegment[]): string {
  let out = "";
  let pos = 0;
  for (const [a, b, words] of segments) {
    out += text.slice(pos, a) + words;
    pos = b;
  }
  return out + text.slice(pos);
}

function* textChars(s: string, from = 0, to = s.length): Generator<[string, number, number]> {
  let i = from;
  for (const ch of s.slice(from, to)) {
    const next = i + ch.length;
    yield [ch, i, next];
    i = next;
  }
}

function* segmentedChars(s: string, segments: readonly SearchSegment[]): Generator<[string, number, number]> {
  let pos = 0;
  for (const [a, b, words] of segments) {
    yield* textChars(s, pos, a);
    for (const c of words) yield [c, a, b];
    pos = b;
  }
  yield* textChars(s, pos);
}

function keyCharStream(
  chars: Iterable<readonly [string, number, number]>,
  foldFn: (ch: string) => string,
  contextFn?: (key: string) => string,
): KeyedText {
  let key = "";
  const start: number[] = [];
  const end: number[] = [];
  for (const [c, a, b] of chars) {
    const k = /\s/.test(c) ? " " : foldFn(c);
    for (let j = 0; j < k.length; j++) {
      start.push(a);
      end.push(b);
    }
    key += k;
  }
  return { key: contextFn ? contextFn(key) : key, start, end };
}

export function keyCharacters(
  text: string,
  foldFn: (ch: string) => string,
  contextFn?: (key: string) => string,
): KeyedText {
  return keyCharStream(textChars(text), foldFn, contextFn);
}

export function keySegmentedCharacters(
  text: string,
  segments: readonly SearchSegment[],
  foldFn: (ch: string) => string,
  contextFn?: (key: string) => string,
): KeyedText {
  return keyCharStream(segmentedChars(text, segments), foldFn, contextFn);
}

/**
 * Highlights folded query terms in `text` using character offset maps (and optional sandhi/clitic segments).
 * When `requireAllTerms` is true, returns `undefined` if any term is missing; otherwise falls back to a leading excerpt.
 */
export function renderHighlightedSnippet(
  text: string,
  terms: readonly string[],
  options: SnippetOptions,
): string | undefined {
  const {
    foldFn,
    contextFn,
    segments,
    wholeWords = false,
    requireAllTerms = false,
    leadContext = 70,
    maxChars = 240,
    tailContext,
    leadOffset = 0,
  } = options;

  const keys: KeyedText[] = [
    keyCharacters(text, foldFn, contextFn),
    ...(segments?.length ? [keySegmentedCharacters(text, segments, foldFn, contextFn)] : []),
  ];
  const spans: [number, number][] = [];

  for (const term of terms) {
    if (!term) continue;
    let found = false;
    for (const k of keys) {
      let from = 0;
      for (let at = k.key.indexOf(term, from); at >= 0; at = k.key.indexOf(term, from)) {
        let a = k.start[at];
        let b = k.end[at + term.length - 1];
        if (a !== undefined && b !== undefined) {
          if (wholeWords) {
            while (a > 0 && !/\s/.test(text[a - 1]!)) a--;
            while (b < text.length && !/\s/.test(text[b]!)) b++;
          }
          spans.push([a, b]);
          found = true;
        }
        from = at + term.length;
      }
    }
    if (requireAllTerms && !found) return undefined;
  }

  if (!spans.length) {
    if (requireAllTerms) return undefined;
    return text.length > maxChars ? `${escHtml(text.slice(0, maxChars).trimEnd())} …` : escHtml(text);
  }

  // Longest span first among those starting together so a word match does not cut a segment's mark short.
  spans.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const first = spans[0]![0];
  const rawStart = Math.max(leadOffset, first - leadContext);
  const start = rawStart > leadOffset
    ? Math.max(leadOffset, text.lastIndexOf(" ", rawStart) + (tailContext !== undefined ? 0 : 1))
    : leadOffset;
  let end = tailContext !== undefined
    ? Math.min(text.length, first + tailContext)
    : Math.min(text.length, start + maxChars);
  if (wholeWords) while (end < text.length && !/\s/.test(text[end]!)) end++;

  let out = start > leadOffset ? "… " : "";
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
