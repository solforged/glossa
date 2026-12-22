// Phrases on a translation column: which words a selection takes, and where the saved ones stand on the page. A phrase
// numbers its words as the stored text has them (app/src/anchors.ts), so the page is read without what it adds.

import { TR_CALLS, wordSpans } from "../anchors";
import { MAX_HIGHLIGHT_ROWS, MAX_HIGHLIGHT_TOKENS } from "../highlights";
import type { WorkHighlightRecord } from "../protocol";

/** What the column shows that its stored text does not: labels, note calls, markers and another edition set beside it. */
const FURNITURE = ".note-btn, .slabel, .speaker, .chap, .prose-label, .lnum, .hl-end, .col-head, .hist-fig-btn, figure, .ed, rt";

/** The words of a translation column in order, each as a range over the page. */
function columnWords(col: Element): Range[] {
  let text = "";
  const nodes: { node: Text; at: number }[] = [];
  const visit = (node: Node) => {
    if (node instanceof Text) {
      nodes.push({ node, at: text.length });
      text += node.data;
      return;
    }
    if (!(node instanceof Element)) return;
    // A note call stands where the stored text has a space; the other furniture is not in it at all.
    if (node.matches(FURNITURE)) {
      if (node.matches(".note-btn")) text += " ";
      return;
    }
    const block = node.matches(".stanza, .l, .prose, .rubric, br");
    if (block) text += "\n";
    node.childNodes.forEach(visit);
    if (block) text += "\n";
  };
  col.childNodes.forEach(visit);

  let n = 0;
  const point = (offset: number): [Text, number] => {
    while (n + 1 < nodes.length && nodes[n + 1]!.at <= offset) n++;
    return [nodes[n]!.node, offset - nodes[n]!.at];
  };
  return wordSpans(text.replace(TR_CALLS, (call) => " ".repeat(call.length))).map(({ start, length }) => {
    const range = document.createRange();
    range.setStart(...point(start));
    // The end is taken inside the node holding the last letter, not at the start of the one after it.
    const [node, last] = point(start + length - 1);
    range.setEnd(node, last + 1);
    return range;
  });
}

const translationCol = (row: Element, side: string) => row.querySelector(`.col.translation[data-side="${CSS.escape(side)}"]`);

export interface TranslationSelection {
  side: string;
  startCite: string;
  startTok: number;
  startOrd: number;
  endCite: string;
  endTok: number;
  endOrd: number;
  tokCount: number;
  /** Short enough to save: at most MAX_HIGHLIGHT_TOKENS words in MAX_HIGHLIGHT_ROWS passages. */
  fits: boolean;
}

/** The words of translation side `side` that `range` touches, or null when it touches none. */
export function selectedTranslation(textEl: Element, range: Range, side: string): TranslationSelection | null {
  let first: { cite: string; ord: number; tok: number } | undefined;
  let last: typeof first;
  let tokCount = 0;
  for (const row of textEl.querySelectorAll<HTMLElement>(".row")) {
    const col = range.intersectsNode(row) && translationCol(row, side);
    if (!col) continue;
    columnWords(col).forEach((word, tok) => {
      if (range.compareBoundaryPoints(Range.START_TO_END, word) <= 0) return;
      if (range.compareBoundaryPoints(Range.END_TO_START, word) >= 0) return;
      last = { cite: row.dataset.cite!, ord: Number(row.dataset.ord), tok };
      first ??= last;
      tokCount++;
    });
  }
  if (!first || !last) return null;
  return {
    side,
    startCite: first.cite,
    startTok: first.tok,
    startOrd: first.ord,
    endCite: last.cite,
    endTok: last.tok,
    endOrd: last.ord,
    tokCount,
    fits: tokCount <= MAX_HIGHLIGHT_TOKENS && last.ord - first.ord < MAX_HIGHLIGHT_ROWS,
  };
}

/** Where a phrase saved on a translation stands: one range per loaded passage, `end` on the one with its last word. */
export function translationRanges(textEl: Element, h: WorkHighlightRecord): { range: Range; end: boolean }[] {
  const out: { range: Range; end: boolean }[] = [];
  for (const row of textEl.querySelectorAll<HTMLElement>(".row[data-ord]")) {
    const ord = Number(row.dataset.ord);
    if (ord < h.startOrd || ord > h.endOrd) continue;
    const col = translationCol(row, h.side!);
    if (!col) continue;
    const words = columnWords(col);
    const from = ord === h.startOrd ? words[h.startTok] : words[0];
    const to = ord === h.endOrd ? words[h.endTok] : words.at(-1);
    if (!from || !to) continue;
    const range = document.createRange();
    range.setStart(from.startContainer, from.startOffset);
    range.setEnd(to.endContainer, to.endOffset);
    out.push({ range, end: ord === h.endOrd });
  }
  return out;
}
