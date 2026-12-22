// Brenton's English Septuagint as eBible's verse-per-line file gives it ("GEN 31:50a And Laban said …"), and the
// joining of its verses to Rahlfs's. Brenton translated the Sixtine edition, and his edition prints the King James
// Version's translation of the books outside the Hebrew Bible; eBible numbers his verses mostly as Rahlfs numbers his.
// A verse of Rahlfs takes Brenton's verse of the same number, except in the stretches alignment.ts lists
// (ENGLISH_ZONES), where the numbers part: there the verses are joined in order by their words, scored with the
// English words each Greek lemma keeps company with in the verses whose numbers agree. The join is the cheapest
// sequence of one verse to one (cheaper where the numbers agree), one to two either way, and a verse on one side
// alone.

export interface BrentonVerse {
  /** "31:50a" */
  ref: string;
  text: string;
}

const LINE = /^([0-9A-Z]{3}) (\d+):(\d+[a-z]?) (.*)$/u;

/**
 * Each book's verses in the file's order, by eBible's code, but for a number without words (Proverbs 30:1, whose words
 * stand at 24:22f). Throws on a line out of form or a verse given twice.
 */
export function parseBrenton(source: string): Map<string, BrentonVerse[]> {
  const books = new Map<string, BrentonVerse[]>();
  const seen = new Set<string>();
  for (const line of source.split(/\r?\n/u)) {
    if (!line.trim()) continue;
    const match = LINE.exec(line);
    if (!match) throw new Error(`Brenton: unexpected line "${line.slice(0, 80)}"`);
    const [, code, chapter, verse, text] = match;
    const key = `${code} ${chapter}:${verse}`;
    if (seen.has(key)) throw new Error(`Brenton: ${key} twice`);
    seen.add(key);
    if (!text!.trim()) continue;
    const verses = books.get(code!) ?? [];
    books.set(code!, verses);
    verses.push({ ref: `${chapter}:${verse}`, text: text!.trim() });
  }
  return books;
}

/** English words of no weight in the scoring. */
const STOP = new Set((
  "the and of to in a that he his i it for they was is be not with as their thou thee shall will unto them which all " +
  "by from my me him her you your ye are have had were this on at or but so our we us there then upon also into when " +
  "what who whom out up one any no do did said say saith says an its o thy"
).split(" "));
/** Greek lemmas of no weight: the commonest function words. */
const GREEK_STOP = new Set([
  "ὁ", "καί", "αὐτός", "ἐν", "εἰς", "δέ", "ἐγώ", "σύ", "οὐ", "ἐπί", "πρός", "ὅτι", "ἀπό", "ἐκ", "ὅς", "οὗτος", "γάρ",
  "μή", "ὡς", "εἰμί", "διά", "κατά", "μετά", "περί", "ὑπό", "παρά", "ἵνα", "ἐάν", "πᾶς",
]);

/** A verse's English words, crudely stemmed. */
export function englishWords(text: string): Set<string> {
  const out = new Set<string>();
  for (const word of text.toLowerCase().match(/[a-z]+/gu) ?? []) {
    if (word.length < 3 || STOP.has(word)) continue;
    out.add(word.replace(/^(.{3,}?)(?:eth|est|ing|ed|es|s)$/u, "$1"));
  }
  return out;
}

/** A verse's Greek lemmas. */
export const greekLemmas = (lemmas: readonly string[]): Set<string> => new Set(lemmas.filter((lemma) => !GREEK_STOP.has(lemma)));

/** The score of a verse whose lemmas were never learnt (Associations.score). */
const NO_EVIDENCE = 0.2;

/** Which English words go with which Greek lemma, learnt from verse pairs: the Dice coefficient of their verses. */
export class Associations {
  private readonly pairs = new Map<string, number>();
  private readonly greek = new Map<string, number>();
  private readonly english = new Map<string, number>();
  private table?: Map<string, Map<string, number>>;

  learn(lemmas: ReadonlySet<string>, words: ReadonlySet<string>): void {
    for (const lemma of lemmas) this.greek.set(lemma, (this.greek.get(lemma) ?? 0) + 1);
    for (const word of words) this.english.set(word, (this.english.get(word) ?? 0) + 1);
    for (const lemma of lemmas) {
      for (const word of words) {
        const key = `${lemma}\t${word}`;
        this.pairs.set(key, (this.pairs.get(key) ?? 0) + 1);
      }
    }
  }

