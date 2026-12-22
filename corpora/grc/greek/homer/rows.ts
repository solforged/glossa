// Cuts a Loeb page of Homer, Greek beside Murray's prose, into rows of a paragraph each. A row ends only where both
// sides do: after a Greek line that closes a sentence, and before a paragraph or sentence of Murray's that begins at the
// next. Perseus records the point in the English where every fifth line is reached, so the line at which an English
// sentence begins is known to within a line or so.
import type { EnglishCard, GreekLine } from "./lib/perseus";

/** A row's share of a page. */
export interface PageRow {
  /** The page's printed lines the row holds: from `from` up to the next row's. */
  from: number;
  /** Murray's paragraphs, a paragraph that the cut divides given in its two parts. */
  paragraphs: string[];
}

/** The length in lines a row is cut towards. */
const TARGET_LINES = 10;
/** How far, in lines, an English sentence's place may be from the Greek line it is paired with. */
const TOLERANCE = 1.5;
/** What a cut costs for each squared line of that distance, against the squared lines a row is off its length. */
const DISTANCE_COST = 10;
/** What a cut gains for each side on which it is also a paragraph. */
const PARAGRAPH_GAIN = 6;

/** A sentence of either side, or a weaker pause that competes with it for a place. */
interface Break {
  /** The Greek line it falls at; a fraction within a line. */
  line: number;
  /** Ends a sentence: a row may be cut here. */
  sentence: boolean;
  paragraph: boolean;
}
interface GreekBreak extends Break {
  /** Index of the line the break stands before. */
  index: number;
}
interface EnglishBreak extends Break {
  paragraphIndex: number;
  /** Where in that paragraph the next sentence starts. */
  offset: number;
}

/**
 * The Greek pauses: a full stop or question mark ends a sentence, a raised point is weaker. One within a line competes
 * for the English but cuts no row, nor does one where the numbering breaks.
 */
function greekBreaks(lines: readonly GreekLine[]): GreekBreak[] {
  const breaks: GreekBreak[] = [];
  for (const [index, line] of lines.entries()) {
    for (const match of line.text.matchAll(/[.;·]/gu)) {
      if (match.index < line.text.length - 1) {
        breaks.push({ index, line: line.n + match.index / line.text.length, sentence: false, paragraph: false });
        continue;
      }
      const next = lines[index + 1];
      if (next?.n === line.n + 1) {
        breaks.push({ index: index + 1, line: next.n, sentence: match[0] !== "·", paragraph: next.paragraph });
      }
    }
  }
  return breaks;
}

/**
 * Murray's pauses and the line each falls at, read between the line marks (and the page's ends) by the length of his
 * prose without its spaces.
 */
