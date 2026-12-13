// Joins the words of Rahlfs's text as Wikisource prints them (lib/rahlfs.ts) to lxx-morph's analysed words
// (lib/lxxmorph.ts), which transcribe the same text without punctuation or capitals: in order, by their letters alone
// (no accents, breathings, capitals or elision marks, one sigma, and a capital's iota adscript, Ἄισωμεν, read as the
// small letter's subscript, ᾄσωμεν). Two printed words whose letters together spell one analysed word are a word the
// page breaks in two (θλιβόν των), which the reader joins. Any other difference must be one alignment.ts lists for its
// verse (DIFFERENCES); the build stops on one it does not list, and on a listed one it does not meet.
import type { LxxVerse, LxxWord } from "./lxxmorph";
import type { PrintedWord } from "./rahlfs";

/**
 * A difference between the page and lxx-morph, listed for a verse (alignment.ts). Word for word, each printed word
 * takes its analysed word's analysis; printed words alone are plain text, or a heading of the verse (`title`); analysed
 * words alone are printed as lxx-morph writes them, with their analyses.
 */
export interface Difference {
  /** The page's words, as printed ("" for none); ending " …", the opening words of a longer passage. */
  printed: string;
  /** lxx-morph's words, by their surfaces ("" for none). */
  analysed: string;
  title?: true;
}

/** A printed item of a verse. */
export type Item =
  | { kind: "word"; text: string; word: LxxWord }
  /** Text without an analysis: a mark of punctuation the page sets apart (–), or printed words lxx-morph lacks. */
  | { kind: "text"; text: string }
  | { kind: "title"; text: string };

export interface Aligned {
  /** Each verse's items, in the order of `verses`. */
  items: Item[][];
  joined: number;
  /** The differences met, by "ref printed|analysed" as listed. */
  met: Set<string>;
  /** Differences alignment.ts does not list, as "ref: printed | analysed"; the build stops on any. */
  unlisted: string[];
}

/** A word's letters alone. */
export const letters = (word: string): string =>
  word.normalize("NFD").toLowerCase().replace(/\u0345/gu, "ι").replace(/[^\p{L}]/gu, "").replace(/ς/gu, "σ");

const ANCHOR = 3;
const WINDOW = 400;

/**
 * The page's words of a book joined to lxx-morph's verses. `differences` gives each verse's listed differences, by
 * verse number.
 */
export function alignBook(
  book: string, printed: readonly PrintedWord[], verses: readonly LxxVerse[],
  differences: Readonly<Record<string, readonly Difference[]>>,
): Aligned {
  // The page's marks of punctuation set apart (–, •) go with the word before; those before the first word ("[...]",
  // where the text is lost) open the first verse.
  const words: { text: string; key: string; trailing: string[] }[] = [];
  const leading: string[] = [];
  for (const { text } of printed) {
    const key = letters(text);
    if (key) words.push({ text, key, trailing: [] });
    else if (words.length) words.at(-1)!.trailing.push(text);
    else leading.push(text);
  }
  const tokens = verses.flatMap((verse, v) => verse.words.map((word) => ({ word, v, key: letters(word.surface) })));
  for (const token of tokens) if (!token.key) throw new Error(`${book} ${verses[token.v]!.ref}: lxx-morph word "${token.word.surface}" has no letters`);

  const items: Item[][] = verses.map(() => []);
  const met = new Set<string>();
  const unlisted: string[] = [];
  let joined = 0;
  const put = (v: number, item: Item, trailing: readonly string[] = []) => {
    items[v]!.push(item);
    for (const text of trailing) items[v]!.push({ kind: "text", text });
  };
  if (leading.length && items.length) put(0, { kind: "text", text: leading.join(" ") });
  const agree = (i: number, j: number, n: number) => {
    for (let k = 0; k < n; k++) if (words[i + k]?.key !== tokens[j + k]?.key) return false;
    return true;
  };

  let i = 0;
  let j = 0;
  while (i < words.length || j < tokens.length) {
    if (i < words.length && j < tokens.length && words[i]!.key === tokens[j]!.key) {
      put(tokens[j]!.v, { kind: "word", text: words[i]!.text, word: tokens[j]!.word }, words[i]!.trailing);
      i++;
      j++;
      continue;
    }
    if (i + 1 < words.length && j < tokens.length && words[i]!.key + words[i + 1]!.key === tokens[j]!.key
      && !words[i]!.trailing.length) {
      put(tokens[j]!.v, { kind: "word", text: words[i]!.text + words[i + 1]!.text, word: tokens[j]!.word }, words[i + 1]!.trailing);
      joined++;
      i += 2;
      j++;
      continue;
    }
    // The nearest place where the two agree again for ANCHOR words, or where both end.
    let gap: [number, number] | undefined;
    for (let s = 1; s <= 2 * WINDOW && !gap; s++) {
      for (let a = Math.max(0, s - WINDOW); a <= Math.min(s, WINDOW); a++) {
        const b = s - a;
        const [ni, nj] = [i + a, j + b];
        if (ni > words.length || nj > tokens.length) continue;
        const rest = Math.min(ANCHOR, words.length - ni, tokens.length - nj);
        if ((rest === ANCHOR || (ni === words.length && nj === tokens.length)) && agree(ni, nj, rest)) {
          gap = [a, b];
          break;
        }
      }
    }
    const at = verses[tokens[Math.min(j, tokens.length - 1)]!.v]!.ref;
    if (!gap) throw new Error(`${book} ${at}: the page and lxx-morph part at "${words.slice(i, i + 8).map((w) => w.text).join(" ")}"`);
    const [a, b] = gap;
    const page = words.slice(i, i + a);
    const analysed = tokens.slice(j, j + b);
    const printedText = page.flatMap((w) => [w.text, ...w.trailing]).join(" ");
    const analysedText = analysed.map((t) => t.word.surface).join(" ");
    // A difference is listed for the verse of its first analysed word, or of the word after it.
    const v = tokens[Math.min(j, tokens.length - 1)]!.v;
    const ref = verses[v]!.ref;
    const listed = differences[ref]?.find((d) => d.analysed === analysedText
      && (d.printed.endsWith(" …") ? printedText.startsWith(d.printed.slice(0, -2)) : d.printed === printedText));
    if (listed) met.add(`${ref} ${listed.printed}|${listed.analysed}`);
    else unlisted.push(`${ref}: "${printedText}" | "${analysedText}"`);
    if (page.length && page.length === analysed.length) {
      page.forEach((w, k) => put(analysed[k]!.v, { kind: "word", text: w.text, word: analysed[k]!.word }, w.trailing));
    } else {
      if (listed && page.length && analysed.length) unlisted.push(`${ref}: "${printedText}" | "${analysedText}" is not word for word`);
      if (page.length) put(v, { kind: listed?.title ? "title" : "text", text: printedText });
      for (const token of analysed) put(token.v, { kind: "word", text: token.word.surface, word: token.word });
    }
    i += a;
    j += b;
  }
  return { items, joined, met, unlisted };
}
