// Wiktionary's Arabic entries, from kaikki.org's extract of the English Wiktionary (one JSON object per entry per
// part of speech, 868 MB for Arabic). kaikki.org has deprecated that file, so the reader's build does not read it: it
// reads a small extract kept in the repository, which `extractWiktionary` makes (streaming the dump, never loading it
// whole) from the lemmas of the corpus.
//
// What the dump holds: a page is spelt without vowel signs (كتب), and has one entry per word spelt so and per part of
// speech (the verb كَتَبَ, the noun كُتُب, the noun كَتْب), each with its vocalized head word, a head line ("كِتَاب • (kitāb) m
// (plural كُتُب (kutub))") and its senses. 196,000 of the 233,000 entries have no gloss: they are inflection pages
// of the English Wiktionary's own bookkeeping and are left out. Wiktionary records a verbal noun, a plural, a
// participle or another spelling as an entry of its own that "names" its base word (form_of, alt_of); a lookup that
// finds only such entries follows them to the base word, two steps at most, and the extract carries what they point to.
// The base word's meaning stands for the entry's own, except where it cannot: a verbal noun or a participle is not
// glossed as its verb, nor a name as a common word. Such an entry stays, ahead of its base, and is glossed by the
// relation ("verbal noun of عَمَرَ “to cause to thrive”").
//
// A lemma's entries are the ones whose vocalized head word has its letters and vowels (vocalKey, in the first of the lemma's
// spellings, build/keys.ts, that has any; a head word of "X or Y" alternates counts as each); when none has, the entries spelt
// with its letters whose part of speech is a near class of the word's (NEAR). The corpus's lemmas are CAMeL's vocalizations
// and a page's vocalization can differ from them, so the second kind of match exists, and `lookup` says which it used.
import type { Article, ArticleSection, Sense } from "../../../src/lib/dict";
import { fold } from "../spelling";
import { sameShape, skeleton, spellings, vocalKey } from "./keys";
import { esc } from "../../../scripts/core/html";

export interface WiktSense {
  glosses: string[];
  /** Tags worth showing (SHOWN_TAGS) and the ones that classify the sense ("form-of", "alt-of"). */
  tags?: string[];
  topics?: string[];
  /** The words this sense names as the standard spelling or the base word. */
  alt_of?: string[];
  form_of?: string[];
}

export interface WiktEntry {
  /** The page title, without vowel signs. */
  word: string;
  /** The vocalized head word. */
  voc: string;
  pos: string;
  /** The head line's expansion: "كِتَاب • (kitāb) m (plural كُتُب (kutub))". */
  head: string;
  senses: WiktSense[];
}

export interface WiktionaryExtract {
  entries: WiktEntry[];
}

/** kaikki's part-of-speech names → the label shown and the UPOS classes whose readings the section describes. */
const POS: Readonly<Record<string, { label: string; classes: readonly string[] }>> = {
  noun: { label: "noun", classes: ["NOUN"] },
  name: { label: "proper noun", classes: ["PROPN"] },
  verb: { label: "verb", classes: ["VERB", "AUX"] },
  adj: { label: "adjective", classes: ["ADJ"] },
  adv: { label: "adverb", classes: ["ADV"] },
  prep: { label: "preposition", classes: ["ADP"] },
  conj: { label: "conjunction", classes: ["CCONJ", "SCONJ"] },
  pron: { label: "pronoun", classes: ["PRON", "DET"] },
  det: { label: "determiner", classes: ["DET"] },
  article: { label: "article", classes: ["DET"] },
  num: { label: "numeral", classes: ["NUM", "ADJ"] },
  intj: { label: "interjection", classes: ["INTJ"] },
  particle: { label: "particle", classes: ["PART", "ADV"] },
  prep_phrase: { label: "prepositional phrase", classes: ["ADV", "ADP"] },
  phrase: { label: "phrase", classes: [] },
  proverb: { label: "proverb", classes: [] },
  prefix: { label: "prefix", classes: [] },
  suffix: { label: "suffix", classes: [] },
  interfix: { label: "interfix", classes: [] },
  character: { label: "letter", classes: ["NOUN"] },
  symbol: { label: "symbol", classes: [] },
  punct: { label: "punctuation mark", classes: [] },
  abbrev: { label: "abbreviation", classes: [] },
  root: { label: "root", classes: [] },
};