function englishBreaks(page: EnglishCard, end: number): EnglishBreak[] {
  const length = (text: string): number => text.replace(/ /gu, "").length;
  const total = page.paragraphs.reduce((n, text) => n + length(text), 0);
  const anchors: [at: number, line: number][] = [[0, page.start]];
  for (const [line, at] of page.marks) {
    const [lastAt, lastLine] = anchors.at(-1)!;
    // A mark misnumbered in the file (Od. 16.280 is printed 580) is passed over.
    if (at > lastAt && at < total && line > lastLine && line < end) anchors.push([at, line]);
  }
  anchors.push([total, end]);
  let segment = 1;
  const lineAt = (at: number): number => {
    while (anchors[segment]![0] < at) segment++;
    const [fromAt, fromLine] = anchors[segment - 1]!;
    const [toAt, toLine] = anchors[segment]!;
    return fromLine + (toLine - fromLine) * (at - fromAt) / (toAt - fromAt);
  };

  const breaks: EnglishBreak[] = [];
  let before = 0;
  for (const [paragraphIndex, text] of page.paragraphs.entries()) {
    if (paragraphIndex) breaks.push({ paragraphIndex, offset: 0, line: lineAt(before), sentence: true, paragraph: true });
    let last = 0;
    for (const match of text.matchAll(/([.?!;:])[”’"')\]]* (?=([“‘"'(]?\p{Lu})?)/gu)) {
      const offset = match.index + match[0].length;
      before += length(text.slice(last, offset));
      last = offset;
      const sentence = !";:".includes(match[1]!) && match[2] !== undefined;
      breaks.push({ paragraphIndex, offset, line: lineAt(before), sentence, paragraph: false });
    }
    before += length(text.slice(last));
  }
  return breaks;
}

/** The item of `breaks` (not empty) nearest to `line`. */
const nearest = <T extends Break>(breaks: readonly T[], line: number): T =>
  breaks.reduce((best, b) => (Math.abs(b.line - line) < Math.abs(best.line - line) ? b : best));

/**
 * The lines by which a page's marks stand early or late, which a whole page's may (Il. 1.1–32 marks the end of each
 * fifth line): the shift that brings Murray's sentences closest to the Greek ones.
 */
function markShift(greek: readonly GreekBreak[], english: readonly EnglishBreak[]): number {
  const starts = greek.filter((g) => g.sentence);
  if (!starts.length) return 0;
  const fit = (shift: number): number => english.reduce((sum, e) =>
    (e.sentence ? sum + Math.max(0, 1 - Math.abs(nearest(starts, e.line + shift).line - e.line - shift)) : sum), 0);
  return [1, -1].reduce((best, shift) => (fit(shift) > fit(best) ? shift : best), 0);
}

/**
 * The rows of a page whose printed lines are `lines` and whose next page opens at line `end`. A sentence of each side
 * is paired only where each is the other's nearest pause; of those places the cuts are chosen that keep the rows
 * nearest TARGET_LINES.
 */
export function cutPage(lines: readonly GreekLine[], page: EnglishCard, end: number): PageRow[] {
  const greek = greekBreaks(lines);
  const read = englishBreaks(page, end);
  const shift = markShift(greek, read);
  const english = read.map((e) => ({ ...e, line: e.line + shift }));
  const places: { greek: GreekBreak; english: EnglishBreak; cost: number }[] = [];
  for (const g of greek) {
    if (!g.sentence || !english.length) continue;
    const e = nearest(english, g.line);
    const distance = Math.abs(e.line - g.line);
    if (!e.sentence || distance > TOLERANCE || nearest(greek, e.line) !== g) continue;
    const gain = PARAGRAPH_GAIN * (Number(g.paragraph) + Number(e.paragraph));
    places.push({ greek: g, english: e, cost: DISTANCE_COST * distance ** 2 - gain });
  }

  // best[i]: the cheapest way to cut the page up to place i (the last entry is the page's end), and the cut before it.
  const ends = [...places.map((p) => ({ index: p.greek.index, cost: p.cost })), { index: lines.length, cost: 0 }];
  const best: { cost: number; previous: number }[] = [];
  for (const [i, to] of ends.entries()) {
    let choice = { cost: (to.index - TARGET_LINES) ** 2 + to.cost, previous: -1 };
    for (let j = 0; j < i; j++) {
      const cost = best[j]!.cost + (to.index - ends[j]!.index - TARGET_LINES) ** 2 + to.cost;
      if (cost < choice.cost) choice = { cost, previous: j };
    }
    best.push(choice);
  }
  const cuts: (typeof places)[number][] = [];
  for (let i = best.at(-1)!.previous; i >= 0; i = best[i]!.previous) cuts.unshift(places[i]!);

  const starts = [{ index: 0, paragraphIndex: 0, offset: 0 }, ...cuts.map((c) => ({
    index: c.greek.index, paragraphIndex: c.english.paragraphIndex, offset: c.english.offset,
  }))];
  return starts.map((start, i): PageRow => {
    const next = starts[i + 1] ?? { paragraphIndex: page.paragraphs.length, offset: 0 };
    const paragraphs = page.paragraphs.slice(start.paragraphIndex, next.offset ? next.paragraphIndex + 1 : next.paragraphIndex)
      .map((text, p, all) => {
        const to = next.offset && p === all.length - 1 ? next.offset : text.length;
        return text.slice(p ? 0 : start.offset, to).trimEnd();
      });
    return { from: start.index, paragraphs };
  });
}
