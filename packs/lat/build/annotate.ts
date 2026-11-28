// Annotates a Latin reader's printed words from LASLA and looks up their lemmas in Frieze's Aeneid vocabulary and in
// Lewis and Short. Each
// word aligned to LASLA's token (align.ts) takes LASLA's analysis of that token; a word LASLA's edition replaces
// takes the readings LASLA gives the same written form elsewhere in the reader's text. Every Latin reader builds with
// it.
import type { Article, ArticleSection, DictHit } from "../../../src/lib/dict";
import { abridge } from "../../../scripts/core/abridge";
import { parseMorph } from "../../../src/lib/morph";
import type { AnalysisTable } from "../../../scripts/core/analyses";
import type { Analysis } from "../../../scripts/core/types";
import { pack as latin } from "../index";
import type { AlignedWord } from "./align";
import { friezeArticles, friezeGloss, type FriezeEntry } from "./frieze";
import type { LaslaToken, LaslaWord } from "./lasla";
import { LEWIS_SHORT_ENTRIES, parseLewisShort, type LewisShortEntry } from "./lewis-short";
import { laslaMorph } from "./morph";

export interface AnnotatorOptions {
  /**
   * LASLA's words of the whole Aeneid. Frieze counts each entry's occurrences in the Aeneid from LASLA, so a lemma's
   * homographs (ut 1–4) find their entries by these counts.
   */
  aeneid: readonly LaslaWord[];
  /** LASLA's words of the reader's own text: a word LASLA's edition replaces takes their readings of its form. */
  corpus: readonly LaslaWord[];
  frieze: readonly FriezeEntry[];
}

/** Longest Lewis and Short article kept, in characters of senses (cum, the conjunction, alone is 200 KB). */
const LEWIS_SHORT_LIMIT = 14_000;

/**
 * Other headwords to look a lemma up under when Lewis and Short has none of its own, in order: spellings it prefers
 * (adolescens as adulescens, intelligo as intellego), a deponent under its active form (reuertor, reverto), and a
 * word LASLA lemmatizes as a substantive or adverb under its adjective (boni, honestum, recte under bonus, honestus,
 * rectus; maiores under maior; prudenter under prudens).
 */
const VARIANTS: readonly (readonly [RegExp, string])[] = [
  [/^adol/u, "adul"], [/llig/u, "lleg"], [/or$/u, "o"],
  [/i$/u, "us"], [/um$/u, "us"], [/e$/u, "us"], [/ae$/u, "a"], [/es$/u, ""], [/nter$/u, "ns"], [/on$/u, "o"],
];

interface Homograph { lemma: string; variant: string; upos: string; count: number; classes: Set<string> }
const homographKey = (word: LaslaWord) => `${word.lemma}\t${word.variant}`;

export class LatinAnnotator {
  /** Printed words by how they met LASLA's, with the readings' outcome and LASLA's words in them. */
  readonly counts = { same: 0, spelling: 0, reading: 0, candidates: 0, unanalysed: 0, words: 0 };
  /** Morphologies checked to have English labels. */
  readonly labelled = new Set<string>();
  /** The lemma shown for each homograph. */
  readonly displayLemmas = new Map<Homograph, string>();
  /** Homographs shown under LASLA's lemma, as no Frieze headword gives it. */
  unmarkedLemmas = 0;
  /** Lemmas found in Lewis and Short, and of them those found under another headword (VARIANTS). */
  readonly lewisShort = { found: 0, variant: 0 };

  private readonly homographs = new Map<string, Homograph>();
  private readonly attested = new Map<string, Map<string, { word: LaslaWord; count: number }>>();
  private readonly frieze = new Map<string, FriezeEntry[]>();
  private readonly entryOf = new Map<Homograph, FriezeEntry>();
  /** Word classes of the LASLA readings each entry describes. */
  private readonly entryClasses = new Map<FriezeEntry, Set<string>>();
  private readonly glossEntries = new Map<string, FriezeEntry[]>();
  private readonly lewisShortGlosses = new Map<string, LewisShortEntry[]>();