/**
 * The classes whose entries stand for a lemma of a class when no entry has its vowels, by the classes `POS` gives each of
 * Wiktionary's parts of speech. Nouns and adjectives are one class of word in Arabic grammar. A name is only a name's:
 * a common word with other vowels is another word (مَهْرَة the tribe, مُهْرَة "filly"). CAMeL and Wiktionary also label
 * function words alike only in part: إِلّا is ADP or SCONJ to CAMeL and a particle or a conjunction to Wiktionary, a particle
 * is an adverb, a preposition or a conjunction as its use goes, and a tanwin adverb (جَمِيعاً, غالِباً) is an adverb or
 * the adjective or noun it comes from. A lemma of a class not listed has no near class.
 */
const NEAR: Readonly<Record<string, readonly string[]>> = {
  NOUN: ["NOUN", "PROPN", "ADJ"], PROPN: ["PROPN"], ADJ: ["NOUN", "PROPN", "ADJ"],
  VERB: ["VERB"], AUX: ["AUX", "VERB", "PART", "ADV"],
  ADP: ["ADP", "PART", "ADV", "CCONJ", "SCONJ"],
  CCONJ: ["CCONJ", "SCONJ", "PART", "ADV", "ADP"], SCONJ: ["CCONJ", "SCONJ", "PART", "ADV", "ADP"],
  PART: ["PART", "ADV", "ADP", "CCONJ", "SCONJ", "INTJ"],
  ADV: ["ADV", "PART", "ADP", "CCONJ", "SCONJ", "ADJ", "NOUN"],
  INTJ: ["INTJ", "PART", "ADV"],
  PRON: ["PRON", "DET", "NOUN"], DET: ["DET", "PRON", "NOUN"],
  NUM: ["NUM", "ADJ", "NOUN"],
};

/** Sense tags shown before a gloss, in Wiktionary's wording, and the ones that classify an entry as an inflection or a spelling. */
const SHOWN_TAGS: Readonly<Record<string, string>> = {
  transitive: "transitive", intransitive: "intransitive", ditransitive: "ditransitive", obsolete: "obsolete",
  archaic: "archaic", dated: "dated", rare: "rare", literary: "literary", figuratively: "figuratively",
  "by-extension": "by extension", broadly: "broadly", colloquial: "colloquial", dialectal: "dialectal",
  Classical: "Classical", poetic: "poetic", historical: "historical", informal: "informal", formal: "formal",
  vulgar: "vulgar", slang: "slang", Quranic: "Quranic", Islam: "Islam",
};
const CLASSIFYING_TAGS: Readonly<Record<string, true>> = { "form-of": true, "alt-of": true };
const ABBREV_TAGS: Readonly<Record<string, true>> = { abbreviation: true, initialism: true, acronym: true };
const ABBREV_GLOSS = /^(?:abbreviation|initialism|acronym)\s+of\b/iu;

/** The sense ids kaikki gives a word are not stable, so nothing here keys on them; the order of a page's senses is. */
const keepTags = (tags: readonly string[] | undefined): string[] =>
  (tags ?? []).filter((tag) =>
    Object.hasOwn(SHOWN_TAGS, tag) || Object.hasOwn(CLASSIFYING_TAGS, tag) || Object.hasOwn(ABBREV_TAGS, tag));

// ---------------------------------------------------------------------------------------------------------------
// Extract

interface KaikkiForm { form?: string; tags?: string[] }
interface KaikkiSense {
  glosses?: string[];
  tags?: string[];
  topics?: string[];
  alt_of?: { word?: string }[];
  form_of?: { word?: string }[];
}
interface KaikkiEntry {
  word: string;
  pos: string;
  head_templates?: { expansion?: string }[];
  forms?: KaikkiForm[];
  senses?: KaikkiSense[];
}

