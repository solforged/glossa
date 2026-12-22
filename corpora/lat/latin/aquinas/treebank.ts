import { corrected, type LaslaToken, type LaslaWord } from "../../../../packs/lat/build/lasla";
import { fold } from "../../../../packs/lat/spelling";

/** Match spellings across editions without also equating different inflections. */
export const formKey = (form: string) => fold(form).replace(/æ/gu, "ae").replace(/œ/gu, "oe").replace(/[^\p{L}\d]/gu, "");

// These ITTB features describe the treebank's editorial tags or syntax, not inflection.
const OMIT = new Set(["AdvType", "Compound", "ExtPos", "Form", "NameType", "NumValue", "Proper"]);
// The Index Thomisticus's own tag ("L2|modO|grp1|casD|gen1") has a mood for the gerund (E, a deponent's N) and one for
// the gerundive (O). UD writes all three as a future participle, VerbForm=Part with Aspect=Prosp, like futurus, and
// gives the gerund a neuter gender, so only the tag tells dicendum est from ad dicendum and both from dicturus.
const GERUND_MOOD = /(?:^|\|)mod([ENO])(?:\||$)/u;

/**
 * A word's inflection, with a gerund or gerundive written as LASLA writes it in the other collections (a degree, the
 * passive voice also for essendi, no gender for the gerund), so that both have the labels and table cells they have
 * there.
 */
function features(feats: string, xpos: string): string {
  const parts = feats.split("|").filter((part) => !OMIT.has(part.split("=")[0]!) &&
    part !== "NumForm=Word" && part !== "PronType=Art" && part !== "Degree=Dim");
  const mood = GERUND_MOOD.exec(xpos)?.[1];
  if (!mood) return parts.join("|") || "_";
  const gerund = mood !== "O";
  return [
    ...parts.filter((part) => !/^(?:VerbForm|Voice)=/u.test(part) && !(gerund && part.startsWith("Gender="))),
    "Degree=Pos", `VerbForm=${gerund ? "Ger" : "Gdv"}`, "Voice=Pass",
  ].sort().join("|");
}

interface Treebank { words: LaslaWord[]; gentiles: LaslaToken[] }

/** Parse the three UD splits. SCG has a continuous sentence reference across all three files. */
export function readTreebank(splits: readonly string[]): Treebank {
  const words: LaslaWord[] = [];
  const sentences = new Map<number, LaslaToken[]>();
  for (const split of splits) {
    for (const block of split.trim().split("\n\n")) {
      const ref = /^# reference = ittb-scg-s(\d+)$/mu.exec(block);
      const tokens: LaslaToken[] = [];
      let range: { last: string; token: LaslaToken } | undefined;
      for (const line of block.split("\n")) {
        if (line.startsWith("#")) continue;
        const [id, form, lemma, upos, xpos, feats] = line.split("\t");
        if (!id || form === undefined || !lemma || !upos || !xpos || !feats) throw new Error(`Malformed ITTB row: ${line}`);
        if (id.includes(".")) continue; // enhanced empty node, not text
        const span = /^\d+-(\d+)$/u.exec(id);
        if (span) {
          range = { last: span[1]!, token: { form, words: [] } };
          continue;
        }
        if (formKey(form) && lemma !== "_" && upos !== "PUNCT" && upos !== "X") {
          const word = corrected({ form, lemma: fold(lemma), upos, feats: features(feats, xpos), variant: "" });
          words.push(word);
          if (range) range.token.words.push(word);
          else tokens.push({ form, words: [word] });
        }
        if (range?.last === id) {
          if (range.token.words.length) tokens.push(range.token);
          range = undefined;
        }
      }
      if (range) throw new Error("Unclosed ITTB token range");
      if (!ref) continue;
      const n = +ref[1]!;
      if (sentences.has(n)) throw new Error(`Duplicate ITTB SCG sentence ${n}`);
      sentences.set(n, tokens);
    }
  }
  const gentiles: LaslaToken[] = [];
  for (let n = 1; n <= sentences.size; n++) {
    const sentence = sentences.get(n);
    if (!sentence) throw new Error(`Missing ITTB SCG sentence ${n}`);
    for (const token of sentence) gentiles.push(token);
  }
  return { words, gentiles };
}

/** Back off to same-form readings in medieval Latin, ordered by frequency. */
export function attestedForms(words: Iterable<LaslaWord>): (form: string) => LaslaWord[] {
  const forms = new Map<string, Map<string, { word: LaslaWord; n: number }>>();
  for (const word of words) {
    const key = formKey(word.form);
    let readings = forms.get(key);
    if (!readings) forms.set(key, readings = new Map());
    const analysis = `${word.lemma}\t${word.upos}\t${word.feats}`;
    const old = readings.get(analysis);
    if (old) old.n++;
    else readings.set(analysis, { word, n: 1 });
  }
  const sorted = new Map([...forms].map(([form, readings]) => [form, [...readings.values()].sort((a, b) => b.n - a.n).map((r) => r.word)]));
  return (form) => sorted.get(formKey(form)) ?? [];
}

/** Match only unambiguous, in-order runs of the same words. A changed passage falls back to candidates. */
export function matchGentiles(tokens: readonly LaslaToken[]): (forms: readonly string[]) => (LaslaToken | undefined)[] {
  const width = 5;
  const keys = tokens.map(({ form }) => formKey(form));
  const starts = new Map<string, number>();
  const phrase = (seq: readonly string[], i: number) => seq.slice(i, i + width).join(" ");
  for (let i = 0; i + width <= keys.length; i++) {
    const key = phrase(keys, i);
    starts.set(key, starts.has(key) ? -1 : i);
  }
  let next = 0;
  return (forms) => {
    const words = forms.map(formKey);
    const matched: (LaslaToken | undefined)[] = new Array(words.length);
    for (let i = 0; i < words.length;) {
      if (i + width > words.length) break;
      const start = starts.get(phrase(words, i));
      // A formula repeated much later can be unique in the treebank when the local wording differs.
      if (start === undefined || start < next || start - next > 512) { i++; continue; }
      let j = start;
      for (let before = i - 1; before >= 0 && j > next && !matched[before] && words[before] === keys[j - 1]; before--) {
        matched[before] = tokens[--j];
      }
      j = start;
      while (i < words.length && words[i] === keys[j]) matched[i++] = tokens[j++];
      next = j;
    }
    return matched;
  };
}
