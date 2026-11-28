// Joins a printed Latin text's words to LASLA's annotated tokens. LASLA follows its own edition: a word may be spelled
// differently (ruont for ruunt, omnis for omnes), written as two (quod si for quodsi) or two words as one (cupidost for
// cupido est), or be another word altogether (adorat for adoret). Spellings, joined and split words keep LASLA's
// annotation; different words get candidate analyses instead (annotate.ts). Verse is paired line by line, word for
// word, and the reader lists its different words (alignWords); prose is paired a section at a time by the alignment
// that keeps the most words (alignProse).
import type { LaslaToken } from "./lasla";
import { fold } from "../spelling";

/** A printed word and the citation its reading is listed under ("1.48", "1.12.31"). */
export interface PrintedWord {
  surface: string;
  cite: string;
}

export type AlignedWord = {
  /** The word as printed. */
  surface: string;
  token: LaslaToken;
  /** same: the editions agree (u/v, i/j and case aside); spelling: LASLA spells it differently; reading: listed. */
  match: "same" | "spelling" | "reading";
} | {
  surface: string;
  /** A word of the printed text's own that LASLA's edition lacks or reads otherwise (alignProse). */
  token?: undefined;
  match: "reading";
};

/**
 * LASLA's tokens fitted to the printed words: each pair the text prints as one word joined (quod + si as quodsi), and
 * each token of several words the text prints apart split into them (cupidost as cupido est). Up to such joins and
 * splits the words and tokens run in step, so a word is compared with the token at its own place; a join and a split
 * on one line (siqua for si qua, tanto est for tantost) leave the counts equal.
 */
function fitTokens(words: readonly PrintedWord[], tokens: readonly LaslaToken[]): LaslaToken[] {
  const fitted: LaslaToken[] = [];
  let i = 0;
  let j = 0;
  while (i < words.length && j < tokens.length) {
    const token = tokens[j]!;
    const next = tokens[j + 1];
    const surface = fold(words[i]!.surface);
    const differs = surface !== fold(token.form);
    if (differs && next && surface === fold(token.form + next.form)) {
      fitted.push({ form: token.form + next.form, words: [...token.words, ...next.words] });
      i++;
      j += 2;
    } else if (differs && token.words.length > 1 && token.words.every((word, k) => fold(words[i + k]?.surface ?? "") === fold(word.form))) {
      fitted.push(...token.words.map((word) => ({ form: word.form, words: [word] })));
      i += token.words.length;
      j++;
    } else {
      fitted.push(token);
      i++;
      j++;
    }
  }
  return [...fitted, ...tokens.slice(j)];
}

/**
 * The printed words of a passage (a line, a poem) paired with LASLA's tokens. `readings` lists the words LASLA's
 * edition replaces ("cite word": LASLA's word); each one found is added to `used`. Throws when the counts differ or a
 * listed reading is not LASLA's word there.
 */
export function alignWords(
  passage: string,
  words: readonly PrintedWord[],
  laslaTokens: readonly LaslaToken[],
  readings: Readonly<Record<string, string>>,
  used: Set<string>,
): AlignedWord[] {
  const tokens = fitTokens(words, laslaTokens);
  if (words.length !== tokens.length) {
    throw new Error(`${passage}: the text has ${words.length} words, LASLA ${tokens.length} tokens`);
  }
  // Pair equal spellings first, at the same place and then anywhere, so that words in another order still find each
  // other; the rest pair in order.
  const pairs = new Array<LaslaToken | undefined>(words.length);
  const free = new Set(tokens.keys());
  const pair = (i: number, j: number) => {
    pairs[i] = tokens[j];
    free.delete(j);
  };
  words.forEach(({ surface }, i) => {
    if (fold(surface) === fold(tokens[i]!.form)) pair(i, i);
  });
  words.forEach(({ surface }, i) => {
    const j = pairs[i] ? undefined : [...free].find((k) => fold(tokens[k]!.form) === fold(surface));
    if (j !== undefined) pair(i, j);
  });
  words.forEach((_, i) => {
    if (!pairs[i]) pair(i, free.values().next().value!);
  });
  return words.map(({ surface, cite }, i) => {
    const token = pairs[i]!;
    if (fold(surface) === fold(token.form)) return { surface, token, match: "same" };
    const key = `${cite} ${surface}`;
    if (readings[key] === undefined) return { surface, token, match: "spelling" };
    if (fold(readings[key]) !== fold(token.form)) throw new Error(`${passage}: LASLA reads ${token.form}, not ${readings[key]}`);
    used.add(key);
    return { surface, token, match: "reading" };
  });
}

/** A word's comparison key: folded, without the full stop of an abbreviation (LASLA's L. for the printed L). */
const key = (form: string): string => fold(form).replace(/[^\p{L}]/gu, "");

