// Annotates a Latin reader's printed words from LASLA, looks up their lemmas in Frieze's Aeneid vocabulary and in
// Lewis and Short, and glosses them from Wiktionary or else those. A word aligned to LASLA's token (align.ts) takes its
// analysis; a word LASLA's edition replaces takes the readings LASLA gives the same written form elsewhere in the corpus.
import type { Article, ArticleSection, DictHit } from "../../../src/lib/dict";
import { abridge } from "../../../scripts/core/abridge";
import { isMeaning } from "../../../src/lib/gloss";
import { parseMorph } from "../../../src/lib/morph";
import type { AnalysisTable } from "../../../scripts/core/analyses";
import { buildGlossary, type GlossaryItem } from "../../../scripts/core/glossary";
import type { Analysis } from "../../../scripts/core/types";
import type { Wiktionary } from "../../../scripts/core/wiktionary";
import { pack as latin } from "../index";
import type { AlignedWord } from "./align";
import { friezeArticles, friezeClasses, friezeForm, friezeGloss, type FriezeEntry } from "./frieze";
import { GLOSSARY, numeralItem } from "./glossary";
import type { LaslaToken, LaslaWord } from "./lasla";
import { capitalize, fittingEntry, isCapital, narrow, type LatinLemmas } from "./lemma";
import type { LewisShortEntry } from "./lewis-short";
import { laslaMorph } from "./morph";

export interface AnnotatorOptions {
  /**
   * LASLA's words of the whole Aeneid. Frieze counts each entry's occurrences in the Aeneid from LASLA, so a lemma's
   * homographs (ut 1–4) find their entries by these counts.
   */
  aeneid: readonly LaslaWord[];
  /** LASLA's words of the Latin texts: a word LASLA's edition replaces takes their readings of its form. */
  corpus: readonly LaslaWord[];
  /** The dictionaries and the spelling of the lemmas, shared with the Vulgate. */
  lemmas: LatinLemmas;
  /** Wiktionary's entries, whose first sense is a lemma's short gloss. */
  wiktionary: Wiktionary;
}

/** Longest Lewis and Short article kept, in characters of senses (cum, the conjunction, alone is 200 KB). */
const LEWIS_SHORT_LIMIT = 14_000;

interface Homograph { lemma: string; variant: string; upos: string; count: number; classes: Set<string> }
/** LASLA's number tells homographs apart; an unnumbered lemma's word class does (liber the book, līber free). */
const homographKey = (word: LaslaWord) =>
  `${word.lemma}\t${word.variant || `\t${word.upos === "AUX" ? "VERB" : word.upos}`}`;

export class LatinAnnotator {
  /** Printed words by how they met LASLA's, with the readings' outcome and LASLA's words in them. */
  readonly counts = { same: 0, spelling: 0, reading: 0, candidates: 0, unanalysed: 0, words: 0 };
  /** Morphologies checked to have English labels. */
  readonly labelled = new Set<string>();
  /** The lemma shown for each homograph. */
  readonly displayLemmas = new Map<Homograph, string>();
  /** Homographs no Frieze headword spells. */
  unmarkedLemmas = 0;
  /** Lemmas found in Lewis and Short, and of them those found under another headword (VARIANTS). */
  readonly lewisShort = { found: 0, variant: 0 };

  private readonly homographs = new Map<string, Homograph>();
  private readonly attested = new Map<string, Map<string, { word: LaslaWord; count: number }>>();
  private readonly lemmas: LatinLemmas;
  private readonly wiktionary: Wiktionary;
  private readonly entryOf = new Map<Homograph, FriezeEntry>();
  /** Word classes of the LASLA readings each entry describes. */
  private readonly entryClasses = new Map<FriezeEntry, Set<string>>();
  private readonly glossEntries = new Map<string, FriezeEntry[]>();
  private readonly lewisShortGlosses = new Map<string, LewisShortEntry[]>();
  /** Our own glosses by lemma as shown; `records` adds the numerals'. */
  private readonly glossary = Map.groupBy<string, GlossaryItem>(GLOSSARY, (item) => item.head);

