// Splits long CoNLL-U paragraphs at sentence boundaries into balanced reader rows (~80–135 Russian words),
// marking continuation rows with `continues: true` so WorkPage renders ¶ only at original paragraph openings.
import type { Paragraph, Sentence } from "./conllu";

export interface ChunkRow {
  /** 1-based row number within the section ("1", "2", ...). */
  id: string;
  /** Original 1-based essay paragraph number from parseWikiEssay. */
  origPar: number;
  /** True when this row continues the preceding row's paragraph (suppresses ¶). */
  continues: boolean;
  /** Joined Russian text of this row's sentences. */
  text: string;
  sentences: Sentence[];
}

/** Paragraphs longer than MAX_SINGLE_WORDS are cut at sentence ends toward TARGET_WORDS per row. */
export const MAX_SINGLE_WORDS = 140;
export const TARGET_WORDS = 115;

const wordCount = (text: string): number => text.split(/\s+/u).filter(Boolean).length;

/** Partition one paragraph's sentences into balanced chunks when it exceeds MAX_SINGLE_WORDS. */
export function splitParagraphSentences(sentences: readonly Sentence[]): Sentence[][] {
  if (sentences.length <= 1) return [sentences.slice()];
  const counts = sentences.map((s) => wordCount(s.text));
  const total = counts.reduce((a, b) => a + b, 0);
  if (total <= MAX_SINGLE_WORDS) return [sentences.slice()];

  const k = Math.min(sentences.length, Math.max(2, Math.ceil(total / TARGET_WORDS)));
  const out: Sentence[][] = [];
  let idx = 0;
  let remWords = total;

  for (let c = 0; c < k; c++) {
    const remChunks = k - c;
    if (remChunks === 1) {
      out.push(sentences.slice(idx));
      break;
    }
    const target = remWords / remChunks;
    const maxEnd = sentences.length - (remChunks - 1);
    let sum = counts[idx]!;
    let end = idx + 1;
    while (end < maxEnd && Math.abs(sum + counts[end]! - target) <= Math.abs(sum - target)) {
      sum += counts[end]!;
      end++;
    }
    out.push(sentences.slice(idx, end));
    remWords -= sum;
    idx = end;
  }
  return out;
}

/** Converts a section's CoNLL-U paragraphs into reader rows with balanced sentence-level breakpoints. */
export function chunkSection(paragraphs: readonly Paragraph[]): ChunkRow[] {
  const rows: ChunkRow[] = [];
  let rowNum = 0;
  for (const par of paragraphs) {
    const parts = splitParagraphSentences(par.sentences);
    for (let i = 0; i < parts.length; i++) {
      rowNum++;
      const sents = parts[i]!;
      rows.push({
        id: String(rowNum),
        origPar: par.par,
        continues: i > 0,
        text: sents.map((s) => s.text).join(" "),
        sentences: sents,
      });
    }
  }
  return rows;
}
