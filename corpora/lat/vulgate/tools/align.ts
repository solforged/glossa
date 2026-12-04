// Aligns the Clementine Old Testament (data/clementine/) word by word with a parallel text, for the word panel: the
// Septuagint (septuagint.ts) and the Hebrew (hebrew.ts). Each tool reads its text into verses of lemmas, numbered as the
// Latin's where it can, and writes what `align` gives with the glosses of its lemmas (writeAlignment).
//
// The two texts number most verses alike, but whole passages may be ordered, divided or numbered otherwise (the
// Septuagint's Jeremiah, the Hebrew's Psalms). So the verses are paired by their words: the first round pairs the
// verses of one number, and each later round learns from the pairs which Latin lemmas go with which lemmas of the other
// text, then pairs each Latin verse with the verse of its book that best shares its words, preferring the verse after
// the last one's (pairVerses). Then IBM Model 1 (Brown et al. 1993), trained both ways on the pairs, links a Latin word
// to the word it makes likeliest, nearer the same place in the verse, when that word's likeliest Latin word is it in
// turn (link); a word without such a word has none. The foreign words of the Latin (the Hebrew letters of Psalm 118 and
// Lamentations) take no part.
import { clementineVerses, type ParallelAlignment } from "../fetch";
import { sha256 } from "../../../../scripts/core/pins";

/** Rounds of pairing the verses, the first by their numbers. */
const ROUNDS = 3;
/** Iterations of IBM Model 1's training. */
const ITERATIONS = 5;
/** A verse pair scoring below this (pairScores) is no pair: its words are not linked, nor learnt from. */
const MIN_SCORE = 0.3;
/** pairVerses: the weight of a pair's score, and what moving on otherwise than to the next verse costs. */
const WEIGHT = 6;
const STAY = -0.8;
const SKIP = -0.8;
const SKIP_TWO = -1.6;
const JUMP = -3;
/** A Latin lemma's lemmas of the other text, for pairing verses: those its words are linked with at least this share of the time. */
const MIN_PAIRING_SHARE = 0.1;
/** link: how fast a word's likelihood falls with its distance from the same place, and the least share it must have. */
const DIAGONAL = 4;
const MIN_SHARE = 0.3;
/** The likelihood of a pair the model has not learnt. */
const FLOOR = 1e-3;

export interface LatinVerse {
  /** sent_id: "GEN 1.1". */
  key: string;
  /** "1.1" */
  number: string;
  /** The lemma of each of its words, "" for a foreign word. */
  words: string[];
}
export interface ParallelVerse {
  /** Where the verse stands in its source, for review: "genesis 1:1". */
  ref: string;
  /** Its chapter and verse in the Latin's numbering: "1.1". */
  number: string;
  /** The lemmas of its words that take part. */
  lemmas: string[];
}

/** The Latin verses of the books with these codes, by code, in order. */
export async function latinVerses(codes: readonly string[]): Promise<Map<string, LatinVerse[]>> {
  const latin = new Map<string, LatinVerse[]>(codes.map((code) => [code, []]));
  for (const verse of await clementineVerses()) {
    latin.get(verse.book)?.push({
      key: `${verse.book} ${verse.id}`,
      number: verse.id,
      words: verse.tokens.flatMap((token) => token.words.map((word) => (word.morph === "X" ? "" : word.lemma))),
    });
  }
  return latin;
}

/** IBM Model 1: the likelihood of each word given each word of the other language, or given none (""). */
type Model = Map<string, Map<string, number>>;
const likelihood = (model: Model, given: string, word: string): number => model.get(given)?.get(word) ?? FLOOR;

