// Print faults of the French transcriptions, put right in the built rows and notes: the tagged source text is pinned.
import type { Work } from "../../scripts/core/types";

/** Misprints by work and row or note id: each `wrong` is found within one piece of text and replaced. */
export type PrintFixes = Readonly<Record<string, readonly [wrong: string, right: string]>>;

/** The ordinal sign of "1o", "2o", "in-4o", which the transcriptions write as the letter o. */
const ordinals = (text: string): string => text.replace(/(\d)o(?![\p{L}\p{N}])/gu, "$1º");

export function correctPrint(works: Work[], fixes: PrintFixes): Work[] {
  const unused = new Set(Object.keys(fixes));
  for (const work of works) {
    const correct = (id: string, text: string): string => {
      const key = `${work.slug} ${id}`;
      const fix = fixes[key];
      if (fix && text.includes(fix[0])) {
        unused.delete(key);
        text = text.replace(fix[0], fix[1]);
      }
      return ordinals(text);
    };
    for (const row of work.rows) {
      for (const units of Object.values(row.sides)) {
        for (const unit of units) {
          if (!("lines" in unit)) continue;
          for (const line of unit.lines) {
            if (typeof line === "string") continue;
            for (let i = 0; i < line.length; i++) {
              const piece = line[i]!;
              if (typeof piece !== "string") {
                piece[0] = ordinals(piece[0]);
                continue;
              }
              // "etc.." : the abbreviation's own period closes the sentence.
              const before = line[i - 1];
              const doubled = typeof before === "object" && before[0].endsWith("etc.") && /^\.(?!\.)/u.test(piece);
              const text = correct(row.id, doubled ? piece.slice(1) : piece);
              if (text) line[i] = text;
              else line.splice(i--, 1);
            }
          }
          unit.lines = unit.lines.map((line) => (typeof line === "string" ? correct(row.id, line) : line)) as typeof unit.lines;
        }
      }
    }
    for (const [id, note] of Object.entries(work.notes ?? {})) work.notes![id] = correct(id, note);
  }
  if (unused.size) throw new Error(`Print fixes that match nothing: ${[...unused].join(", ")}`);
  return works;
}
