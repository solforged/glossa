// The vocalized couplet: "# vocalized" in data/conllu, Ganjoor's text with the short vowels, the ezafe and the other
// signs a reader needs written in (data/VOWELS.md). Taking the added signs away gives the text back, and the signs
// Ganjoor already prints stay where he prints them.

/** The signs a vocalization may add: the tanwins, fatha, damma, kasra, shadda, sukun, madda, hamza above, dagger alif. */
export const SIGNS = /[\u064B-\u0654\u0670]/u;

/** A letter (or space, mark of punctuation, joiner) and the signs set on it. */
export interface Cluster {
  base: string;
  signs: string;
}

export function clusters(text: string): Cluster[] {
  const out: Cluster[] = [];
  for (const char of text) {
    if (SIGNS.test(char)) {
      const last = out.at(-1);
      if (!last) throw new Error(`a sign ${JSON.stringify(char)} before any letter`);
      last.signs += char;
    } else {
      out.push({ base: char, signs: "" });
    }
  }
  return out;
}

/** Why `vocalized` is not a vocalization of `text`, or undefined when it is. */
export function vocalizationError(vocalized: string, text: string): string | undefined {
  const plain = clusters(text);
  let marked: Cluster[];
  try {
    marked = clusters(vocalized);
  } catch (error) {
    return (error as Error).message;
  }
  const letters = (list: Cluster[]) => list.map((cluster) => cluster.base).join("");
  if (letters(marked) !== letters(plain)) return `its letters are ${JSON.stringify(letters(marked))}, not the text's`;
  for (const [i, cluster] of plain.entries()) {
    const kept = marked[i]!.signs;
    const lost = [...cluster.signs].find((sign) => !kept.includes(sign));
    if (lost) return `it drops the text's ${JSON.stringify(lost)} on letter ${i + 1}`;
    if (/[^\p{Script=Arabic}]/u.test(cluster.base) && kept) return `a sign on ${JSON.stringify(cluster.base)}, letter ${i + 1}`;
  }
  return undefined;
}

/**
 * Cuts a vocalization into the vocalized forms of consecutive stretches of its text: `lengths` counts each stretch in
 * clusters (as `clusters(form).length`), and the stretches together cover the text.
 */
export function cut(vocalized: string, lengths: readonly number[]): string[] {
  const all = clusters(vocalized);
  let at = 0;
  const out = lengths.map((length) => {
    const part = all.slice(at, at + length).map((cluster) => cluster.base + cluster.signs).join("");
    at += length;
    return part;
  });
  if (at !== all.length) throw new Error(`the stretches cover ${at} of ${all.length} letters`);
  return out;
}