  /** The words that go with a lemma, each with its Dice coefficient, or none where the lemma was never learnt. */
  words(lemma: string): ReadonlyMap<string, number> | undefined {
    if (!this.table) {
      this.table = new Map();
      for (const [key, count] of this.pairs) {
        if (count < 2) continue;
        const [greek, english] = key.split("\t") as [string, string];
        const dice = (2 * count) / (this.greek.get(greek)! + this.english.get(english)!);
        if (dice <= 0.12) continue;
        const words = this.table.get(greek) ?? new Map<string, number>();
        this.table.set(greek, words);
        words.set(english, dice);
      }
    }
    return this.table.get(lemma);
  }

  /**
   * The share of a Greek verse's lemmas that find a word they go with in the English, weighted by how well. Verses whose
   * numbers agree score 0.5 at the median, verses one apart 0.08; a verse of lemmas never learnt scores NO_EVIDENCE, so
   * that a join with evidence for it wins over one without.
   */
  score(lemmas: ReadonlySet<string>, words: ReadonlySet<string>): number {
    let total = 0;
    let counted = 0;
    for (const lemma of lemmas) {
      const known = this.words(lemma);
      if (!known) continue;
      counted++;
      let best = 0;
      for (const word of words) best = Math.max(best, known.get(word) ?? 0);
      total += best;
    }
    return counted ? total / counted : NO_EVIDENCE;
  }
}

/**
 * A step of a join: Rahlfs's verses (indices) and Brenton's, one to one, one to two, two to one or one alone. Of two
 * verses of Rahlfs, the one Brenton's goes with better comes first.
 */
export type Step = [greek: number[], english: number[]];

// A verse joined to the verse of its number gains SAME. Joining a second verse to a pair costs more than leaving it
// alone, so that it is joined only where its words add to the pair's: a verse alone is shown on a row of its own.
const SAME = 0.15;
const SPLIT = 1;
const ALONE = 0.9;

/**
 * The cheapest join of Rahlfs's verses (their refs and lemma sets) to Brenton's (refs and word sets), in order.
 */
export function joinVerses(
  greek: readonly { ref: string; lemmas: ReadonlySet<string> }[], english: readonly { ref: string; words: ReadonlySet<string> }[],
  associations: Associations,
): Step[] {
  const n = greek.length;
  const m = english.length;
  const width = m + 1;
  const cost = new Float64Array((n + 1) * width).fill(Infinity);
  const back = new Uint8Array((n + 1) * width);
  cost[0] = 0;
  const union = <T,>(a: ReadonlySet<T>, b: ReadonlySet<T>) => new Set([...a, ...b]);
  const relax = (i: number, j: number, c: number, step: number) => {
    if (c < cost[i * width + j]!) {
      cost[i * width + j] = c;
      back[i * width + j] = step;
    }
  };
  // The join stays near the diagonal: a stretch's numbering parts by a few verses, not by many.
  const band = 60 + Math.abs(n - m);
  for (let i = 0; i <= n; i++) {
    const centre = Math.round((i * m) / Math.max(n, 1));
    for (let j = Math.max(0, centre - band); j <= Math.min(m, centre + band); j++) {
      const c = cost[i * width + j]!;
      if (c === Infinity) continue;
      const g = greek[i];
      const e = english[j];
      if (g && e) {
        relax(i + 1, j + 1, c + 1 - associations.score(g.lemmas, e.words) - (g.ref === e.ref ? SAME : 0), 1);
        const e2 = english[j + 1];
        if (e2) {
          const same = g.ref === e.ref || g.ref === e2.ref ? SAME : 0;
          relax(i + 1, j + 2, c + 1 - associations.score(g.lemmas, union(e.words, e2.words)) + SPLIT - same, 2);
        }
        const g2 = greek[i + 1];
        if (g2) {
          const same = e.ref === g.ref || e.ref === g2.ref ? SAME : 0;
          relax(i + 2, j + 1, c + 1 - associations.score(union(g.lemmas, g2.lemmas), e.words) + SPLIT - same, 3);
        }
      }
      if (g) relax(i + 1, j, c + ALONE, 4);
      if (e) relax(i, j + 1, c + ALONE, 5);
    }
  }
  if (cost[n * width + m] === Infinity) throw new Error("Brenton: no join of the verses");
  const steps: Step[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const step = back[i * width + j];
    if (step === 1) steps.push([[i - 1], [j - 1]]), i--, j--;
    else if (step === 2) steps.push([[i - 1], [j - 2, j - 1]]), i--, j -= 2;
    else if (step === 3) {
      const second = associations.score(greek[i - 1]!.lemmas, english[j - 1]!.words);
      const first = associations.score(greek[i - 2]!.lemmas, english[j - 1]!.words);
      steps.push([second > first ? [i - 1, i - 2] : [i - 2, i - 1], [j - 1]]);
      i -= 2;
      j--;
    } else if (step === 4) steps.push([[i - 1], []]), i--;
    else steps.push([[], [j - 1]]), j--;
  }
  return steps.reverse();
}

