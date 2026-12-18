// Shared semi-global Sanskrit surface aligner for pairing DCS CoNLL-U sentences onto canonical sandhied
// edition lines (used by Rigveda Aufrecht alignment and Upaniṣads Sanskrit Wikisource alignment).
import type { DcsSourceSentence, DcsWord } from "./conllu";

export interface AlignedSurfaceToken {
  form: string;
  words: DcsWord[];
  unanalysed?: boolean;
}

export interface SectionAlignmentStats {
  tokens: number;
  aligned: number;
  rejected: number;
  unannotated: number;
}

/** Phonological comparison units used strictly for aligning DCS words onto sandhied surface tokens. */
export function cmpSanskritLetters(text: string): string[] {
  const norm = text
    .normalize("NFC")
    .toLowerCase()
    .replaceAll("ḻ", "ḍ")
    .replaceAll("cch", "ch")
    .replaceAll("m\u0310", "m")
    .replaceAll("oṁ", "om")
    .replaceAll("oṃ", "om")
    .replace(/[ṁṃṅñṇn]/gu, "m")
    // Avagraha stands for an elided initial a- after final -e / -o; mapping it to "a" aligns `rāyo 'vaniḥ` cleanly.
    .replace(/[’']/gu, "a")
    .replace(/[-3|\u00A0,.?!;:"()]/gu, "");
  return norm.match(/ai|au|kh|gh|ch|jh|ṭh|ḍh|th|dh|ph|bh|./gu) ?? [];
}

/** Semi-global alignment placing a DCS chunk onto its best matching substring in a section's surface letter stream. */
function alignLocal(
  src: readonly string[],
  tgt: readonly string[],
  used: Uint8Array,
  preferPos: number,
): { start: number; end: number; dist: number; map: Int32Array } {
  const n = src.length;
  const m = tgt.length;
  const w = m + 1;
  const prev = new Int32Array(w);
  const curr = new Int32Array(w);
  const dir = new Uint8Array((n + 1) * w);
  const EDIT = 100;
  const USED_PEN = 45;

  for (let i = 1; i <= n; i++) {
    curr[0] = i * EDIT;
    dir[i * w] = 2;
    const sc = src[i - 1]!;
    for (let j = 1; j <= m; j++) {
      const subCost = (sc === tgt[j - 1] ? 0 : EDIT) + (used[j - 1] ? USED_PEN : 0);
      let best = prev[j - 1]! + subCost;
      let d = 1;
      const up = prev[j]! + EDIT;
      if (up < best) { best = up; d = 2; }
      const left = curr[j - 1]! + EDIT + (used[j - 1] ? USED_PEN : 0);
      if (left < best) { best = left; d = 3; }
      curr[j] = best;
      dir[i * w + j] = d;
    }
    prev.set(curr);
  }

  let bestJ = 0;
  let bestScore = Infinity;
  const wantEnd = preferPos + n;
  for (let j = 1; j <= m; j++) {
    const score = prev[j]! * 10000 + Math.abs(j - wantEnd);
    if (score < bestScore) { bestScore = score; bestJ = j; }
  }

  const map = new Int32Array(n).fill(-1);
  let i = n;
  let j = bestJ;
  let rawEdits = 0;
  while (i > 0) {
    const d = dir[i * w + j]!;
    if (d === 1) {
      if (src[i - 1] !== tgt[j - 1]) rawEdits++;
      map[--i] = --j;
    } else if (d === 2) {
      rawEdits++;
      i--;
    } else {
      rawEdits++;
      j--;
    }
  }
  return { start: j, end: bestJ, dist: rawEdits, map };
}

function editDistance(a: readonly string[], b: readonly string[]): number {
  const n = a.length;
  const m = b.length;
  const prev = new Int32Array(m + 1);
  const curr = new Int32Array(m + 1);
  for (let j = 0; j <= m; j++) prev[j] = j;
  for (let i = 1; i <= n; i++) {
    curr[0] = i;
    for (let j = 1; j <= m; j++) {
      curr[j] = Math.min(
        prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
        prev[j]! + 1,
        curr[j - 1]! + 1,
      );
    }
    prev.set(curr);
  }
  return prev[m]!;
}

/**
 * Aligns DCS CoNLL-U sentences onto a section's sandhied surface lines (grouped into units such as stanzas or verses).
 * Rejects any token assignment exceeding the sandhi edit threshold rather than attaching an unrelated analysis.
 */
export function alignSanskritSection(
  unitLines: readonly (readonly string[])[],
  sentences: readonly DcsSourceSentence[],
  normalizeWordForm: (w: DcsWord) => string = (w) => {
    const raw = w.misc.Unsandhied && w.misc.Unsandhied !== "_" ? w.misc.Unsandhied : w.form;
    return raw === "_" ? w.lemma : raw;
  },
): { units: AlignedSurfaceToken[][][]; stats: SectionAlignmentStats } {
  interface FlatToken {
    form: string;
    words: DcsWord[];
    letters: string[];
    occIds: Set<string>;
  }
  const flatTokens: FlatToken[] = [];
  const tgtLetters: string[] = [];
  const tgtOwners: number[] = [];

  const structured: FlatToken[][][] = unitLines.map((lines) =>
    lines.map((line) =>
      line.trim().split(/\s+/).filter(Boolean).map((form) => {
        const letters = cmpSanskritLetters(form);
        const ti = flatTokens.length;
        tgtLetters.push(...letters);
        for (let k = 0; k < letters.length; k++) tgtOwners.push(ti);
        const tok: FlatToken = { form, words: [], letters, occIds: new Set() };
        flatTokens.push(tok);
        return tok;
      }),
    ),
  );

  const used = new Uint8Array(tgtLetters.length);
  let cursor = 0;

  for (const sent of sentences) {
    const words = sent.tokens.flatMap((t) => t.words);
    const chunks: DcsWord[][] = words.length <= 28
      ? [words]
      : Array.from({ length: Math.ceil(words.length / 14) }, (_, k) => words.slice(k * 14, (k + 1) * 14));

    for (const chunk of chunks) {
      const srcLetters: string[] = [];
      const wStarts = chunk.map((w) => {
        const st = srcLetters.length;
        srcLetters.push(...cmpSanskritLetters(normalizeWordForm(w)));
        return st;
      });
      if (!srcLetters.length || !tgtLetters.length) continue;

      const res = alignLocal(srcLetters, tgtLetters, used, cursor);
      if (res.dist > srcLetters.length * 0.35) continue;
      for (let k = res.start; k < res.end; k++) used[k] = 1;
      cursor = res.end;

      for (let wi = 0; wi < chunk.length; wi++) {
        const pStart = wStarts[wi]!;
        const pEnd = wi + 1 < chunk.length ? wStarts[wi + 1]! : srcLetters.length;
        const counts = new Map<number, number>();
        for (let p = pStart; p < pEnd; p++) {
          const tj = res.map[p]!;
          if (tj >= 0) {
            const owner = tgtOwners[tj]!;
            counts.set(owner, (counts.get(owner) ?? 0) + 1);
          }
        }
        let bestOwner = -1;
        let bestCount = 0;
        for (const [owner, count] of counts) {
          if (count > bestCount) { bestCount = count; bestOwner = owner; }
        }
        if (bestOwner >= 0) {
          const tok = flatTokens[bestOwner]!;
          const oid = chunk[wi]!.misc.OccId ?? `${sent.id}:${chunk[wi]!.id}`;
          if (!tok.occIds.has(oid)) {
            tok.occIds.add(oid);
            tok.words.push(chunk[wi]!);
          }
        }
      }
    }
  }

  const stats: SectionAlignmentStats = { tokens: 0, aligned: 0, rejected: 0, unannotated: 0 };
  const units: AlignedSurfaceToken[][][] = structured.map((lines) =>
    lines.map((line) =>
      line.map((tok): AlignedSurfaceToken => {
        // Pure punctuation tokens (e.g. "|" or "||" if standalone) don't count as unannotated words.
        if (!tok.letters.length) return { form: tok.form, words: [], unanalysed: true };
        stats.tokens++;
        if (!tok.words.length) {
          stats.unannotated++;
          return { form: tok.form, words: [], unanalysed: true };
        }
        const wordLetters = tok.words.flatMap((w) => cmpSanskritLetters(normalizeWordForm(w)));
        const dist = editDistance(wordLetters, tok.letters);
        const threshold = 2 * tok.words.length + 1;
        if (dist <= threshold) {
          stats.aligned++;
          return { form: tok.form, words: tok.words };
        }
        stats.rejected++;
        return { form: tok.form, words: [], unanalysed: true };
      }),
    ),
  );

  return { units, stats };
}