/** Spellings that assimilate a prefix (adsentatio, assentatio; conlega, collega; inmortalis, immortalis), assimilated. */
const ASSIMILATED: readonly (readonly [RegExp, string])[] = [
  [/^ad([cfglpqrst])/u, "a$1$1"], [/^acq/u, "aqq"], [/^con([lr])/u, "co$1$1"], [/^con([bmp])/u, "com$1"],
  [/^in([lmr])/u, "i$1$1"], [/^in([bp])/u, "im$1"], [/^ob([p])/u, "op$1"], [/^sub([cfgmp])/u, "su$1$1"],
];
const assimilate = (form: string): string => ASSIMILATED.reduce((text, [from, to]) => text.replace(from, to), form);

/** Do two keys differ by at most one letter? */
function nearly(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

/**
 * Is the printed word LASLA's token spelled otherwise? The forms differ by one letter once prefixes are assimilated
 * (optume, optime; iis, eis), in words of three letters or more; or the printed word and LASLA's abbreviate the same
 * name, or the printed word abbreviates LASLA's (Tib for Ti., Q for Quintus).
 */
function respelled(surface: string, form: string): boolean {
  const [a, b] = [assimilate(key(surface)), assimilate(key(form))];
  if (a === b) return true;
  if (/^\p{Lu}\p{Ll}{0,2}$/u.test(surface) && /^\p{Lu}/u.test(form) && (b.startsWith(a) || (form.endsWith(".") && a.startsWith(b)))) return true;
  return Math.min(a.length, b.length) >= 3 && nearly(a, b);
}

/** One step of a prose alignment: words and tokens taken, and its cost. */
const STEPS = [
  { words: 1, tokens: 1, cost: 0 }, // the same word
  { words: 1, tokens: 1, cost: 2 }, // spelled otherwise
  { words: 1, tokens: 2, cost: 1 }, // one printed word, two of LASLA's (quodsi, quod si)
  { words: 2, tokens: 1, cost: 1 }, // two printed words, one token of LASLA's with a word for each (res publica)
  { words: 1, tokens: 0, cost: 2 }, // a printed word LASLA lacks
  { words: 0, tokens: 1, cost: 2 }, // a word of LASLA's the text lacks
] as const;

/**
 * The printed words of a prose passage paired with LASLA's tokens by the cheapest alignment (STEPS). A printed word
 * left over is a reading without a token; LASLA's tokens left over are counted in `dropped`. `otherWord` vetoes a
 * respelling that is another form (sunt for LASLA's sint; LatinAnnotator.isOtherWord).
 */
export function alignProse(
  words: readonly PrintedWord[],
  tokens: readonly LaslaToken[],
  otherWord: (surface: string, token: LaslaToken) => boolean,
): { aligned: AlignedWord[]; dropped: number } {
  const n = words.length;
  const m = tokens.length;
  const fits = (step: number, i: number, j: number): boolean => {
    const word = words[i]?.surface ?? "";
    switch (step) {
      case 0: return key(word) === key(tokens[j]!.form);
      case 1: return respelled(word, tokens[j]!.form) && !otherWord(word, tokens[j]!);
      case 2: return j + 1 < m && key(word) === key(tokens[j]!.form + tokens[j + 1]!.form);
      case 3: return i + 1 < n && tokens[j]!.words.length === 2 && key(word + words[i + 1]!.surface) === key(tokens[j]!.form);
      default: return true;
    }
  };
  // cost[i][j]: the cheapest alignment of words i.. with tokens j.., computed from the end.
  const width = m + 1;
  const cost = new Uint32Array((n + 1) * width).fill(0xffffffff);
  const move = new Uint8Array((n + 1) * width);
  cost[n * width + m] = 0;
  for (let i = n; i >= 0; i--) {
    for (let j = m; j >= 0; j--) {
      if (i === n && j === m) continue;
      STEPS.forEach((step, s) => {
        const [i2, j2] = [i + step.words, j + step.tokens];
        if (i2 > n || j2 > m || !fits(s, i, j)) return;
        const total = cost[i2 * width + j2]! + step.cost;
        if (total < cost[i * width + j]!) {
          cost[i * width + j] = total;
          move[i * width + j] = s;
        }
      });
    }
  }
  const aligned: AlignedWord[] = [];
  let dropped = 0;
  for (let i = 0, j = 0; i < n || j < m;) {
    const s = move[i * width + j]!;
    const surface = words[i]?.surface ?? "";
    const pair = (text: string, token: LaslaToken): AlignedWord => ({ surface: text, token, match: key(text) === key(token.form) ? "same" : "spelling" });
    if (s === 0 || s === 1) aligned.push(pair(surface, tokens[j]!));
    else if (s === 2) aligned.push(pair(surface, { form: tokens[j]!.form + tokens[j + 1]!.form, words: [...tokens[j]!.words, ...tokens[j + 1]!.words] }));
    else if (s === 3) {
      tokens[j]!.words.forEach((word, k) => aligned.push(pair(words[i + k]!.surface, { form: word.form, words: [word] })));
    } else if (s === 4) aligned.push({ surface, match: "reading" });
    else dropped++;
    i += STEPS[s]!.words;
    j += STEPS[s]!.tokens;
  }
  return { aligned, dropped };
}
