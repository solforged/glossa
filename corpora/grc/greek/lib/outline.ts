// A work's contents where its rows are not its divisions (Work.outline): headings written on the rows where parts begin.
import { sourceUnits, type Work } from "../../../../scripts/core/types";

/** [the id of the row a part begins at, what the contents say of it], in order. */
export type Headings = readonly (readonly [cite: string, title: string])[];

/** The number an entry shows, from the row its part begins at and the one the next part does. */
export type Numbering = (work: Work, cite: string, next: string | undefined) => string;

const lineOf = (id: string): number => Number.parseInt(id.slice(id.lastIndexOf(".") + 1), 10);

/** "1–52": the lines a part runs to, in a poem whose rows are cited by line ("40") or book and line ("1.33"). */
export const lineRange: Numbering = (work, cite, next) => {
  if (next !== undefined) return `${lineOf(cite)}–${lineOf(next) - 1}`;
  const unit = sourceUnits(work.rows.at(-1)!, "grc").at(-1)!;
  return `${lineOf(cite)}–${unit.firstLine! + unit.lines.length - 1}`;
};

export function withHeadings(work: Work, headings: Headings, num: Numbering): Work {
  let last = -1;
  const outline = headings.map(([cite, text], i) => {
    const at = work.rows.findIndex((row) => row.id === cite);
    if (at <= last) throw new Error(`${work.slug}: no row ${cite} after the heading before, for "${text}"`);
    last = at;
    return { cite, num: num(work, cite, headings[i + 1]?.[0]), text };
  });
  return { ...work, outline };
}

/** The works, each with its headings if it has any. Every entry of `headings` must name one of them. */
export function outlined(works: readonly Work[], headings: Readonly<Record<string, Headings>>, num: Numbering): Work[] {
  const unknown = Object.keys(headings).filter((slug) => !works.some((work) => work.slug === slug));
  if (unknown.length) throw new Error(`Headings for works not built: ${unknown.join(", ")}`);
  return works.map((work) => (headings[work.slug] ? withHeadings(work, headings[work.slug]!, num) : work));
}

/** The chapter of a prose row cited by [book.]chapter.section; an essay cited by section alone has one per row. */
const chapterOf = (id: string): string => id.split(".").at(-2) ?? id;

/** As `outlined`, for headings written by chapter: each stands on its chapter's first row and shows its number. */
export function outlinedByChapter(works: readonly Work[], headings: Readonly<Record<string, Headings>>): Work[] {
  const cited: Record<string, Headings> = { ...headings };
  for (const work of works) {
    cited[work.slug] &&= cited[work.slug]!.map(([chapter, title]) => {
      const row = work.rows.find((r) => chapterOf(r.id) === chapter);
      if (!row) throw new Error(`${work.slug}: no chapter ${chapter}, for "${title}"`);
      return [row.id, title] as const;
    });
  }
  return outlined(works, cited, (_work, cite) => chapterOf(cite));
}
