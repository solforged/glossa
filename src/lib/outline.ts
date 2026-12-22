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
  /** How many headings stand over this one; absent at the top. */
  depth?: number;
  /** In a work with headings, a division without one of its own, listed by its opening words. */
  plain?: true;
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
 * - Listed citation levels (e.g. prose chapters, books, discourses): one entry per division, and the headings that
 *   stand between divisions or inside them.
 * - Prose without a listed level: its headings, if it has more than one.
 * - Numbered stichic verse paragraphs (e.g. Aeneid, Homer): one entry per paragraph (first line + opening words).
 * - Uniform short stanzas (<= 4 lines per unit, e.g. Dante tercets, Horace quatrains): omitted; go-to serves them.
 */
export function buildWorkOutline(
  levels: readonly CitationLevel[],
  rows: readonly OutlineRowInput[],
): OutlineItem[] {
  const listedDepth = levels.findIndex((level) => level.list);
  const hasVerse = rows.some((r) => r.firstLine !== undefined);
  // A level's value is a number, with a letter after it (Isthmian 4's 17b) or before it (Boethius's meter m1, prose p1).
  const citation = new RegExp(`^${levels.map(() => "[a-z]?\\d+[a-z]?").join("\\.")}$`);
  const outline: OutlineItem[] = [];

  if (listedDepth >= 0 || !hasVerse) {
    const useOpening = Boolean(levels[listedDepth]?.opening);
    const divisions = new Map<string, OutlineItem>();
    const inside = new Set<OutlineItem>();
    // Headings outside the numbering, in runs that no text breaks: in a run each stands over the next.
    const runs: OutlineItem[][] = [];
    let run: OutlineItem[] | undefined;
    for (const r of rows) {
      const parts = r.id.split(".");
      const division = parts.slice(0, listedDepth + 1).join(".");
      // "h1" is a heading's id, not a first paragraph.
      const numbered = listedDepth >= 0 && citation.test(r.id) && !/^h\d/.test(r.id);
      const opensDivision = numbered && !divisions.has(division);
      let text = r.headText?.trim() ?? "";
      if (opensDivision || text) {
        const num = opensDivision ? parts[listedDepth]! : numbered ? parts[listedDepth + 1] ?? "" : "";
        const item: OutlineItem = { id: r.id, ord: r.ord, num, text };
        if (!text) {
          item.plain = true;
          if (useOpening && r.firstBodyLine) item.text = openingOf(r.firstBodyLine);
        } else {
          // The tagged rubric keeps its printed numeral in the reading view; navigation already shows it as .onum.
          const leadingNum = /^([a-z]?\d+[a-z]?)[.)]?\s+/u.exec(text);
          if (leadingNum && leadingNum[1] === num) item.text = text.slice(leadingNum[0].length);
        }
        outline.push(item);
        if (opensDivision) divisions.set(division, item);
        else if (numbered) inside.add(item);
        else if (run) run.push(item);
        else runs.push(run = [item]);
      }
      if (numbered || r.firstBodyLine !== undefined) run = undefined;
    }
    if (listedDepth < 0 && outline.length < 2) return [];
    // Only beside headings does a division without one stand out.
    if (outline.every((item) => item.plain)) for (const item of outline) delete item.plain;
    // A heading alone is of the lowest rank any run shows (Tektology's "§ 2" under its part, as "§ 1" is).
    const lowest = Math.max(1, ...runs.map((r) => r.length)) - 1;
    for (const item of outline) if (!item.plain) item.depth = inside.has(item) ? lowest + 1 : lowest;
    for (const r of runs) r.forEach((item, i) => item.depth = lowest - r.length + 1 + i);
    for (const item of outline) if (!item.depth) delete item.depth;
    // A listed level below the top restarts its numbers (Kaṭha's vallīs 1–3 in each adhyāya): number by the division.
    if (new Set([...divisions.values()].map((o) => o.num)).size < divisions.size) {
      for (const [division, o] of divisions) o.num = division;
    }
    return outline;
  }

  // Verse works divided by standalone scene/section heading rows (e.g. drama cited continuously by line number).
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]!;
    if (!r.headText || r.firstLine !== undefined) continue;
    let num = "";
    for (let j = i + 1; j < rows.length; j++) {
      const next = rows[j]!;
      if (next.headText && next.firstLine === undefined) break;
      if (next.firstLine !== undefined) {
        num = String(next.firstLine);
        break;
      }
    }
    outline.push({ id: r.id, ord: r.ord, num, text: r.headText });
  }
  if (outline.length) return outline;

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