/** The lines of a (large) file, one at a time. */
async function* lines(path: string): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let rest = "";
  for await (const chunk of Bun.file(path).stream()) {
    rest += decoder.decode(chunk, { stream: true });
    let from = 0;
    for (let at = rest.indexOf("\n", from); at >= 0; at = rest.indexOf("\n", from)) {
      yield rest.slice(from, at);
      from = at + 1;
    }
    rest = rest.slice(from);
  }
  rest += decoder.decode();
  if (rest) yield rest;
}

const words = (list: { word?: string }[] | undefined): string[] | undefined => {
  const out = (list ?? []).map((item) => item.word ?? "").filter(Boolean);
  return out.length ? out : undefined;
};

/** An entry with a gloss, reduced to what the reader shows; undefined for an entry without one. */
function slim(raw: KaikkiEntry): WiktEntry | undefined {
  const senses: WiktSense[] = (raw.senses ?? []).filter((sense) => sense.glosses?.some((gloss) => gloss.trim())).map((sense) => {
    const tags = keepTags(sense.tags);
    const topics = sense.topics?.slice(0, 3);
    return {
      glosses: sense.glosses!.map((gloss) => gloss.trim()),
      ...(tags.length ? { tags } : {}),
      ...(topics?.length ? { topics } : {}),
      ...(words(sense.alt_of) ? { alt_of: words(sense.alt_of) } : {}),
      ...(words(sense.form_of) ? { form_of: words(sense.form_of) } : {}),
    };
  });
  if (!senses.length) return undefined;
  if (!Object.hasOwn(POS, raw.pos)) throw new Error(`Wiktionary: unknown part of speech ${raw.pos} (${raw.word})`);
  const head = (raw.head_templates?.[0]?.expansion ?? "").split("\n")[0]!.trim();
  const voc = head.split(" • ")[0]!.trim() || raw.forms?.find((form) => form.tags?.includes("canonical"))?.form || raw.word;
  return { word: raw.word, voc, pos: raw.pos, head, senses };
}

const isAbbreviation = (sense: WiktSense): boolean =>
  Boolean(sense.tags?.some((tag) => Object.hasOwn(ABBREV_TAGS, tag)))
  || sense.glosses.some((gloss) => ABBREV_GLOSS.test(gloss));

/** Redirect targets to follow, skipping abbreviations/initialisms/acronyms (such as ب "abbreviation of باب"). */
const redirects = (entry: WiktEntry): string[] =>
  entry.pos === "abbrev"
    ? []
    : entry.senses.flatMap((sense) => (isAbbreviation(sense) ? [] : [...sense.alt_of ?? [], ...sense.form_of ?? []]));

/** The vocalized head words of an entry: a page that has several ways of vocalizing a word lists them ("إِصْبَع or إِصْبِع or إِصْبُع"). */
const headWords = (entry: WiktEntry): string[] => entry.voc.split(" or ");

/** The vocal keys under which an entry is found: those of its head words, in each of their spellings (build/keys.ts). */
const vocalKeys = (entry: WiktEntry): Set<string> => new Set(headWords(entry).flatMap(spellings).map(vocalKey));

/** The skeleton and the vocal key of each spelling of a word: the pages and the head words it can be found under. */
const keysOf = (word: string): [skeleton: string, vocal: string][] => spellings(word).map((form) => [skeleton(form), vocalKey(form)]);

/**
 * The entries of the lemmas in a kaikki.org dump, and of the words they redirect to (two steps): `kaikkiJsonlPath` is
 * read as a stream. Of the entries spelt like a lemma only those with its vocalization are kept, unless there are
 * none, which is when a lookup falls back to the part of speech. A lemma is looked for under each of its spellings.
 */
