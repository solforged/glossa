// The Digital Pāḷi Dictionary's headwords of the reader's lemmas: the extract kept in data/dpd.jsonl, and its making
// from a release's database (fetch.ts --dpd).
import { Database } from "bun:sqlite";

export interface DpdEntry {
  /** The headword without its sense number. */
  head: string;
  pos: string;
  meaning: string;
  literal?: string;
  construction?: string;
  root?: string;
  /** The Sanskrit cognate as the dictionary writes it, e.g. "karoti [kṛ]". */
  sanskrit?: string;
  /** A verse of the Dhammapada is among its examples. */
  dhp?: true;
}

/** Parts of speech of the dictionary's headwords that a word of a text can be read as. */
export const POS: Readonly<Record<string, readonly [label: string, classes: readonly string[]]>> = {
  masc: ["masculine noun", ["NOUN", "PROPN"]],
  fem: ["feminine noun", ["NOUN", "PROPN"]],
  nt: ["neuter noun", ["NOUN", "PROPN"]],
  adj: ["adjective", ["ADJ", "VERB"]],
  pp: ["past participle", ["VERB", "ADJ"]],
  prp: ["present participle", ["VERB", "ADJ"]],
  ptp: ["gerundive", ["VERB", "ADJ"]],
  pr: ["verb", ["VERB"]],
  aor: ["aorist", ["VERB"]],
  imperf: ["past tense", ["VERB"]],
  imp: ["imperative", ["VERB"]],
  opt: ["optative", ["VERB"]],
  fut: ["future", ["VERB"]],
  perf: ["perfect", ["VERB"]],
  cond: ["conditional", ["VERB"]],
  abs: ["absolutive", ["VERB"]],
  ger: ["gerund", ["VERB"]],
  inf: ["infinitive", ["VERB"]],
  pron: ["pronoun", ["PRON"]],
  card: ["number", ["NUM", "ADJ"]],
  ordin: ["ordinal number", ["ADJ", "NUM"]],
  ind: ["indeclinable", ["ADV", "CCONJ", "PART", "INTJ", "ADP"]],
};

interface Row {
  lemma_1: string;
  pos: string;
  meaning_1: string;
  meaning_2: string;
  meaning_lit: string;
  construction: string;
  root_key: string;
  sanskrit: string;
  source_1: string;
  source_2: string;
}

/** The headwords whose folded base is one of `keys`, in the dictionary's order. */
export function extractDpd(path: string, keys: ReadonlySet<string>, fold: (word: string) => string): DpdEntry[] {
  const db = new Database(path, { readonly: true });
  const rows = db.query(
    "select lemma_1, pos, meaning_1, meaning_2, meaning_lit, construction, root_key, sanskrit, source_1, source_2 " +
      "from dpd_headwords order by id",
  ).iterate() as IterableIterator<Row>;
  const entries: DpdEntry[] = [];
  for (const row of rows) {
    // Numbers after a headword tell its senses apart.
    const head = row.lemma_1.replace(/ \d+(?:\.\d+)?$/u, "");
    const meaning = (row.meaning_1 || row.meaning_2).trim();
    if (!meaning || !Object.hasOwn(POS, row.pos) || !keys.has(fold(head))) continue;
    const construction = row.construction.split("\n")[0]!.trim();
    entries.push({
      head, pos: row.pos, meaning,
      ...(row.meaning_lit && { literal: row.meaning_lit.trim() }),
      ...(construction && { construction }),
      ...(row.root_key && { root: row.root_key.replace(/ \d+$/u, "") }),
      ...(row.sanskrit && { sanskrit: row.sanskrit.trim() }),
      ...((row.source_1.startsWith("DHP") || row.source_2.startsWith("DHP")) && { dhp: true as const }),
    });
  }
  db.close();
  return entries;
}

/** A simple cognate's word and, for a verb or its derivative, its root: "karoti [kṛ]" → ["karoti", "kṛ"]. */
export function cognate(sanskrit: string): [word: string, root?: string] | undefined {
  const m = /^([^\s+,;[\]]+)(?:\s*\[([^\s+,;[\]]+)\])?$/u.exec(sanskrit);
  return m ? [m[1]!, m[2]] : undefined;
}
