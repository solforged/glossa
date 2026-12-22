// Parses Perseus canonical-latinLit EpiDoc TEI for one book of the Aeneid: Greenough's Latin (perseus-lat2) and
// Theodore C. Williams's English (perseus-eng2). Both mark Greenough's paragraphs as "cards" named by the Latin line
// that opens them: milestones before Latin lines, divs around English lines.
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { tidy } from "../../common";

export interface LatinLine {
  /** The line's number; both parts of a line divided between two paragraphs (2.13, 10.62) have it. */
  n: number;
  /**
   * The line as printed: what Greenough judges spurious in brackets (<del>), without speech marks (<q>), Perseus's
   * notes, or the misprints it corrects (<sic>).
   */
  text: string;
}

/** One of Greenough's paragraphs: the line it opens at and its lines. */
export interface LatinCard {
  start: number;
  lines: LatinLine[];
}

/** One English card: the Latin line it starts at and Williams's verse lines, in his paragraphs. */
export interface EnglishCard {
  start: number;
  paragraphs: string[][];
}

const children = (node: Node): Node[] => Array.from(node.childNodes as unknown as ArrayLike<Node>);
const isElement = (node: Node): node is Element => node.nodeType === 1;
const squeeze = (text: string): string => tidy(text.replace(/\s+/gu, " ")).trim();

/** Elements left out of the Latin: Perseus's notes, and misprints beside their correction (<corr>). */
const LATIN_OMITTED: ReadonlySet<string> = new Set(["note", "sic"]);
/** Elements left out of the English: Perseus's regularized spellings beside Williams's own (Pasiphaë). */
const ENGLISH_OMITTED: ReadonlySet<string> = new Set(["reg"]);
/**
 * Perseus's slips in the Latin's cards, corrected to the lines Williams's cards open at: cards numbered for another
 * line ("book.card": the line the card stands before) and cards left out ("book.line" of the line one opens).
 */
const MISNUMBERED: Readonly<Record<string, number>> = { "7.705": 706, "11.397": 399 };
const UNMARKED: ReadonlySet<string> = new Set(["12.672", "12.728"]);
/** Lines Greenough prints out of order ("book.line": the line it follows): 10.717–718 stand before 714–716. */
const REORDERED: Readonly<Record<string, number>> = { "10.717": 713, "10.714": 718, "10.719": 716 };

/**
 * Perseus's slips in typing Greenough's words ("book.line": [as typed, as printed]): forms that are no Latin word or
 * make no sense in the line, where LASLA's edition and Williams read the word, and names spelled as Greenough spells
 * them everywhere else.
 */
export const MISTYPED: Readonly<Record<string, readonly [string, string]>> = {
  "3.549": ["antemarum", "antemnarum"],
  "5.135": ["perfilsa", "perfusa"],
  "5.181": ["Ilium", "Illum"],
  "5.215": ["ana", "arva"],
  "5.514": ["Pota", "vota"],
  "5.652": ["inferet", "inferret"],
  "6.666": ["Sybilla", "Sibylla"],
  "7.340": ["inventus", "iuventus"],
  "8.214": ["Amphytrioniades", "Amphitryoniades"],
  "8.294": ["Hylaeeumque", "Hylaeumque"],
  "8.447": ["Ingentum", "Ingentem"],
  "9.501": ["Illionei", "Ilionei"],
  "9.567": ["agere", "aggere"],
  "10.20": ["Rutulli", "Rutuli"],
  "10.36": ["repetem", "repetam"],
  "11.588": ["abere", "labere"],
  "11.625": ["scopulusque", "scopulosque"],
  "12.55": ["monitura", "moritura"],
  "12.723": ["alitur", "aliter"],
};

/** A node's text as printed, with <del> in brackets and the `omitted` elements left out. */
function printed(node: Node, omitted: ReadonlySet<string>): string {
  if (!isElement(node)) return node.nodeType === 3 ? node.nodeValue ?? "" : "";
  if (omitted.has(node.tagName)) return "";
  const inner = children(node).map((child) => printed(child, omitted)).join("");
  return node.localName === "del" ? `[${inner.trim()}]` : inner;
}

