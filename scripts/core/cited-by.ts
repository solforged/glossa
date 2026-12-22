// The reverse of the links in translators' notes: what the notes of every built reader cite, listed on the cited work
// for the reader to mark ("Quoted by Pl. Resp. 3.386d"), with the hand-made pairs (pairs.ts) listed on both sides.
// Built at pack time with the finder the app links with.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { formatCite, type CiteWork } from "../../src/lib/cite";
import { CITED_BY, htmlText, noteCitations, resolveCitation, type Citation, type CitedBy, type CiteReader } from "../../src/lib/citelinks";
import { READERS, type ReaderId } from "../../src/sites/registry";
import type { ReaderSite } from "../../src/sites/types";
import { corpusDir, ROOT } from "./outputs";
import { citeHoldings } from "./pack";
import { PAIRS } from "./pairs";
import { sourceUnits, textUnits, type Row, type SourceUnit, type Work } from "./types";

interface From {
  readerId: string;
  slug: string;
  cite: string;
}

interface Ref {
  citation: Citation;
  from: From & { words: string[] };
}

/** A mark to set at `cite` of a work: the passage it points to, and what it says of it where that is written by hand. */
interface Mark {
  cite: string;
  from: From & { words?: string[] };
  says?: string;
}

const fold = (word: string): string => word.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}]/gu, "");

const wordsOf = (lines: SourceUnit["lines"]): string[] =>
  lines.flatMap((line) => line.flatMap((piece) => (typeof piece === "string" ? [] : [fold(piece[0])])));

const triples = (words: readonly string[]): Set<string> =>
  new Set(words.slice(2).map((word, i) => `${words[i]} ${words[i + 1]} ${word}`));

/** Where `cite` stands in a work: its row, the numbered line when it names one, and the words there. */
function place(work: Work, side: string, cite: string, levels: CiteWork["levels"]): { row: Row; line?: number; words: string[] } | undefined {
  const whole = (row: Row | undefined) => row && { row, words: sourceUnits(row, side).flatMap((u) => wordsOf(u.lines)) };
  const found = work.rows.find((r) => r.id === cite || r.holds?.includes(cite)) ?? work.rows.find((r) => r.id.startsWith(`${cite}.`));
  if (found) return whole(found);
  const book = cite.slice(0, cite.lastIndexOf(".") + 1);
  const n = Number(cite.slice(book.length));
  // A work printed a chapter to a row keeps the later sections there.
  if (book && levels.at(-1)!.name === "Section") {
    const chapter = work.rows.find((r) => r.id === `${book}1`);
    if (chapter) return whole(chapter);
  }
  for (const row of work.rows) {
    if (book && !row.id.startsWith(book)) continue;
    for (const unit of sourceUnits(row, side)) {
      if (unit.firstLine !== undefined && n >= unit.firstLine && n < unit.firstLine + unit.lines.length) {
        return { row, line: n, words: wordsOf([unit.lines[n - unit.firstLine]!]) };
      }
    }
  }
  return whole(work.rows.find((r) => r.id.startsWith(cite) && /^[a-z]$/.test(r.id.slice(cite.length))));
}

