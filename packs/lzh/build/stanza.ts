// Shared build helpers for Stanza-tagged Classical Chinese corpora (Han Feizi, Daodejing, Zhuangzi):
// strict CoNLL-U parsing, Wikisource paragraphs, sentence/row splitting, token-punctuation interleaving, and TSV/note
// readers.
import type { AnalysisTable } from "../../../scripts/core/analyses";
import type { Piece } from "../../../scripts/core/types";
import type { LemmaState } from "./state";
import { esc } from "../../../scripts/core/html";

export const HAN_CHAR = /\p{Script=Han}/u;
export const HAN_GLOBAL = /\p{Script=Han}/gu;

export interface StanzaToken {
  form: string;
  lemma: string;
  upos: string;
  xpos: string;
  feats: Record<string, string>;
}

export interface TaggedSentence {
  id: string;
  row: number;
  continues: boolean;
  /** Exact punctuated source sentence. */
  text: string;
  tokens: StanzaToken[];
}

export interface TaggedRow {
  row: number;
  continues: boolean;
  /** Exact punctuated text of the row (all sentences concatenated). */
  text: string;
  sentences: TaggedSentence[];
}

export interface TextRow {
  /** 1-based row number within the work (or chapter number for chapter-per-row works). */
  index: number;
  /** True when this row continues a long paragraph cut at a sentence boundary. */
  continues: boolean;
  /** Punctuated Traditional Chinese text of the row. */
  text: string;
}

const parsePairs = (field: string): Record<string, string> => {
  const out: Record<string, string> = {};
  if (!field || field === "_") return out;
  for (const pair of field.split("|")) {
    const eq = pair.indexOf("=");
    if (eq < 1) throw new Error(`Malformed feature "${pair}"`);
    out[pair.slice(0, eq)] = pair.slice(eq + 1);
  }
  return out;
};

/** Parses one work's Stanza CoNLL-U file into rows, verifying exact Han character alignment against # text. */
export function parseChapterConllu(source: string, slug: string): TaggedRow[] {
  const sentences: TaggedSentence[] = [];
  let current: TaggedSentence | undefined;

  const close = () => {
    if (!current) return;
    if (!current.id || !current.row || !current.text) {
      throw new Error(`${slug}: incomplete sentence metadata before token lines`);
    }
    const expectedHan = [...current.text].filter((c) => HAN_CHAR.test(c)).join("");
    const actualHan = current.tokens.map((t) => t.form).join("");
    if (actualHan !== expectedHan) {
      throw new Error(`${current.id}: tokens "${actualHan}" do not match Han characters of # text "${expectedHan}"`);
    }
    sentences.push(current);
    current = undefined;
  };

  for (const line of source.split("\n")) {
    if (!line) {
      close();
      continue;
    }
    if (line.startsWith("#")) {
      if (line.startsWith("# generator = ")) continue;
      const match = /^# (\S+) = (.*)$/u.exec(line);
      if (!match) throw new Error(`${slug}: unexpected comment line ${line}`);
      const [, key, value] = match as unknown as [string, string, string];
      if (key === "sent_id") {
        close();
        current = { id: value, row: 0, continues: false, text: "", tokens: [] };
      } else if (key === "row") {
        if (!current) throw new Error(`${slug}: # row outside sentence`);
        current.row = Number(value);
      } else if (key === "continues") {
        if (!current) throw new Error(`${slug}: # continues outside sentence`);
        current.continues = value === "true";
      } else if (key === "text") {
        if (!current) throw new Error(`${slug}: # text outside sentence`);
        current.text = value;
      } else {
        throw new Error(`${slug}: unexpected comment key ${key}`);
      }
      continue;
    }
    if (!current) throw new Error(`${slug}: token line outside sentence: ${line}`);
    const cols = line.split("\t");
    if (cols.length !== 10) throw new Error(`${current.id}: expected 10 CoNLL-U columns, got ${cols.length}`);
    const [, form, lemma, upos, xpos, feats] = cols as unknown as [string, string, string, string, string, string];
    current.tokens.push({ form, lemma, upos, xpos, feats: parsePairs(feats) });
  }
  close();

  const rows: TaggedRow[] = [];
  for (const sent of sentences) {
    const prev = rows.at(-1);
    if (prev && prev.row === sent.row) {
      if (prev.continues !== sent.continues) throw new Error(`${sent.id}: inconsistent # continues within row ${sent.row}`);
      prev.sentences.push(sent);
      prev.text += sent.text;
    } else {
      rows.push({ row: sent.row, continues: sent.continues, text: sent.text, sentences: [sent] });
    }
  }
  return rows;
}

