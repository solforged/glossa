// Brenton divides many passages otherwise than Rahlfs, in books whose numbers agree as well as in those that lib/brenton.ts
// joins by words: a sentence that ends Rahlfs's verse stands at the head of Brenton's next one, or the numbers slip by a
// verse for a stretch (Leviticus 8:19–29). Over each run of verses with Greek, his text is cut into clauses and dealt out
// again, in order, to the verses whose words it goes with best; a clause leaves the verse its number or the join gave it,
// or parts from the rest of Brenton's verse, only where that costs less than what the words gain.
import { type Associations, englishWords, type Placed } from "./brenton";
import { romanize, sound } from "./names";

export interface GreekVerse {
  lemmas: ReadonlySet<string>;
  /** Characters of the Greek text. */
  length: number;
}

/** Some of a verse of Brenton: its index and the words of it that stand in one row. */
export interface Portion {
  english: number;
  text: string;
}

/** Brenton's characters to Rahlfs's, at the median. */
const LENGTH_RATIO = 1.12;
const LENGTH_WEIGHT = 1.2;
/** What a name's sound, found in the English, counts for a name the verses taught nothing about. */
const NAME = 0.8;
// The price of an end of a row that is not where the number or the join put it: MOVED, and more inside a verse of
// Brenton, most after a comma. EMPTIED is the price of leaving a verse that had English without any.
const MOVED = 1;
const INSIDE_STOP = 0.5;
const INSIDE_COMMA = 1;
const EMPTIED = 2;
/** How far a row's end may move, in clauses. */
const REACH = 30;

const CLAUSE_END = /(?<=[.;:,?!]\]?)\s+/u;
const STOP_END = /[.;:?!]\]?$/u;

interface Clause {
  text: string;
  english: number;
  /** The row it came from. */
  row: number;
  words: readonly string[];
  names: ReadonlySet<string>;
  /** Whether a verse of Brenton ends here. */
  last: boolean;
}

/**
 * Each row's portions of Brenton, in order: of the book's rows as joined (`rows`), each run of verses of Rahlfs in one
 * chapter is dealt out again. A row of Brenton alone keeps its verse whole.
 */
export function redivide(
  rows: readonly Placed[], greek: (verse: number) => GreekVerse, texts: readonly string[], associations: Associations,
): Portion[][] {
  const chapter = (row: Placed) => row.id.slice(0, row.id.indexOf("."));
  const out: Portion[][] = [];
  for (let from = 0, to; from < rows.length; from = to) {
    const first = rows[from]!;
    to = from + 1;
    if (first.greek === undefined) {
      out.push(first.english.map((e) => ({ english: e, text: texts[e]! })));
      continue;
    }
    while (to < rows.length && rows[to]!.greek !== undefined && chapter(rows[to]!) === chapter(first)) to++;
    const run = rows.slice(from, to);
    out.push(...dealOut(run.map((row) => greek(row.greek!)), run.map((row) => row.english), texts, associations));
  }
  return out;
}

/**
 * The verses of a run dealt out again. `english` gives each verse's verses of Brenton as joined (indices into `texts`);
 * the result gives each verse's portions of them, in order.
 */
function dealOut(
  greek: readonly GreekVerse[], english: readonly (readonly number[])[], texts: readonly string[], associations: Associations,
): Portion[][] {
  const clauses: Clause[] = english.flatMap((verses, row) => verses.flatMap((e) => {
    const parts = texts[e]!.split(CLAUSE_END);
    return parts.map((text, k) => ({
      text,
      english: e,
      row,
      words: [...englishWords(text)],
      names: new Set((text.match(/\p{Lu}[\p{Ll}\p{M}]+/gu) ?? []).map(sound)),
      last: k === parts.length - 1,
    }));
  }));
  const n = greek.length;
  const m = clauses.length;
  /** Where each row ended: the number of clauses of it and the rows before. */
  const ends: number[] = [];
  for (let i = 0, j = 0; i < n; i++) {
    while (j < m && clauses[j]!.row === i) j++;
    ends.push(j);
  }
  const best = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(-Infinity));
  const back = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  best[0]![0] = 0;
  for (let i = 0; i < n; i++) {
    const { lemmas, length } = greek[i]!;
    const known = [...lemmas].map((lemma) => ({
      words: associations.words(lemma),
      name: /^\p{Lu}/u.test(lemma) ? sound(romanize(lemma)) : undefined,
    }));
    // What each clause adds: for each lemma, how well its best word goes with it; for each word, its best lemma's.
    const found = clauses.map(({ words, names }) => known.map(({ words: with_, name }) => {
      let top = name && names.has(name) ? NAME : 0;
      for (const word of words) top = Math.max(top, with_?.get(word) ?? 0);
      return top;
    }));
    const explained = clauses.map(({ words }) => words.reduce((total, word) => {
      let top = 0;
      for (const { words: with_ } of known) top = Math.max(top, with_?.get(word) ?? 0);
      return total + top;
    }, 0));
    const had = english[i]!.length > 0;
    const to = i === n - 1 ? m : Math.min(m, ends[i]! + REACH);
    for (let j = 0; j <= to; j++) {
      const before = best[i]![j]!;
      if (before === -Infinity) continue;
      const top = new Array<number>(known.length).fill(0);
      let words = 0;
      let chars = 0;
      for (let end = j; end <= to; end++) {
        if (end > j) {
          const clause = clauses[end - 1]!;
          found[end - 1]!.forEach((value, k) => { if (value > top[k]!) top[k] = value; });
          words += explained[end - 1]!;
          chars += clause.text.length + 1;
        }
        if (end < ends[i]! - REACH) continue;
        const ratio = Math.log((chars + 15) / (LENGTH_RATIO * length + 15));
        // Brenton leaves some verses out, so a verse without English is held less to its length than a short one.
        const off = end === j ? Math.max(ratio, -1) : ratio;
        let score = before + words - LENGTH_WEIGHT * off * off - (end === j && had ? EMPTIED : 0);
        for (const value of top) score += value;
        if (end !== ends[i]) {
          const at = clauses[end - 1];
          score -= MOVED + (!at || at.last ? 0 : STOP_END.test(at.text) ? INSIDE_STOP : INSIDE_COMMA);
        }
        if (score > best[i + 1]![end]!) {
          best[i + 1]![end] = score;
          back[i + 1]![end] = j;
        }
      }
    }
  }
  // Every row ending where it did is always among the ways, so there is a way back from the end.
  const rows: Portion[][] = Array.from({ length: n }, () => []);
  for (let i = n, end = m; i > 0; i--) {
    const start = back[i]![end]!;
    for (let k = start; k < end; k++) {
      const clause = clauses[k]!;
      const portion = rows[i - 1]!.at(-1);
      if (portion?.english === clause.english) portion.text += ` ${clause.text}`;
      else rows[i - 1]!.push({ english: clause.english, text: clause.text });
    }
    end = start;
  }
  return rows;
}
