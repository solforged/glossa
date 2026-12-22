// Parses Perseus canonical-greekLit EpiDoc TEI for one book of Pindar's victory odes: the Greek of Sandys's Loeb
// (perseus-grc2) and Diane Arnson Svarlien's English (perseus-eng2, the Pythians' perseus-eng3). Each ode is a
// <div subtype="poem"> whose strophes, antistrophes and epodes are milestones between its numbered lines. Svarlien's
// English runs in passages (<l n>) named by the Greek line they open at; each lies inside one strophe of the Greek, and
// her milestones match the Greek's.
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { gluedMark, type Span, type SpanKind } from "../../lib/text";
import { esc } from "../../../../../scripts/core/html";
import { tidyEnglish } from "../../lib/english";

export interface GreekLine {
  n: number;
  spans: Span[];
}

/** A strophe, antistrophe or epode, by its milestone: "str.", "ant." or "epode", and its number in the ode. */
export interface Strophe<T> {
  kind: string;
  n: number;
  items: T[];
}

export interface Ode<T> {
  n: number;
  strophes: Strophe<T>[];
}

/** One passage of Svarlien's English: the Greek line it opens at, its text, and her notes on it (HTML). */
export interface EnglishPassage {
  n: number;
  text: string;
  notes: string[];
}

const children = (node: Node): Node[] => Array.from(node.childNodes as unknown as ArrayLike<Node>);
const isElement = (node: Node): node is Element => node.nodeType === 1;
const collapse = (text: string): string => text.replace(/\s+/gu, " ").trim();

function poems(xml: string): Element[] {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  return Array.from(doc.getElementsByTagName("div") as unknown as ArrayLike<Element>)
    .filter((div) => div.getAttribute("subtype") === "poem");
}

const STROPHE_KINDS = new Set(["str.", "ant.", "epode"]);

interface Walk<T> {
  what: string;
  /** Reads a numbered line (<l n>), wherever a <q> or the like wraps it. */
  line: (l: Element, n: number) => T;
  /** Adds a half-line numbered "17b" to the line before it; without it, such a line throws. */
  half?: (before: T, l: Element) => void;
  /** A milestone's kind: str., ant. or epode. */
  kind?: (m: Element) => string;
}

/** An ode's lines, strophe by strophe, by its milestones. */
function strophes<T>(poem: Element, { what, line, half, kind = (m) => m.getAttribute("subtype") ?? "" }: Walk<T>): Strophe<T>[] {
  const out: Strophe<T>[] = [];
  let numbered = 0;
  for (const child of children(poem).filter(isElement)) {
    const name = child.localName;
    if (name === "head") continue;
    if (name === "milestone") {
      const k = kind(child);
      if (!STROPHE_KINDS.has(k) || child.getAttribute("unit") !== "strophe") throw new Error(`${what}: unexpected milestone ${child.toString()}`);
      out.push({ kind: k, n: Number(child.getAttribute("n")), items: [] });
    } else if (name === "l") {
      const at = child.getAttribute("n") ?? "";
      const items = out.at(-1)?.items;
      if (!items) throw new Error(`${what}: line ${at} stands before the first strophe`);
      if (half && at === `${numbered}b` && items.length) {
        half(items.at(-1)!, child);
        continue;
      }
      const n = Number(at);
      if (!Number.isInteger(n) || n <= numbered) throw new Error(`${what}: line ${at} follows ${numbered}`);
      numbered = n;
      items.push(line(child, n));
    } else throw new Error(`${what}: unexpected element ${name}`);
  }
  for (const s of out) if (!s.items.length) throw new Error(`${what}: ${s.kind} ${s.n} is empty`);
  return out;
}

/**
 * A Greek line's text in spans. Milestones (Stephanus's numbers) are dropped; <q> (a speech) is read through; <add> is
 * the editor's supplement. <seg type="sling"> marks letters read as one syllable inside a word (ἱέ|ρεα), and the file
 * sets it off with spaces that are not in the text, so the spaces next to it are dropped. <del> is a word the editor
 * deletes (one, at P. 5.69).
 */
