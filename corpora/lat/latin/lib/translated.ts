// Builds a work of Latin verse or prose beside the reader's own English (scripts/core/translation.ts): Perseus's Latin
// lines (or a prose work's sections) are the text, and each row runs from the line its "## <passage>.<line>" heading
// names to the next heading's. The text comes in passages (a book's paragraphs, a book of poems' poems, a prose work's
// chapters), each paired with LASLA's tokens of the same lines by the cheapest alignment (packs/lat/build/align.ts
// alignProse), so a word LASLA's edition reads otherwise takes candidate readings instead of failing the build. Rows
// never cross a passage.
import { fold } from "../../../../packs/lat/spelling";
import { alignProse, type PrintedWord } from "../../../../packs/lat/build/align";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { laslaWords, type LaslaToken } from "../../../../packs/lat/build/lasla";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { parseTranslation } from "../../../../scripts/core/translation";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import type { WorkInfo } from "../../../../src/sites/types";

/**
 * A printed line, or a prose work's section: its number as the edition cites it ("860a"), its text, which of its
 * characters the editor supplied, and the edition's paragraph ("card") it opens, if any.
 */
export interface PrintedLine {
  n: string;
  text: string;
  supplied: boolean[];
  card?: string;
}

const ENTITY: Readonly<Record<string, string>> = { "&amp;": "&", "&quot;": "\"", "&lt;": "<", "&gt;": ">", "&apos;": "'" };

/** A verse line (<l n=...>), or the <milestone unit="card"/> before one. */
const VERSE = /<milestone unit="card" n="(?<card>[^"]+)"\/>|<l\b[^>]*?\bn="(?<n>[^"]+)"[^>]*>(?<inner>[\s\S]*?)<\/l>/gu;
/** A prose section: <div subtype="section" n=...>, its text in <p>s, the first indented if it opens a paragraph. */
const SECTION = /<div type="textpart" subtype="section"[^>]*?\bn="(?<n>[^"]+)"[^>]*>(?<inner>(?<indent>\s*<p rend="align\(indent\)")?[\s\S]*?)<\/div>/gu;

/**
 * The divisions of a Perseus TEI text of one subtype (books, poems, chapters), each with its lines (<l n=...>), or its
 * sections when `unit` is "section". Words the editor supplies (<add>) are marked supplied; what he deletes (<del>) is
 * printed in square brackets, a lost line (<gap/>) as "…"; a <milestone unit="card"/> before a line, or an indented
 * section, opens a paragraph there.
 */
export function perseusDivisions(xml: string, subtype: string, unit: "line" | "section" = "line"): { n: string; lines: PrintedLine[] }[] {
  const opening = new RegExp(`<div type="textpart" subtype="${subtype}"[^>]*?\\bn="([^"]+)"[^>]*>`, "gu");
  const starts = [...xml.matchAll(opening)];
  return starts.map((start, d) => {
    const body = xml.slice(start.index + start[0].length, starts[d + 1]?.index);
    const lines: PrintedLine[] = [];
    let card: string | undefined;
    for (const { groups } of body.matchAll(unit === "line" ? VERSE : SECTION)) {
      const { card: milestone, n, inner, indent } = groups!;
      if (milestone) {
        card = milestone;
        continue;
      }
      if (indent) card = n;
      let text = "";
      const supplied: boolean[] = [];
      let adding = false;
      let noting = false; // an editor's <note> inside the line is not the poet's text
      for (const part of inner!.split(/(<[^>]+>)/u)) {
        if (part.startsWith("<")) {
          if (/^<add\b/u.test(part)) adding = true;
          else if (part === "</add>") adding = false;
          else if (/^<note\b/u.test(part)) noting = true;
          else if (part === "</note>") noting = false;
          else if (/^<del\b/u.test(part) || part === "</del>") { text += part === "</del>" ? "]" : "["; supplied.push(false); }
          else if (/^<gap\b/u.test(part)) { text += "…"; supplied.push(false); }
          continue;
        }
        if (noting) continue;
        for (const char of part.replace(/&(?:amp|quot|lt|gt|apos);/gu, (entity) => ENTITY[entity]!).replace(/\s+/gu, " ")) {
          // Tags leave a space on each side of them; a comma or semicolon may be glued to the next word, or cut off
          // from the word before by a note that was dropped.
          if (char === " " && text.endsWith(" ")) continue;
          if (/[,;]/u.test(char) && text.endsWith(" ")) {
            text = text.slice(0, -1);
            supplied.pop();
          }
          if (/\p{L}/u.test(char) && /[,;]$/u.test(text)) {
            text += " ";
            supplied.push(adding);
          }
          text += char;
          supplied.push(adding);
        }
      }
      const start = text.length - text.trimStart().length;
      const trimmed = text.trim();
      lines.push({ n: n!, text: trimmed, supplied: supplied.slice(start, start + trimmed.length), ...(card ? { card } : {}) });
      card = undefined;
    }
    return { n: start[1]!, lines };
  });
}