  constructor({ aeneid, corpus, lemmas, wiktionary }: AnnotatorOptions) {
    this.lemmas = lemmas;
    this.wiktionary = wiktionary;
    // Each Aeneid homograph's count and word classes, to find its Frieze entry.
    for (const word of aeneid) {
      const h = this.homograph(word);
      h.count++;
      h.classes.add(word.upos);
    }
    // The readings of every written form in the corpus, for the words its edition does not have.
    for (const word of corpus) {
      const readings = this.attested.get(latin.fold(word.form)) ?? new Map();
      const reading = `${homographKey(word)}\t${word.upos}\t${word.feats}`;
      readings.set(reading, { word, count: (readings.get(reading)?.count ?? 0) + 1 });
      this.attested.set(latin.fold(word.form), readings);
    }
    // A lemma with several Frieze entries (ut: result, manner, question) matches each LASLA homograph to the entry of
    // its word class with its Aeneid count; DCC counted the entries from LASLA, so 5,543 of 5,598 lemmas agree exactly.
    // The rest take the entry with the nearest count.
    for (const h of this.homographs.values()) {
      const all = lemmas.frieze.get(h.lemma);
      if (!all) continue;
      let entries = narrow(all, (entry) => friezeClasses(entry)?.some((upos) => h.classes.has(upos)) ?? true);
      // A name's headword has a capital (Līber the god, liber the book).
      entries = narrow(entries, (entry) => isCapital(friezeForm(entry) ?? "") === h.classes.has("PROPN"));
      const exact = entries.filter((entry) => entry.count === h.count);
      const nearest = [...entries].sort((a, b) => Math.abs(a.count - h.count) - Math.abs(b.count - h.count))[0]!;
      const entry = entries.length === 1 ? entries[0]! : exact.length === 1 ? exact[0]! : nearest;
      this.entryOf.set(h, entry);
      this.entryClasses.set(entry, new Set([...(this.entryClasses.get(entry) ?? []), ...h.classes]));
    }
  }

  /** The homograph of a LASLA word; one outside the Aeneid is added with no count and finds no entry by count. */
  private homograph(word: LaslaWord): Homograph {
    const key = homographKey(word);
    let h = this.homographs.get(key);
    if (!h) this.homographs.set(key, h = { lemma: word.lemma, variant: word.variant, upos: word.upos, count: 0, classes: new Set() });
    return h;
  }

  /**
   * The lemma as shown: the headword of the homograph's Frieze entry (cano → canō, uir → vir, ab in "ā, ab, abs",
   * que → -que), else as LatinLemmas spells it, capitalized for names.
   */
  private displayLemma(h: Homograph): string {
    let lemma = this.displayLemmas.get(h);
    if (lemma) return lemma;
    const name = h.variant === "N" || h.variant === "A" || h.upos === "PROPN" || isCapital(h.lemma);
    const entry = this.entryOf.get(h);
    lemma = entry && friezeForm(entry);
    if (!lemma) {
      lemma = this.lemmas.spell(name ? capitalize(h.lemma) : h.lemma, h.upos);
      if (!this.lemmas.frieze.has(latin.fold(h.lemma))) this.unmarkedLemmas++;
    }
    // A name the vocabulary defines as the common word (Fortūna, Agricola) keeps its capital.
    if (name) lemma = capitalize(lemma);
    this.displayLemmas.set(h, lemma);
    return lemma;
  }

  private analysis(word: LaslaWord, source: "e" | "a", segment?: string): Analysis {
    const morph = laslaMorph(word.lemma, word.upos, word.feats);
    if (!this.labelled.has(morph)) {
      latin.describeMorph(morph); // Throws on any word class, feature or value without an English label.
      this.labelled.add(morph);
    }
    const lemma = this.displayLemma(this.homograph(word));
    return segment === undefined ? [lemma, morph, source] : [lemma, morph, source, segment];
  }

  /** LASLA's readings of a written form elsewhere in the corpus, most frequent first. */
  private candidates(form: string): LaslaWord[] {
    return [...(this.attested.get(latin.fold(form))?.values() ?? [])].sort((a, b) => b.count - a.count).map((r) => r.word);
  }