function greekSpans(l: Element, what: string): Span[] {
  // The line's characters, each with whether it is supplied.
  const chars: { c: string; kind: SpanKind }[] = [];
  let glue = false; // the next text's leading spaces belong to a sling
  const walk = (node: Node, kind: SpanKind): void => {
    if (node.nodeType === 3) {
      let text = node.nodeValue ?? "";
      if (glue) text = text.replace(/^\s+/u, "");
      if (text) glue = false;
      for (const c of text) chars.push({ c, kind });
      return;
    }
    if (!isElement(node)) return;
    switch (node.localName) {
      case "milestone":
      case "l": // an empty <l/> stray inside an <add>
        return;
      case "q":
        children(node).forEach((c) => walk(c, kind));
        return;
      case "add":
        children(node).forEach((c) => walk(c, "supplied"));
        return;
      case "del":
        children(node).forEach((c) => walk(c, "deleted"));
        return;
      case "seg":
        if (node.getAttribute("type") !== "sling") throw new Error(`${what}: unexpected seg ${node.toString()}`);
        while (chars.length && /\s/u.test(chars.at(-1)!.c)) chars.pop();
        children(node).forEach((c) => walk(c, kind));
        glue = true;
        return;
      default:
        throw new Error(`${what}: unexpected element ${node.localName} in a line`);
    }
  };
  children(l).forEach((c) => walk(c, "text"));
  // Collapse the spaces, drop those at the ends and the one the file leaves before punctuation, then join the runs.
  const kept: typeof chars = [];
  for (const ch of chars) {
    const space = /\s/u.test(ch.c);
    if (space && (!kept.length || kept.at(-1)!.c === " ")) continue;
    if (/[,.;·:!?]/u.test(ch.c) && kept.at(-1)?.c === " ") kept.pop();
    if (gluedMark(kept.at(-2)?.c, kept.at(-1)?.c, ch.c)) kept.push({ c: " ", kind: ch.kind });
    kept.push(space ? { c: " ", kind: ch.kind } : ch);
  }
  if (kept.at(-1)?.c === " ") kept.pop();
  const spans: Span[] = [];
  for (const { c, kind } of kept) {
    const last = spans.at(-1);
    if (last && last.kind === kind) last.text += c;
    else spans.push({ text: c, kind });
  }
  return spans;
}

/**
 * Every ode of the book: the Greek lines, strophe by strophe. Isthmian 4 has two half-lines, 17b and 18b, which keep
 * the numbering of an older edition; each is printed as the end of the line before it.
 */
export function parseGreek(xml: string, book: string): Ode<GreekLine>[] {
  return poems(xml).map((poem) => {
    const n = Number(poem.getAttribute("n"));
    const what = `${book} ${n} (Greek)`;
    return {
      n,
      strophes: strophes(poem, {
        what,
        line: (l, line) => ({ n: line, spans: greekSpans(l, `${what} ${line}`) }),
        half: (before, l) => before.spans.push({ text: " ", kind: "text" }, ...greekSpans(l, `${what} ${l.getAttribute("n")}`)),
      }),
    };
  });
}

/**
 * Every ode of the book in Svarlien's English: her passages, strophe by strophe. Place names and the like are read as
 * their text; a <choice> reads its correction; each <note> is cut out to the passage's notes. Two Nemean milestones
 * (N. 9 and 10) have neither subtype nor number; both stand where the Greek opens a strophe, and are read as one with
 * no number (NaN).
 */
export function parseEnglish(xml: string, book: string): Ode<EnglishPassage>[] {
  return poems(xml).map((poem) => {
    const n = Number(poem.getAttribute("n"));
    const what = `${book} ${n} (English)`;
    return {
      n,
      strophes: strophes(poem, { what, line: (l, line) => passage(l, `${what} ${line}`, line), kind: (m) => m.getAttribute("subtype") ?? "str." }),
    };
  });
}

/** The Pythians' file types « for the apostrophe (man«s). */
const apostrophes = (text: string): string => text.replace(/«/gu, "’");

function passage(l: Element, what: string, n: number): EnglishPassage {
  const notes: string[] = [];
  const text = (node: Node, html: boolean): string => {
    if (node.nodeType === 3) return html ? esc(apostrophes(node.nodeValue ?? "")) : apostrophes(node.nodeValue ?? "");
    if (!isElement(node)) return "";
    const inner = () => children(node).map((c) => text(c, html)).join("");
    switch (node.localName) {
      case "note":
        if (html) throw new Error(`${what}: a note inside a note`);
        notes.push(tidyEnglish(children(node).map((c) => text(c, true)).join("")));
        return " ";
      case "choice":
        return children(node).filter(isElement).filter((el) => el.localName === "corr").map((c) => text(c, html)).join("");
      case "title":
      case "hi":
        return html ? `<i>${inner()}</i>` : inner();
      case "foreign":
        return html && node.getAttribute("xml:lang") === "grc" ? `<span lang="grc">${inner()}</span>` : inner();
      case "corr":
      case "placeName":
      case "persName":
      case "date":
      case "q":
        return inner();
      default:
        throw new Error(`${what}: unexpected element ${node.localName}`);
    }
  };
  const body = tidyEnglish(children(l).map((c) => text(c, false)).join(""));
  if (!body) throw new Error(`${what}: empty passage`);
  return { n, text: body, notes };
}
