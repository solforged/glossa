// Parses Perseus canonical-greekLit EpiDoc TEI for a book of the Iliad or Odyssey: the Greek text (perseus-grc2) and
// A. T. Murray's English prose (perseus-eng3). Both mark the Loeb pages as "cards" named by the Greek line that opens
// them. Murray's prose is not line for line: Perseus also records, every fifth line, the point in his English where that
// line is reached. Those marks fall mid-sentence; rows.ts reads them to place a sentence of his at a Greek line.
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { tidyEnglish } from "../../lib/english";

export interface GreekLine {
  n: number;
  text: string;
  /** Allen's (or Murray's) text starts a new paragraph at this line. */
  paragraph: boolean;
}

export interface GreekBook {
  /** The lines in printed order. */
  lines: GreekLine[];
  /** First line of each Loeb page, ascending. */
  cards: number[];
}

/** One English page: the Greek line it opens at, its paragraphs, and Perseus's line marks. */
export interface EnglishCard {
  start: number;
  paragraphs: string[];
  /** A Greek line and the point where the English reaches it, counted in the page's characters without spaces. */
  marks: [line: number, at: number][];
}

const children = (node: Node): Node[] => Array.from(node.childNodes as unknown as ArrayLike<Node>);
const isElement = (node: Node): node is Element => node.nodeType === 1;
const collapse = (text: string): string => text.replace(/\s+/gu, " ").trim();

function bookDiv(xml: string, book: number): Element {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const divs = Array.from(doc.getElementsByTagName("div") as unknown as ArrayLike<Element>)
    .filter((div) => div.getAttribute("subtype")?.toLowerCase() === "book" && div.getAttribute("n") === String(book));
  if (divs.length !== 1) throw new Error(`Expected one Perseus book ${book} div, found ${divs.length}`);
  return divs[0]!;
}

/**
 * Book `book` of the Greek: numbered lines (speech wrappers and milestones read through) and the card milestones.
 * `misnamed` gives, by the line a card names, the line it stands before where the two differ; `omitted`, the numbers of
 * lines the edition leaves out without a word.
 */
export function parseGreek(xml: string, book: number, { misnamed = {}, omitted = [] }: {
  misnamed?: Readonly<Record<number, number>>;
  omitted?: readonly number[];
} = {}): GreekBook {
  const lines: GreekLine[] = [];
  const cards: number[] = [];
  const deleted: number[] = [...omitted]; // the numbers of lines left out
  let pending: number | undefined;
  const walk = (node: Element): void => {
    for (const child of children(node).filter(isElement)) {
      const name = child.localName;
      if (name === "milestone") {
        if (child.getAttribute("unit") !== "card") throw new Error(`Unexpected Greek milestone ${child.toString()}`);
        if (pending !== undefined) throw new Error(`Greek card ${pending} is followed by another card`);
        const named = Number(child.getAttribute("n"));
        pending = misnamed[named] ?? named;
      } else if (name === "l") {
        const n = Number(child.getAttribute("n"));
        if (!Number.isInteger(n) || n < 1) throw new Error(`Greek line "${child.getAttribute("n")}" is not numbered`);
        if (pending !== undefined) {
          if (pending !== n) throw new Error(`Greek card ${pending} stands before line ${n}`);
          cards.push(n);
          pending = undefined;
        }
        const inner = Array.from(child.getElementsByTagName("*") as unknown as ArrayLike<Element>);
        // A line the editor deletes (Il. 8.548, 550–552, which only Plato's Alcibiades II quotes) is left out, as
        // GLAUx leaves it out.
        if (inner.length === 1 && inner[0]!.localName === "del" && collapse(child.textContent ?? "") === collapse(inner[0]!.textContent ?? "")) {
          deleted.push(n);
          continue;
        }
        // Within a line: paragraph marks, and a quotation inside a speech (Il. 6.479), read through.
        const marks = inner.filter((el) => el.localName === "milestone");
        const quotes = inner.filter((el) => el.localName === "q");
        if (marks.length + quotes.length !== inner.length || marks.some((el) => !/^para$/iu.test(el.getAttribute("unit") ?? ""))) {
          throw new Error(`Greek line ${n} has markup other than paragraph marks and quotations`);
        }
        lines.push({ n, text: collapse(child.textContent ?? ""), paragraph: marks.length > 0 });
      } else if (name === "note") {
        // Lines the editor omits (Il. 9.458–461, which only Plutarch quotes), as GLAUx does.
        const [, from, to] = /^This edition omits lines (\d+)-(\d+)\.$/u.exec(collapse(child.textContent ?? "")) ?? [];
        if (!from) throw new Error(`Unexpected note in Greek book ${book}: ${child.textContent}`);
        for (let n = Number(from); n <= Number(to); n++) deleted.push(n);
      } else if (name === "q") {
        walk(child);
      } else throw new Error(`Unexpected element in Greek book ${book}: ${name}`);
    }
  };
  walk(bookDiv(xml, book));
  if (pending !== undefined || cards[0] !== 1) throw new Error(`Greek book ${book} does not open with a card`);
  // The editor may print a line out of its numbered place (Od. 3.305 before 304), but every number is printed once.
  const numbers = [...lines.map((line) => line.n), ...deleted].sort((a, b) => a - b);
  if (numbers.some((n, i) => n !== i + 1)) throw new Error(`Greek book ${book} does not number its lines 1 to ${numbers.length}`);
  return { lines, cards };
}