/** Each cited work's `CITED_BY` note, keyed "reader/work", from the notes of every reader with generated data. */
export async function citedByNotes(): Promise<Map<string, string>> {
  const sites: { id: ReaderId; site: ReaderSite }[] = [];
  for (const id of Object.keys(READERS) as ReaderId[]) {
    if (!existsSync(join(ROOT, "generated", id, "data", "works"))) continue;
    // The reader's module is picked at run time from the registry, as in scripts/pack.ts.
    const { site } = (await import(join(corpusDir(id), "site.ts"))) as { site: ReaderSite };
    sites.push({ id, site });
  }
  const library: CiteReader[] = sites.map(({ id, site }) => ({ id, works: site.works }));
  const workPath = (id: string, slug: string) => join(ROOT, "generated", id, "data", "works", `${slug}.json`);
  const sourceOf = new Map(sites.map(({ id, site }) => [id as string, site.sides.find((s) => s.role === "source")!.id]));

  const held = new Map<string, CiteWork[]>();
  const refs: Ref[] = [];
  for (const { id, site } of sites) {
    const source = sourceOf.get(id)!;
    const translations = site.sides.filter((s) => s.role === "translation").map((s) => s.id);
    const works: CiteWork[] = [];
    held.set(id, works);
    for (const info of site.works) {
      if (!existsSync(workPath(id, info.slug))) continue;
      const work = (await Bun.file(workPath(id, info.slug)).json()) as Work;
      works.push({ slug: info.slug, abbr: info.abbr, title: info.title, english: info.english, ...citeHoldings(work, info, source, translations) });
      for (const row of work.rows) {
        const keys = translations.flatMap((side) => textUnits(row, side).flatMap((unit) => unit.notes ?? []));
        const found = keys.flatMap((key) => noteCitations(htmlText(work.notes[key]!), id, info.slug, library));
        if (!found.length) continue;
        const from = { readerId: id, slug: info.slug, cite: row.id, words: sourceUnits(row, source).flatMap((u) => wordsOf(u.lines)) };
        for (const citation of found) refs.push({ citation, from });
      }
    }
  }

  const marks = new Map<string, { readerId: string; slug: string; marks: Mark[] }>();
  const mark = (readerId: string, slug: string, at: Mark) => {
    const key = `${readerId}/${slug}`;
    let group = marks.get(key);
    if (!group) marks.set(key, group = { readerId, slug, marks: [] });
    group.marks.push(at);
  };
  // Pairs go first, so that a note on the same two places adds nothing to one.
  const built = (readerId: string, slug: string) => held.get(readerId)?.some((w) => w.slug === slug);
  for (const { a, b, aSays, bSays } of PAIRS) {
    if (!built(a[0], a[1]) || !built(b[0], b[1])) continue;
    mark(a[0], a[1], { cite: a[2], from: { readerId: b[0], slug: b[1], cite: b[2] }, says: aSays });
    mark(b[0], b[1], { cite: b[2], from: { readerId: a[0], slug: a[1], cite: a[2] }, says: bSays });
  }
  for (const { citation, from } of refs) {
    const target = resolveCitation(citation, held.get(citation.reader) ?? []);
    // A note citing its own work is a cross-reference, not a quotation of it.
    if (!target || (citation.reader === from.readerId && target.work.slug === from.slug)) continue;
    mark(citation.reader, target.work.slug, { cite: target.cite, from });
  }

  const notes = new Map<string, string>();
  for (const [key, group] of marks) {
    const { readerId, slug } = group;
    const work = (await Bun.file(workPath(readerId, slug)).json()) as Work;
    const levels = held.get(readerId)!.find((w) => w.slug === slug)!.levels;
    const rows: Record<string, CitedBy[]> = {};
    const seen = new Set<string>();
    for (const { from, cite, says } of group.marks) {
      const there = place(work, sourceOf.get(readerId)!, cite, levels);
      if (!there) {
        if (says) throw new Error(`pairs.ts: ${key} has no ${cite}`);
        continue;
      }
      const once = `${there.row.id}\0${there.line}\0${from.readerId}/${from.slug}\0${from.cite}`;
      if (seen.has(once)) continue;
      seen.add(once);
      let prefix = says;
      if (!prefix) {
        const theirs = triples(there.words);
        prefix = [...triples(from.words!)].some((t) => theirs.has(t)) ? "Quoted by" : "Cited in a note to";
      }
      const printed = formatCite(held.get(from.readerId)!.find((w) => w.slug === from.slug)!, from.cite);
      (rows[there.row.id] ??= []).push({
        ...(there.line === undefined ? {} : { line: there.line }),
        readerId: from.readerId, slug: from.slug, cite: from.cite,
        label: `${prefix} ${printed}`,
      });
    }
    notes.set(key, JSON.stringify(rows));
  }
  return notes;
}

/** Adds each work's `CITED_BY` note to the built works of reader `id` before they are packed. */
export function addCitedBy(id: string, works: readonly Work[], notes: ReadonlyMap<string, string>): void {
  for (const work of works) {
    const note = notes.get(`${id}/${work.slug}`);
    if (note) work.notes[CITED_BY] = note;
  }
}