  constructor({ aeneid, corpus, frieze }: AnnotatorOptions) {
    // Each Aeneid homograph's count and word classes, to find its Frieze entry.
    for (const word of aeneid) {
      const h = this.homograph(word);
      h.count++;
      h.classes.add(word.upos);
    }
    // The readings of every written form of the reader's text, for the words its edition does not have.
    for (const word of corpus) {
      const readings = this.attested.get(latin.fold(word.form)) ?? new Map();
      const reading = `${homographKey(word)}\t${word.upos}\t${word.feats}`;
      readings.set(reading, { word, count: (readings.get(reading)?.count ?? 0) + 1 });
      this.attested.set(latin.fold(word.form), readings);
    }
    // Frieze's entries per LASLA lemma. A lemma with several entries (ut: result, manner, question) matches each LASLA
    // homograph to the entry with its Aeneid count; DCC counted the entries from LASLA, so 5,543 of 5,598 lemmas agree
    // exactly. The rest take the entry with the nearest count.
    for (const entry of frieze) this.frieze.set(entry.lemma, [...(this.frieze.get(entry.lemma) ?? []), entry]);
    for (const h of this.homographs.values()) {
      const entries = this.frieze.get(h.lemma);
      if (!entries) continue;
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
   * The lemma as shown: the form of the Frieze headword that is LASLA's lemma, with Frieze's macrons and v (cano →
   * canō, uir → vir, ab in "ā, ab, abs", que → -que). Otherwise LASLA's own lemma, capitalized for names.
   */
  private displayLemma(h: Homograph): string {
    let lemma = this.displayLemmas.get(h);
    if (lemma) return lemma;
    const entries = this.entryOf.has(h) ? [this.entryOf.get(h)!] : this.frieze.get(h.lemma) ?? [];
    const forms = entries.flatMap((entry) => entry.headword.split(/,|\s+(?:or|and)\s+|[()]/u).map((part) => part.trim()));
    lemma = forms.find((form) => form && latin.fold(form).replace(/^-/u, "") === h.lemma);
    if (!lemma) {
      this.unmarkedLemmas++;
      lemma = h.variant === "N" || h.variant === "A" || h.upos === "PROPN" ? h.lemma[0]!.toUpperCase() + h.lemma.slice(1) : h.lemma;
    }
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

  /** LASLA's readings of a written form elsewhere in the reader's text, most frequent first. */
  private candidates(form: string): LaslaWord[] {
    return [...(this.attested.get(latin.fold(form))?.values() ?? [])].sort((a, b) => b.count - a.count).map((r) => r.word);
  }

  /**
   * Is a printed word that LASLA spells nearly alike another form than LASLA's word (sunt, LASLA sint; spem, LASLA spe)?
   * It is when LASLA writes the printed form elsewhere in the reader's text, never with that analysis; a form LASLA
   * never writes (maxime, LASLA maxume) is a spelling.
   */
  isOtherWord(surface: string, token: LaslaToken): boolean {
    const readings = this.attested.get(latin.fold(surface));
    if (!readings || token.words.length !== 1) return false;
    const [word] = token.words;
    return ![...readings.values()].some(({ word: other }) =>
      other.lemma === word!.lemma && other.variant === word!.variant && other.upos === word!.upos && other.feats === word!.feats);
  }

  /** A printed word's analysis ids in `table`: LASLA's of its token, or candidates for a reading. */
  wordIds(aligned: AlignedWord, table: AnalysisTable): number[] {
    const { surface, token, match } = aligned;
    this.counts[match]++;
    this.counts.words += token?.words.length ?? 0;
    if (token && match !== "reading") {
      const parts = token.words.length > 1 ? segments(surface, token) : [];
      return token.words.map((word, i) => table.add(this.analysis(word, "e", parts[i])));
    }
    // A different word: its readings elsewhere, or those of its stem plus the enclitic (arvaque = arva + que).
    let ids = this.candidates(surface).map((word) => table.add(this.analysis(word, "a")));
    const enclitic = /^(.+?)(que|ne|ve)$/iu.exec(surface);
    if (!ids.length && enclitic) {
      const [stem] = this.candidates(enclitic[1]!);
      const [clitic] = this.candidates(enclitic[2]!);
      if (stem && clitic) ids = [table.add(this.analysis(stem, "a", enclitic[1]!)), table.add(this.analysis(clitic, "a", enclitic[2]!))];
    }
    if (ids.length) this.counts.candidates++;
    else this.counts.unanalysed++;
    return ids;
  }

  /**
   * Dictionary records for every lemma the analyses use, keyed like the shards: the fold of the lemma as shown (canō →
   * cano, -que → -que), which is LASLA's lemma except for the hyphen of an enclitic. `lewisShort` is the dictionary's
   * XML; a lemma is looked up under LASLA's lemma, else under its VARIANTS, and the record says which headword
   * when Frieze has no entry.
   */
  records(analyses: readonly Analysis[], lewisShort: string): Map<string, DictHit> {
    const laslaLemma = new Map<string, string>();
    for (const [h, lemma] of this.displayLemmas) laslaLemma.set(latin.fold(lemma), h.lemma);
    const keys = new Set(analyses.map((a) => latin.fold(a[0])));
    const candidates = (lemma: string) => [lemma, ...VARIANTS.flatMap(([from, to]) => (from.test(lemma) ? [lemma.replace(from, to)] : []))];
    const wanted = new Set([...keys].flatMap((key) => candidates(laslaLemma.get(key)!)));
    const { entries: parsed, total } = parseLewisShort(lewisShort, (key) => wanted.has(key));
    if (total !== LEWIS_SHORT_ENTRIES) throw new Error(`Lewis and Short has ${total} entries, expected ${LEWIS_SHORT_ENTRIES}`);
    const byKey = new Map<string, LewisShortEntry[]>();
    for (const entry of parsed) for (const key of entry.keys) byKey.set(key, [...byKey.get(key) ?? [], entry]);

    const records = new Map<string, DictHit>();
    for (const key of keys) {
      const lemma = laslaLemma.get(key)!;
      const entries: DictHit["entries"] = {};
      const frieze = this.frieze.get(lemma);
      if (frieze) {
        this.glossEntries.set(key, frieze);
        // Classes open the fitting section only when every homograph found its entry by count.
        const exact = [...this.homographs.values()].filter((h) => h.lemma === lemma && h.count > 0)
          .every((h) => frieze.length === 1 || this.entryOf.get(h)?.count === h.count);
        entries.frieze = friezeArticles(frieze.map((entry) => ({ entry, classes: exact ? [...this.entryClasses.get(entry) ?? []] : [] })));
      }
      const via = candidates(lemma).find((candidate) => byKey.has(candidate));
      if (via !== undefined) {
        const found = byKey.get(via)!;
        this.lewisShortGlosses.set(key, found);
        entries["lewis-short"] = lewisShortArticles(found);
        this.lewisShort.found++;
        if (via !== lemma) this.lewisShort.variant++;
      }
      if (!frieze && via === undefined) continue;
      const listed = via !== undefined && via !== lemma && !frieze ? entries["lewis-short"]![0]!.head : undefined;
      records.set(key, { entries, ...(listed ? { via: listed } : {}) });
    }
    return records;
  }

  /**
   * The lexicon gloss of a lemma (after `records`): Frieze's entry for the reading's word class, else its most frequent;
   * without one, Lewis and Short's.
   */
  glossFor = (lemma: string, morph: string): string => {
    const byCount = [...this.glossEntries.get(latin.fold(lemma)) ?? []].sort((a, b) => b.count - a.count);
    const upos = parseMorph(morph).upos;
    const best = byCount.find((entry) => this.entryClasses.get(entry)?.has(upos)) ?? byCount[0];
    if (best) return friezeGloss(best);
    // Lewis and Short's first translation, from the entry for the reading's word class when one says so.
    const lewisShort = (this.lewisShortGlosses.get(latin.fold(lemma)) ?? []).filter((entry) => entry.gloss);
    return (lewisShort.find((entry) => entry.section.classes?.includes(upos)) ?? lewisShort[0])?.gloss ?? "";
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