/** Splits a cleaned Chinese paragraph into sentences ending in 。, ！, or ？ (respecting enclosing quotes). */
export function splitSentences(paragraph: string): string[] {
  const out: string[] = [];
  let start = 0;
  for (let i = 0; i < paragraph.length; i++) {
    const ch = paragraph[i]!;
    if (ch !== "。" && ch !== "！" && ch !== "？") continue;
    let end = i + 1;
    while (end < paragraph.length && (paragraph[end] === "」" || paragraph[end] === "』" || paragraph[end] === "）")) end++;
    const piece = paragraph.slice(start, end);
    const opens = (piece.match(/「/gu) ?? []).length;
    const closes = (piece.match(/」/gu) ?? []).length;
    if (opens > closes) {
      i = end - 1;
      continue;
    }
    out.push(piece);
    start = end;
    i = end - 1;
  }
  if (start < paragraph.length) out.push(paragraph.slice(start));
  return out;
}

const countHan = (s: string): number => (s.match(HAN_GLOBAL) ?? []).length;

/** Splits long paragraphs (> maxSingle Han chars) cleanly at sentence boundaries into balanced rows. */
export function splitParagraphToRows(paragraph: string, maxSingle = 260, targetRow = 190): string[] {
  const total = countHan(paragraph);
  if (total <= maxSingle) return [paragraph];
  const sentences = splitSentences(paragraph);
  if (sentences.length <= 1) return [paragraph];

  const chunks = Math.max(2, Math.round(total / targetRow));
  const goal = total / chunks;
  const rows: string[] = [];
  let current: string[] = [];
  let currentHan = 0;
  let remainingHan = total;

  for (let i = 0; i < sentences.length; i++) {
    const s = sentences[i]!;
    const h = countHan(s);
    current.push(s);
    currentHan += h;
    remainingHan -= h;

    const slotsLeft = chunks - rows.length - 1;
    if (slotsLeft <= 0) continue;
    const nextHan = i + 1 < sentences.length ? countHan(sentences[i + 1]!) : 0;
    const distNow = Math.abs(currentHan - goal);
    const distNext = Math.abs(currentHan + nextHan - goal);
    if (currentHan >= goal || (nextHan > 0 && distNow <= distNext && remainingHan >= 60)) {
      rows.push(current.join(""));
      current = [];
      currentHan = 0;
    }
  }
  if (current.length) rows.push(current.join(""));
  return rows;
}

export function readTsvMap(text: string, label: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const raw of text.split("\n")) {
    if (!raw.trim()) continue;
    const tab = raw.indexOf("\t");
    if (tab < 1) throw new Error(`${label}: malformed TSV line: ${raw}`);
    const key = raw.slice(0, tab);
    const val = raw.slice(tab + 1);
    if (out.has(key)) throw new Error(`${label}: duplicate key ${key}`);
    out.set(key, val);
  }
  return out;
}

export function readNotesMap(text: string, label: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const raw of text.split("\n")) {
    if (!raw.trim()) continue;
    const tab = raw.indexOf("\t");
    if (tab < 1) throw new Error(`${label}: malformed TSV line: ${raw}`);
    const key = raw.slice(0, tab);
    const val = raw.slice(tab + 1);
    const list = out.get(key) ?? [];
    list.push(val);
    out.set(key, list);
  }
  return out;
}