export async function extractWiktionary(kaikkiJsonlPath: string, lemmas: Iterable<string>): Promise<WiktionaryExtract> {
  const wanted = new Map<string, Set<string>>();
  for (const lemma of lemmas) {
    for (const [key, vocalized] of keysOf(lemma)) {
      const vocal = wanted.get(key) ?? new Set<string>();
      vocal.add(vocalized);
      wanted.set(key, vocal);
    }
  }
  // One pass keeps every entry with a gloss (about 37,000 of 233,000), small enough to hold; the closure is then in memory.
  const bySkeleton = new Map<string, WiktEntry[]>();
  for await (const line of lines(kaikkiJsonlPath)) {
    if (!line) continue;
    const entry = slim(JSON.parse(line) as KaikkiEntry);
    if (!entry) continue;
    const key = skeleton(entry.word);
    const list = bySkeleton.get(key);
    if (list) list.push(entry);
    else bySkeleton.set(key, [entry]);
  }
  const kept = new Set<WiktEntry>();
  const take = (key: string, vocal: ReadonlySet<string>): WiktEntry[] => {
    const all = bySkeleton.get(key) ?? [];
    const exact = all.filter((entry) => [...vocalKeys(entry)].some((vocalized) => vocal.has(vocalized)));
    return exact.length ? exact : all;
  };
  let frontier: WiktEntry[] = [];
  for (const [key, vocal] of wanted) frontier.push(...take(key, vocal));
  for (let step = 0; step < 3 && frontier.length; step++) {
    const fresh = frontier.filter((entry) => !kept.has(entry));
    for (const entry of fresh) kept.add(entry);
    frontier = fresh.flatMap(redirects).flatMap((target) => keysOf(target).flatMap(([key, vocal]) => take(key, new Set([vocal]))));
  }
  // The dump's order is the page order; the extract keeps it within a page and sorts the pages.
  const order = new Map([...bySkeleton.values()].flat().map((entry, i) => [entry, i] as const));
  const entries = [...kept].sort((a, b) => skeleton(a.word).localeCompare(skeleton(b.word)) || order.get(a)! - order.get(b)!);
  return { entries };
}

/** The extract as JSON text, one entry to a line so that a changed extract reads as a diff. */
export const formatExtract = (extract: WiktionaryExtract): string =>
  `{"entries":[\n${extract.entries.map((entry) => JSON.stringify(entry)).join(",\n")}\n]}\n`;

// ---------------------------------------------------------------------------------------------------------------
// Articles

const ARABIC_RUN = /[\u0600-\u06FF\u0750-\u077F]+(?:\s[\u0600-\u06FF\u0750-\u077F]+)*/gu;

/** Word classes of function words, whose one-letter lemmas (بِ, فَ, لِ, كَ, سَ) must outrank alphabet-letter entries. */
export const FUNCTION_CLASSES: Readonly<Record<string, true>> = {
  ADP: true, CCONJ: true, SCONJ: true, PART: true, AUX: true, DET: true, PRON: true, INTJ: true,
};

const isLetter = (entry: WiktEntry): boolean => entry.pos === "character" || entry.pos === "symbol";

/** Escaped text with every run of Arabic tagged with lang="ar" and dir="rtl" for font and direction. */
export const markArabic = (text: string): string => esc(text).replace(ARABIC_RUN, (run) => `<span lang="ar" dir="rtl">${run}</span>`);

/** A sense that only names an inflected form or another spelling of a base word. */
const derived = (sense: WiktSense): boolean => Boolean(sense.form_of?.length) || Boolean(sense.alt_of?.length) || Boolean(sense.tags?.some((tag) => Object.hasOwn(CLASSIFYING_TAGS, tag)));

/** An entry that says nothing of its own. */
const onlyNames = (entry: WiktEntry): boolean => entry.senses.every(derived);

/** The gloss as printed: a parent sense introduces its children ("introduces a verb clause …: to, that; …"). */
const glossOf = (sense: WiktSense): string => sense.glosses.join(": ");

/** The meaning of the base word that a sense quotes: "verbal noun of عَمَرَ (ʕamara, “to cause to thrive”) (form I)". */
const quoted = (sense: WiktSense): string | undefined => /“([^”]+)”/u.exec(glossOf(sense))?.[1];

export interface WiktLookup {
  /** One article per vocalized head word found, a section per part of speech. */
  articles: Article[];
  /** The head word whose entries were taken when it is not the lemma's own spelling (a redirect, or a vocalization the page does not have). */
  via?: string;
  /** Short gloss for the lexicon list. */
  gloss: string;
  /** "exact" when the head word has the lemma's vowels, "letters" when only its letters and part of speech fit. */
  match: "exact" | "letters";
}

export class Wiktionary {
  private readonly bySkeleton = new Map<string, WiktEntry[]>();

