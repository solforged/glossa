// Search matching and snippet highlighting: the words of a text as the full-text index keys them, the words a query asks
// for, and the accents typed on them. Zero DOM or SQLite dependencies.

/** A language's search folding: the key a word is indexed and found by. */
export type SearchFold = (text: string) => string;

/** A word of a text: its key, as printed, and where it stands. */
export interface TextWord {
  key: string;
  text: string;
  start: number;
  end: number;
}

/** A mark typed on a query word, which a matched word must carry on the letter at the same place. */
export type Accent = readonly [letter: number, mark: string];

/** A word or quoted phrase of a query as one folding keys it. `prefix` lets its last word be only begun. */
export interface QueryTerm {
  words: { key: string; accents: Accent[] }[];
  prefix: boolean;
}

export interface SnippetOptions {
  fold: SearchFold;
  /** Words to mark besides those the terms find, as printed. */
  surfaces?: ReadonlySet<string>;
  /** Widen `<mark>` spans and snippet end to whole whitespace-delimited words (needed when converting scripts like Devanagari). */
  wholeWords?: boolean;
  /** Total snippet length cap (default 240). */
  maxChars?: number;
}

/** A language's search key, with its reading in context where it has one (Sanskrit's nasals). */
export const searchFold = ({ searchKey, searchContext }: { searchKey: SearchFold; searchContext?: (key: string) => string }): SearchFold =>
  searchContext ? (text) => searchContext(searchKey(text)) : searchKey;

/** Plain accent-insensitive lowercase folding for unfolded translation text. */
export const foldTranslation: SearchFold = (text) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

/** A word as the full-text index splits one: a Han character alone, else a run of letters, marks and digits. */
const WORD = /\p{Script=Han}|(?:(?!\p{Script=Han})[\p{L}\p{M}\p{N}\u200D])+/gu;
const COMBINING_MARK = /\p{M}/u;
const HAN = /\p{Script=Han}/u;
const GREEK = /\p{Script=Greek}/u;
const DEVANAGARI = /\p{Script=Devanagari}/u;
/** Letters a folding opens into two, so that accents typed after one still stand on the same letter. */
const OPENED: Readonly<Record<string, string>> = { ß: "ss", æ: "ae", œ: "oe", þ: "th", ƕ: "hw" };

/**
 * The words of `text` keyed by `fold`. The index folds a line before it splits it, so punctuation the folding drops
 * joins the letters around it (Egyptian wr.t, Gothic ga-saiƕan).
 */
export function textWords(text: string, fold: SearchFold): TextWord[] {
  const spans: [start: number, end: number][] = [];
  for (const { 0: word, index } of text.matchAll(WORD)) {
    const last = spans.at(-1);
    if (last && index > last[1] && joins(text, last[1], index, fold)) last[1] = index + word.length;
    else spans.push([index, index + word.length]);
  }
  const words: TextWord[] = [];
  for (const [start, end] of spans) {
    const word = text.slice(start, end);
    const key = fold(word);
    if (key) words.push({ key, text: word, start, end });
  }
  return words;
}

/** Whether what stands between two words leaves them one to the index. A Han character is always its own word. */
function joins(text: string, from: number, to: number, fold: SearchFold): boolean {
  const between = text.slice(from, to);
  return !/\s/.test(between) && !HAN.test(text[from - 1]!) && !HAN.test(text[to]!) && !fold(between);
}

/** A word's letters with the marks on each. A Greek grave is the acute it stands for in running text. */
function letters(word: string): { letter: string; marks: string[] }[] {
  const out: { letter: string; marks: string[] }[] = [];
  for (const c of word.normalize("NFD").toLowerCase()) {
    const last = out.at(-1);
    if (last && COMBINING_MARK.test(c)) last.marks.push(c === "\u0300" && GREEK.test(last.letter) ? "\u0301" : c);
    else for (const letter of OPENED[c] ?? c) out.push({ letter, marks: [] });
  }
  return out;
}

/**
 * The marks typed on `word` that tell it from others the folding treats alike. One the folding keys by is a letter of
 * the word already. Devanagari asks for none: Sanskrit is stored in IAST, where its vowel signs are other letters.
 */
function typedAccents(word: string, fold: SearchFold): Accent[] {
  const parts = letters(word);
  const spelled = (at?: number, without?: string) =>
    parts.map((p, i) => p.letter + p.marks.filter((mark) => i !== at || mark !== without).join("")).join("").normalize("NFC");
  if (DEVANAGARI.test(word) || parts.every((p) => !p.marks.length)) return [];
  const key = fold(spelled());
  return parts.flatMap((p, i) => p.marks.flatMap((mark): Accent[] => fold(spelled(i, mark)) === key ? [[i, mark]] : []));
}

/** Whether `word` has every accent asked of it; accents it has besides do not matter. */
export function carriesAccents(word: string, accents: readonly Accent[]): boolean {
  if (!accents.length) return true;
  const parts = letters(word);
  return accents.every(([at, mark]) => parts[at]?.marks.includes(mark));
}

export function queryTerm(raw: string, prefix: boolean, fold: SearchFold): QueryTerm {
  return { words: textWords(raw, fold).map(({ key, text }) => ({ key, accents: typedAccents(text, fold) })), prefix };
}

/**
 * Where `term` next stands in `words` from index `from` on: its words in a row, whole unless it asks for a beginning,
 * with the accents typed. -1 if nowhere, and for a term without words.
 */
export function findTerm(words: readonly TextWord[], { words: asked, prefix }: QueryTerm, from = 0): number {
  if (!asked.length) return -1;
  for (let at = from; at + asked.length <= words.length; at++) {
    const stands = asked.every(({ key, accents }, i) => {
      const word = words[at + i]!;
      return (prefix && i === asked.length - 1 ? word.key.startsWith(key) : word.key === key) && carriesAccents(word.text, accents);
    });
    if (stands) return at;
  }
  return -1;
}

/** Characters of leading context before the first match. */
const LEAD_CONTEXT = 70;
/** Maximum distance to search when snapping a truncated snippet boundary to whitespace. */
const MAX_SNAP = 32;

const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const isHighSurrogate = (code: number) => code >= 0xd800 && code <= 0xdbff;
const isLowSurrogate = (code: number) => code >= 0xdc00 && code <= 0xdfff;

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

/** A snippet of `text` with what the terms find in it marked; without a match, its opening. */
export function renderHighlightedSnippet(text: string, terms: readonly QueryTerm[], options: SnippetOptions): string {
  const { fold, surfaces, wholeWords = false, maxChars = 240 } = options;
  const words = textWords(text, fold);
  const spans: [number, number][] = [];

  for (const term of terms) {
    for (let at = findTerm(words, term); at >= 0; at = findTerm(words, term, at + term.words.length)) {
      spans.push([words[at]!.start, words[at + term.words.length - 1]!.end]);
    }
  }
  if (surfaces) for (const word of words) if (surfaces.has(word.text)) spans.push([word.start, word.end]);
  if (wholeWords) {
    for (const span of spans) {
      while (span[0] > 0 && !/\s/.test(text[span[0] - 1]!)) span[0]--;
      while (span[1] < text.length && !/\s/.test(text[span[1]]!)) span[1]++;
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