function bookDiv(xml: string, book: number): Element {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const divs = Array.from(doc.getElementsByTagName("div") as unknown as ArrayLike<Element>)
    .filter((div) => div.getAttribute("subtype") === "book" && div.getAttribute("n") === String(book));
  if (divs.length !== 1) throw new Error(`Expected one Perseus book ${book} div, found ${divs.length}`);
  return divs[0]!;
}

const lineNumber = (l: Element): number => {
  const n = Number(l.getAttribute("n"));
  if (!Number.isInteger(n) || n < 1) throw new Error(`Perseus line without a number: ${l.toString()}`);
  return n;
};

/**
 * Greenough's paragraphs. A paragraph may open inside a line, marked by a milestone in the line (2.13 "incipiam. |
 * Fracti bello") or by a card before the line's second part, numbered 62b (10.62 "da, pater, Iliacos Teucris. | Tum
 * regia Iuno"); the line is then divided between the two paragraphs.
 */
export function parseLatin(xml: string, book: number): LatinCard[] {
  const cards: LatinCard[] = [];
  let pending: number | undefined;
  let last = 0;
  const add = (n: number, text: string) => {
    const card = cards.at(-1);
    if (!card) throw new Error(`Latin book ${book} does not open with a card`);
    if (!squeeze(text)) throw new Error(`Latin line ${n} is divided with nothing before or after the division`);
    const [typed, meant] = MISTYPED[`${book}.${n}`] ?? [];
    const words = squeeze(text).split(/(\p{L}+)/u);
    const at = typed ? words.indexOf(typed) : -1;
    if (typed && at < 0) throw new Error(`Latin line ${n} has no ${typed}`);
    if (at >= 0) words[at] = meant!;
    card.lines.push({ n, text: words.join("") });
  };
  for (const node of children(bookDiv(xml, book)).filter(isElement)) {
    if (node.localName === "milestone") {
      if (node.getAttribute("unit") !== "card" || pending !== undefined) throw new Error(`Unexpected Latin milestone ${node.toString()}`);
      const n = node.getAttribute("n") ?? "";
      pending = MISNUMBERED[`${book}.${n}`] ?? Number(n);
      continue;
    }
    if (node.localName !== "l") throw new Error(`Unexpected element in Latin book ${book}: ${node.localName}`);
    const [, digits, second] = /^(\d+)(b?)$/u.exec(node.getAttribute("n") ?? "") ?? [];
    const n = Number(digits);
    const after = second ? n : REORDERED[`${book}.${n}`] ?? n - 1;
    if (!digits || last !== after) throw new Error(`Latin line ${node.getAttribute("n")} follows ${last}`);
    if (second && (node.getAttribute("part") !== "F" || pending !== n)) throw new Error(`Latin line ${n}b does not open a card`);
    last = n;
    if (UNMARKED.has(`${book}.${n}`)) {
      if (pending !== undefined) throw new Error(`Perseus marks Latin card ${n}`);
      pending = n;
    }
    if (pending !== undefined) {
      if (pending !== n) throw new Error(`Latin card ${pending} stands before line ${n}`);
      cards.push({ start: n, lines: [] });
      pending = undefined;
    }
    let text = "";
    for (const part of children(node)) {
      if (isElement(part) && part.localName === "milestone") {
        if (part.getAttribute("unit") !== "para") throw new Error(`Unexpected milestone in Latin line ${n}: ${part.toString()}`);
        add(n, text);
        cards.push({ start: n, lines: [] });
        text = "";
        continue;
      }
      text += printed(part, LATIN_OMITTED);
    }
    // Perseus leaves debris after 11.87's full stop ("terrae.~.~.").
    add(n, text.replace(/(?:~\.)+/gu, ""));
  }
  if (pending !== undefined) throw new Error(`Latin book ${book} ends with a card`);
  return cards;
}