  /** A token's annotation, or candidate readings, preferring the collection's local form index if supplied. */
  wordIds(aligned: AlignedWord, table: AnalysisTable, local?: (form: string) => readonly LaslaWord[]): number[] {
    const { surface, token, match } = aligned;
    this.counts[match]++;
    this.counts.words += token?.words.length ?? 0;
    if (token && match !== "reading") {
      const parts = token.words.length > 1 ? segments(surface, token) : [];
      return token.words.map((word, i) => table.add(this.analysis(word, "e", parts[i])));
    }
    // A different word: its readings elsewhere, or those of its stem plus the enclitic (arvaque = arva + que).
    const candidates = (form: string) => {
      const own = local?.(form);
      return own?.length ? own : this.candidates(form);
    };
    let ids = candidates(surface).map((word) => table.add(this.analysis(word, "a")));
    if (local) ids = [...new Set(ids)];
    const enclitic = /^(.+?)(que|ne|ve)$/iu.exec(surface);
    if (!ids.length && enclitic) {
      const [stem] = candidates(enclitic[1]!);
      const [clitic] = candidates(enclitic[2]!);
      if (stem && clitic) ids = [table.add(this.analysis(stem, "a", enclitic[1]!)), table.add(this.analysis(clitic, "a", enclitic[2]!))];
    }
    if (ids.length) this.counts.candidates++;
    else this.counts.unanalysed++;
    return ids;
  }

  /**
   * Dictionary records for every lemma the analyses use, keyed like the shards: the fold of the lemma as shown (canō →
   * cano, -que → -que), which is LASLA's lemma except for the hyphen of an enclitic. A lemma is looked up in Lewis and
   * Short under LASLA's lemma, else under another headword (LatinLemmas.listed), and the record says which when Frieze
   * has no entry. `worksOf` gives the works that use each lemma.
   */
  records(analyses: readonly Analysis[], worksOf: ReadonlyMap<string, ReadonlySet<string>>): Map<string, DictHit> {
    const laslaLemma = new Map<string, string>();
    for (const [h, lemma] of this.displayLemmas) laslaLemma.set(latin.fold(lemma), latin.fold(h.lemma));

    /** The lemmas shown under each key, and the keys that are some word and not only a Roman numeral. */
    const shown = new Map<string, Set<string>>();
    const words = new Set<string>();
    for (const [lemma, morph] of analyses) {
      const key = latin.fold(lemma);
      shown.set(key, (shown.get(key) ?? new Set()).add(lemma));
      if (parseMorph(morph).upos !== "NUM" || !numeralItem(lemma)) words.add(key);
    }

    const records = new Map<string, DictHit>();
    for (const [key, spellings] of shown) {
      // The dictionaries' entries under a numeral's letters are other words' (ii, vi).
      const numeral = !words.has(key);
      if (numeral) for (const spelling of spellings) this.glossary.set(spelling, [numeralItem(spelling)!]);
      const lemma = laslaLemma.get(key)!;
      const entries: DictHit["entries"] = {};
      const own = [...spellings].flatMap((spelling) => {
        const items = this.glossary.get(spelling);
        if (!items) return [];
        const { article } = buildGlossary(items, latin.fold).values().next().value!;
        // An article for some word classes is shown only in the works that use its lemma (entry-html).
        return [items.some((item) => item.classes) ? { ...article, works: [...worksOf.get(spelling)!] } : article];
      });
      if (own.length) entries.glossary = own;
      const frieze = numeral ? undefined : this.lemmas.frieze.get(lemma);
      if (frieze) {
        this.glossEntries.set(key, frieze);
        // Classes open the fitting section only when every homograph found its entry by count.
        const exact = [...this.homographs.values()].filter((h) => h.lemma === lemma && h.count > 0)
          .every((h) => frieze.length === 1 || this.entryOf.get(h)?.count === h.count);
        entries.frieze = friezeArticles(frieze.map((entry) => ({ entry, classes: exact ? [...this.entryClasses.get(entry) ?? []] : [] })));
      }
      const found = numeral ? undefined : this.lemmas.listed(lemma);
      if (found) {
        this.lewisShortGlosses.set(key, found.entries);
        entries["lewis-short"] = lewisShortArticles(found.entries);
        this.lewisShort.found++;
        if (found.via !== lemma) this.lewisShort.variant++;
      }
      if (!Object.keys(entries).length) continue;
      const listed = found && found.via !== lemma && !frieze ? entries["lewis-short"]![0]!.head : undefined;
      records.set(key, { entries, ...(listed ? { via: listed } : {}) });
    }
    return records;
  }