/** Trains the model of `words` given `given` on the pairs [given, words], from even likelihoods. */
function train(pairs: readonly (readonly [readonly string[], readonly string[]])[]): Model {
  let model: Model = new Map();
  for (let iteration = 0; iteration < ITERATIONS; iteration++) {
    const counts: Model = new Map();
    for (const [given, words] of pairs) {
      const sources = ["", ...given];
      for (const word of words) {
        let total = 0;
        for (const source of sources) total += likelihood(model, source, word);
        for (const source of sources) {
          const row = counts.get(source) ?? new Map<string, number>();
          row.set(word, (row.get(word) ?? 0) + likelihood(model, source, word) / total);
          counts.set(source, row);
        }
      }
    }
    model = new Map([...counts].map(([source, row]) => {
      const sum = [...row.values()].reduce((a, b) => a + b, 0);
      return [source, new Map([...row].map(([word, n]) => [word, n / sum] as const).filter(([, p]) => p > 1e-4))];
    }));
  }
  return model;
}

/**
 * The index in `others` of the word the model makes likeliest for the word at `at` of `count`, each likelihood
 * lowered with the distance from the same place in the verse (`diagonal`), or -1 when its share falls below MIN_SHARE.
 */
function link(model: Model, word: string, at: number, count: number, others: readonly string[], diagonal: number): number {
  let total = likelihood(model, "", word);
  let best = -1;
  let bestLikelihood = 0;
  others.forEach((other, k) => {
    const p = likelihood(model, other, word) * Math.exp(-diagonal * Math.abs(at / count - k / others.length));
    total += p;
    if (p > bestLikelihood) [best, bestLikelihood] = [k, p];
  });
  return best >= 0 && bestLikelihood / total >= MIN_SHARE ? best : -1;
}

/**
 * Pairs the Latin verses of each book with the other text's verses of the book of that code, and links their words:
 * for each paired Latin verse, the other verse's ref and the lemma linked with each Latin word, or "". Also counts the
 * Latin words linked with each lemma of the other text.
 */
