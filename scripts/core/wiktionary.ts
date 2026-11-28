// Reads one language's entries of English Wiktionary as kaikki.org extracts them (one JSON object per line), for the
// word panel's Wiktionary articles and the lexicon's glosses. Entries are keyed by the language pack's fold() of the
// headword. The headword shown is the first word of the entry's head template ("hāliġ", "глаголати • (glagolati)"),
// passed through `display`, when it folds to the entry's word; the head template's expansion is the grammar line.
import type { Article, ArticleSection, Sense } from "../../src/lib/dict";

interface RawSense {
  glosses?: string[];
  tags?: string[];
}

interface RawEntry {
  word: string;
  pos: string;
  head_templates?: { expansion?: string }[];
  senses?: RawSense[];
}

export interface WiktEntry {
  /** The headword as shown. */
  head: string;
  pos: string;
  /** The head template's expansion, as shown: "ġifta f pl". */
  grammar: string;
  glosses: string[];
}

export interface WiktionaryOptions {
  fold: (text: string) => string;
  /** The headword and grammar line as the reader prints them (Old English without Wiktionary's dotted ċ and ġ). */
  display?: (text: string) => string;
  /** Leave out senses that only name another word's form ("genitive singular of …"): for lemmas, which they never fit. */
  lemmasOnly?: boolean;
}

const POS: Record<string, string> = {
  noun: "noun", verb: "verb", adj: "adjective", adv: "adverb", prep: "preposition", conj: "conjunction",
  pron: "pronoun", det: "determiner", num: "numeral", name: "proper noun", particle: "particle", intj: "interjection",
  article: "article", phrase: "phrase", prefix: "prefix", suffix: "suffix", postp: "postposition",
};

const esc = (text: string): string => text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;");

export class Wiktionary {
  private readonly byKey = new Map<string, WiktEntry[]>();
  private readonly fold: (text: string) => string;

  constructor(jsonl: string, { fold, display = (text) => text, lemmasOnly = false }: WiktionaryOptions) {
    this.fold = fold;
    for (const line of jsonl.split("\n")) {
      if (!line) continue;
      const raw = JSON.parse(line) as RawEntry;
      const senses = (raw.senses ?? []).filter((sense) => !lemmasOnly || !sense.tags?.some((tag) => tag === "form-of" || tag === "alt-of"));
      const glosses = senses.flatMap((sense) => (sense.glosses ?? []).slice(-1));
      if (!glosses.length) continue;
      const expansion = raw.head_templates?.[0]?.expansion ?? "";
      const head = display((expansion.split(/\s+/u)[0] ?? "") || raw.word);
      // The expansion's first word must be the headword itself, not a label.
      const entry: WiktEntry = {
        head: fold(head) === fold(raw.word) ? head : raw.word,
        pos: raw.pos, grammar: expansion ? display(expansion) : "", glosses,
      };
      const key = fold(raw.word);
      const list = this.byKey.get(key);
      if (list) list.push(entry);
      else this.byKey.set(key, [entry]);
    }
  }

  has(key: string): boolean {
    return this.byKey.has(key);
  }

  /** The entries under a key, a capitalized name before a common word when `name` is set. */
  entries(key: string, name = false): WiktEntry[] {
    const all = this.byKey.get(key) ?? [];
    const proper = all.filter((entry) => /^\p{Lu}/u.test(entry.head));
    return name && proper.length ? proper : all;
  }

  /** The lemma as shown: the first entry's head, capitalized as the entry is. */
  headword(key: string, name = false): string | undefined {
    return this.entries(key, name)[0]?.head;
  }

  /** An article per printed headword, a section per entry. */
  article(key: string, name = false): Article[] | undefined {
    const entries = this.entries(key, name);
    if (!entries.length) return undefined;
    const byHead = new Map<string, ArticleSection[]>();
    for (const entry of entries) {
      const senses: Sense[] = entry.glosses.slice(0, 8).map((gloss, i, all) => ({
        ...(all.length > 1 ? { marker: `${i + 1}.` } : {}), gloss: esc(gloss),
      }));
      const section: ArticleSection = {
        label: `<i>${esc(POS[entry.pos] ?? entry.pos)}</i> `,
        ...(entry.grammar && entry.grammar !== entry.head ? { grammar: esc(entry.grammar) } : {}),
        senses,
      };
      const sections = byHead.get(entry.head);
      if (sections) sections.push(section);
      else byHead.set(entry.head, [section]);
    }
    return [...byHead].map(([head, sections]) => ({ head, sections }));
  }

  /** A short gloss for the lexicon. */
  gloss(key: string, name = false): string {
    return this.entries(key, name)[0]?.glosses[0] ?? "";
  }
}
