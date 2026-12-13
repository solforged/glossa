// Reads a book of Ulrik Sandborg-Petersen's Tischendorf (MorphGNT's tischendorf-data, word-per-line/2.8/Unicode): a
// word to a line, "MT 1:1.8 . Ἀβραάμ. Ἀβραάμ. N-PRI 11 Ἀβραάμ ! Ἀβραάμ": the book, chapter:verse.word, a break (P
// where a paragraph begins, C where a chapter does, . for none), the word as Tischendorf printed it (the ketiv) and as
// the editor corrects it (the qere), with its punctuation, Robinson's tag of the qere, its Strong's number, and two
// lemmas, Strong's and Friberg's, between " ! ".
import type { Piece } from "../../../../../scripts/core/types";
import { LEMMAS, TWICE } from "../annotation";

export interface TischWord {
  chapter: number;
  verse: number;
  /** A paragraph or chapter of Tischendorf's begins at the word. */
  opens: boolean;
  /** The word as the editor reads it, with Tischendorf's punctuation and brackets: "Ἀβραάμ.", "[ἡ". */
  text: string;
  /** Robinson's tag: "N-NSF". */
  tag: string;
  strong: number;
  /** Friberg's lemma, without the numeral that tells homographs apart ("σύνειμι (II)"), repaired by LEMMAS. */
  lemma: string;
}

const LINE = /^(\S+) (\d+):(\d+)\.(\d+) ([.PC]) \S+ (\S+) (\S+) (\d+) .+? ! (.+)$/u;
const GRAVE = /\u0300/u;

/**
 * The words of the book in `file` ("MT"); throws on a line out of place or a lemma with a grave accent. Of a passage
 * the file gives twice (annotation.ts TWICE), the second copy replaces the first.
 */
export function readBook(source: string, file: string): TischWord[] {
  const words: TischWord[] = [];
  let last = { chapter: 0, verse: 0, word: 0 };
  let twice = false;
  for (const line of source.split(/\r?\n/u)) {
    if (!line.trim()) continue;
    const match = LINE.exec(line);
    if (!match || match[1] !== file) throw new Error(`Tischendorf ${file}: unexpected line "${line}"`);
    const [chapter, verse, word] = [Number(match[2]), Number(match[3]), Number(match[4])];
    const next = word === last.word + 1 && chapter === last.chapter && verse === last.verse
      || word === 1 && (chapter === last.chapter ? verse > last.verse : chapter === last.chapter + 1);
    const again = !twice && word === 1 && TWICE[file] === `${chapter}.${verse}`
      && words.some((w) => w.chapter === chapter && w.verse === verse);
    if (again) {
      words.splice(words.findIndex((w) => w.chapter === chapter && w.verse === verse));
      twice = true;
    } else if (!next) {
      throw new Error(`Tischendorf ${file} ${chapter}:${verse}.${word} follows ${last.chapter}:${last.verse}.${last.word}`);
    }
    last = { chapter, verse, word };
    const friberg = match[9]!.trim().replace(/ \((?:I|II|III)\)$/u, "");
    const lemma = LEMMAS[friberg] ?? friberg;
    if (GRAVE.test(lemma.normalize("NFD"))) throw new Error(`Tischendorf ${file} ${chapter}:${verse}: lemma ${lemma} has a grave accent`);
    words.push({ chapter, verse, opens: match[5] !== ".", text: match[6]!, tag: match[7]!, strong: Number(match[8]), lemma });
  }
  if (!words.length) throw new Error(`Tischendorf ${file} has no words`);
  if (Object.hasOwn(TWICE, file) && !twice) throw new Error(`Tischendorf ${file} gives ${TWICE[file]} once`);
  return words;
}

/** A word's text: what stands before the word (Tischendorf's opening bracket), the word, and its punctuation after. */
export function splitWord(text: string): [before: string, word: string, after: string] {
  const match = /^([^\p{L}]*)([\p{L}\p{M}’ʹ]+)([^\p{L}\p{M}]*)$/u.exec(text);
  if (!match) throw new Error(`Tischendorf: no word in "${text}"`);
  return [match[1]!, match[2]!, match[3]!];
}

/** A verse's pieces: each word clickable with its analysis (`analyze` gives its id), punctuation and spaces between. */
export function versePieces(words: readonly TischWord[], analyze: (word: TischWord, form: string) => number): Piece[] {
  const out: Piece[] = [];
  const text = (s: string) => {
    if (!s) return;
    if (typeof out.at(-1) === "string") out[out.length - 1] += s;
    else out.push(s);
  };
  words.forEach((word, i) => {
    const [before, form, after] = splitWord(word.text);
    if (i) text(" ");
    text(before);
    out.push([form, [analyze(word, form)]]);
    text(after);
  });
  return out;
}