/** A stretch where the numbers part: Rahlfs's verses and Brenton's (indices), each in order. */
export interface Stretch {
  greek: number[];
  english: number[];
}

/** A book's verses of Brenton matched by number to Rahlfs's, and its stretches to join by their words. */
export interface Split {
  /** Rahlfs's verse (index) → Brenton's (indices). */
  matched: Map<number, number[]>;
  stretches: Stretch[];
}

const chapterOf = (ref: string): number => Number(/^\d+/u.exec(ref)![0]);

/**
 * Brenton's verses of a book matched to Rahlfs's (row ids "31.50a") by number, outside the chapters of `zones` (or none,
 * for "whole"), whose verses form a stretch for each run of chapters. Throws on a verse of Brenton outside them that
 * Rahlfs does not number.
 */
export function splitBook(
  book: string, ids: readonly string[], english: readonly BrentonVerse[], zones: readonly number[] | "whole",
): Split {
  const inZone = (chapter: number) => zones === "whole" || zones.includes(chapter);
  const runs: number[][] = [];
  if (zones === "whole") runs.push([]);
  else for (const chapter of [...zones].sort((a, b) => a - b)) {
    const run = runs.at(-1);
    if (run && run.at(-1) === chapter - 1) run.push(chapter);
    else runs.push([chapter]);
  }
  const runOf = (chapter: number) => zones === "whole" ? 0 : runs.findIndex((run) => run.includes(chapter));
  const stretches: Stretch[] = runs.map(() => ({ greek: [], english: [] }));
  const byId = new Map<string, number>();
  ids.forEach((id, i) => {
    const chapter = chapterOf(id);
    if (inZone(chapter)) stretches[runOf(chapter)]!.greek.push(i);
    else byId.set(id, i);
  });
  const matched = new Map<number, number[]>();
  english.forEach((verse, e) => {
    const chapter = chapterOf(verse.ref);
    if (inZone(chapter)) {
      stretches[runOf(chapter)]!.english.push(e);
      return;
    }
    const g = byId.get(verse.ref.replace(":", "."));
    if (g === undefined) throw new Error(`${book}: Brenton's ${verse.ref} has no verse of Rahlfs; list its chapter in ENGLISH_ZONES`);
    matched.set(g, [...matched.get(g) ?? [], e]);
  });
  return { matched, stretches };
}

/** A row of the book: Rahlfs's verse (index) if any, its id, and Brenton's verses (indices). */
export interface Placed {
  greek?: number;
  id: string;
  english: number[];
}

/**
 * The book's rows: each verse of Rahlfs with the verses of Brenton matched or joined to it. A verse of Brenton that
 * the join leaves alone has a row of its own under its number, or, where Rahlfs has a verse of that number, goes with
 * the verse of Rahlfs before it in its stretch (after it, at the stretch's start).
 */
export function placeEnglish(
  { matched, stretches }: Split, ids: readonly string[], english: readonly BrentonVerse[],
  join: (stretch: Stretch) => Step[],
): Placed[] {
  const rows: Placed[] = ids.map((id, g) => ({ greek: g, id, english: [...matched.get(g) ?? []] }));
  const taken = new Set(ids);
  /** English rows of their own, by the index of the verse of Rahlfs they follow (-1: before the first). */
  const after = new Map<number, Placed[]>();
  for (const stretch of stretches) {
    let last: number | undefined;
    const waiting: number[] = [];
    for (const [greek, verses] of join(stretch)) {
      if (greek.length) {
        last = stretch.greek[Math.max(...greek)]!;
        rows[stretch.greek[greek[0]!]!]!.english.push(...waiting.splice(0), ...verses.map((e) => stretch.english[e]!));
        continue;
      }
      for (const e of verses.map((k) => stretch.english[k]!)) {
        const id = english[e]!.ref.replace(":", ".");
        if (!taken.has(id)) {
          taken.add(id);
          const at = last ?? (stretch.greek[0] ?? ids.length) - 1;
          after.set(at, [...after.get(at) ?? [], { id, english: [e] }]);
        } else if (last !== undefined) {
          rows[last]!.english.push(e);
        } else {
          waiting.push(e);
        }
      }
    }
    if (waiting.length) throw new Error(`Brenton's ${waiting.map((e) => english[e]!.ref).join(", ")} found no verse of Rahlfs`);
  }
  return [...after.get(-1) ?? [], ...rows.flatMap((row) => [row, ...after.get(row.greek!) ?? []])];
}
