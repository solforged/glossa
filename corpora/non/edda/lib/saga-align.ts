// Sentences of the saga set against Dasent's: Gale and Church's length model, pulled straight by the names both
// sides mention. Dasent's sentences and paragraphs are longer than the edition's, and his chapters are divided
// otherwise, so the whole text is aligned as one.

import type { DasentUnit } from "./saga";

/** What is compared of a sentence on either side. */
export interface Span {
  length: number;
  names: string[];
  /** It opens a paragraph. */
  opens?: boolean;
}

/** A name as both sides spell it, near enough: "Höskuldur" and "Hauskuld", "Unnur" and "Unna". */
export function nameKey(name: string): string {
  return name.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/þ/g, "th").replace(/ð/g, "d").replace(/æ/g, "ae").replace(/au/g, "o")
    .replace(/(?:'s|ur|[rsai])$/, "").slice(0, 5);
}

/** The capitalized words of an English sentence after its first, and that one too unless it is a common word. */
const COMMON_OPENERS: Readonly<Record<string, true>> = Object.fromEntries(
  ("a after all an and as at be but by come do for from go he her here his how i if in is it let much my no nor now of on one " +
    "or our she so some that the their then there these they this those thou thy to was we well what when where who why " +
    "with yes yet you").split(" ").map((word) => [word, true as const]),
);

export function englishSpan(unit: DasentUnit): Span {
  const text = unit.lines.join(" ").replace(/\[\d+\]/g, "");
  const names = (text.match(/\p{Lu}[\p{L}']+/gu) ?? []).filter((word) => !Object.hasOwn(COMMON_OPENERS, word.toLowerCase()));
  return { length: text.length, names: names.map(nameKey) };
}

/** Sentences taken from each side in one step, and how much rarer the step is than one against one. */
const BEADS: readonly (readonly [on: number, en: number, penalty: number])[] = [
  [1, 1, 0], [2, 1, 2], [1, 2, 2.2], [3, 1, 3.6], [1, 3, 4], [2, 2, 3.5], [4, 1, 5], [1, 4, 5.5], [1, 0, 6], [0, 1, 5.5],
];
const VARIANCE = 6.8;
/** The cost of setting one sentence against sentences of two paragraphs of the saga, the rows of the reader. */
const CROSSING = 3;
/** How far the path may stray from the diagonal, in sentences. */
const BAND = 500;

/** The English sentences (as `[from, to)`) set against each run of the saga's sentences `[from, to)`, in order. */
export interface Bead {
  on: [number, number];
  en: [number, number];
}

export function alignSpans(on: readonly Span[], en: readonly Span[]): Bead[] {
  const n = on.length;
  const m = en.length;
  const total = (spans: readonly Span[]) => spans.reduce((sum, span) => sum + span.length, 0);
  const ratio = total(en) / total(on);
  const width = 2 * BAND + 1;
  const low = (i: number) => Math.round((i * m) / n) - BAND;
  const cost = new Float64Array((n + 1) * width).fill(Infinity);
  const step = new Uint8Array((n + 1) * width);
  cost[BAND] = 0;
  const price = (i: number, di: number, j: number, dj: number): number => {
    // A sentence the translation leaves out (a genealogy, mostly) costs the same however long and full of names.
    if (!dj) return 0;
    let onLength = 0;
    let enLength = 0;
    const onNames = new Set<string>();
    const enNames = new Set<string>();
    for (let k = i - di; k < i; k++) {
      onLength += on[k]!.length;
      for (const name of on[k]!.names) onNames.add(name);
    }
    for (let k = j - dj; k < j; k++) {
      enLength += en[k]!.length;
      for (const name of en[k]!.names) enNames.add(name);
    }
    let shared = 0;
    let crossed = 0;
    for (let k = i - di + 1; k < i; k++) if (on[k]!.opens) crossed++;
    for (const name of onNames) if (enNames.has(name)) shared++;
    const delta = (enLength - onLength * ratio) / Math.sqrt((Math.max(onLength, 20)) * VARIANCE);
    return Math.min(0.5 * delta * delta, 12) + 0.6 * (onNames.size + enNames.size - 2 * shared) - 1.2 * shared + CROSSING * crossed;
  };
  for (let i = 0; i <= n; i++) {
    for (let j = Math.max(0, low(i)); j <= Math.min(m, low(i) + 2 * BAND); j++) {
      const here = i * width + (j - low(i));
      BEADS.forEach(([di, dj, penalty], s) => {
        if (di > i || dj > j) return;
        const offset = j - dj - low(i - di);
        if (offset < 0 || offset >= width) return;
        const before = cost[(i - di) * width + offset]!;
        if (before === Infinity) return;
        const sum = before + penalty + price(i, di, j, dj);
        if (sum < cost[here]!) {
          cost[here] = sum;
          step[here] = s;
        }
      });
    }
  }
  const beads: Bead[] = [];
  for (let i = n, j = m; i > 0 || j > 0;) {
    const offset = j - low(i);
    if (cost[i * width + offset] === Infinity) throw new Error("No alignment within the band");
    const [di, dj] = BEADS[step[i * width + offset]!]!;
    beads.push({ on: [i - di, i], en: [j - dj, j] });
    i -= di;
    j -= dj;
  }
  return beads.reverse();
}

/**
 * The rows' sentences with the cuts the length model gets wrong set right: `opens` names the words a row's English
 * opens on (`alignment/<slug>.json`), which may stand inside a sentence, where Dasent runs two rows' clauses
 * together. A row left with no words is one he leaves out.
 */
export function reopen(rows: readonly DasentUnit[][], ids: readonly string[],
  opens: Readonly<Record<string, string>>): DasentUnit[][] {
  const units = rows.flat();
  // All the English as one string, and where each sentence and each row starts in it.
  const texts = units.map((unit) => unit.lines.join("\n"));
  const at: number[] = [];
  let length = 0;
  for (const text of texts) {
    at.push(length);
    length += text.length + 1;
  }
  const full = texts.join("\n");
  let unit = 0;
  const starts = rows.map((row) => {
    const start = at[unit] ?? full.length;
    unit += row.length;
    return start;
  });
  const unknown = new Set(Object.keys(opens));
  for (const [i, id] of ids.entries()) {
    const phrase = opens[id];
    if (phrase === undefined) continue;
    unknown.delete(id);
    const found = full.indexOf(phrase, starts[i - 1] ?? 0);
    if (found < 0) throw new Error(`alignment ${id}: no "${phrase}" after the row before`);
    starts[i] = found;
  }
  if (unknown.size) throw new Error(`alignment: no rows ${[...unknown].join(", ")}`);
  starts.push(full.length);
  let next = 0;
  return ids.map((id, i) => {
    const from = starts[i]!;
    const to = starts[i + 1]!;
    if (to < from) throw new Error(`alignment ${ids[i + 1]}: opens before ${id} does`);
    const out: DasentUnit[] = [];
    while (next < units.length && at[next]! + texts[next]!.length <= from) next++;
    for (let k = next; k < units.length && at[k]! < to; k++) {
      const whole = units[k]!;
      const begin = Math.max(0, from - at[k]!);
      const end = Math.min(texts[k]!.length, to - at[k]!);
      if (begin === 0 && end === texts[k]!.length) out.push(whole);
      else {
        if (whole.verse) throw new Error(`alignment ${id}: a cut inside a stanza`);
        const part = texts[k]!.slice(begin, end).trim();
        if (part) out.push({ lines: [part], opens: whole.opens && begin === 0 });
      }
    }
    return out;
  });
}