/**
 * Murray's cards, each a list of paragraphs. His page-long paragraphs are one <p> per card; the Iliad's file also
 * breaks paragraphs by a new line in the text and by <quote> (a speech); the Odyssey's file wraps its lines, so a
 * new line there is a space. Footnote markers are dropped; the five-line marks are read as the space they replace
 * (a hyphen at the end of the English line joins).
 */
export function parseEnglish(xml: string, book: number, newlines: "paragraphs" | "spaces"): EnglishCard[] {
  const cards: EnglishCard[] = [];
  for (const div of children(bookDiv(xml, book)).filter(isElement)) {
    if (div.localName !== "div" || div.getAttribute("subtype") !== "card") throw new Error(`Unexpected English element ${div.localName}`);
    let text = "";
    const marks: EnglishCard["marks"] = [];
    const walk = (node: Node): void => {
      if (node.nodeType === 3) {
        const value = node.nodeValue ?? "";
        text += newlines === "spaces" ? value.replace(/\s*\n\s*/gu, " ") : value;
        return;
      }
      if (!isElement(node)) return;
      switch (node.localName) {
        case "note": // a footnote marker: keep the space a printed marker stood between
          if (/[,;:.?!)]$/u.test(text)) text += " ";
          return;
        case "milestone":
          if (node.getAttribute("unit") !== "line") throw new Error(`Unexpected English milestone ${node.toString()}`);
          if (!/[-‐]$/u.test(text)) text += " ";
          marks.push([Number(node.getAttribute("n")), text.replace(/\s/gu, "").length]);
          return;
        case "quote":
          text += "\n";
          children(node).forEach(walk);
          text += "\n";
          return;
        case "p":
        case "placeName":
        case "corr":
          children(node).forEach(walk);
          return;
        default:
          throw new Error(`Unexpected element in English card: ${node.localName}`);
      }
    };
    for (const p of children(div).filter(isElement)) {
      if (p.localName !== "p") throw new Error(`Unexpected element in English card ${div.getAttribute("n")}: ${p.localName}`);
      text += "\n";
      walk(p);
    }
    const paragraphs = text.split("\n").map(tidyEnglish).filter(Boolean);
    cards.push({ start: Number(div.getAttribute("n")), paragraphs, marks });
  }
  for (const [i, card] of cards.entries()) {
    if (!Number.isInteger(card.start) || (i && card.start <= cards[i - 1]!.start) || !card.paragraphs.length) {
      throw new Error(`English card ${card.start} out of order or empty`);
    }
  }
  return cards;
}
