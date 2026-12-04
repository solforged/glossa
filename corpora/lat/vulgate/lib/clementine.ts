// The Clementine verses the treebank lacks, as tools/tag.ts tagged them (data/clementine/<code>.conllu): CoNLL-U with a
// sentence per verse, "# sent_id = HEB 1.1" (PROIEL's book code and the Douay-Rheims's verse) and "# text = " the verse
// as the reader prints it (vpl.ts), which its tokens rebuild. LEMMA is a lemma as the treebank writes them (ex(s)urgo),
// UPOS and FEATS the morphology as the treebank's words have it in the reader (latin.ts); a range row joins a written
// word's words (multisque = multis + que), punctuation is PUNCT and has no word, and MISC holds SpaceAfter=No.
import { formatMorph, parseMorph } from "../../../../src/lib/morph";
import type { SupplementToken, SupplementWord } from "../../../../scripts/core/proiel-bible";

export interface ClementineVerse {
  /** PROIEL's book code. */
  book: string;
  /** The Douay-Rheims's chapter and verse: "1.4". */
  id: string;
  text: string;
  tokens: SupplementToken[];
}

/** The verses of a file. Throws unless the tokens rebuild each verse and every morphology is in canonical order. */
export function readClementine(source: string): ClementineVerse[] {
  const verses: ClementineVerse[] = [];
  let verse: ClementineVerse | undefined;
  let range: { end: number; token: { form: string; spaceAfter: boolean; words: SupplementWord[] } } | undefined;
  for (const row of source.split("\n")) {
    if (row.startsWith("# sent_id = ")) {
      const [, book, id] = /^# sent_id = (\w+) (\d+\.\d+)$/u.exec(row) ?? [];
      if (!book || !id) throw new Error(`Clementine: bad sentence id "${row}"`);
      verse = { book, id, text: "", tokens: [] };
      verses.push(verse);
    } else if (row.startsWith("# text = ")) {
      if (!verse) throw new Error(`Clementine: text before a sentence id`);
      verse.text = row.slice("# text = ".length);
    } else if (row && !row.startsWith("#")) {
      const [id, form, lemma, upos, , feats, , , , misc] = row.split("\t");
      if (!verse || !id || !form || misc === undefined) throw new Error(`Clementine: malformed row "${row}"`);
      const spaceAfter = !misc.split("|").includes("SpaceAfter=No");
      const span = /^(\d+)-(\d+)$/u.exec(id);
      if (span) {
        range = { end: Number(span[2]), token: { form, spaceAfter, words: [] } };
        verse.tokens.push(range.token);
        continue;
      }
      if (upos === "PUNCT") {
        if (range) throw new Error(`Clementine ${verse.book} ${verse.id}: punctuation inside a written word`);
        verse.tokens.push({ form, spaceAfter, words: [] });
        continue;
      }
      const morph = feats === "_" ? upos! : `${upos} ${feats}`;
      if (formatMorph(parseMorph(morph)) !== morph) throw new Error(`Clementine ${verse.book} ${verse.id}: "${morph}" is not in canonical order`);
      const word = { form, lemma: lemma!, morph };
      if (range) {
        range.token.words.push(word);
        if (Number(id) === range.end) range = undefined;
      } else verse.tokens.push({ form, spaceAfter, words: [word] });
    }
  }
  for (const { book, id, text, tokens } of verses) {
    const rebuilt = tokens.map((token) => token.form + (token.spaceAfter ? " " : "")).join("").trimEnd();
    if (rebuilt !== text) throw new Error(`Clementine ${book} ${id}: the tokens give "${rebuilt}", the text is "${text}"`);
  }
  return verses;
}

/** CoNLL-U for verses, as readClementine reads it. */
export function formatClementine(verses: readonly ClementineVerse[]): string {
  const out: string[] = [];
  for (const { book, id, text, tokens } of verses) {
    out.push(`# sent_id = ${book} ${id}`, `# text = ${text}`);
    let n = 0;
    tokens.forEach((token, i) => {
      const misc = token.spaceAfter || i === tokens.length - 1 ? "_" : "SpaceAfter=No";
      const word = (form: string, lemma: string, morph: string, wordMisc: string) => {
        const { upos, feats } = parseMorph(morph);
        const featText = formatMorph({ upos, feats }).slice(upos.length + 1) || "_";
        out.push([++n, form, lemma, upos, "_", featText, "_", "_", "_", wordMisc].join("\t"));
      };
      if (!token.words.length) word(token.form, token.form, "PUNCT", misc);
      else if (token.words.length === 1) word(token.form, token.words[0]!.lemma, token.words[0]!.morph, misc);
      else {
        out.push([`${n + 1}-${n + token.words.length}`, token.form, "_", "_", "_", "_", "_", "_", "_", misc].join("\t"));
        for (const w of token.words) word(w.form, w.lemma, w.morph, "_");
      }
    });
    out.push("");
  }
  return out.join("\n");
}
