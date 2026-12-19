// Parses a German reader's pinned source TSVs (corpora/<pack>/<id>/data/de/<slug>.tsv, as the Conservative Revolution and
// scholarship editions keep them) and the key-value TSVs beside them (English rows in data/en/<slug>.tsv, notes).
//
// Source TSV format (one record per line, tab-separated):
//   H\t<id>\t<de_heading>\t<en_heading>
//   P\t<row_id>\t<de_text>[\t<comma_separated_note_ids>]
//   C\t<row_id>\t<de_text>[\t<comma_separated_note_ids>]   (a paragraph carried on from the record before, e.g.
//                                                         across a page break; see Row.continues)
//
// Each `P` record receives a 1-based sequential paragraph index `par` (1..N) that matches both the CoNLL-U `# par = N`
// annotations and the 1-based keys in `data/en/<slug>.tsv`. Consecutive `P` records sharing the same `rowId` (e.g. a
// multi-paragraph Spengler fragment) belong to a single reader Row.

import type { Piece } from "./types";

export interface HeadingRecord {
  kind: "head";
  id: string;
  de: string;
  en: string;
}

export interface ParagraphRecord {
  kind: "par";
  /** 1-based sequential paragraph index within the work (matches CoNLL-U `# par` and `data/en/<slug>.tsv`). */
  par: number;
  /** Reader Row id (e.g. "1", "4.1", "27"); consecutive paragraphs with the same rowId group into one Row. */
  rowId: string;
  text: string;
  noteIds: string[];
  /** A `C` record: carries on the paragraph of the record before it. */
  continues?: true;
}

export type SourceRecord = HeadingRecord | ParagraphRecord;

export interface ParsedSource {
  records: SourceRecord[];
  paragraphs: ParagraphRecord[];
}

export function parseSourceTsv(text: string, label: string): ParsedSource {
  const records: SourceRecord[] = [];
  const paragraphs: ParagraphRecord[] = [];
  let par = 0;
  for (const [idx, raw] of text.split("\n").entries()) {
    if (!raw.trim()) continue;
    const cols = raw.split("\t");
    const tag = cols[0];
    if (tag === "H") {
      if (cols.length !== 4 || !cols[1] || !cols[2] || !cols[3]) {
        throw new Error(`${label}:${idx + 1}: malformed heading line`);
      }
      records.push({ kind: "head", id: cols[1], de: cols[2], en: cols[3] });
    } else if (tag === "P" || tag === "C") {
      if ((cols.length !== 3 && cols.length !== 4) || !cols[1] || !cols[2]) {
        throw new Error(`${label}:${idx + 1}: malformed paragraph line`);
      }
      par++;
      const noteIds = cols[3] ? cols[3].split(",").map((s) => s.trim()).filter(Boolean) : [];
      const rec: ParagraphRecord = { kind: "par", par, rowId: cols[1], text: cols[2], noteIds, ...(tag === "C" ? { continues: true as const } : {}) };
      records.push(rec);
      paragraphs.push(rec);
    } else {
      throw new Error(`${label}:${idx + 1}: unknown record type "${tag}"`);
    }
  }
  return { records, paragraphs };
}

/** A TSV of `key<TAB>value` lines as a map, rejecting a line without a key and a repeated key. */
export function parseTsvMap(text: string, label: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const [idx, line] of text.split("\n").entries()) {
    if (!line.trim()) continue;
    const tab = line.indexOf("\t");
    if (tab <= 0) throw new Error(`${label}:${idx + 1}: malformed TSV line ${JSON.stringify(line.slice(0, 60))}`);
    const key = line.slice(0, tab);
    const val = line.slice(tab + 1);
    if (map.has(key)) throw new Error(`${label}:${idx + 1}: duplicate key "${key}"`);
    map.set(key, val);
  }
  return map;
}

type ParagraphGlosses = Map<number, { surface: string; english: string }>;

/** Reads work, paragraph number, clickable word number (both 1-based), exact surface, and English. */
export function parseContextGlosses(text: string, label: string): Map<string, ParagraphGlosses> {
  const paragraphs = new Map<string, ParagraphGlosses>();
  for (const [idx, raw] of text.split(/\r?\n/u).entries()) {
    if (!raw.trim() || raw.startsWith("#")) continue;
    const cols = raw.split("\t");
    const [slug, paragraph, token, surface, english] = cols;
    const ord = Number(token);
    if (cols.length !== 5 || !/^[a-z0-9-]+$/u.test(slug!) || !/^[1-9]\d*$/u.test(paragraph!)
      || !/^[1-9]\d*$/u.test(token!) || !Number.isSafeInteger(ord) || !surface!.trim() || !english!.trim()) {
      throw new Error(`${label}:${idx + 1}: malformed context gloss`);
    }
    const key = `${slug}:${paragraph}`;
    const glosses: ParagraphGlosses = paragraphs.get(key) ?? new Map();
    if (glosses.has(ord)) throw new Error(`${label}:${idx + 1}: duplicate context gloss for ${key}:${ord}`);
    glosses.set(ord, { surface: surface!, english: english!.trim() });
    paragraphs.set(key, glosses);
  }
  return paragraphs;
}

export function applyContextGlosses(pieces: Piece[], glosses: ParagraphGlosses, paragraph: string): void {
  const words = pieces.filter((piece) => typeof piece !== "string");
  for (const [ord, { surface, english }] of glosses) {
    const word = words[ord - 1];
    if (word?.[0] !== surface) {
      throw new Error(`${paragraph}:${ord}: context gloss expects ${JSON.stringify(surface)}, found ${JSON.stringify(word?.[0]) ?? "no word"}`);
    }
    word[2] ??= 0;
    word[3] = english;
  }
}