  constructor(extract: WiktionaryExtract) {
    for (const entry of extract.entries) {
      if (!Object.hasOwn(POS, entry.pos)) throw new Error(`Wiktionary: unknown part of speech ${entry.pos} (${entry.word})`);
      const key = skeleton(entry.word);
      const list = this.bySkeleton.get(key);
      if (list) list.push(entry);
      else this.bySkeleton.set(key, [entry]);
    }
  }

  /**
   * The entries spelt like `word` with its vocalization, in the first of its spellings (build/keys.ts) that has any, else (when
   * `fallback`, the lemma's class, is given) those spelt in any of them whose part of speech is a near class of it (`NEAR`) and whose
   * head word has the word's shadda (`sameShape`). A wrong word is worse than none: the vocal key leaves the sukun out, so that
   * a noun's key is a verb's (نَهْر, نَهَرَ; رَأْي "opinion", رَأَى "to see"), and neither is taken for the other: no verb for a
   * noun, an adjective or a name, no noun, adjective or name for a verb.
   */
  private spelt(word: string, fallback?: string): { entries: WiktEntry[]; exact: boolean } {
    const keys = keysOf(word);
    const nominal = fallback === "NOUN" || fallback === "ADJ" || fallback === "PROPN";
    const other = (pos: string): boolean =>
      nominal ? pos === "verb" : fallback === "VERB" && (pos === "noun" || pos === "adj" || pos === "name");
    for (const [key, vocal] of keys) {
      const exact = (this.bySkeleton.get(key) ?? []).filter((entry) => vocalKeys(entry).has(vocal) && !other(entry.pos));
      if (exact.length) return { entries: exact, exact: true };
    }
    if (fallback === undefined) return { entries: [], exact: true };
    const all = [...new Set(keys.flatMap(([key]) => this.bySkeleton.get(key) ?? []))];
    const near = Object.hasOwn(NEAR, fallback) ? NEAR[fallback]! : [];
    const fits = (entry: WiktEntry): boolean => POS[entry.pos]!.classes.some((cls) => near.includes(cls)) && headWords(entry).some((head) => sameShape(word, head, fallback === "VERB"));
    return { entries: all.filter(fits), exact: false };
  }

  /** The entries of the words an entry names, the homograph with the meaning it quotes first. */
  private bases(entry: WiktEntry): WiktEntry[] {
    const found = redirects(entry).flatMap((target) => this.spelt(target).entries);
    const meaning = entry.senses.map(quoted).find(Boolean);
    if (!meaning) return found;
    const means = (base: WiktEntry): number => (base.senses.some((sense) => glossOf(sense).includes(meaning)) ? 0 : 1);
    return found.sort((a, b) => means(a) - means(b));
  }

  /** What an entry that only names a base word says of its meaning: "verbal noun of عَمَرَ “to cause to thrive”". */
  private relation(entry: WiktEntry): string {
    const sense = entry.senses[0]!;
    const own = this.bases(entry).flatMap((base) => base.senses).find((each) => !derived(each));
    const meaning = quoted(sense) ?? (own && glossOf(own));
    const label = shortGloss(glossOf(sense));
    return meaning ? `${label} “${shortGloss(meaning)}”` : label;
  }

