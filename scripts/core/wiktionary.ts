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
  /**
   * Leave out senses that only name another word's form ("genitive singular of …"): for lemmas, which they never fit.
   * A sense also tagged causative or pronoun is a definition that mentions another word ("causative of stehen: to put",
   * sich "reflexive pronoun …: himself"), so it stays beside an entry's other senses.
   */
  lemmasOnly?: boolean;
}

const POS: Record<string, string> = {
  noun: "noun", verb: "verb", adj: "adjective", adv: "adverb", prep: "preposition", conj: "conjunction",
  pron: "pronoun", det: "determiner", num: "numeral", name: "proper noun", particle: "particle", intj: "interjection",
  article: "article", phrase: "phrase", prefix: "prefix", suffix: "suffix", postp: "postposition",
};

/** UD word classes for a Wiktionary part of speech, so the word panel collapses unrelated homographs. */
const POS_CLASSES: Readonly<Record<string, readonly string[]>> = {
  noun: ["NOUN"], verb: ["VERB", "AUX"], adj: ["ADJ"], adv: ["ADV"], prep: ["ADP"], postp: ["ADP"],
  conj: ["CCONJ", "SCONJ"], pron: ["PRON", "DET"], det: ["DET", "PRON"], article: ["DET"], num: ["NUM"],
  name: ["PROPN"], particle: ["PART"], intj: ["INTJ"],
};

/** Wiktionary parts of speech matching a UD word class, for disambiguating lexicon glosses (и conj vs. noun, sein verb vs. Sein noun). */
const UPOS_POS: Readonly<Record<string, readonly string[]>> = {
  NOUN: ["noun"], PROPN: ["name", "noun"], VERB: ["verb"], AUX: ["verb"], ADJ: ["adj"], ADV: ["adv"],
  ADP: ["prep", "postp"], CCONJ: ["conj"], SCONJ: ["conj"], PRON: ["pron", "det"], DET: ["det", "article", "pron"],
  NUM: ["num"], PART: ["particle"], INTJ: ["intj"],
};

const BRACKET_ONLY = /^\[[^\]]+\]$/u;
const isUpper = (text: string): boolean => /^\p{Lu}/u.test(text);
const isAllCaps = (text: string): boolean => text.length >= 2 && text === text.toUpperCase() && text !== text.toLowerCase();
const esc = (text: string): string => text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;");

const namesForm = (sense: RawSense): boolean => Boolean(sense.tags?.some((tag) => tag === "form-of" || tag === "alt-of"));

/** Last substantive gloss of a sense: skips bare case-governance headers like "[with prepositional]". */
function senseGloss(sense: RawSense): string | undefined {
  const list = sense.glosses ?? [];
  for (let i = list.length - 1; i >= 0; i--) {
    const text = list[i]!.trim();
    if (text && !BRACKET_ONLY.test(text)) return text;
  }
  return undefined;
}

export class Wiktionary {
  private readonly byKey = new Map<string, WiktEntry[]>();
  private readonly fold: (text: string) => string;

  constructor(jsonl: string, { fold, display = (text) => text, lemmasOnly = false }: WiktionaryOptions) {
    this.fold = fold;
    for (const line of jsonl.split("\n")) {
      if (!line) continue;
      const raw = JSON.parse(line) as RawEntry;
      // Bare Arabic numerals ("1", "200", "300") in Wiktionary are slang or abbreviations, never lexical words.
      if (/^\d+$/u.test(raw.word)) continue;
      const all = raw.senses ?? [];
      // As lemmas, an entry whose every sense names another word's form (mich, dir) gives nothing, not only its pronoun
      // sense, so that the caller takes it whole.
      const senses = !lemmasOnly ? all
        : all.every(namesForm) ? []
        : all.filter((sense) => !namesForm(sense) || sense.tags?.some((tag) => tag === "causative" || tag === "pronoun"));
      const glosses: string[] = [];
      for (const sense of senses) {
        const gloss = senseGloss(sense);
        if (gloss && glosses.at(-1) !== gloss) glosses.push(gloss);
      }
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

  /**
   * The entries under a key, ordered for the reading: capitalized names when `name` is set; otherwise common words
   * before proper nouns, matching `upos` (when given) first, and normal/lowercase heads before acronyms and capitals.
   */
  entries(key: string, name = false, upos?: string): WiktEntry[] {
    const all = this.byKey.get(key) ?? [];
    if (all.length <= 1) return all;
    if (name) {
      const proper = all.filter((entry) => isUpper(entry.head) || entry.pos === "name");
      const pool = proper.length ? proper : all;
      return [...pool].sort((a, b) =>
        (a.pos === "name" ? 0 : 1) - (b.pos === "name" ? 0 : 1)
        || (isAllCaps(a.head) ? 1 : 0) - (isAllCaps(b.head) ? 1 : 0));
    }
    const wanted = upos ? UPOS_POS[upos] : undefined;
    const rank = (entry: WiktEntry): number =>
      (entry.pos === "name" ? 8 : 0)
      + (wanted ? (wanted.includes(entry.pos) ? 0 : 4) : 0)
      + (isAllCaps(entry.head) ? 2 : 0)
      + (isUpper(entry.head) ? 1 : 0);
    return [...all].sort((a, b) => rank(a) - rank(b));
  }

  /** The lemma as shown: the first entry's head, capitalized as the entry is. */
  headword(key: string, name = false, upos?: string): string | undefined {
    return this.entries(key, name, upos)[0]?.head;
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
      const classes = POS_CLASSES[entry.pos];
      const section: ArticleSection = {
        label: `<i>${esc(POS[entry.pos] ?? entry.pos)}</i> `,
        ...(entry.grammar && entry.grammar !== entry.head ? { grammar: esc(entry.grammar) } : {}),
        senses,
        ...(classes ? { classes: [...classes] } : {}),
      };
      const sections = byHead.get(entry.head);
      if (sections) sections.push(section);
      else byHead.set(entry.head, [section]);
    }
    return [...byHead].map(([head, sections]) => ({ head, sections }));
  }

  /** A short gloss for the lexicon. */
  gloss(key: string, name = false, upos?: string): string {
    return this.entries(key, name, upos)[0]?.glosses[0] ?? "";
  }
}