export function align(latin: ReadonlyMap<string, readonly LatinVerse[]>, other: ReadonlyMap<string, readonly ParallelVerse[]>):
  { verses: ParallelAlignment["verses"]; lemmaTokens: Map<string, number> } {
  const codes = [...latin.keys()];
  const missing = codes.filter((code) => !other.get(code)?.length);
  if (missing.length) throw new Error(`No parallel verses for ${missing.join(", ")}`);

  const verseCount = new Map<string, number>();
  const otherVerseCount = new Map<string, number>();
  let latinVerses = 0;
  for (const verses of latin.values()) for (const { words } of verses) {
    latinVerses++;
    for (const lemma of new Set(words)) if (lemma) verseCount.set(lemma, (verseCount.get(lemma) ?? 0) + 1);
  }
  let otherVerses = 0;
  for (const verses of other.values()) for (const { lemmas } of verses) {
    otherVerses++;
    for (const lemma of new Set(lemmas)) otherVerseCount.set(lemma, (otherVerseCount.get(lemma) ?? 0) + 1);
  }
  /** How telling a lemma is: the log of the share of the verses without it. */
  const weight = (lemma: string) => Math.log(latinVerses / (verseCount.get(lemma) ?? 1));
  const otherWeight = (lemma: string) => Math.log(otherVerses / (otherVerseCount.get(lemma) ?? 1));

  /**
   * How well each verse of the book matches a Latin verse: the mean of the weighted shares of its Latin lemmas that
   * have a lemma of theirs in the verse, and of the verse's lemmas that are such a lemma.
   */
  function pairScores(verse: LatinVerse, verses: readonly ParallelVerse[], holding: ReadonlyMap<string, readonly number[]>,
    otherTotals: readonly number[], dictionary: ReadonlyMap<string, ReadonlySet<string>>): Float64Array {
    const lemmas = [...new Set(verse.words)].filter(Boolean);
    const total = lemmas.reduce((sum, lemma) => sum + weight(lemma), 0) || 1;
    const latinShare = new Float64Array(verses.length);
    const otherFound = new Map<number, Set<string>>();
    for (const lemma of lemmas) {
      const seen = new Set<number>();
      for (const g of dictionary.get(lemma) ?? []) {
        for (const j of holding.get(g) ?? []) {
          if (!seen.has(j)) {
            seen.add(j);
            latinShare[j]! += weight(lemma);
          }
          const found = otherFound.get(j) ?? new Set<string>();
          found.add(g);
          otherFound.set(j, found);
        }
      }
    }
    return latinShare.map((share, j) => {
      const found = [...otherFound.get(j) ?? []].reduce((sum, g) => sum + otherWeight(g), 0);
      return (share / total + found / (otherTotals[j] || 1)) / 2;
    });
  }

  /**
   * Pairs each Latin verse of a book with a verse of the other text, by Viterbi's algorithm: a path scores each pair's
   * match, and pays for each step other than to the next verse (STAY, SKIP, SKIP_TWO, JUMP anywhere else).
   */
  function pairVerses(code: string, dictionary: ReadonlyMap<string, ReadonlySet<string>>): { other: number; score: number }[] {
    const latinVerses = latin.get(code)!;
    const otherVerses = other.get(code)!;
    const holding = new Map<string, number[]>();
    otherVerses.forEach(({ lemmas }, j) => {
      for (const lemma of new Set(lemmas)) holding.set(lemma, [...holding.get(lemma) ?? [], j]);
    });
    const otherTotals = otherVerses.map(({ lemmas }) => [...new Set(lemmas)].reduce((sum, lemma) => sum + otherWeight(lemma), 0));
    const n = otherVerses.length;
    let best = new Float64Array(n);
    const back: Int32Array[] = [];
    const scores: Float64Array[] = [];
    latinVerses.forEach((verse, i) => {
      const score = pairScores(verse, otherVerses, holding, otherTotals, dictionary);
      scores.push(score);
      const next = new Float64Array(n);
      const from = new Int32Array(n);
      let top = 0;
      for (let j = 1; j < n; j++) if (best[j]! > best[top]!) top = j;
      for (let j = 0; j < n; j++) {
        let value = i === 0 ? (j === 0 ? 0 : JUMP) : best[top]! + JUMP;
        let previous = i === 0 ? -1 : top;
        if (i > 0) {
          for (const [k, cost] of [[j - 1, 0], [j, STAY], [j - 2, SKIP], [j - 3, SKIP_TWO]] as const) {
            if (k >= 0 && best[k]! + cost > value) [value, previous] = [best[k]! + cost, k];
          }
        }
        next[j] = value + WEIGHT * score[j]!;
        from[j] = previous;
      }
      back.push(from);
      best = next;
    });
    let j = 0;
    for (let k = 1; k < n; k++) if (best[k]! > best[j]!) j = k;
    const pairs: { other: number; score: number }[] = [];
    for (let i = latinVerses.length - 1; i >= 0; i--) {
      pairs[i] = { other: j, score: scores[i]![j]! };
      j = back[i]![j]!;
    }
    return pairs;
  }

  let pairing = new Map<string, { other: number; score: number }[]>();
  let model: Model = new Map();
  /** The verse pairs of the current pairing. */
  const pairsOf = () => codes.flatMap((code) => pairing.get(code)!.flatMap(({ other: j, score }, i) =>
    score >= MIN_SCORE ? [{ latin: latin.get(code)![i]!, other: other.get(code)![j]! }] : []));
  for (let round = 0; round < ROUNDS; round++) {
    if (round === 0) {
      for (const code of codes) {
        const numbered = new Map(other.get(code)!.map(({ number }, j) => [number, j]));
        pairing.set(code, latin.get(code)!.map(({ number }) => {
          const j = numbered.get(number);
          return { other: j ?? 0, score: j === undefined ? 0 : 1 };
        }));
      }
    } else {
      // A Latin lemma's lemmas of the other text: those its words are linked with, without regard to place, often
      // enough, or that are linked with it often enough of their own links (the Aramaic of Daniel and Ezra, whose
      // words translate Latin words that the Hebrew's translate far oftener).
      const linked = new Map<string, Map<string, number>>();
      const linksOf = new Map<string, number>();
      for (const pair of pairsOf()) {
        const words = pair.latin.words.filter(Boolean);
        words.forEach((word, at) => {
          const k = link(model, word, at, words.length, pair.other.lemmas, 0);
          if (k < 0) return;
          const lemma = pair.other.lemmas[k]!;
          const counts = linked.get(word) ?? new Map<string, number>();
          counts.set(lemma, (counts.get(lemma) ?? 0) + 1);
          linked.set(word, counts);
          linksOf.set(lemma, (linksOf.get(lemma) ?? 0) + 1);
        });
      }
      const dictionary = new Map([...linked].map(([word, counts]) => {
        const total = [...counts.values()].reduce((a, b) => a + b, 0);
        return [word, new Set([...counts].filter(([g, n]) => n >= MIN_PAIRING_SHARE * total ||
          (n >= 2 && n >= MIN_PAIRING_SHARE * linksOf.get(g)!)).map(([g]) => g))] as const;
      }));
      pairing = new Map(codes.map((code) => [code, pairVerses(code, dictionary)]));
    }
    model = train(pairsOf().map((pair) => [pair.other.lemmas, pair.latin.words.filter(Boolean)] as const));
    console.log(`round ${round + 1}: ${pairsOf().length} verse pairs`);
  }

  const reverse = train(pairsOf().map((pair) => [pair.latin.words.filter(Boolean), pair.other.lemmas] as const));
  const verses: ParallelAlignment["verses"] = {};
  const lemmaTokens = new Map<string, number>();
  const summary: string[] = [];
  let linkedAll = 0;
  let wordsAll = 0;
  for (const code of codes) {
    let linkedWords = 0;
    let words = 0;
    let paired = 0;
    pairing.get(code)!.forEach(({ other: j, score }, i) => {
      const verse = latin.get(code)![i]!;
      const parallel = other.get(code)![j]!;
      const lemmas = verse.words.filter(Boolean);
      words += lemmas.length;
      if (score < MIN_SCORE) return;
      paired++;
      const back = parallel.lemmas.map((lemma, k) => link(reverse, lemma, k, parallel.lemmas.length, lemmas, DIAGONAL));
      let at = 0;
      verses[verse.key] = [parallel.ref, verse.words.map((word) => {
        if (!word) return "";
        const k = link(model, word, at, lemmas.length, parallel.lemmas, DIAGONAL);
        const linked = k >= 0 && back[k] === at;
        at++;
        if (!linked) return "";
        linkedWords++;
        const lemma = parallel.lemmas[k]!;
        lemmaTokens.set(lemma, (lemmaTokens.get(lemma) ?? 0) + 1);
        return lemma;
      })];
    });
    linkedAll += linkedWords;
    wordsAll += words;
    summary.push(`${code} ${paired}/${latin.get(code)!.length} verses, ${(100 * linkedWords / words).toFixed(0)}% of words`);
  }
  console.log(summary.join("; "));
  console.log(`words linked: ${linkedAll} of ${wordsAll} (${(100 * linkedAll / wordsAll).toFixed(1)}%); lemmas: ${lemmaTokens.size}`);
  return { verses, lemmaTokens };
}

/** Writes an alignment gzipped to `path`, and prints the SHA-256 to pin as `pin` in sources.ts. */
export async function writeAlignment(path: string, alignment: ParallelAlignment, pin: string): Promise<void> {
  const text = JSON.stringify(alignment);
  await Bun.write(path, Bun.gzipSync(new TextEncoder().encode(text), { level: 9 }));
  console.log(`glossed lemmas: ${Object.keys(alignment.glosses).length}`);
  console.log(`SHA-256 ${sha256(text)}: ${pin} in sources.ts`);
}