/**
 * A passage's lines with misprints of the Perseus transcription corrected. `fixes` gives, by row id ("prefix.line", or
 * the line alone for an empty prefix), the text as Perseus has it and as the edition prints it; each fix made is added
 * to `fixed`, so a build can require every one.
 */
export function fixMisprints(
  prefix: string, lines: readonly PrintedLine[], fixes: Readonly<Record<string, readonly [string, string]>>, fixed: Set<string>,
): PrintedLine[] {
  return lines.map((line) => {
    const key = prefix ? `${prefix}.${line.n}` : line.n;
    const fix = fixes[key];
    if (!fix) return line;
    if (!line.text.includes(fix[0]) || line.supplied.some(Boolean)) throw new Error(`${key}: "${fix[0]}" is not in the line`);
    fixed.add(key);
    const text = line.text.replace(fix[0], fix[1]);
    return { ...line, text, supplied: Array<boolean>(text.length).fill(false) };
  });
}

/** A passage of the text, aligned to LASLA as a whole: a paragraph of a long poem, a poem of a book of them, a chapter. */
export interface Passage {
  /**
   * What its lines are cited under ("1" of Lucretius 1.146, "14a" of Catullus 14a.1): a row id is prefix.line, or the
   * line alone when the prefix is empty (a single poem cited by line, as Horace's Ars Poetica 333).
   */
  prefix: string;
  lines: readonly PrintedLine[];
  /** LASLA's tokens of the passage, in order. */
  tokens: readonly LaslaToken[];
}

export interface TranslatedWork {
  info: WorkInfo;
  passages: readonly Passage[];
  /** LASLA's source, whose readings tell another word from a respelling. */
  laslaSource: string;
  /** The English: a Markdown file, by its path. */
  english: string;
  /** Prefix of the English's unit and note keys. */
  noteKey: string;
  /** Prose: each line is a section, and the sections the edition indents open paragraphs. */
  prose?: true;
}

/** The line's number for margins and ranges: 860 for "860a", 12 for LASLA's "12*". */
export const lineNumber = (n: string): number => Number.parseInt(n, 10);

/** A printed line as text and words: each word by its index into the passage's printed words. */
type LineParts = (string | number)[];

