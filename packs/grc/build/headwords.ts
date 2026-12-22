// Finds a dictionary's entries for a lemma. The treebank's lemmas and Perseus's headwords agree letter for letter in
// most cases (spelling.ts headwordKey); where a dictionary has no entry spelled just so, one that differs only in
// the accent answers (the treebank writes the enclitic τε, the dictionaries τέ), and failing that one that differs in
// the iota subscript too (GLAUx writes ἀποθνῄσκω, the dictionaries ἀποθνήσκω). An accent also tells words apart
// (νόμος "law", νομός "pasture"), so of what is found that way ownWord leaves out the entries for another word.
import { headwordKey, looseKey, unaccent } from "../spelling";
import { headwordForm, type LexiconEntry } from "./lexica";

/** A loose key without the iota subscript: the last try. */
export const bareKey = (key: string): string => unaccent(key).normalize("NFD").replace(/\u0345/gu, "").normalize("NFC");

export interface Found {
  entries: LexiconEntry[];
  /** "accent": found only by ignoring accents (and, failing that, the iota subscript). */
  how: "exact" | "accent";
}

export class HeadwordIndex {
  private readonly exact = new Map<string, LexiconEntry[]>();
  private readonly loose = new Map<string, LexiconEntry[]>();
  private readonly bare = new Map<string, LexiconEntry[]>();

  /** The entries spelled just as the word is, accent and all. */
  spelled(word: string): readonly LexiconEntry[] {
    return this.exact.get(headwordKey(word)) ?? [];
  }

  constructor(entries: readonly LexiconEntry[]) {
    for (const entry of entries) {
      for (const key of new Set(entry.keys)) {
        this.exact.set(key, [...(this.exact.get(key) ?? []), entry]);
        const loose = unaccent(key);
        this.loose.set(loose, [...(this.loose.get(loose) ?? []), entry]);
        const bare = bareKey(key);
        this.bare.set(bare, [...(this.bare.get(bare) ?? []), entry]);
      }
    }
  }

  /** The entries naming the lemma, in dictionary order; undefined when there are none. */
  find(lemma: string): Found | undefined {
    const order = (entries: readonly LexiconEntry[]) => [...new Set(entries)];
    const exact = this.exact.get(headwordKey(lemma));
    if (exact) return { entries: order(exact), how: "exact" };
    const loose = this.loose.get(looseKey(lemma)) ?? this.bare.get(bareKey(looseKey(lemma)));
    return loose ? { entries: order(loose), how: "accent" } : undefined;
  }
}

/** A headword's key without the iota subscript, which editions and dictionaries write and leave out (θνῄσκω, θνήσκω). */
export const spelling = (word: string): string => headwordKey(word).normalize("NFD").replace(/\u0345/gu, "");

/**
 * Common words that one dictionary files under an accent where another has a second word: Autenrieth's τέ is τε, though
 * the LSJ's is the Doric σέ. The headword is as the dictionary prints it.
 */
const FILED_UNDER: Readonly<Record<string, string>> = {
  "τε": "τέ", "τοι": "τοί", "τις": "τὶς", "τίς": "τις", "ποτέ": "πότε", "ὁτέ": "ὅτε", "ὥς": "ὡς",
  "κήρ": "Κῆρ", "Κήρ": "Κῆρ", "ἐπίτηδες": "ἐπιτηδές",
};

/**
 * What the dictionaries have for a lemma (`hits`), without the entries for another word that only its accent tells from
 * it: one that a dictionary with the lemma itself lists besides it, as the LSJ lists νομός besides νόμος. Any other
 * accent is the dictionaries' own way to write the lemma (γέ for γε, Ζεῦς for Ζεύς).
 */
export function ownWord<T extends { found: Found }>(lemma: string, hits: readonly T[], dictionaries: readonly HeadwordIndex[]): T[] {
  const names = (entry: LexiconEntry) => entry.keys.some((key) => spelling(key) === spelling(lemma));
  const having = dictionaries.filter((dictionary) => dictionary.spelled(lemma).length);
  const isAnother = (entry: LexiconEntry): boolean => {
    const head = headwordForm(entry.article).normalize("NFC");
    return !names(entry) && head !== FILED_UNDER[lemma]?.normalize("NFC")
      && having.some((dictionary) => dictionary.spelled(head).some((other) => !names(other)));
  };
  return hits.flatMap((hit) => {
    if (hit.found.how === "exact") return [hit];
    const entries = hit.found.entries.filter((entry) => !isAnother(entry));
    return entries.length ? [{ ...hit, found: { ...hit.found, entries } }] : [];
  });
}