/** Slips in Perseus's transcription of Williams: [as it has them, as printed]. Each is found once. */
const WILLIAMS_SLIPS: readonly (readonly [string, string])[] = [
  ["cuch spoil", "such spoil"],
  ["and chicfly", "and chiefly"],
  ["antores, friend", "Antores, friend"],
  ["petilia, towers", "Petilia, towers"],
  ["in the eamp", "in the camp"],
  ["mighty fieid", "mighty field"],
  ["and fied away", "and fled away"],
  ["have clelivered", "have delivered"],
  ["vainly stove", "vainly strove"],
  ["To fing its", "To fling its"],
  ["struck companians", "struck companions"],
  ["his warriars", "his warriors"],
  ["tunics fiow", "tunics flow"],
  ["fierce fiame", "fierce flame"],
  ["burls to the yoke", "bulls to the yoke"],
  ["brief slumher", "brief slumber"],
  ["and traveiled", "and travelled"],
  ["o'crwhelming", "o'erwhelming"],
  ["odspring of", "offspring of"],
  ["love's induence", "love's influence"],
  ["palalce-wall", "palace-wall"],
  ["hereditary kindgom", "hereditary kingdom"],
  ["multudinous", "multitudinous"],
  ["them flutterlig", "them fluttering"],
  ["and frembling dies", "and trembling dies"],
  ["ciity-wall", "city-wall"],
  ["what condict was", "what conflict was"],
  ["the.dead", "the dead"],
  ["he cried, .", "he cried,"],
  ["King and Sire, .", "King and Sire,"],
  ["heart oterflowed", "heart o'erflowed"],
  ["to the `ground", "to the ground"],
];

/** The transcription's capital I for the l that begins a word ("Ioud", "Iord"), which Aeneid 7–12 is strewn with. */
const CAPITAL_L = /\bI(?=(?:oud(?:ly|est)?|ook(?:ed|ing)?|oom(?:ed|ing)|oos(?:e|ely|ened)|oad(?:ed|ing)|oathed|ong(?:er)?|ost|ov(?:e|ed|ers|ing)|ofty|oins|ord(?:s)?|ow|ot|et|ying|yre)\b)/gu;

/**
 * Williams's cards, with any paragraph he marks by a milestone inside a card split off as its own card (Aeneid 1.132
 * starts mid-line: "he voiced this word: | “What pride of birth or power"). A paragraph of his own (a milestone with
 * no card number) starts a paragraph inside the card. Place-name markup is dropped.
 */
export function parseEnglish(xml: string, book: number): EnglishCard[] {
  const cards: EnglishCard[] = [];
  let expected = 1;
  const source = WILLIAMS_SLIPS.reduce((text, [typed, meant]) => {
    if (!text.includes(typed)) throw new Error(`Williams no longer has "${typed}"; remove the repair`);
    return text.replace(typed, meant);
  }, xml).replace(CAPITAL_L, "l");
  // Perseus leaves small the first letter of some sentences that open a line.
  let ended = false;
  const add = (paragraph: string[], line: string) => {
    let text = squeeze(line);
    if (!text) return;
    if (ended) text = text.charAt(0).toUpperCase() + text.slice(1);
    ended = /\p{Ll}{3}\.$/u.test(text);
    paragraph.push(text);
  };
  for (const div of children(bookDiv(source, book)).filter(isElement)) {
    if (div.localName !== "div" || div.getAttribute("subtype") !== "card") throw new Error(`Unexpected English element ${div.localName}`);
    let paragraph: string[] = [];
    let card: EnglishCard = { start: Number(div.getAttribute("n")), paragraphs: [paragraph] };
    cards.push(card);
    for (const l of children(div).filter(isElement)) {
      if (l.localName !== "l") throw new Error(`Unexpected element in English card ${card.start}: ${l.localName}`);
      if (lineNumber(l) !== expected++) throw new Error(`English line ${l.getAttribute("n")} out of order`);
      let line = "";
      for (const part of children(l)) {
        if (isElement(part) && part.localName === "milestone") {
          add(paragraph, line);
          line = "";
          if (paragraph.length) {
            paragraph = [];
            if (part.getAttribute("unit") === "card") cards.push(card = { start: Number(part.getAttribute("n")), paragraphs: [paragraph] });
            else if (part.getAttribute("unit") === "para") card.paragraphs.push(paragraph);
            else throw new Error(`Unexpected milestone in English line ${l.getAttribute("n")}: ${part.toString()}`);
          }
          continue;
        }
        line += printed(part, ENGLISH_OMITTED);
      }
      add(paragraph, line);
    }
  }
  for (const [i, card] of cards.entries()) {
    if (!Number.isInteger(card.start) || (i && card.start <= cards[i - 1]!.start)) throw new Error(`English card ${card.start} out of order`);
    if (card.paragraphs.some((lines) => !lines.length)) throw new Error(`English card ${card.start} has an empty paragraph`);
  }
  return cards;
}
