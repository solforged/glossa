// The names a reader's word panel explains (its names.ts): who or what each is, what it does in these texts and where
// its story is told, in one or two plain sentences. A line opens with a short identification, which serves as the name's
// gloss; cited places follow in parentheses, written as the reader prints them ("(Vsp 25; Rm 1)"), so that they link.

import type { Article } from "../../src/lib/dict";
import { esc } from "./html";
import { sourceUnits, type Analysis, type Work } from "./types";

/** Every name used this often has a line, unless the reader sets another count. */
const MIN_TOKENS = 3;

/** Where an identification ends: before the first cited place, or at a full stop that is no abbreviation's. */
const IDENTIFIED = /\s\((?=[^()]*\d)|(?<!\b(?:St|Mt|c|ca|b|d|cf|vs))\.(?=\s+[\p{Lu}“]|$)/u;

/** A line's identification of the name. */
export const identification = (line: string): string => line.split(IDENTIFIED, 1)[0]!.replace(/[;,:\s]+$/u, "");

/**
 * A line as the sense of a names entry. The panel shows all of it; the brief gloss stops at the identification, since
 * entry-html leaves a "gloss-count" span out of it.
 */
export function nameSense(line: string): string {
  const head = identification(line);
  const rest = line.slice(head.length);
  // A full stop alone needs no hiding: the brief gloss drops it.
  return rest === "." ? esc(line) : `${esc(head)}<span class="gloss-count">${esc(rest)}</span>`;
}

/**
 * Counts the names in works as they come, for a build that does not hold them all at once. `isName` says which analyses
 * are names, for annotation that has no PROPN. A written form is read by its first analysis, unless `everyWord` says
 * that its analyses are the words it joins, any of which may be a name.
 */
export function nameTally(
  side: string, isName: (analysis: Analysis) => boolean = (analysis) => analysis[1].startsWith("PROPN"), everyWord = false,
) {
  const used = new Map<string, { tokens: number; works: Set<string> }>();
  return {
    add(work: Work): void {
      for (const row of work.rows) for (const unit of sourceUnits(row, side)) for (const line of unit.lines) for (const piece of line) {
        if (typeof piece === "string") continue;
        for (const id of everyWord ? piece[1] : piece[1].slice(0, 1)) {
          const analysis = work.analyses[id]!;
          if (!isName(analysis)) continue;
          let name = used.get(analysis[0]);
          if (!name) used.set(analysis[0], name = { tokens: 0, works: new Set() });
          name.tokens++;
          name.works.add(work.slug);
        }
      }
    },
    /**
     * The name entries for a reader's shards by folded lemma: each described name with the works that use it. Throws on
     * a name used `minTokens` times without a line and on a line whose name no word has.
     */
    articles(names: Readonly<Record<string, string>>, fold: (word: string) => string, minTokens = MIN_TOKENS): Map<string, Article[]> {
      const missing = [...used].filter(([lemma, name]) => name.tokens >= minTokens && !Object.hasOwn(names, lemma));
      if (missing.length) throw new Error(`Names without a line in names.ts: ${missing.map(([lemma]) => lemma).join(", ")}`);
      const articles = new Map<string, Article[]>();
      const unused: string[] = [];
      for (const [lemma, line] of Object.entries(names)) {
        const name = used.get(lemma);
        if (!name) {
          unused.push(lemma);
          continue;
        }
        const article: Article = { head: lemma, works: [...name.works], sections: [{ senses: [{ gloss: nameSense(line) }] }] };
        const key = fold(lemma);
        articles.set(key, [...articles.get(key) ?? [], article]);
      }
      if (unused.length) throw new Error(`names.ts describes names that no word has: ${unused.join(", ")}`);
      return articles;
    },
  };
}

/** `nameTally` over works a build holds at once. */
export function nameArticles(
  names: Readonly<Record<string, string>>, works: readonly Work[], side: string, fold: (word: string) => string,
  minTokens?: number, isName?: (analysis: Analysis) => boolean, everyWord?: boolean,
): Map<string, Article[]> {
  const tally = nameTally(side, isName, everyWord);
  for (const work of works) tally.add(work);
  return tally.articles(names, fold, minTokens);
}
