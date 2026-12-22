// Reviewed Latin CoNLL-U. Punctuation is a token so the parser can reconstruct and check every printed passage.
// "# newpar" starts a paragraph; a range row joins a written token’s words (querimoniamque = querimoniam + que).
// MISC holds SpaceAfter=No and, where known, LASLA’s homograph number (LASLAVariant).
import { corrected, type LaslaWord } from "../../../../packs/lat/build/lasla";

export interface Token {
  form: string;
  spaceAfter: boolean;
  /** The token's words; none for punctuation and for Greek (UPOS X). */
  words: LaslaWord[];
}

export interface Sentence {
  id: string;
  text: string;
  tokens: Token[];
}

const misc = (column: string): Map<string, string> =>
  new Map(column === "_" ? [] : column.split("|").map((pair) => pair.split("=") as [string, string]));

/** The paragraphs of a section, each its sentences. Throws unless every sentence's tokens rebuild its text. */
export function readConllu(source: string): Sentence[][] {
  const paragraphs: Sentence[][] = [];
  let sentence: Sentence | undefined;
  let range: { end: number; token: Token } | undefined;
  for (const row of source.split("\n")) {
    if (row.startsWith("# newpar")) paragraphs.push([]);
    else if (row.startsWith("# sent_id = ")) {
      if (!paragraphs.length) throw new Error(`Sentence ${row.slice(12)} before the first paragraph`);
      sentence = { id: row.slice(12), text: "", tokens: [] };
      paragraphs.at(-1)!.push(sentence);
    } else if (row.startsWith("# text = ")) sentence!.text = row.slice(9);
    else if (row && !row.startsWith("#")) {
      const [id, form, lemma, upos, , feats, , , , extra] = row.split("\t") as [string, string, string, string, string, string, string, string, string, string];
      if (!sentence || extra === undefined) throw new Error(`Malformed CoNLL-U row: ${row}`);
      const fields = misc(extra);
      const span = /^(\d+)-(\d+)$/u.exec(id);
      if (span) {
        range = { end: Number(span[2]), token: { form, spaceAfter: fields.get("SpaceAfter") !== "No", words: [] } };
        sentence.tokens.push(range.token);
        continue;
      }
      const word = corrected({ form, lemma, upos, feats, variant: fields.get("LASLAVariant") ?? "" });
      if (range) {
        range.token.words.push(word);
        if (Number(id) === range.end) range = undefined;
      } else {
        const annotated = upos !== "PUNCT" && upos !== "X";
        sentence.tokens.push({ form, spaceAfter: fields.get("SpaceAfter") !== "No", words: annotated ? [word] : [] });
      }
    }
  }
  for (const paragraph of paragraphs) {
    for (const { id, text, tokens } of paragraph) {
      const rebuilt = tokens.map((token) => token.form + (token.spaceAfter ? " " : "")).join("").trimEnd();
      if (rebuilt !== text) throw new Error(`${id}: the tokens give "${rebuilt}", the text is "${text}"`);
    }
  }
  return paragraphs;
}
