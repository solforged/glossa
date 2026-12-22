// One text of UD_Old_French-PROFITEROLE as its words in the text's order, with their lemmas and analyses, and the
// alignment of those words with the lined text.
//
// The treebank splits its texts among three files, so sentences are put back in order by their word ids. A written
// contraction is either a range line with its parts below ("al": a + le) or one token with a joined lemma ("nel":
// ne1.le); both give a word with several parts.
import { formatMorph, parseMorph } from "../../../../src/lib/morph";

export interface Part {
  /** The treebank's lemma: a modern French or Old French dictionary form, homographs numbered ("roi1"). */
  lemma: string;
  morph: string;
}

export interface TreeWord {
  /** The treebank's number for the word, ascending through the text. */
  id: number;
  surface: string;
  parts: Part[];
}

/** The parts of a contraction: what each lemma is, and its features. */
const PART: Readonly<Record<string, readonly [upos: string, feats: string]>> = {
  "à": ["ADP", ""], de: ["ADP", ""], le: ["PRON", "PronType=Prs"], me: ["PRON", "PronType=Prs"],
  se1: ["PRON", "PronType=Prs"], je: ["PRON", "PronType=Prs"], ne1: ["ADV", "Polarity=Neg"], que: ["PRON", "PronType=Rel"],
  qui1: ["PRON", "PronType=Rel"], en2: ["ADV", ""], si3: ["SCONJ", ""], si4: ["ADV", ""],
};

/** The lemmas of a range line's parts, which the treebank leaves blank. */
const UNLEMMATIZED: Readonly<Record<string, string>> = { a: "à", "à": "à", de: "de", le: "le", les: "le", en: "en1", je: "je", ne: "ne1" };

/** Joined lemmas that are one word, not a contraction: the lemma and word class they stand for. */
const WHOLE: Readonly<Record<string, Part>> = {
  "entruès.que": { lemma: "entruesque", morph: "SCONJ" },
  "cœur.bieu": { lemma: "corbieu", morph: "INTJ" },
  "en1.nom.Dieu": { lemma: "enondu", morph: "INTJ" },
};

/** The treebank's slips in a lemma. */
const LEMMAS: Readonly<Record<string, string>> = { ADJ: "tel", Sarrasins: "Sarrasin" };

/** The treebank's features as the reader labels them. */
function features(upos: string, feats: string): string {
  const morph = parseMorph(`${upos} ${feats === "_" ? "" : feats}`);
  delete morph.feats.Morph;
  // A relative pronoun is tagged "personal, relative".
  if (morph.feats.PronType?.includes("Rel")) morph.feats.PronType = ["Rel"];
  return formatMorph(morph);
}

export function readTreebank(files: readonly string[], doc: string): TreeWord[] {
  const marker = `# newdoc id = ${doc}\n`;
  const words: TreeWord[] = [];
  for (const block of files.flatMap((file) => file.split("\n\n"))) {
    if (!block.includes(marker)) continue;
    let range: { word: TreeWord; last: number } | undefined;
    let previous = 0;
    for (const line of block.split("\n")) {
      if (!line || line.startsWith("#")) continue;
      const [id, form, lemma, upos, , feats, , , , misc] = line.split("\t") as string[];
      const wordId = () => {
        const number = /XmlId=w_\d+_(\d+)/u.exec(misc!)?.[1];
        if (!number) throw new Error(`${doc}: no word id in ${line}`);
        // A word added later is numbered after the one before it with a digit appended: it sorts beside that one.
        previous = previous && Number(number) >= previous * 9 ? previous : Number(number);
        return previous;
      };
      if (id!.includes("-")) {
        range = { word: { id: wordId(), surface: form!, parts: [] }, last: Number(id!.split("-")[1]) };
        words.push(range.word);
        continue;
      }
      if (range && Number(id) <= range.last) {
        const own = UNLEMMATIZED[form!.toLowerCase()];
        if (!own) throw new Error(`${doc}: a contraction's part "${form}" has no lemma`);
        range.word.parts.push({ lemma: own, morph: features(upos!, feats!) });
        continue;
      }
      if (upos === "PUNCT") continue;
      const whole = WHOLE[lemma!];
      const joined = !whole && lemma!.includes(".") && lemma !== "." ? lemma!.split(".") : undefined;
      const parts = whole ? [whole] : joined
        ? joined.map((part): Part => {
          const known = PART[part];
          if (!known) throw new Error(`${doc}: unknown part "${part}" of ${lemma}`);
          // An article in a contraction ("del") is tagged so; any other "le" is the pronoun.
          const article = part === "le" && feats!.includes("PronType=Art");
          return { lemma: part, morph: article ? "DET Definite=Def|PronType=Art" : features(known[0], known[1]) };
        })
        : [{ lemma: LEMMAS[lemma!] ?? lemma!, morph: features(upos!, feats!) }];
      words.push({ id: wordId(), surface: form!, parts });
    }
  }
  if (!words.length) throw new Error(`no words of ${doc}`);
  return words.sort((a, b) => a.id - b.id);
}

/** A written word: letters and digits; apostrophes and hyphens divide. */
export const WORD = /[\p{L}\p{M}\p{N}]+/gu;

const key = (text: string): string => text.toLowerCase();

/** How far the text may run on without the treebank (verses it leaves out). */
const REACH = 80;

/**
 * For each of `text`'s written words, the treebank words it stands for: one; several where the text writes as one what
 * the treebank divides ("ultremer"); none where the treebank lacks the word. Two text words share a treebank word where
 * the text divides it. A treebank word the text lacks is passed over.
 */
export function align(text: readonly string[], tree: readonly TreeWord[]): TreeWord[][] {
  const units = tree.flatMap((word) => (word.surface.match(WORD) ?? []).map((part) => ({ key: key(part), word })));
  const out: TreeWord[][] = text.map(() => []);
  const same = (i: number, j: number) => i < text.length && j < units.length && key(text[i]!) === units[j]!.key;
  /** Three words in step, or fewer at the end of both. */
  const inStep = (i: number, j: number) =>
    [0, 1, 2].every((k) => same(i + k, j + k) || (k > 0 && i + k >= text.length && j + k >= units.length));
  let j = 0;
  for (let i = 0; i < text.length; i++) {
    const next = units[j];
    if (!next) continue;
    const word = key(text[i]!);
    if (word === next.key) {
      out[i] = [next.word];
      j++;
    } else if (units[j + 1] && word === next.key + units[j + 1]!.key) {
      out[i] = [...new Set([next.word, units[j + 1]!.word])];
      j += 2;
    } else if (i + 1 < text.length && word + key(text[i + 1]!) === next.key) {
      out[i] = [next.word];
      out[++i] = [next.word];
      j++;
    } else if (!Array.from({ length: REACH }, (_, skip) => skip + 1).some((skip) => inStep(i + skip, j))) {
      // A word the treebank has and the text lacks, or one spelled otherwise ("et" for "e").
      if (inStep(i, j + 1)) i--;
      else out[i] = [next.word];
      j++;
    }
    // Otherwise the treebank lacks this word; it resumes further on.
  }
  if (j !== units.length) throw new Error(`alignment stopped at treebank word ${units[j]?.word.id} (${units[j]?.key})`);
  return out;
}
