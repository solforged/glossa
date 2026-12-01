// Groups a Kyoto UD Zhanguoce document's clause sentences into balanced parallel rows (1 row for short
// stratagems <= 280 Han chars; sentence-boundary chunks of ~200 Han chars for longer ones, never breaking
// immediately after a bare 曰 speech introducer).
import type { KyotoDoc, KyotoSentence } from "../../../../../packs/lzh/build/kyoto";

export interface StratagemRow {
  index: number;
  sentences: KyotoSentence[];
  /** Clause lines joined with " / " for translators or "" for char count checks. */
  hanCount: number;
}

const MAX_SINGLE = 280;
const TARGET = 200;

export function segmentStratagem(doc: KyotoDoc): StratagemRow[] {
  const sents = doc.sentences.filter((s) => s.tokens.length > 0);
  const lens = sents.map((s) => s.text.length);
  const total = lens.reduce((a, b) => a + b, 0);
  if (total <= MAX_SINGLE || sents.length <= 1) {
    return [{ index: 1, sentences: sents, hanCount: total }];
  }

  const chunks = Math.max(2, Math.round(total / TARGET));
  const goal = total / chunks;
  const rows: StratagemRow[] = [];
  let cur: KyotoSentence[] = [];
  let curLen = 0;
  let rem = total;

  for (let i = 0; i < sents.length; i++) {
    const s = sents[i]!;
    const len = lens[i]!;
    cur.push(s);
    curLen += len;
    rem -= len;

    const slotsLeft = chunks - rows.length - 1;
    if (slotsLeft <= 0) continue;
    // Never end a row on a speech introducer like 曰 or X曰.
    if (s.text.endsWith("曰")) continue;
    const nextLen = i + 1 < sents.length ? lens[i + 1]! : 0;
    const distNow = Math.abs(curLen - goal);
    const distNext = Math.abs(curLen + nextLen - goal);
    if (curLen >= goal || (nextLen > 0 && distNow <= distNext && rem >= 60)) {
      rows.push({ index: rows.length + 1, sentences: cur, hanCount: curLen });
      cur = [];
      curLen = 0;
    }
  }
  if (cur.length) rows.push({ index: rows.length + 1, sentences: cur, hanCount: curLen });
  return rows;
}
