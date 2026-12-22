// A printed Greek text before analysis, as the GLAUx collections' builds read it: its characters, each printed,
// supplied or deleted by the editor; the repairs of the collection's annotation.ts (TEXT_FIXES); and its words.

/**
 * A run of text: as printed, supplied by the editor (<add>), deleted by him (<del>), or a label he prints that is not
 * the author's text (a speaker's name in a quoted dialogue).
 */
export type SpanKind = "text" | "supplied" | "deleted" | "label";
export interface Span {
  text: string;
  kind: SpanKind;
}

/** A printed line or paragraph: its text, and the kind of each of its characters. */
export interface Text {
  chars: string[];
  kinds: SpanKind[];
}

/**
 * Whether a letter `c` stands against a comma, semicolon or raised dot that closes a word, where the file left the space
 * out ("ἐξηνδραποδίσαντο,τὴν"); ὅ,τι and ὅ,τε are printed so.
 */
export const gluedMark = (before: string | undefined, mark: string | undefined, c: string): boolean =>
  (mark === "," || mark === ";" || mark === "·") && /\p{L}/u.test(c) && /[\p{L}\p{M}]/u.test(before ?? "")
  && !(c === "τ" && /[ὅὃὍὋ]/u.test(before!));

export const textOf = (spans: readonly Span[]): Text => {
  const chars: string[] = [];
  const kinds: SpanKind[] = [];
  for (const span of spans) for (const c of span.text) { chars.push(c); kinds.push(span.kind); }
  return { chars, kinds };
};

/**
 * Replaces `from` (which must occur once) with `to` in the text. The characters both share at either end keep their
 * kinds; the new ones take the kind of the first character replaced, but a new space is the author's text (it parts
 * a word from the letters an editor deletes from the next, Schenkl's σὺ [μ]βούλευσαι).
 */
export function fixText({ chars, kinds }: Text, from: string, to: string, cite: string): void {
  const text = chars.join("");
  const at = text.indexOf(from);
  if (at < 0 || text.indexOf(from, at + 1) >= 0) throw new Error(`${cite}: "${from}" is not in the text once: ${text}`);
  const a = [...from];
  const b = [...to];
  const start = [...text.slice(0, at)].length;
  let prefix = 0;
  while (prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) prefix++;
  let suffix = 0;
  while (suffix < a.length - prefix && suffix < b.length - prefix && a.at(-1 - suffix) === b.at(-1 - suffix)) suffix++;
  const kind = kinds[start + prefix] ?? kinds[start + prefix - 1] ?? "text";
  const inserted = b.slice(prefix, b.length - suffix);
  chars.splice(start + prefix, a.length - prefix - suffix, ...inserted);
  kinds.splice(start + prefix, a.length - prefix - suffix, ...inserted.map((c) => (/\s/u.test(c) ? "text" : kind)));
}

export interface Word {
  surface: string;
  /** The citation of its line or section, e.g. "P. 2.82", "Hdt. 1.12.3". */
  at: string;
  /** The editor supplied the word, or part of it. */
  supplied: boolean;
  /** The editor deleted the word: it is printed in brackets, and its annotation is optional. */
  deleted?: true;
}
/** Pieces before analysis: plain text, or a printed word by its index in the book's words. */
export type Part = string | number;

const WORD = /[\p{L}\p{M}]+/gu;

/**
 * Cuts a text into plain text and words, adding its words to `words`; labels stay plain text. Each run of words the
 * editor deleted is printed in brackets; letters he deleted within a word (Schenkl's προ[σ]τίθεσαι) are left out, so
 * the word is printed as he corrects it. Throws on a character `allowed` does not match outside the words.
 */
export function cut(text0: Text, at: string, words: Word[], allowed: RegExp): Part[] {
  const { chars, kinds } = withoutDeletedLetters(text0);
  // The characters with a bracket around each deleted run, the closing one before any spaces the run ends with.
  const out: { c: string; kind: SpanKind }[] = [];
  chars.forEach((c, i) => {
    const kind = kinds[i]!;
    if (kind === "deleted" && kinds[i - 1] !== "deleted") out.push({ c: "[", kind });
    out.push({ c, kind });
    if (kind === "deleted" && kinds[i + 1] !== "deleted") {
      let j = out.length;
      while (/\s/u.test(out[j - 1]!.c)) j--;
      out.splice(j, 0, { c: "]", kind });
    }
  });
  const text = out.map(({ c }) => c).join("");
  if (text.length !== out.length) throw new Error(`${at}: a character outside the Basic Multilingual Plane in ${text}`);
  const parts: Part[] = [];
  let plain = "";
  let last = 0;
  for (const match of text.matchAll(WORD)) {
    const own = out.slice(match.index, match.index + match[0].length).map(({ kind }) => kind);
    plain += text.slice(last, match.index);
    last = match.index + match[0].length;
    if (own.every((k) => k === "label")) {
      plain += match[0];
      continue;
    }
    const deleted = own.every((k) => k === "deleted");
    if (!deleted && own.some((k) => k === "deleted")) throw new Error(`${at}: ${match[0]} is partly deleted`);
    if (plain) parts.push(plain);
    plain = "";
    parts.push(words.length);
    words.push({ surface: match[0], at, supplied: own.some((k) => k === "supplied"), ...(deleted ? { deleted: true } : {}) });
  }
  plain += text.slice(last);
  if (plain) parts.push(plain);
  const odd = text.replace(WORD, "").replace(/[[\]]/gu, "").replace(allowed, "");
  if (odd) throw new Error(`${at}: unexpected characters ${JSON.stringify(odd)} in ${text}`);
  return parts;
}

const LETTER = /[\p{L}\p{M}]/u;

/** The text without each deleted run between two letters, the letters an editor deletes within a word. */
function withoutDeletedLetters({ chars, kinds }: Text): Text {
  const keep = chars.map(() => true);
  for (let i = 0; i < chars.length; i++) {
    if (kinds[i] !== "deleted" || kinds[i - 1] === "deleted") continue;
    let j = i;
    while (kinds[j + 1] === "deleted") j++;
    const inWord = LETTER.test(chars[i - 1] ?? "") && LETTER.test(chars[j + 1] ?? "");
    if (inWord && chars.slice(i, j + 1).every((c) => LETTER.test(c))) for (let k = i; k <= j; k++) keep[k] = false;
    i = j;
  }
  return { chars: chars.filter((_, k) => keep[k]), kinds: kinds.filter((_, k) => keep[k]) };
}