  lookup(lemma: string, upos: string): WiktLookup | undefined {
    const first = this.spelt(lemma, upos);
    // Entries that only name another word bring its entries, and are listed themselves when the word named cannot
    // gloss the lemma (a verb cannot gloss a noun or an adjective, only a name's entry a name), or when nothing else was
    // found.
    const named = first.entries.filter(onlyNames);
    const kept = named.filter((entry) => {
      const bases = this.bases(entry);
      return bases.length > 0 && bases.every((base) =>
        upos === "PROPN" ? base.pos !== "name" : base.pos === "verb" && entry.pos !== "verb");
    });
    const seen = new Set(first.entries);
    const followed: WiktEntry[] = [];
    let step = named;
    for (let hop = 0; hop < 2 && step.length; hop++) {
      step = step.flatMap((entry) => this.bases(entry)).filter((entry) => !seen.has(entry) && seen.add(entry));
      followed.push(...step);
    }
    let found = [...first.entries.filter((entry) => !onlyNames(entry)), ...kept, ...followed];
    if (!found.length) found = named;
    if (!found.length) return undefined;

    // Entries of the lemma's class first: حَدِيث is a noun's "talk" before an adjective's "new", and سِتّ a numeral before
    // "lady". Among function words the lemma's own form goes first too: vocalKey drops the final short vowel, so
    // بِ/فَ/لِ/كَ/سَ match their bare letter pages.
    const isFn = Object.hasOwn(FUNCTION_CLASSES, upos);
    const near = Object.hasOwn(NEAR, upos) ? NEAR[upos]! : [];
    const target = fold(lemma);
    const tier = (entry: WiktEntry): number => {
      if (isFn && isLetter(entry)) return 3;
      const classes = POS[entry.pos]!.classes;
      if (classes.includes(upos)) return 0;
      if (classes.some((cls) => near.includes(cls))) return 1;
      return 2;
    };
    const otherForm = (entry: WiktEntry): number => (!isFn || headWords(entry).some((head) => fold(head) === target) ? 0 : 1);
    found = found
      .map((entry, index) => ({ entry, index, tier: tier(entry), other: otherForm(entry) }))
      .sort((a, b) => a.tier - b.tier || a.other - b.other || a.index - b.index)
      .map(({ entry }) => entry);

    const byHead = new Map<string, ArticleSection[]>();
    for (const entry of found) {
      const sections = byHead.get(entry.voc) ?? [];
      sections.push(this.section(entry));
      byHead.set(entry.voc, sections);
    }
    const articles = [...byHead].map(([head, sections]) => ({ head, sections }));
    const glossable = isFn ? found.filter((entry) => !isLetter(entry)) : found;
    const top = glossable.find((entry) => kept.includes(entry) || !onlyNames(entry)) ?? glossable[0];
    const sense = top?.senses.find((each) => !derived(each));
    const gloss = sense ? shortGloss(glossOf(sense)) : top ? this.relation(top) : "";
    const lemmaKeys = new Set(keysOf(lemma).map(([, vocal]) => vocal));
    const own = [...vocalKeys(found[0]!)].some((vocal) => lemmaKeys.has(vocal));
    return { articles, ...(own ? {} : { via: found[0]!.voc }), gloss, match: first.exact ? "exact" : "letters" };
  }

  private section(entry: WiktEntry): ArticleSection {
    const pos = POS[entry.pos]!;
    // Wiktionary's own order, the first sense the common one, except that a sense which only names a base word ("verbal
    // noun of مَلَكَ") goes after those that say what the word means: the page's first sense is the word's short gloss.
    const ordered = [...entry.senses.filter((sense) => !derived(sense)), ...entry.senses.filter(derived)];
    const senses: Sense[] = ordered.slice(0, 10).map((sense, i, all) => {
      const shown = (sense.tags ?? []).filter((tag) => Object.hasOwn(SHOWN_TAGS, tag)).map((tag) => SHOWN_TAGS[tag]!);
      const label = [...shown, ...sense.topics ?? []];
      return {
        ...(all.length > 1 ? { marker: `${i + 1}.` } : {}),
        gloss: `${label.length ? `<i>(${esc(label.join(", "))})</i> ` : ""}${markArabic(glossOf(sense))}`,
      };
    });
    const grammar = entry.head.includes(" • ") ? entry.head.slice(entry.head.indexOf(" • ") + 3) : "";
    return {
      label: `<i>${pos.label}</i> `,
      ...(grammar ? { grammar: markArabic(grammar) } : {}),
      senses,
      ...(pos.classes.length ? { classes: [...pos.classes] } : {}),
    };
  }
}

/** A gloss reduced to its first clause, for a list, with inline usage brackets and parentheticals dropped. */
export function shortGloss(gloss: string): string {
  let clean = gloss;
  for (let i = 0; i < 3; i++) clean = clean.replace(/\s*\[[^\[\]]*\]/gu, "").replace(/\s*\([^()]*\)/gu, "");
  const clause = clean.replace(/\s+/gu, " ").trim().split(/[;,]/u)[0]!.trim();
  return clause.length <= 70 ? clause : `${clause.slice(0, 70).trimEnd()}…`;
}
