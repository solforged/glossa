// Andrew Lang's Aucassin and Nicolete (Project Gutenberg 1578): the sections of the French, verse and prose by turns,
// each after the first opened by a line such as "_Here singeth one_:", their verse indented and their prose in
// paragraphs.
import { typeset } from "./translation";

export interface EnglishSection {
  verse: boolean;
  /** The stanzas of a verse section as its lines, or one paragraph of prose each. */
  blocks: string[][];
}

const OPENING = /^(?:So say|So speak|Then say|Then speak|Here speak|_?Here (?:one )?sing)[^\n]*$/u;

export function parseLang(source: string): EnglishSection[] {
  const body = source.replace(/\r/gu, "").split("THE SONG-STORY OF AUCASSIN AND NICOLETE")[1]?.split("\nNOTES\n")[0];
  if (!body) throw new Error("Lang: no song-story");
  // The first section is sung and follows the title without an opening line.
  const sections: EnglishSection[] = [{ verse: true, blocks: [] }];
  for (const paragraph of body.split(/\n\s*\n/u)) {
    const text = paragraph.trim();
    if (!text || text === "'Tis of Aucassin and Nicolete.") continue;
    if (OPENING.test(text)) {
      sections.push({ verse: text.includes("sing"), blocks: [] });
      continue;
    }
    const section = sections.at(-1)!;
    const lines = paragraph.split("\n").map((line) => line.trim().replace(/_/gu, "")).filter(Boolean);
    // Prose lines break compounds at their hyphen ("tip-" | "toe").
    section.blocks.push((section.verse ? lines : [lines.join(" ").replace(/(?<=\p{L}-) (?=\p{L})/gu, "")]).map(typeset));
  }
  return sections;
}

/**
 * Where a paragraph of the French and one of Lang's do not stand one to one, by section: [first French paragraph, how
 * many of them, how many of Lang's].
 */
const MERGED: Readonly<Record<number, readonly (readonly [at: number, french: number, english: number])[]>> = {
  2: [[1, 4, 1]], 4: [[5, 2, 1]], 8: [[1, 2, 1]], 10: [[1, 2, 1], [5, 2, 1], [19, 1, 2]], 12: [[1, 2, 1], [3, 2, 1]],
  18: [[1, 2, 1], [11, 2, 1]], 20: [[1, 3, 1]], 24: [[1, 3, 1]], 28: [[1, 2, 2], [5, 1, 2]], 32: [[1, 2, 1]],
  34: [[1, 2, 1]], 36: [[1, 2, 1]], 38: [[3, 1, 2]], 40: [[9, 2, 1]],
};

/** A prose section's rows: the French paragraphs (from 0) and Lang's that stand beside each other. */
export function paragraphRows(n: number, french: number, english: number): { from: number; fr: number; en: [number, number] }[] {
  const merged = new Map((MERGED[n] ?? []).map(([at, fr, en]) => [at - 1, [fr, en] as const]));
  const rows: { from: number; fr: number; en: [number, number] }[] = [];
  let e = 0;
  for (let f = 0; f < french;) {
    const [fr, en] = merged.get(f) ?? [1, 1];
    rows.push({ from: f, fr, en: [e, e + en] });
    f += fr;
    e += en;
  }
  if (e !== english) throw new Error(`section ${n}: ${french} paragraphs take ${e} of Lang's ${english}`);
  return rows;
}
