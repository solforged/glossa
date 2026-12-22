import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import type { Span, SpanKind } from "../lib/text";
import { BREAK, tidyEnglish } from "../lib/english";

interface Verse {
  n: string;
  spans: Span[];
  paragraph: boolean;
  gap?: string;
}

export interface GreekRow {
  id: string;
  verses: Verse[];
}

interface EnglishRow {
  paragraphs: string[];
  notes: string[];
}

const children = (node: Node) => Array.from(node.childNodes);
const collapse = (text: string) => text.replace(/\s+/gu, " ").trim();
const escape = (text: string) => text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;");
const element = (node: Node): node is Element => node.nodeType === 1;

function edition(xml: string, type: string): Element {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const body = doc.getElementsByTagName("body").item(0);
  const divs = body && children(body).filter(element);
  if (divs?.length !== 1 || divs[0]?.localName !== "div" || divs[0].getAttribute("type") !== type) {
    throw new Error(`Expected a single Hesiod ${type} div`);
  }
  return divs[0];
}

function number(el: Element): string {
  const n = el.getAttribute("n");
  if (!n || !/^\d+[a-z]?$/u.test(n)) throw new Error(`Hesiod: invalid ${el.localName} number ${n}`);
  return n;
}

function card(el: Element): string {
  if (el.getAttribute("unit") !== "card") throw new Error(`Hesiod: unexpected milestone ${el}`);
  return number(el);
}

function verseSpans(el: Element, kind: SpanKind): Span[] {
  const spans: Span[] = [];
  for (const node of children(el)) {
    if (node.nodeType === 3) {
      spans.push({ text: (node.nodeValue ?? "").replace(/\s+/gu, " "), kind });
    } else if (element(node)) {
      if (node.localName !== "add" && node.localName !== "del") throw new Error(`Hesiod: unexpected verse markup ${node}`);
      spans.push(...verseSpans(node, node.localName === "add" ? "supplied" : "deleted"));
    }
  }
  return spans;
}

/** Card and verse order are the edition's, not numeric order. Lettered verses get exact row citations. */
export function parseGreek(xml: string, worksAndDays: boolean): { rows: GreekRow[]; cards: string[] } {
  const rows: GreekRow[] = [];
  const cards: string[] = [];
  const seen = new Set<string>();
  let pendingCard: string | undefined;
  let gap: string | undefined;
  let previousLettered = false;
  const walk = (parent: Element): void => {
    for (const node of children(parent).filter(element)) {
      switch (node.localName) {
        case "sp": walk(node); break;
        case "gap": {
          const mark = node.getAttribute("rend")?.trim();
          if (gap || node.getAttribute("reason") !== "ellipsis" || !mark) throw new Error(`Hesiod: unexpected gap ${node}`);
          gap = mark;
          break;
        }
        case "milestone":
          if (pendingCard) throw new Error(`Hesiod: empty Greek card ${pendingCard}`);
          pendingCard = card(node);
          cards.push(pendingCard);
          break;
        case "l": {
          const n = number(node);
          if (seen.has(n) || (pendingCard && pendingCard !== n)) throw new Error(`Hesiod: unexpected verse ${n} at card ${pendingCard}`);
          seen.add(n);
          const lettered = /[a-z]$/u.test(n);
          if (pendingCard || lettered || previousLettered) rows.push({ id: n, verses: [] });
          const row = rows.at(-1);
          if (!row) throw new Error(`Hesiod ${n}: verse before first Greek card`);
          let spans = verseSpans(node, "text");
          // Perseus's deletion tags cut through words in these four bracketed verses.
          if (worksAndDays && /^169[a-d]$/u.test(n)) spans = [{ text: node.textContent ?? "", kind: "deleted" }];
          while (spans.length && !spans[0]!.text.trim()) spans.shift();
          while (spans.length && !spans.at(-1)!.text.trim()) spans.pop();
          if (!spans.length) throw new Error(`Hesiod ${n}: empty verse`);
          spans[0]!.text = spans[0]!.text.trimStart();
          spans.at(-1)!.text = spans.at(-1)!.text.trimEnd();
          row.verses.push({ n, spans, paragraph: node.getAttribute("rend") === "align(indent)", gap });
          pendingCard = gap = undefined;
          previousLettered = lettered;
          break;
        }
        default: throw new Error(`Hesiod: unexpected Greek element ${node.localName}`);
      }
    }
  };
  walk(edition(xml, "edition"));
  if (cards[0] !== "1" || pendingCard || gap) throw new Error("Hesiod: incomplete Greek cards");
  return { rows, cards };
}

function noteHtml(note: Element): string {
  function render(node: Node): string {
    if (node.nodeType === 3) return escape(node.nodeValue ?? "");
    if (!element(node)) return "";
    const text = children(node).map(render).join("");
    // These stand against the words around them with no space.
    switch (node.localName) {
      case "hi": return `${BREAK}<i>${text}</i>${BREAK}`;
      case "foreign": return `${BREAK}${node.getAttribute("xml:lang") === "grc" ? `<span lang="grc">${text}</span>` : text}${BREAK}`;
      case "placeName": return `${BREAK}${text}${BREAK}`;
      default: throw new Error(`Hesiod: unexpected note markup ${node.localName}`);
    }
  }
  return tidyEnglish(children(note).map(render).join(""));
}

/** A card may start inside an English <l>. Only card and supplemental row boundaries split the prose. */
export function parseEnglish(xml: string, cards: readonly string[], breaks: ReadonlySet<string>): Map<string, EnglishRow> {
  const raw = new Map<string, { parts: string[]; notes: string[] }>();
  let row: { parts: string[]; notes: string[] } | undefined;
  let nextCard = 0;
  function start(id: string): void {
    if (raw.has(id)) throw new Error(`Hesiod: duplicate English row ${id}`);
    row = { parts: [], notes: [] };
    raw.set(id, row);
  }
  function append(text: string): void {
    if (row) row.parts.push(text);
    else if (text.trim()) throw new Error("Hesiod: prose before first English card");
  }
  function walk(node: Node): void {
    if (node.nodeType === 3) {
      append(node.nodeValue ?? "");
    } else if (element(node)) {
      switch (node.localName) {
        case "milestone": {
          const n = card(node);
          if (cards[nextCard++] !== n) throw new Error(`Hesiod: unmatched English card ${n}`);
          start(n);
          break;
        }
        case "l": {
          const n = number(node);
          if (breaks.has(n)) start(n);
          append(" ");
          children(node).forEach(walk);
          break;
        }
        case "placeName": children(node).forEach(walk); break;
        case "note":
          if (!row) throw new Error("Hesiod: note before first English card");
          row.notes.push(noteHtml(node));
          append(BREAK);
          break;
        default: throw new Error(`Hesiod: unexpected English element ${node.localName}`);
      }
    }
  }
  children(edition(xml, "translation")).forEach(walk);
  if (nextCard !== cards.length) throw new Error(`Hesiod: ${nextCard} English cards for ${cards.length} Greek cards`);
  const rows = new Map<string, EnglishRow>();
  for (const [id, { parts, notes }] of raw) {
    const paragraphs = parts.join("").split(/\n[^\S\n]*\n/u).map(tidyEnglish).filter(Boolean);
    if (!paragraphs.length) throw new Error(`Hesiod: empty translation at ${id}`);
    rows.set(id, { paragraphs, notes });
  }
  return rows;
}
