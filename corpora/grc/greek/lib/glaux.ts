// Joins the printed Greek words (Perseus) to GLAUx's annotated tokens by sequence. GLAUx annotates the same Perseus
// text, so the two agree word for word once accents, breathings, elision marks, capitals and the final sigma are
// ignored, after the repairs of each collection's annotation.ts. GLAUx divides some printed words: οὐδʼ as οὐ + -δʼ (the hyphen opens the
// second part) and a crasis as its first word, written with a closing hyphen and no letters of its own, + the whole
// (τωὔτʼ as τω- + τωὔτʼ), and annotates as words of their own the pieces of a word that Perseus prints in pieces (καθ ο ρ
// ῶς αν, which annotation.ts joins as καθορῶσαν). A printed word thus takes up to five consecutive tokens whose
// spellings, joined, are its own.
import type { GlauxWord } from "../../../../packs/grc/build/glaux";
import { searchKey } from "../../../../packs/grc/spelling";

export interface AlignedWord {
  /** The word as printed. */
  surface: string;
  /** The tokens that annotate it, in order; none for a deleted word GLAUx does not annotate. */
  tokens: GlauxWord[];
}

/** A word's letters alone: no accents, breathings, elision marks or capitals, and one sigma. */
const skeleton = searchKey;
/** The letters a token spells: none for the first word of a crasis (τω-), the rest without the hyphen (-δʼ). */
const spelling = (token: GlauxWord): string => (token.form.endsWith("-") ? "" : skeleton(token.form.replace(/^-/u, "")));
/** The first word of a crasis. */
export const crasis = (token: GlauxWord): boolean => token.form.endsWith("-");

const MAX_TOKENS = 5;

/**
 * What the build knows of the differences between the printed words and GLAUx's tokens (annotation.ts). A word's
 * callbacks also take its index in the printed words, for differences that name one of several such words.
 */
export interface Differences {
  /** A printed word that GLAUx spells otherwise, which takes that one token. */
  variant: (at: string, surface: string, token: GlauxWord, w: number) => boolean;
  /** A token for a printed word that GLAUx leaves out. */
  missing?: (at: string, surface: string, w: number) => GlauxWord | undefined;
  /** A token that stands for no printed word. */
  extra?: (token: GlauxWord) => boolean;
}

/**
 * Pairs every printed word with its tokens. `tokens` are GLAUx's tokens of the book in order, punctuation included.
 * A run of words the editor deleted takes the tokens that spell it, if GLAUx annotates the run, and none otherwise; so
 * does a word he supplied, which GLAUx may leave out (Schenkl's 〈μὲν〉 in Epictetus) when the next word follows on.
 * Throws at the first other word that no run of tokens spells, and when tokens remain.
 */
export function align(words: readonly { surface: string; at: string; deleted?: boolean; supplied?: boolean }[], tokens: readonly GlauxWord[],
  { variant, missing, extra }: Differences): AlignedWord[] {
  const real = tokens.filter((token) => /\p{L}/u.test(token.form) && !extra?.(token));
  /** The run of tokens from `from` that spells the `w`th word, as [tokens, next], or undefined. */
  const spell = (w: number, from: number): [GlauxWord[], number] | undefined => {
    const { surface, at } = words[w]!;
    const want = skeleton(surface);
    let spelled = "";
    for (let length = 1; length <= MAX_TOKENS && from + length <= real.length; length++) {
      spelled += spelling(real[from + length - 1]!);
      if (spelled === want) return [real.slice(from, from + length), from + length];
    }
    if (real[from] && variant(at, surface, real[from]!, w)) return [[real[from]!], from + 1];
    const added = missing?.(at, surface, w);
    return added ? [[added], from] : undefined;
  };
  const aligned: AlignedWord[] = [];
  let next = 0;
  for (let w = 0; w < words.length; w++) {
    const word = words[w]!;
    if (word.deleted) {
      // A run of deleted words takes its tokens only if GLAUx annotates the whole run.
      let end = w;
      while (words[end + 1]?.deleted) end++;
      const run: AlignedWord[] = [];
      let at = next;
      for (let d = w; d <= end; d++) {
        const found = spell(d, at);
        if (!found) break;
        run.push({ surface: words[d]!.surface, tokens: found[0] });
        at = found[1];
      }
      const whole = run.length === end - w + 1;
      for (let d = w; d <= end; d++) aligned.push(whole ? run[d - w]! : { surface: words[d]!.surface, tokens: [] });
      if (whole) next = at;
      w = end;
      continue;
    }
    const found = spell(w, next);
    const next1 = words[w + 1];
    if (!found && word.supplied && (!next1 || spell(w + 1, next))) {
      aligned.push({ surface: word.surface, tokens: [] });
      continue;
    }
    if (!found) {
      const around = real.slice(next, next + MAX_TOKENS).map((token) => `${token.form} (${token.line})`).join(" ");
      throw new Error(`${word.at}: "${word.surface}" is not spelled by GLAUx's tokens: ${around}`);
    }
    aligned.push({ surface: word.surface, tokens: found[0] });
    next = found[1];
  }
  if (next !== real.length) throw new Error(`${real.length - next} GLAUx tokens remain after the last line`);
  return aligned;
}

/**
 * The parts of a written word that its tokens spell (οὐδʼ → οὐ, δʼ): each token takes the letters of its own
 * spelling; marks and elision stay with the letters before them, and the last part takes whatever follows. A crasis
 * is not divided: both its words are the whole written word.
 */
export function segments(surface: string, tokens: readonly GlauxWord[]): string[] {
  if (tokens.some(crasis)) {
    if (tokens.length !== 2 || !crasis(tokens[0]!)) throw new Error(`Cannot divide ${surface} between its tokens`);
    return [surface, surface];
  }
  const rest = [...surface];
  const parts = tokens.map((token, i) => {
    const want = spelling(token).length;
    let part = "";
    let got = 0;
    while (rest.length && (got < want || (i === tokens.length - 1) || skeleton(rest[0]!) === "")) {
      const char = rest.shift()!;
      part += char;
      got += skeleton(char).length;
    }
    return part;
  });
  if (parts.join("") !== surface || parts.some((part) => !part)) throw new Error(`Cannot divide ${surface} between its tokens`);
  return parts;
}