export async function buildTranslated(work: TranslatedWork, annotator: LatinAnnotator): Promise<{ work: Work; summary: string }> {
  const { info, passages, noteKey } = work;
  const english = parseTranslation(await Bun.file(work.english).text(), `${info.abbr} (English)`);
  // The work's own readings of each written form tell a respelling from another word (sunt for LASLA's sint).
  const readings = new Map<string, Set<string>>();
  const readingKey = (w: { lemma: string; variant: string; upos: string; feats: string }) => `${w.lemma}\t${w.variant}\t${w.upos}\t${w.feats}`;
  for (const word of laslaWords(work.laslaSource)) {
    const form = fold(word.form);
    readings.set(form, (readings.get(form) ?? new Set()).add(readingKey(word)));
  }
  const otherWord = (surface: string, token: LaslaToken): boolean => {
    const keys = readings.get(fold(surface));
    return keys !== undefined && token.words.length === 1 && !keys.has(readingKey(token.words[0]!));
  };

  // Each passage's lines as pieces, its words aligned to LASLA's tokens as a whole.
  const table = new AnalysisTable();
  let dropped = 0;
  let supplied = 0;
  const lines = passages.flatMap((passage) => {
    const words: (PrintedWord & { supplied: boolean })[] = [];
    const parts = passage.lines.map((line): LineParts => {
      const out: LineParts = [];
      let last = 0;
      for (const match of line.text.matchAll(/\p{L}+/gu)) {
        if (match.index > last) out.push(line.text.slice(last, match.index));
        words.push({ surface: match[0], cite: line.n, supplied: line.supplied.slice(match.index, match.index + match[0].length).some(Boolean) });
        out.push(words.length - 1);
        last = match.index + match[0].length;
      }
      if (last < line.text.length) out.push(line.text.slice(last));
      return out;
    });
    const { aligned, dropped: left } = alignProse(words, passage.tokens, otherWord);
    dropped += left;
    const ids = aligned.map((word) => annotator.wordIds(word, table));
    return passage.lines.map((line, l) => ({
      id: passage.prefix ? `${passage.prefix}.${line.n}` : line.n, n: line.n, opensPassage: l === 0, opensParagraph: line.card !== undefined,
      pieces: parts[l]!.map((part): Piece => {
        if (typeof part === "string") return part;
        const { surface, supplied: isSupplied } = words[part]!;
        if (isSupplied) supplied++;
        return isSupplied ? [surface, ids[part]!, 1] : [surface, ids[part]!];
      }),
    }));
  });

  const starts = english.rows.map(({ id }) => {
    const at = lines.findIndex((line) => line.id === id);
    if (at < 0) throw new Error(`${info.abbr}: the English opens a row at ${id}, which the text does not print`);
    return at;
  });
  if (starts.some((at, i) => at <= (starts[i - 1] ?? -1))) throw new Error(`${info.abbr}: the English's rows are out of order`);
  const missing = lines.filter((line, at) => line.opensPassage && !starts.includes(at)).map((line) => line.id);
  if (missing.length) throw new Error(`${info.abbr}: rows must open each passage; the English has none at ${missing.join(", ")}`);

  const notes: Record<string, string> = {};
  const rows = english.rows.map(({ id, paragraphs, notes: rowNotes }, r): Row => {
    // Prose: a paragraph from each section the edition indents. Verse: each run of consecutively numbered lines is a
    // unit, so that the margin numbers lines the editor moves (Lucr. 1.15 before 14) or adds (860a) as he does.
    const la: SourceUnit[] = [];
    for (const line of lines.slice(starts[r], starts[r + 1])) {
      const unit = la.at(-1);
      if (work.prose) {
        if (unit && !line.opensParagraph) unit.lines.push(line.pieces);
        else la.push({ key: `la-${line.id}`, kind: "prose", lines: [line.pieces] });
        continue;
      }
      const n = lineNumber(line.n);
      if (unit && String(n) === line.n && n === unit.firstLine! + unit.lines.length) unit.lines.push(line.pieces);
      else la.push({ key: `la-${line.id}`, kind: "stanza", firstLine: n, lines: [line.pieces] });
    }
    const keys = rowNotes.map((note, k) => {
      const key = `${noteKey}-${id}-n${k + 1}`;
      notes[key] = note;
      return key;
    });
    const en = paragraphs.map(({ text, speaker }, p): TextUnit => ({
      key: `${noteKey}-${id}-${p}`, kind: "prose", lines: [text], ...(speaker ? { speaker } : {}),
      ...(p === paragraphs.length - 1 && keys.length ? { notes: keys } : {}),
    }));
    return { id, sides: { la, en } };
  });
  return {
    work: { slug: info.slug, rows, analyses: table.list, notes, ...(english.intro.length ? { intro: english.intro } : {}) },
    summary: `${info.abbr}: ${lines.length} ${work.prose ? "sections" : "lines"} in ${passages.length} passages and ${rows.length} rows; words the editor supplied: ` +
      `${supplied}; LASLA tokens the text lacks: ${dropped}; translator's notes: ${Object.keys(notes).length}`,
  };
}
