// Work-outline builder for the offline app's worker (app/src/db.worker.ts) and the pack build. Zero DOM or SQLite
// dependencies.
import type { CitationLevel } from "../sites/types";

export interface OutlineRowInput {
  id: string;
  ord: number;
  headText?: string;
  firstBodyLine?: string;
  firstLine?: number;
  lineCount?: number;
}

export interface OutlineItem {
  id: string;
  ord: number;
  num: string;
  text: string;
}

const TRAILING_PUNCT = /[\s,.;:!?"“”‘’—–،؛؟-]+$/u;

export function openingWords(line: string): string {
  return line.trim().split(/\s+/).slice(0, 3).join(" ").replace(TRAILING_PUNCT, "");
}

/** A division without a heading is listed by its first three words, or first 12 non-punctuation characters in unspaced scripts. */
export function openingOf(line: string): string {
  return /\s/u.test(line.trim())
    ? openingWords(line)
    : [...line.replace(/[\p{P}\s]/gu, "")].slice(0, 12).join("");
}

/**
 * Builds outline entries for a work:
 * - Listed citation levels (e.g. prose chapters, books, discourses): one entry per division.
 * - Numbered stichic verse paragraphs (e.g. Aeneid, Homer): one entry per paragraph (first line + opening words).
 * - Uniform short stanzas (<= 4 lines per unit, e.g. Dante tercets, Horace quatrains): omitted; go-to serves them.
 */
export function buildWorkOutline(
  levels: readonly CitationLevel[],
  rows: readonly OutlineRowInput[],
): OutlineItem[] {
  const listedDepth = levels.findIndex((level) => level.list);
  // A level's value is a number, with a letter after it (Isthmian 4's 17b) or before it (Boethius's meter m1, prose p1).
  const citation = new RegExp(`^${levels.map(() => "[a-z]?\\d+[a-z]?").join("\\.")}$`);
  const outline: OutlineItem[] = [];

  if (listedDepth >= 0) {
    const seen = new Set<string>();
    const useOpening = Boolean(levels[listedDepth]?.opening);
    for (const r of rows) {
      const parts = r.id.split(".");
      const division = parts.slice(0, listedDepth + 1).join(".");
      if (!citation.test(r.id) || seen.has(division)) continue;
      seen.add(division);
      let text = r.headText?.trim() ?? "";
      if (!text && useOpening && r.firstBodyLine) {
        text = openingOf(r.firstBodyLine);
      }
      // The tagged rubric keeps its printed numeral in the reading view; navigation already shows it as .onum.
      const leadingNum = /^([a-z]?\d+[a-z]?)[.)]?\s+/u.exec(text);
      if (leadingNum && leadingNum[1] === parts[listedDepth]) text = text.slice(leadingNum[0].length);
      outline.push({ id: r.id, ord: r.ord, num: parts[listedDepth]!, text });
    }
    return outline;
  }

  let maxLines = 0;
  const candidates: OutlineItem[] = [];
  for (const r of rows) {
    if (r.firstLine === undefined) continue;
    if ((r.lineCount ?? 0) > maxLines) maxLines = r.lineCount ?? 0;
    candidates.push({
      id: r.id,
      ord: r.ord,
      num: String(r.firstLine),
      text: openingWords(r.firstBodyLine ?? ""),
    });
  }
  if (maxLines > 4) outline.push(...candidates);
  return outline;
}
