import type { CheerioAPI } from "cheerio";
import { AnalysisTable } from "../../../scripts/core/analyses";
import type { Piece, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import { renderNote } from "./note-html";
import type { Tome } from "./sources";
import { isTranscriberNoteCall, type extractVolume } from "./volume";
import { esc } from "../../../scripts/core/html";

interface Draft { id: number; en: string; note?: string }
type Headings = Readonly<Partial<Record<string, readonly string[]>>>;

interface Alignment {
  tome: Tome;
  volume: ReturnType<typeof extractVolume>;
  /** The site's divisions of this tome: every drafted section, in print order. */
  siteSlugs: readonly string[];
  drafts: ReadonlyMap<string, unknown>;
  frenchHeadings: Headings;
  englishHeadings: Headings;
  noteCalls: readonly string[];
  /** Notes without a call in the transcription, by number, with the division whose first row shows them. */
  uncalledNotes?: Readonly<Record<string, string>>;
  frenchNotes: ReadonlyMap<string, string[]>;
  englishNotes: string;
  /** A French line as pieces; `annotated` in the passages that carry contextual notes. */
  pieces: (line: string, table: AnalysisTable, annotated: boolean) => Piece[];
}

const nonempty = (s: unknown): s is string => typeof s === "string" && !!s.trim();
const numbers = (s: string) => Array.from(s.matchAll(/\[(\d+)\]/gu), m => m[1]!);
const sameOrder = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((s, i) => s === b[i]);

/** Read numbered calls, not the printed page-and-note cross-reference that also links to note 139. */
export function extractNoteCalls($: CheerioAPI, prefix: "footnote" | "note" = "footnote"): string[] {
  const markers = new Set($(`[id^="${prefix}tag"], [name^="${prefix}tag"]`).toArray());
  const calls: string[] = [];
  for (const link of $(`a[href^="#${prefix}"]:not([href^="#${prefix}tag"])`).toArray()) {
    const href = $(link).attr("href")!;
    const label = $(link).text().trim();
    if (href === "#footnote139" && label === "1") continue;
    const marker = $(link).prev("a");
    // Tome XVII calls two transcriber's notes; they are not printed text.
    if (isTranscriberNoteCall(link)) {
      const tag = `footnotetag${href.slice("#footnote".length)}`;
      if (marker.attr("id") !== tag || marker.attr("name") !== tag || !markers.delete(marker[0]!)) {
        throw new Error(`Malformed transcriber's note call: ${href}`);
      }
      continue;
    }
    const n = new RegExp(`^#${prefix}([1-9]\\d*)$`, "u").exec(href)?.[1];
    const name = marker.attr("name");
    if (!n || label !== `[${n}]` || (marker.attr("id") ?? name) !== `${prefix}tag${n}` ||
        (name !== undefined && name !== `${prefix}tag${n}`) || !markers.delete(marker[0]!)) {
      throw new Error(`Malformed French note call: ${href} (${label})`);
    }
    calls.push(n);
  }
  if (markers.size) throw new Error("Unpaired French note-call anchor");
  return calls;
}

function parseNoteDrafts(json: string): Map<string, string[]> {
  const data: unknown = JSON.parse(json);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Expected an object of English note drafts");
  // JSON.parse drops repeated keys. Scan complete JSON string tokens (including escapes),
  // so colons or escaped quotes inside a note cannot be mistaken for another key.
  const notes = new Map<string, string[]>();
  for (const [, token, colon] of json.matchAll(/("(?:[^"\\]|\\.)*")(\s*:)?/gu)) {
    if (!colon) continue;
    const n: string = JSON.parse(token!);
    if (notes.has(n)) throw new Error(`Duplicate English note ${n}`);
    const blocks = (data as Record<string, unknown>)[n];
    if (!Array.isArray(blocks) || !blocks.length || !blocks.every(nonempty)) {
      throw new Error(`English note ${n}: expected an array of nonempty blocks`);
    }
    notes.set(n, blocks);
  }
  return notes;
}

/**
 * Pair a tome's drafted sections with the French. A section without a draft is not published, but its
 * note calls are still checked; English notes must belong to published sections.
 */
export function align({ tome, volume, siteSlugs, drafts, frenchHeadings, englishHeadings, noteCalls, uncalledNotes = {}, frenchNotes, englishNotes, pieces }: Alignment): Work[] {
  const slugs = volume.map(s => s.slug);
  const sections = new Set(slugs);
  for (const slug of drafts.keys()) {
    if (!sections.has(slug)) throw new Error(`Orphan draft section: ${slug}`);
  }
  const drafted = slugs.filter(slug => drafts.has(slug));
  if (!sameOrder(drafted, siteSlugs)) {
    throw new Error(`Site sections must match the drafted sections in print order: expected ${drafted.join(", ")}; got ${siteSlugs.join(", ")}`);
  }
  for (const slug of Object.keys(englishHeadings)) {
    if (!drafts.has(slug) || !Object.hasOwn(frenchHeadings, slug)) throw new Error(`Orphan English heading section: ${slug}`);
  }
  for (const [n, slug] of Object.entries(uncalledNotes)) {
    if (!sections.has(slug) || !frenchNotes.has(n) || noteCalls.includes(n)) throw new Error(`Uncalled note ${n}: expected a printed note without a call, shown in a division`);
  }
  const translated = parseNoteDrafts(englishNotes);
  for (const n of translated.keys()) {
    if (!frenchNotes.has(n)) throw new Error(`Orphan English note ${n}`);
  }

  let nextCall = 0;
  const called = new Set<string>();
  const rendered = new Set<string>();
  // extractVolume preserves the bracketed labels, but not the anchors. Check their
  // sequence against the actual links so bare printed numerals cannot become calls.
  const call = (n: string, where: string) => {
    if (noteCalls[nextCall++] !== n) throw new Error(`${where}: [${n}] does not match the French note-call anchors`);
    if (called.has(n)) throw new Error(`${where}: duplicate call to note ${n}`);
    called.add(n);
  };
  const works: Work[] = [];
  for (const { slug, rows } of volume) {
    const draftRows = drafts.get(slug);
    if (!drafts.has(slug)) {
      for (const { fr } of rows) for (const n of numbers(fr)) call(n, slug);
      for (const [n, host] of Object.entries(uncalledNotes)) if (host === slug) called.add(n);
      continue;
    }
    if (!Array.isArray(draftRows) || draftRows.length !== rows.length) {
      throw new Error(`${slug}: expected ${rows.length} draft rows, found ${Array.isArray(draftRows) ? draftRows.length : "no array"}`);
    }
    const frHead = frenchHeadings[slug] ?? [];
    const enHead = englishHeadings[slug] ?? [];
    if (frHead.length !== enHead.length || !enHead.every(nonempty)) {
      throw new Error(`${slug}: expected ${frHead.length} translated heading blocks`);
    }
    if (enHead.some(h => numbers(h).length)) throw new Error(`${slug}: unexpected English note call in heading`);

    // Contextual notes were written for the opening paragraphs of two divisions.
    const annotatedThrough = slug === "michelet-t1-preface-1869" ? 9 : slug === "michelet-t1-l1-c1" ? 3 : 0;
    const table = new AnalysisTable();
    const notes: Record<string, string> = {};
    works.push({ slug, rows: rows.map(({ id: rowId, fr }, i) => {
      const id = String(rowId);
      const where = `${slug} §${i + 1}`;
      const draft = draftRows[i] as Partial<Draft> | null | undefined;
      if (rowId !== i + 1 || draft?.id !== rowId || !nonempty(draft.en) ||
          (draft.note !== undefined && !nonempty(draft.note))) {
        throw new Error(`${where}: missing or misaligned draft row`);
      }
      const calls = numbers(fr);
      if (!sameOrder(calls, numbers(draft.en))) throw new Error(`${where}: English note calls differ from French`);
      // A note without a call shows after the English of its division's first row.
      const uncalled = rowId === 1 ? Object.keys(uncalledNotes).filter(n => uncalledNotes[n] === slug) : [];
      const keys = [...calls, ...uncalled].map(n => {
        if (uncalled.includes(n)) called.add(n);
        else call(n, where);
        const original = frenchNotes.get(n);
        if (!original) throw new Error(`${where}: missing French definition of note ${n}`);
        const english = translated.get(n);
        if (!english || english.length !== original.length) {
          throw new Error(`${where}: expected ${original.length} translated blocks for note ${n}`);
        }
        const key = `michelet-${n}`;
        notes[key] = renderNote(tome, n, original, english);
        rendered.add(n);
        return key;
      });
      if (draft.note) {
        const key = `reader-${id}`;
        notes[key] = `<p><b>Reader’s note</b></p><p>${esc(draft.note)}</p>`;
        keys.push(key);
      }

      const source: SourceUnit[] = [];
      const translation: TextUnit[] = [];
      if (rowId === 1) {
        frHead.forEach((heading, h) => {
          source.push({ key: `fr-${id}-head-${h + 1}`, kind: "head", lines: heading.split("\n").map(line => [line]) });
          translation.push({ key: `en-${id}-head-${h + 1}`, kind: "head", lines: enHead[h]!.split("\n") });
        });
      }
      const frLines = fr.split("\n");
      const enLines = draft.en.split("\n");
      const kind = frLines.length > 1 || enLines.length > 1 ? "stanza" : "prose";
      source.push({ key: `fr-${id}`, kind, lines: frLines.map(line => pieces(line, table, rowId <= annotatedThrough)) });
      translation.push({ key: `en-${id}`, kind, lines: enLines, notes: keys });
      return { id, sides: { fr: source, en: translation } };
    }), analyses: table.list, notes });
  }
  if (nextCall !== noteCalls.length) throw new Error(`Missing printed row for French note call ${noteCalls[nextCall]}`);
  for (const n of frenchNotes.keys()) {
    if (!called.has(n)) throw new Error(`Unreferenced French note ${n}`);
  }
  for (const n of translated.keys()) {
    if (!rendered.has(n)) throw new Error(`English note ${n} belongs to an unpublished section`);
  }
  return works;
}
