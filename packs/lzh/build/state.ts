// What a Classical Chinese reader's build learns from its tokens, whichever way they were tagged: each lemma's
// morphologies and, where the Kyoto University Treebank annotated the token, its English gloss, and the dictionary
// records and the lexicon's short glosses built from them.
import type { DictHit } from "../../../src/lib/dict";
import { parseMorph } from "../../../src/lib/morph";
import type { AnalysisTable } from "../../../scripts/core/analyses";
import type { WordPiece } from "../../../scripts/core/types";
import { describeMorph, glossText } from "../morph";
import { fold } from "../spelling";
import { dictionaryRecord, firstPinyin, type LemmaUse, type Lookups } from "./dictionary";
import { kyotoMorph, type MorphToken } from "./morph";

const stripHtml = (html: string): string =>
  html.replace(/<[^>]+>/gu, "").replace(/&amp;/gu, "&").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/\s+/gu, " ").trim();

const shorten = (text: string, max = 72): string => (text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`);

/** The lexicon gloss's reading: the one the morphology gives its word, else the dictionary's first. */
function glossReading(morph: string, record: DictHit | undefined): string | undefined {
  return parseMorph(morph).feats.Pinyin?.[0] ?? (record?.reading ? firstPinyin(record.reading) : undefined);
}

/** Short lexicon gloss: pinyin + Unihan summary for single characters (or Wiktionary sense for compounds). */
function shortChineseGloss(lemma: string, morph: string, records: ReadonlyMap<string, DictHit>, lookups: Lookups): string {
  const record = records.get(fold(lemma));
  const upos = parseMorph(morph).upos;
  const pinyin = glossReading(morph, record);
  const reading = pinyin ? `${pinyin} · ` : "";
  const unihanDef = lookups.unihan.get(lemma)?.definition?.replace(/;\s*Kangxi radical \d+/gu, "").trim();
  if (unihanDef) return `${reading}${shorten(unihanDef)}`;
  const sections = record?.entries.wiktionary?.[0]?.sections ?? [];
  const preferred = sections.find((s) => s.classes?.includes(upos)) ?? sections[0];
  const rawWikt = preferred?.senses?.[0]?.gloss;
  if (rawWikt) {
    const cleaned = stripHtml(rawWikt).replace(/^\([^)]+\)\s*/u, "");
    if (cleaned) return `${reading}${shorten(cleaned)}`;
  }
  return reading.replace(/ · $/u, "");
}

/** The lemmas of every text a reader builds, with the morphologies and treebank glosses they were tagged with. */
export class LemmaState {
  /** Morphologies already checked for English labels. */
  readonly labelled = new Set<string>();
  readonly uses = new Map<string, LemmaUse>();

  private bump(map: Map<string, Map<string, number>>, upos: string, key: string): void {
    const counts = map.get(upos) ?? new Map<string, number>();
    counts.set(key, (counts.get(key) ?? 0) + 1);
    map.set(upos, counts);
  }

  /**
   * The analysis of a token: `lemma` (the pack's fold of it is what the reader shows) with the token's tag as UD
   * morphology. A token with a Kyoto gloss adds it to the lemma's treebank glosses.
   */
  analysisFor(lemma: string, token: MorphToken, table: AnalysisTable): number {
    const shown = fold(lemma);
    const morph = kyotoMorph(token, shown);
    if (!this.labelled.has(morph)) {
      describeMorph(morph); // Throws on any unlabelled word class, feature, value, class or gloss code.
      this.labelled.add(morph);
    }
    let use = this.uses.get(shown);
    if (!use) this.uses.set(shown, use = { lemma: shown, morphs: new Map() });
    this.bump(use.morphs, token.upos, morph);
    return table.add([shown, morph, "e"]);
  }

  /** A token as a word of the text: its analysis and, where its sense was settled, what it means there. */
  word(lemma: string, token: MorphToken, table: AnalysisTable): WordPiece {
    const analyses = [this.analysisFor(lemma, token, table)];
    return token.contextGloss ? [token.form, analyses, 0, token.contextGloss] : [token.form, analyses];
  }

  /** Every character of every lemma, for Unihan's lookup. */
  characters(): Set<string> {
    return new Set([...this.uses.keys()].flatMap((lemma) => [...lemma]));
  }

  buildDictionary(lookups: Lookups): { records: Map<string, DictHit>; coverage: { wiktionary: number; unihan: number; reading: number } } {
    const records = new Map<string, DictHit>();
    const coverage = { wiktionary: 0, unihan: 0, reading: 0 };
    for (const use of this.uses.values()) {
      const record = dictionaryRecord(use, lookups);
      records.set(fold(use.lemma), record);
      if (record.entries.wiktionary) coverage.wiktionary++;
      if (record.entries.unihan) coverage.unihan++;
      if (record.reading) coverage.reading++;
    }
    return { records, coverage };
  }

  /**
   * The lexicon's gloss for a lemma as a word class: the treebank's most frequent gloss for the class where a treebank
   * text has tagged it, with the pinyin of that sense; else pinyin with Unihan's definition or Wiktionary's first sense.
   */
  glossFor(lemma: string, morph: string, records: ReadonlyMap<string, DictHit>, lookups: Lookups): string {
    const glosses = new Map<string, { count: number; morph: string }>();
    for (const [tagged, count] of this.uses.get(lemma)?.morphs.get(parseMorph(morph).upos) ?? []) {
      const gloss = parseMorph(tagged).feats.Gloss?.[0];
      if (!gloss) continue;
      glosses.set(gloss, { count: (glosses.get(gloss)?.count ?? 0) + count, morph: tagged });
    }
    if (!glosses.size) return shortChineseGloss(lemma, morph, records, lookups);
    const [gloss, sense] = [...glosses].sort((a, b) => b[1].count - a[1].count)[0]!;
    const pinyin = glossReading(sense.morph, records.get(fold(lemma)));
    return `${pinyin ? `${pinyin} · ` : ""}${glossText(gloss).text}`;
  }
}
