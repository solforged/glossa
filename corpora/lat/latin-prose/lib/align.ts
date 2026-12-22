// Aligns a chapter's Latin units (sections, paragraphs or sentences) with its English units (sentences or paragraphs)
// into groups of consecutive units, by length (Gale and Church) and by the proper names the two share.

/** Capitalized English words that open sentences or name no one. */
const COMMON = new Set(("the and but then for now thus when after this that these those there here with they their them " +
  "his her him its our your you thy thee thou was were had has have not all who whom what which while where whether " +
  "however therefore meanwhile moreover nevertheless hence yet nor any some such one two three four five six seven " +
  "ten twenty hundred thousand king queen consul consuls senate tribune tribunes people army city god gods lord father " +
  "son bishop saint holy blessed").split(" "));

/** The first letters of a name, spelled alike in both languages. */
const stem = (word: string): string => word.toLowerCase().replace(/v/g, "u").replace(/j/g, "i").replace(/y/g, "i")
  .replace(/ae|oe/g, "e").replace(/ph/g, "f").replace(/k/g, "c").replace(/ch/g, "c").slice(0, 4);

/** The names a text mentions: capitalized words that do not open a sentence, unless the text opens sentences in lower case. */
export function names(text: string, capitalSentences: boolean): Set<string> {
  const found = new Set<string>();
  for (const match of text.matchAll(/\p{Lu}\p{Ll}{2,}/gu)) {
    const word = match[0];
    if (COMMON.has(word.toLowerCase())) continue;
    if (capitalSentences && /(?:^|[.!?:]['"”’)]*\s+['"“‘(]*)$/u.test(text.slice(Math.max(0, match.index - 6), match.index))) continue;
    found.add(stem(word));
  }
  return found;
}

/** English sentences; an abbreviation ("M. Valerius", "St. Martin") ends none. */
export function sentences(text: string): string[] {
  const out: string[] = [];
  for (const piece of text.split(/(?<=[.!?]['"”’)\]]{0,3})\s+(?=['"“‘(\[]*\p{Lu})/u)) {
    const last = out.at(-1);
    if (last !== undefined && /(?:^|[\s(])(?:\p{Lu}|M'|Cn|Sp|Ti|Ap|Ser|Sex|Mr|St|Dr|Mt|cf|vv?)\.$/u.test(last)) out[out.length - 1] = `${last} ${piece}`;
    else out.push(piece);
  }
  return out;
}

export interface AlignOptions {
  maxLatin: number;
  maxEnglish: number;
  /** Whether the Latin opens its sentences with capitals (the MGH), so that a sentence's first word is no name. */
  capitalSentences?: boolean;
  /** Fewest Latin words a group should hold, for rows cut from long chapters. */
  minWords?: number;
  /** Latin units that must open a group (a chapter's first). */
  breaks?: ReadonlySet<number>;
  /** A further cost of one group. */
  extra?: (i: number, a: number, j: number, b: number) => number;
  /** For long texts: how many English units a group may stray from where the lengths put it. */
  band?: number;
}

/** The groups as [Latin units, English units], covering both in order. */
export function align(latin: readonly string[], english: readonly string[], options: AlignOptions): [number, number][] {
  const n = latin.length;
  const m = english.length;
  const { maxLatin, maxEnglish, capitalSentences = false, minWords = 0, breaks, extra, band = m } = options;
  const chars = (texts: readonly string[]) => texts.reduce((sum, t) => [...sum, sum.at(-1)! + t.length], [0]);
  const la = chars(latin);
  const en = chars(english);
  const words = latin.reduce((sum, t) => [...sum, sum.at(-1)! + t.split(/\s+/u).length], [0]);
  const ratio = en[m]! / Math.max(1, la[n]!);
  const latinNames = latin.map((t) => names(t, capitalSentences));
  const englishNames = english.map((t) => names(t, true));
  const allLatin = new Set(latinNames.flatMap((s) => [...s]));
  const allEnglish = new Set(englishNames.flatMap((s) => [...s]));

  const cost = (i: number, a: number, j: number, b: number): number => {
    const l = la[i + a]! - la[i]!;
    const e = en[j + b]! - en[j]!;
    const d = (e - ratio * l) / Math.sqrt(Math.max(l, 40) * 8);
    let c = d * d;
    const inLatin = new Set(latinNames.slice(i, i + a).flatMap((s) => [...s]));
    const inEnglish = new Set(englishNames.slice(j, j + b).flatMap((s) => [...s]));
    for (const name of inLatin) if (allEnglish.has(name) && !inEnglish.has(name)) c += 1.2;
    for (const name of inEnglish) if (allLatin.has(name) && !inLatin.has(name)) c += 0.8;
    c += (a - 1) * 1.1 + (b - 1) * 0.15;
    const w = words[i + a]! - words[i]!;
    if (w < minWords) c += (minWords - w) / (minWords / 3) + (a - 1) * -1.1;
    return c + (extra?.(i, a, j, b) ?? 0);
  };

  const best = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity));
  const back = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  best[0]![0] = 0;
  for (let i = 0; i <= n; i++) {
    let near = 0;
    while (near < m && en[near]! < ratio * la[i]!) near++;
    for (let j = Math.max(0, near - band); j <= Math.min(m, near + band); j++) {
      if (best[i]![j] === Infinity) continue;
      for (let a = 1; a <= maxLatin && i + a <= n && (a === 1 || !breaks?.has(i + a - 1)); a++) {
        for (let b = 1; b <= maxEnglish && j + b <= m; b++) {
          const total = best[i]![j]! + cost(i, a, j, b);
          if (total < best[i + a]![j + b]!) {
            best[i + a]![j + b] = total;
            back[i + a]![j + b] = a * 1000 + b;
          }
        }
      }
    }
  }
  if (best[n]![m] === Infinity) throw new Error(`No alignment of ${n} Latin and ${m} English units`);
  const groups: [number, number][] = [];
  for (let i = n, j = m; i > 0 || j > 0;) {
    const step = back[i]![j]!;
    const a = Math.floor(step / 1000);
    const b = step % 1000;
    groups.unshift([a, b]);
    i -= a;
    j -= b;
  }
  return groups;
}
