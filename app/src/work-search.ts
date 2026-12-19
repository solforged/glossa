import { citeKey } from "../../src/lib/cite";
import type { CatalogCollection, CatalogWork } from "../../src/lib/pack-codec";
import { seriesFor } from "./series";

interface SearchReader {
  id: string;
  shortName: string;
  works: readonly CatalogWork[];
  collections?: readonly Pick<CatalogCollection, "title" | "works">[];
}

interface WorkRow {
  reader: SearchReader;
  work: CatalogWork;
  titleKey: string;
  text: string;
  series?: WorkSeries;
}

export interface WorkSeries {
  reader: SearchReader;
  title: string;
  unit: string;
  byline: string;
  titleKey: string;
  text: string;
  parts: { number: string; label: string; work: CatalogWork }[];
}

export interface WorkIndex {
  rows: WorkRow[];
  series: WorkSeries[];
}

/** Built once per open palette. Keep the original work for every result, including the first
 * available division of a multi-chapter volume. No links are synthesized from book numbers. */
export function indexWorks(readers: readonly SearchReader[]): WorkIndex {
  const rows: WorkRow[] = [];
  const series: WorkSeries[] = [];
  for (const reader of readers) {
    const collections = new Map<string, string>();
    for (const c of reader.collections ?? []) for (const w of c.works) collections.set(w.slug, c.title);
    const groups = new Map<string, WorkSeries>();
    for (const work of reader.works) {
      const titleKey = citeKey(work.title);
      const row: WorkRow = { reader, work, titleKey, text: `${titleKey} ${citeKey(`${work.english} ${work.abbr}`)}` };
      rows.push(row);
      const division = seriesFor(reader.id, work.slug);
      if (!division) continue;
      const { title, part, unit } = division;
      const collection = collections.get(work.slug);
      let group = groups.get(title);
      if (!group) {
        const author = unit === "volume" ? reader.shortName : collection ?? "";
        const byline = author && author !== title && author !== reader.shortName ? `${author} · ${reader.shortName}` : reader.shortName;
        const stem = work.slug.replace(/-\d+(?:-\d+)?[ab]?$/, "").replaceAll("-", " ");
        const abbr = work.abbr.replace(/\s[\d.]+$/, "");
        const text = citeKey(`${title} ${author} ${unit}s ${unit === "volume" ? "tome" : `${stem} ${abbr}`}`);
        group = { reader, title, unit, byline, titleKey: citeKey(title), text, parts: [] };
        groups.set(title, group);
        series.push(group);
      }
      row.series = group;
      if (unit === "volume" && group.parts.some(p => p.number === part)) continue;
      const tome = unit === "volume" && /^Mich\. ([IVX]+)\b/.exec(work.abbr);
      const label = unit !== "volume" ? work.title
        : tome ? `${title} · Tome ${tome[1]}`
        : collection && collection !== title ? collection : `${title}, volume ${part}`;
      group.parts.push({ number: part, label, work });
    }
  }
  const order = new Intl.Collator("en", { numeric: true });
  for (const group of series) group.parts.sort((a, b) => order.compare(a.number, b.number));
  return { rows, series };
}

/** A title selects a work. A division number selects only that part (not every number
 * containing it); words from a chapter title or synopsis still find the individual row. */
export function searchWorks(index: WorkIndex, query: string) {
  const key = citeKey(query);
  const tokens = (key || query).split(" ");
  const groups = index.series.filter(s => tokens.every(t => s.text.includes(t)));
  const featured = groups.find(s => key === s.titleKey) ?? (groups.length === 1 && key.length > 2 ? groups[0] : undefined);
  const named = /^(.+?) (\d+(?: \d+)?[ab]?)$/.exec(key);
  const tome = /\btome [ivxlcdm]+$/.exec(key);
  const number = named?.[2]?.replace(" ", ".").toUpperCase();
  const direct: { reader: SearchReader; work: CatalogWork; label: string }[] = [];
  const matched = new Set(groups);
  if (named || tome) {
    const prefix = (named?.[1] ?? key.slice(0, tome!.index)).split(" ").filter(t => t && t !== "·");
    for (const group of index.series) {
      if (matched.has(group) || !prefix.every(t => group.text.includes(t))) continue;
      if (tome && group.unit !== "volume") continue;
      // A missing book 1 must not turn into a search for books 10–19.
      matched.add(group);
      const part = group.parts.find(p => tome ? citeKey(p.label).endsWith(tome[0]) : p.number === number);
      if (part) direct.push({ reader: group.reader, work: part.work, label: part.label });
    }
  }
  const rows: WorkRow[] = [];
  for (const row of index.rows) {
    if (row.series && matched.has(row.series)) continue;
    if (key === row.titleKey) direct.push({ reader: row.reader, work: row.work, label: row.work.title });
    else if (tokens.every(t => row.text.includes(t))) rows.push(row);
  }
  return { featured, groups, direct, rows };
}