/** Formats a translator's note to safe HTML, wrapping Chinese spans in lang="lzh-Hant". */
export function noteHtml(note: string): string {
  return esc(note).replace(/([\p{Script=Han}，。、；：？！「」『』《》（）]+)/gu, '<span lang="lzh-Hant">$1</span>');
}

/** Interleaves a row's tagged Han tokens with exact punctuation from each sentence's # text. */
export function rowPieces(state: LemmaState, tagged: TaggedRow, table: AnalysisTable): Piece[] {
  const pieces: Piece[] = [];
  for (const sent of tagged.sentences) {
    const chars = [...sent.text];
    let pos = 0;
    let punct = "";
    const flushPunct = () => {
      if (punct) {
        pieces.push(punct);
        punct = "";
      }
    };
    for (const token of sent.tokens) {
      while (pos < chars.length && !HAN_CHAR.test(chars[pos]!)) {
        punct += chars[pos]!;
        pos++;
      }
      flushPunct();
      const formChars = [...token.form];
      const slice = chars.slice(pos, pos + formChars.length).join("");
      if (slice !== token.form) {
        throw new Error(`${sent.id}: token "${token.form}" does not match text slice "${slice}" at offset ${pos}`);
      }
      pieces.push([token.form, [state.analysisFor(token.lemma, token, table)]]);
      pos += formChars.length;
    }
    while (pos < chars.length) {
      if (HAN_CHAR.test(chars[pos]!)) throw new Error(`${sent.id}: trailing untagged Han character "${chars[pos]}"`);
      punct += chars[pos]!;
      pos++;
    }
    flushPunct();
  }
  return pieces;
}

export interface ParsedChapter {
  /** The edition's paragraphs: no whitespace, only the characters `allowed` lists. */
  paragraphs: string[];
  /** The paragraphs, the long ones cut at sentence boundaries. */
  rows: TextRow[];
  /** The {{另|primary|variant}} readings the text resolved to their primary form. */
  variants: { primary: string; variant: string }[];
}

/**
 * The paragraphs and rows of a Chinese Wikisource page's text (the part of the wikitext that is the work): resolves
 * {{另|primary|variant}} reading templates to their primary text, rejects any other markup, and checks every
 * character against `allowed`.
 */
export function parseWikisourceBody(wikitext: string, allowed: RegExp, label: string): ParsedChapter {
  const variants: { primary: string; variant: string }[] = [];
  const cleaned = wikitext
    .replace(/\{\{另\|([^|{}]+)\|([^|{}]+)\}\}/gu, (_, primary: string, variant: string) => {
      variants.push({ primary, variant });
      return primary;
    })
    .trim();

  const bad = cleaned.match(/[{}<>[\]|]/u);
  if (bad) throw new Error(`${label}: unexpected markup character ${JSON.stringify(bad[0])} in body`);

  const paragraphs = cleaned
    .split(/\n\s*\n/u)
    .map((p) => p.replace(/\s+/gu, "").trim())
    .filter(Boolean);
  if (!paragraphs.length) throw new Error(`${label}: no paragraphs found`);

  for (const [i, para] of paragraphs.entries()) {
    if (!allowed.test(para)) {
      const stray = [...para].find((c) => !allowed.test(c));
      throw new Error(`${label} paragraph ${i + 1}: unexpected character ${JSON.stringify(stray)} (U+${stray?.codePointAt(0)?.toString(16)})`);
    }
  }

  const rows: TextRow[] = [];
  for (const para of paragraphs) {
    splitParagraphToRows(para).forEach((text, idx) => rows.push({ index: rows.length + 1, continues: idx > 0, text }));
  }
  return { paragraphs, rows, variants };
}