  /**
   * The lexicon gloss of a lemma (after `records`): our own where there is one, else from a dictionary of all Latin: the first sense of Wiktionary's
   * entry for the reading's word class (in the article of the headword spelled as the lemma, else the longest), else
   * Lewis and Short's first translation. Only a word neither glosses takes the Aeneid vocabulary's definition, as does
   * an enclitic, whose italics in Lewis and Short are examples.
   */
  glossFor = (lemma: string, morph: string): string => {
    const key = latin.fold(lemma);
    const upos = parseMorph(morph).upos;
    const own = this.glossary.get(lemma);
    if (own) return (own.find((item) => item.classes?.includes(upos)) ?? own[0]!).gloss;
    const style = { numeral: upos === "NUM" };
    // Each article's first section of the class: a word's relative pronoun comes before its interrogative.
    const articles = (this.wiktionary.article(key, upos === "PROPN") ?? []).flatMap(({ head, sections }) => {
      const senses = sections.find((section) => section.classes?.includes(upos))?.senses;
      if (!senses) return [];
      // Undoes the escaping of Wiktionary's article (scripts/core/html.ts `esc`) for a gloss shown as plain text.
      const gloss = senses[0]!.gloss.replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&amp;/gu, "&");
      return isMeaning(gloss, style) ? [{ head, gloss, length: senses.reduce((n, sense) => n + sense.gloss.length, 0) }] : [];
    }).sort((a, b) => b.length - a.length);
    const wikt = articles.find(({ head }) => head === lemma) ?? articles[0];
    if (wikt) return wikt.gloss;
    if (!key.startsWith("-")) {
      const listed = (this.lewisShortGlosses.get(key) ?? []).filter((entry) => isMeaning(entry.gloss, style));
      const lewisShort = fittingEntry(listed, lemma, upos);
      if (lewisShort) return lewisShort.gloss;
    }
    const byCount = [...this.glossEntries.get(key) ?? []].sort((a, b) => b.count - a.count);
    const frieze = byCount.find((entry) => this.entryClasses.get(entry)?.has(upos)) ?? byCount[0];
    return frieze ? friezeGloss(frieze) : "";
  };
}

/**
 * Lewis and Short's entries for a lemma as articles, one per headword as printed (vŏlo: to wish, to fly, a volunteer),
 * one section per entry. Sections list their word classes only when every one of them does, so the panel never
 * opens one entry and closes another it could not class.
 */
function lewisShortArticles(entries: readonly LewisShortEntry[]): Article[] {
  const byHead = new Map<string, ArticleSection[]>();
  for (const entry of entries) byHead.set(entry.head, [...byHead.get(entry.head) ?? [], entry.section]);
  return [...byHead].map(([head, sections]) => {
    const classed = sections.every((section) => section.classes);
    const article = { head, sections: sections.map(({ classes, ...section }) => (classed ? { ...section, classes: classes! } : section)) };
    return abridge(article, LEWIS_SHORT_LIMIT, "the whole entry is in Lewis and Short at Perseus");
  });
}

/** A written token's words as printed: the printed letters when the spellings agree (virumque: virum + que). */
function segments(surface: string, token: LaslaToken): string[] {
  const lengths = token.words.map((word) => word.form.length);
  if (latin.fold(surface) !== latin.fold(token.form) || lengths.reduce((a, b) => a + b, 0) !== surface.length) {
    return token.words.map((word) => word.form);
  }
  let start = 0;
  return lengths.map((length) => surface.slice(start, start += length));
}
