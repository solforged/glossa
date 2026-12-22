// The Greek that a translation of the New Testament renders, word by word. PROIEL aligns each token of its Gothic Bible
// and Codex Marianus with the token of its Greek New Testament (Tischendorf's text) that it translates. A reader's
// build counts, for each lemma of its text, the Greek lemmas its tokens translate, and shows them as a dictionary
// (λέγω in 884 of 1,022 places), each glossed from Dodson's lexicon of the Greek New Testament: for languages whose
// dictionaries are thin, the Greek says what a word means where it is used. The Vulgate edition counts the same way the
// Hebrew's and the Septuagint's lemmas aligned with its Old Testament (corpora/lat/vulgate/tools/align.ts).
import type { Article } from "../../../src/lib/dict";
import { esc } from "../../../scripts/core/html";

/** The lemma of each token of PROIEL's Greek New Testament (greek-nt.xml), by token id, without homograph numbers. */
export function greekNtLemmas(xml: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const [token] of xml.matchAll(/<token [^>]*>/gu)) {
    const id = /\bid="(\d+)"/u.exec(token)?.[1];
    const lemma = /\blemma="([^"]+)"/u.exec(token)?.[1];
    if (id && lemma && / form="/u.test(token)) out.set(id, lemma.replace(/#\d+$/u, "").normalize("NFC"));
  }
  if (out.size < 130_000) throw new Error(`The Greek New Testament has ${out.size} tokens with a lemma`);
  return out;
}

const unxml = (text: string): string =>
  text.replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&quot;/gu, '"').replace(/&amp;/gu, "&").replace(/\s+/gu, " ").trim();
/** A Greek word without accents, breathings or case, final sigma as sigma: for headwords spelled otherwise. */
const loose = (word: string): string => word.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ς/gu, "σ");

/**
 * Jeffrey Dodson's Greek lexicon of the New Testament (public domain; TEI of the Biblical Humanities repository). Its
 * short English gloss of each headword: by headword, and by the headword without accents for a lemma spelled
 * otherwise; a headword with two entries (two Strong's numbers) joins their glosses. And each entry by its Strong's
 * number, for a text that numbers its words (the Greek New Testament).
 */
export class DodsonLexicon {
  private readonly exact = new Map<string, string[]>();
  private readonly loose = new Map<string, string[]>();
  private readonly numbered = new Map<number, { word: string; article: Article; gloss: string }[]>();
  readonly size: number;

  constructor(xml: string) {
    let size = 0;
    for (const [, head, number, body] of xml.matchAll(/<entry n="([^"|]+?) \| (\d+)">([^]*?)<\/entry>/gu)) {
      const brief = /<def role="brief">([^]*?)<\/def>/u.exec(body!)?.[1];
      if (!brief) throw new Error(`Dodson: ${head} has no brief gloss`);
      size++;
      const word = head!.normalize("NFC");
      for (const [map, key] of [[this.exact, word], [this.loose, loose(word)]] as const) {
        const glosses = map.get(key) ?? [];
        if (!glosses.includes(unxml(brief))) glosses.push(unxml(brief));
        map.set(key, glosses);
      }
      const orth = /<orth>([^]*?)<\/orth>/u.exec(body!)?.[1] ?? word;
      const full = /<def role="full">([^]*?)<\/def>/u.exec(body!)?.[1] ?? brief;
      const article: Article = { head: unxml(orth).normalize("NFC"), sections: [{ senses: [{ gloss: esc(unxml(full)) }] }] };
      this.numbered.set(Number(number), [...this.numbered.get(Number(number)) ?? [], { word, article, gloss: unxml(brief) }]);
    }
    if (size !== 5410) throw new Error(`Dodson's lexicon has ${size} entries, expected 5,410`);
    this.size = size;
  }

  /** The entries numbered `strong` (Strong's number): the headword as printed with the full definition, and the gloss. */
  entries(strong: number): readonly { article: Article; gloss: string }[] {
    return this.numbered.get(strong) ?? [];
  }

  /** The entries of the names, which Dodson capitalizes, by headword. */
  names(): Map<string, { article: Article; gloss: string }[]> {
    const names = new Map<string, { article: Article; gloss: string }[]>();
    for (const entry of [...this.numbered.values()].flat()) {
      if (/^\p{Lu}/u.test(entry.word)) names.set(entry.word, [...names.get(entry.word) ?? [], entry]);
    }
    return names;
  }

  /** The gloss of a lemma, or undefined when no headword is spelled like it, with or without accents. */
  gloss(lemma: string): string | undefined {
    return (this.exact.get(lemma.normalize("NFC")) ?? this.loose.get(loose(lemma)))?.join("; ");
  }
}

/** Greek lemmas shown for a word: at most this many, each the rendering of at least this share of its aligned tokens. */
const MOST = 6;
const SHARE = 0.05;

/** The Greek lemmas each lemma of a translation renders, counted over its aligned tokens. */
export class GreekEquivalents {
  private readonly counts = new Map<string, Map<string, number>>();
  aligned = 0;
  tokens = 0;

  /** Counts a token of the lemma keyed `key` with the Greek lemma it renders; false when it renders none. */
  add(key: string, lemma: string | undefined): boolean {
    this.tokens++;
    if (lemma === undefined) return false;
    this.aligned++;
    const counts = this.counts.get(key) ?? new Map<string, number>();
    counts.set(lemma, (counts.get(lemma) ?? 0) + 1);
    this.counts.set(key, counts);
    return true;
  }

  /** The Greek lemmas shown for a key, most frequent first, with their counts and the number of aligned tokens. */
  shown(key: string): { lemmas: [string, number][]; total: number } {
    const counts = [...this.counts.get(key) ?? []].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    const total = counts.reduce((sum, [, n]) => sum + n, 0);
    const lemmas = counts.filter(([, n], i) => i === 0 || (i < MOST && n >= 2 && n >= SHARE * total));
    return { lemmas, total };
  }

  /** Every Greek lemma some key shows. */
  greekLemmas(): Set<string> {
    return new Set([...this.counts.keys()].flatMap((key) => this.shown(key).lemmas.map(([lemma]) => lemma)));
  }

  has(key: string): boolean {
    return this.counts.has(key);
  }

  /** An article per Greek lemma shown, with its count and gloss. */
  articles(key: string, glossOf: (lemma: string) => string | undefined): Article[] | undefined {
    const { lemmas, total } = this.shown(key);
    if (!lemmas.length) return undefined;
    return lemmas.map(([lemma, n]) => {
      const gloss = glossOf(lemma);
      const where = n === total ? (n === 1 ? "in its one aligned place" : `in all ${n} aligned places`) : `in ${n} of ${total} aligned places`;
      return { head: lemma, sections: [{ grammar: where, ...(gloss ? { senses: [{ gloss: esc(gloss) }] } : {}) }] };
    });
  }

  /** The lexicon's gloss: the main Greek lemma and its English, "λέγω, to say". */
  gloss(key: string, glossOf: (lemma: string) => string | undefined): string {
    const lemma = this.shown(key).lemmas[0]?.[0];
    if (!lemma) return "";
    const gloss = glossOf(lemma);
    return gloss ? `${lemma}, ${gloss}` : lemma;
  }
}
