// Parses Perseus canonical-greekLit EpiDoc TEI for prose divided into chapters and sections, in books or not: the Greek
// (perseus-grc2: Godley's Herodotus, Jones's Thucydides, Marchant's Xenophon, Perrin's Plutarch, Schenkl's Epictetus)
// and an English translation of the same divisions (Godley's Herodotus, Crawley's Thucydides, Brownson's Xenophon,
// Perrin's Plutarch) or of the chapters alone (Long's Epictetus). A section holds paragraphs (<p>), or a speech (<sp>
// with its <speaker>, <said>), and verse quoted in it (oracles, inscriptions: <quote> of <l> lines) becomes a block of
// its own. A chapter's title (<head>, Epictetus's) goes with its first section.
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { BREAK, tidyEnglish } from "./english";
import { gluedMark, type Span, type SpanKind } from "./text";
import { esc } from "../../../../scripts/core/html";

/** English without the marks of its notes, spaced as it would be without them. */
export function unmark(text: string): string {
  if (!text.includes(NOTE_MARK)) return text;
  // A mark right after the note closes what stood before it; an ellipsis (". . .") keeps its space.
  return text.replace(new RegExp(`([“‘(])?\\s*${NOTE_MARK}\\s*([”’),;:!?]|\\.(?![\\s.]*\\.))?`, "gu"), (_, open?: string, close?: string) =>
    (open || close ? `${open ?? ""}${close ?? ""}` : " ")).replace(/\s+/gu, " ").trim();
}

/** A section's text in order: prose, or verse lines quoted in it. */
export type Block<T> = { kind: "prose"; text: T } | { kind: "verse"; lines: T[] };

export interface Section<T> {
  /** The chapter's number, with a lowercase letter where the edition divides one ("121a"); "" in an edition of sections alone. */
  chapter: string;
  /** The section's number as the edition gives it ("0" or "pr" for Herodotus's preface). */
  section: string;
  /** The section opens a paragraph of the edition. */
  paragraph: boolean;
  /** The speaker of a speech (<sp>, <said who>), e.g. "ΑΘ.", "Athenian envoys". */
  speaker?: string;
  blocks: Block<T>[];
  /** Translator's notes (HTML), in the English only, each marked in the text by NOTE_MARK where it stood. */
  notes: string[];
  /** The title of the chapter this section opens, as the edition prints it. */
  heading?: string;
}

/** Where a note of the English stood in its text; prose.ts moves notes with their text, then removes the marks. */
export const NOTE_MARK = "\uE004";

export const children = (node: Node): Node[] => Array.from(node.childNodes as unknown as ArrayLike<Node>);
export const isElement = (node: Node): node is Element => node.nodeType === 1;
export const collapse = (text: string): string => text.replace(/\s+/gu, " ").trim();
const subtype = (el: Element): string => (el.getAttribute("subtype") ?? "").toLowerCase();
const divs = (el: Element, kind: string): Element[] =>
  children(el).filter(isElement).filter((c) => c.localName === "div" && subtype(c) === kind);

/**
 * The division of the file that holds a work: the book whose n is `book` ("1", "Agis"), or with no book the whole
 * edition or translation.
 */
export function workDiv(xml: string, book: string | undefined, what: string): Element {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const all = Array.from(doc.getElementsByTagName("div") as unknown as ArrayLike<Element>);
  const div = book === undefined
    ? all.find((d) => /^(edition|translation)$/u.test(d.getAttribute("type") ?? ""))
    : all.find((d) => subtype(d) === "book" && d.getAttribute("n") === book);
  if (!div) throw new Error(`${what}: no ${book === undefined ? "edition" : `book ${book}`}`);
  return div;
}

/** Collects a section's text into blocks: verse lines (<l>) break the prose around them into blocks of their own. */
class Blocks<T> {
  readonly blocks: Block<T[]>[] = [];
  private inLine = false;

  /** Adds text; blank text between verse lines is not a block of prose. */
  add(item: T, blank: boolean): void {
    const last = this.blocks.at(-1);
    if (blank && !this.inLine && last?.kind === "verse") return;
    if (this.inLine) (last as { kind: "verse"; lines: T[][] }).lines.at(-1)!.push(item);
    else if (last?.kind === "prose") last.text.push(item);
    else this.blocks.push({ kind: "prose", text: [item] });
  }

  /** Opens a new prose block (a new <p>). */
  paragraph(): void {
    const last = this.blocks.at(-1);
    if (last && !(last.kind === "prose" && !last.text.length)) this.blocks.push({ kind: "prose", text: [] });
  }

  line(read: () => void): void {
    const last = this.blocks.at(-1);
    if (last?.kind === "verse") last.lines.push([]);
    else this.blocks.push({ kind: "verse", lines: [[]] });
    this.inLine = true;
    read();
    this.inLine = false;
  }
}

/** An element's text without its notes (Long's on a chapter's title). */
function withoutNotes(el: Node): string {
  if (el.nodeType === 3) return el.nodeValue ?? "";
  return isElement(el) && el.localName === "note" ? "" : children(el).map(withoutNotes).join("");
}

/**
 * Every section of a work (a book, or an edition without books), in order, read by `read`, which fills a section's
 * blocks from one of its elements. A chapter the edition divides no further (a translation's) is one section, "1". A
 * book the edition divides into sections without chapters (Niese's Josephus) is cited by book and section: it is read
 * as one chapter, numbered as the book. An edition divided into sections alone (Bernardakis's On Isis and Osiris) is
 * cited by section: its sections belong to no chapter (""). A book's table of contents or summary (Vogel's Diodorus,
 * chapter "arg"; Hamilton and Falconer's Strabo, "argument") is left out.
 */
function sections<T>(work: Element, what: string,
  read: (el: Element, out: Section<T>, where: string) => void): Section<T>[] {
  const out: Section<T>[] = [];
  const chapters = divs(work, "chapter").filter((chapter) => !/^arg(ument)?$/u.test(chapter.getAttribute("n") ?? ""));
  for (const chapter of chapters.length || !divs(work, "section").length ? chapters : [work]) {
    const whole = chapter === work && /^(edition|translation)$/u.test(work.getAttribute("type") ?? "");
    const c = whole ? "" : (chapter.getAttribute("n") ?? "").toLowerCase();
    if (!whole && !/^(\d+[a-z]?|pr)$/u.test(c)) throw new Error(`${what}: chapter "${c}"`); // "pr": Arrian's preface
    const heads = children(chapter).filter(isElement).filter((child) => child.localName === "head");
    const heading = heads.length ? collapse(heads.map(withoutNotes).join(" ")) : undefined;
    const first = out.length;
    if (!divs(chapter, "section").length && !divs(chapter, "chapter").length && !divs(chapter, "subchapter").length) {
      const whole = chapter.cloneNode(true) as Element;
      for (const head of children(whole).filter(isElement).filter((child) => child.localName === "head")) whole.removeChild(head);
      const section: Section<T> = { chapter: c, section: "1", paragraph: false, blocks: [], notes: [] };
      read(whole, section, `${what} ${c}`);
      out.push(section);
    }
    for (const child of out.length > first ? [] : children(chapter).filter(isElement)) {
      // Crawley's paragraph marks between chapters, Whiston's chapters between Josephus's sections, and the chapter's
      // title, read above.
      if (child.localName === "milestone" || child.localName === "head" || child.localName === "pb") continue;
      // A division inside a chapter is a section, whatever its subtype: Perseus calls four of a comparison's chapters.
      if (child.localName !== "div" || !["section", "chapter", "subchapter"].includes(subtype(child))) {
        throw new Error(`${what} ${c}: unexpected ${child.localName}`);
      }
      const section: Section<T> = { chapter: c, section: child.getAttribute("n") ?? "", paragraph: false, blocks: [], notes: [] };
      read(child, section, `${what} ${c ? `${c}.` : ""}${section.section}`);
      out.push(section);
    }
    if (heading && out[first]) out[first]!.heading = heading;
  }
  if (!out.length) throw new Error(`${what}: no sections`);
  return out;
}

const BEKKER = /^\d{3,4}[ab]$/u;

const finalizeGreek = (blocks: Blocks<Span>): Block<Span[]>[] =>
  blocks.blocks.flatMap((block): Block<Span[]>[] => {
    if (block.kind === "verse") return [{ kind: "verse", lines: block.lines.map(tidySpans).filter((line) => line.length) }];
    const text = tidySpans(block.text);
    return text.length ? [{ kind: "prose", text }] : [];
  });

/**
 * Walks Greek TEI nodes into one section, or (when `splitBekker` is set) splits across Bekker page milestones
 * (`1094a`, `1214a`), flushing each Bekker page into `out`.
 */
function walkGreek(root: Element, where: string, out: Section<Span[]>[],
  initial: { chapter: string; section: string }, splitBekker = false): void {
  let blocks = new Blocks<Span>();
  let section: Section<Span[]> = { chapter: initial.chapter, section: initial.section, paragraph: false, blocks: [], notes: [] };
  let first = true;
  let opening = true; // nothing of the current section's text read yet
  let freshIndented = false; // an indented <p> just opened, before any non-whitespace text
  let supplied = false; // inside the editor's angle brackets
  let quoted = 0; // inside a quotation
  let label: string | undefined; // a speaker in a quoted dialogue, printed before his next line
  const flush = (nextSection: string): void => {
    section.blocks = finalizeGreek(blocks);
    if (section.blocks.length) out.push(section);
    blocks = new Blocks<Span>();
    section = { chapter: initial.chapter, section: nextSection, paragraph: freshIndented, blocks: [], notes: [] };
    first = false;
    opening = true;
  };
  /**
   * Reads an element's children; verse in it, its lines broken by <lb/>, becomes lines: Schenkl's Epictetus begins
   * each line with one, after the prose that leads into the quotation; Leopold's Marcus breaks the lines with them,
   * and what comes before the first is the first line. A numbered <lb n="5"/> marks a line of the printed page in prose
   * (First1KGreek's Philo), and is no break.
   */
  const lines = (el: Node, kind: SpanKind): void => {
    const parts = children(el);
    const breaks = parts.flatMap((c, i) => (isElement(c) && c.localName === "lb" && !c.hasAttribute("n") ? [i] : []));
    if (!breaks.length) return parts.forEach((c) => walk(c, kind));
    const before = parts.slice(0, breaks[0]);
    if (before.some((c) => /\S/u.test(c.textContent ?? ""))) blocks.line(() => before.forEach((c) => walk(c, kind)));
    else before.forEach((c) => walk(c, kind));
    breaks.forEach((at, b) => blocks.line(() => parts.slice(at + 1, breaks[b + 1]).forEach((c) => walk(c, kind))));
  };
  const walk = (node: Node, kind: SpanKind): void => {
    if (node.nodeType === 3) {
      const text = greekText(node.nodeValue ?? "");
      if (/\S/u.test(text)) {
        opening = false;
        freshIndented = false;
      }
      // Angle brackets set off the editor's supplements: they stay in the text, and what they hold is supplied.
      for (const part of text.split(/([〈〉])/u)) {
        if (!part) continue;
        if (part === "〈") supplied = true;
        blocks.add({ text: part, kind: supplied && kind === "text" && part !== "〈" ? "supplied" : kind }, !/\S/u.test(part));
        if (part === "〉") supplied = false;
      }
      return;
    }
    if (!isElement(node)) return;
    switch (node.localName) {
      case "div":
        return children(node).forEach((c) => walk(c, kind));
      case "p": {
        const indented = /indent/u.test(node.getAttribute("rend") ?? "");
        if (first && indented) section.paragraph = true;
        first = false;
        freshIndented = indented;
        blocks.paragraph();
        return lines(node, kind);
      }
      case "sp":
      case "lg":
        return children(node).forEach((c) => walk(c, kind));
      case "num":
        children(node).forEach((c) => walk(c, kind));
        return blocks.add({ text: "\u02b9", kind }, false); // Greek numeral keraia (ʹ)
      case "list": {
        if (node.getAttribute("rend") === "row") {
          const items = children(node).filter(isElement).filter((c) => c.localName === "item");
          return blocks.line(() => {
            items.forEach((item, i) => {
              if (i > 0) blocks.add({ text: " · ", kind }, false);
              children(item).forEach((c) => walk(c, kind));
            });
          });
        }
        return children(node).forEach((c) => walk(c, kind));
      }
      case "item":
        return children(node).forEach((c) => walk(c, kind));
      case "speaker":
        if (quoted) label = collapse(node.textContent ?? "");
        else section.speaker = collapse(node.textContent ?? "");
        return;
      case "l":
        return blocks.line(() => {
          if (label) blocks.add({ text: `${label} `, kind: "label" }, false);
          label = undefined;
          children(node).forEach((c) => walk(c, kind));
        });
      case "quote":
      case "cit": {
        quoted++;
        lines(node, kind);
        quoted--;
        return;
      }
      case "q":
      case "choice":
      case "corr":
      case "hi": // a letter set apart (Diodorus's)
      case "term": // a foreign word glossed in the text: Plutarch's Egyptian ος, "many"
        return children(node).forEach((c) => walk(c, kind));
      case "add":
        return children(node).forEach((c) => walk(c, kind === "text" ? "supplied" : kind));
      case "del":
        return children(node).forEach((c) => walk(c, "deleted"));
      case "gap":
        return blocks.add({ text: " … ", kind }, false);
      case "note": // a footnote number, set between two words without a space
      case "bibl":
      case "title": // a reference the text cites, as a <bibl>
        return blocks.add({ text: " ", kind }, true);
      case "sic": // a <choice>'s or <corr>'s reading, left for its correction; alone, words the editor marks as corrupt
        if (["choice", "corr"].includes((node.parentNode as Element | null)?.localName ?? "")) return;
        blocks.add({ text: "†", kind }, false);
        children(node).forEach((c) => walk(c, kind));
        return blocks.add({ text: "†", kind }, false);
      case "milestone": {
        const unit = node.getAttribute("unit") ?? "";
        const n = node.getAttribute("n") ?? "";
        if (splitBekker && (unit === "page" || unit === "section") && BEKKER.test(n)) {
          if (opening && !section.section) {
            section.section = n;
            if (freshIndented) section.paragraph = true;
          } else if (section.section !== n) {
            flush(n);
          }
          return;
        }
        if (opening && unit === "para") section.paragraph = true;
        return;
      }
      case "pb":
      case "lb": // a line of the printed page (First1KGreek's Philo), in a paragraph or after it
      case "label": // the numbers of sections printed as one, "(25, 26)" (Schenkl's Epictetus 2.13.25)
      case "head":
        return;
      default:
        throw new Error(`${where}: unexpected element ${node.localName}`);
    }
  };
  children(root).forEach((c) => walk(c, "text"));
  section.blocks = finalizeGreek(blocks);
  if (section.blocks.length || !splitBekker) out.push(section);
}

/**
 * The Greek of a work (`book`, or the whole edition), section by section, in spans. Editorial notes (<note>, footnote
 * numbers) and references (<bibl>) are left out; a lacuna (<gap>) is an ellipsis; a <choice> reads its correction, and
 * words the editor marks as corrupt (<sic> standing alone) are set between cruxes. A section opens a paragraph when its
 * first <p> is indented or a paragraph milestone opens it.
 */
export function parseGreek(xml: string, book: string | undefined, what: string): Section<Span[]>[] {
  return sections<Span[]>(workDiv(xml, book, what), what, (div, section, where) => {
    const out: Section<Span[]>[] = [];
    walkGreek(div, where, out, { chapter: section.chapter, section: section.section });
    Object.assign(section, out[0]!);
  });
}

/**
 * The Greek of an Aristotle work or book, one section per Bekker page (`980a`, `1252a`, `1447a`): reads direct
 * `<div subtype="bekker_page">` divisions (Politics) or splits on Bekker page milestones (Metaphysics, Rhetoric,
 * Poetics, Ethics, Economics). `openingPage` names the Bekker page when a book opens mid-page.
 */
export function parseGreekBekker(xml: string, book: string | undefined, what: string, openingPage = ""): Section<Span[]>[] {
  const work = workDiv(xml, book, what);
  const bekkerDivs = divs(work, "bekker_page");
  const out: Section<Span[]>[] = [];
  if (bekkerDivs.length) {
    for (const div of bekkerDivs) {
      const page = div.getAttribute("n") ?? "";
      if (!BEKKER.test(page)) throw new Error(`${what}: bekker_page "${page}"`);
      walkGreek(div, `${what} ${page}`, out, { chapter: book ?? "", section: page });
    }
  } else {
    walkGreek(work, what, out, { chapter: book ?? "", section: openingPage }, true);
  }
  if (!out.length) throw new Error(`${what}: no Bekker pages`);
  for (const s of out) if (!BEKKER.test(s.section)) throw new Error(`${what}: missing Bekker page on section "${s.section}"`);
  return out;
}

/**
 * The Greek of a chapter-numbered prose work whose top divisions are `<div subtype="section" n="1..N">` holding
 * `<div subtype="subsection">`s (Aristotle's Constitution of the Athenians): skips non-numeric trailing fragments
 * (`frag_1`…) and merges each chapter's subsections into one section.
 */
export function parseGreekChapters(xml: string, what: string): Section<Span[]>[] {
  const work = workDiv(xml, undefined, what);
  const out: Section<Span[]>[] = [];
  for (const div of divs(work, "section")) {
    const n = div.getAttribute("n") ?? "";
    if (!/^\d+$/u.test(n)) continue;
    walkGreek(div, `${what} ${n}`, out, { chapter: n, section: "1" });
  }
  if (!out.length) throw new Error(`${what}: no chapters`);
  return out;
}

/**
 * The Greek's marks made one: the elision mark is ʼ (U+02BC, a letter, so the word keeps it), where the files have a
 * koronis (also for a lost first vowel, ᾽θέλοιεν) or a right quotation mark after a letter. Herodotus's file has a stray
 * ʽ (U+02BD) where Godley opens a parenthesis; it is left out. Plutarch's files keep two traces of their conversion:
 * breathings and elision marks after a space or punctuation, belonging to no word ("καὶ ʼ Ἀντίγονος", "Φαώνιος)̓"),
 * and a question mark where a page break fell inside a word ("μ?ὲν"); both are left out.
 */
const greekText = (text: string): string =>
  text.replace(/[\u1fbd\u1fbf]|(?<=\p{L}\p{M}*)\u2019/gu, "\u02bc").replace(/[\u02bd\u1fbe]/gu, "")
    .replace(/(?<=[\s\p{P}])[\u02bc\u1fdd\p{M}]+(?!\p{L})/gu, "")
    .replace(/\?+(?=\p{L})/gu, "");

/** Spaces collapsed and trimmed, none before punctuation and one after a mark between words; runs of one kind joined. */
function tidySpans(spans: readonly Span[]): Span[] {
  const chars: { c: string; kind: SpanKind }[] = [];
  for (const span of spans) {
    for (const c of span.text) {
      const space = /\s/u.test(c);
      if (space && (!chars.length || chars.at(-1)!.c === " ")) continue;
      if (/[,.;·:!?]/u.test(c) && chars.at(-1)?.c === " ") chars.pop();
      if (gluedMark(chars.at(-2)?.c, chars.at(-1)?.c, c)) chars.push({ c: " ", kind: span.kind });
      chars.push(space ? { c: " ", kind: span.kind } : { c, kind: span.kind });
    }
  }
  if (chars.at(-1)?.c === " ") chars.pop();
  const out: Span[] = [];
  for (const { c, kind } of chars) {
    const last = out.at(-1);
    if (last && last.kind === kind) last.text += c;
    else out.push({ text: c, kind });
  }
  return out;
}

/** The element's ancestors, nearest first. */
function ancestors(el: Element): Element[] {
  const out: Element[] = [];
  for (let node = el.parentNode as Node | null; node && isElement(node); node = node.parentNode as Node | null) out.push(node);
  return out;
}

/** An inline quotation: a <q>, or a <said> within a paragraph (a <said> holding paragraphs is a speech, Crawley's). */
const isQuotation = (el: Element): boolean =>
  el.localName === "q" || (el.localName === "said" && ancestors(el).some((a) => a.localName === "p"));

/** The element's attributes, as one string to compare. */
const attributes = (el: Element): string =>
  Array.from(el.attributes as unknown as ArrayLike<{ name: string; value: string }>).map((a) => `${a.name}=${a.value}`).sort().join(" ");

/** A quotation that is all of another of the same markup: the same quotation, marked up twice (Brownson's 5.1.13). */
function doubled(el: Element, quoted: (el: Element) => boolean): boolean {
  const parent = el.parentNode as Node | null;
  if (!parent || !isElement(parent) || !quoted(parent) || parent.localName !== el.localName) return false;
  return attributes(parent) === attributes(el) && children(parent).every((c) => c === el || (c.nodeType === 3 && !/\S/u.test(c.nodeValue ?? "")));
}

/** Private-use stand-ins for quotation marks, until the spaces inside them are dropped (marked()). */
const MARKS = { open: "\uE000", close: "\uE001", openInner: "\uE002", closeInner: "\uE003" } as const;

/** Text with its stand-ins made quotation marks, without the spaces inside them. */
export const marked = (text: string): string =>
  text.replace(/\uE000\s*/gu, "“").replace(/\s*\uE001/gu, "”").replace(/\uE002\s*/gu, "‘").replace(/\s*\uE003/gu, "’");

/** A quotation's marks: `close` is empty where the quotation runs on into the next section. */
interface Marks {
  open: string;
  close: string;
  /** The quotation runs on from the section before (rend="merge"), and is opened again only at a new paragraph. */
  continued: boolean;
}

/**
 * The quotation marks of each quotation of a work, which the English marks up (<q>, <said>) instead of printing them:
 * double, or single within another quotation. A quotation that runs on into the next section, where the same element
 * reopens it with rend="merge", takes no closing mark. Quotations in a note are matched with quotations in a note.
 */
export function quotationMarks(work: Element, quoted = isQuotation): (el: Element) => Marks {
  const inNote = (el: Element) => ancestors(el).some((a) => a.localName === "note");
  const merges = (el: Element) => /merge/u.test(el.getAttribute("rend") ?? "");
  const quotes = Array.from(work.getElementsByTagName("*") as unknown as ArrayLike<Element>).filter(quoted);
  const runsOn = new Set<Element>();
  quotes.forEach((quote, i) => {
    for (let j = i + 1; j < quotes.length; j++) {
      const next = quotes[j]!;
      if (next.localName !== quote.localName || inNote(next) !== inNote(quote) || ancestors(next).includes(quote)) continue;
      if (merges(next)) runsOn.add(quote);
      break;
    }
  });
  return (el) => {
    if (doubled(el, quoted)) return { open: "", close: "", continued: false };
    const inner = ancestors(el).filter((a) => quoted(a) && !doubled(a, quoted)).length % 2 === 1;
    return {
      open: inner ? MARKS.openInner : MARKS.open,
      close: runsOn.has(el) ? "" : inner ? MARKS.closeInner : MARKS.close,
      continued: merges(el),
    };
  };
}

const finalizeEnglish = (blocks: Blocks<string>): Block<string>[] => {
  const tidy = (parts: readonly string[]) => tidyEnglish(marked(parts.join("")));
  return blocks.blocks.flatMap((block): Block<string>[] => {
    if (block.kind === "verse") return [{ kind: "verse", lines: block.lines.map(tidy).filter(Boolean) }];
    const text = tidy(block.text);
    return text ? [{ kind: "prose", text }] : [];
  });
};

/** Elements the files set against the words around them with no space ("the<title>Ethics</title>", "Cf.<bibl>"). */
const APART = new Set(["q", "said", "quote", "cit", "title", "foreign", "emph", "hi", "gloss", "bibl", "placeName"]);

const setApart = (el: Element): boolean => APART.has(el.localName!) && el.getAttribute("rend") !== "superscript";

/** A translator's footnote, keeping its quotations, Greek and typography but never raw TEI. */
export function noteHtml(note: Element, marks: (el: Element) => Marks, where: string): string {
  const html = (node: Node): string => {
    if (node.nodeType === 3) return esc(node.nodeValue ?? "");
    if (!isElement(node)) return "";
    return setApart(node) ? `${BREAK}${element(node)}${BREAK}` : element(node);
  };
  const element = (node: Element): string => {
    const inner = () => children(node).map(html).join("");
    switch (node.localName) {
      case "title":
      case "emph":
        return `<i>${inner()}</i>`;
      case "foreign":
        return node.getAttribute("xml:lang") === "grc" ? `<span lang="grc">${inner()}</span>` : `<i>${inner()}</i>`;
      case "reg":
      case "pb":
      case "sic":
        return "";
      case "p": // a note of several paragraphs (Long's)
        return `<p>${inner()}</p>`;
      case "list": { // a table of figures (Hamilton and Falconer's): rows of cells, the first row its header
        const items = children(node).filter(isElement).filter((c) => c.localName === "item");
        const rend = node.getAttribute("rend");
        if (rend === "table") return `<table>${items.map(html).join("")}</table>`;
        if (rend !== "row") throw new Error(`${where}: list "${rend}" in a note`);
        const cell = node.getAttribute("type") === "header" ? "th" : "td";
        return `<tr>${items.map((item) => `<${cell}>${html(item)}</${cell}>`).join("")}</tr>`;
      }
      case "item":
        return inner();
      case "seg":
        return node.getAttribute("rend") === "super" ? `<sup>${inner()}</sup>` : inner();
      case "q": {
        const { open, close, continued } = marks(node);
        return `${continued ? "" : open}${inner()}${close}`;
      }
      case "name":
      case "placeName":
      case "persName":
      case "surname":
      case "date":
      case "bibl":
      case "quote":
      case "add":
      case "supplied":
      case "lg":
      case "cit":
      case "choice":
      case "corr":
      case "gloss":
      case "hi":
        return inner();
      case "l":
        return `${inner()} `;
      case "milestone":
        return " ";
      case "gap":
        return "…";
      case "del":
        return `<del>${inner()}</del>`;
      default:
        throw new Error(`${where}: unexpected element ${node.localName} in a note`);
    }
  };
  return tidyEnglish(marked(children(note).map(html).join("")));
}

/**
 * Walks English TEI nodes into one section, or (when `splitBekker` is set) splits across Bekker page milestones
 * (`1094a`, `1214a`), flushing each Bekker page into `out`.
 */
function walkEnglish(root: Element, marks: (el: Element) => Marks, where: string, out: Section<string>[],
  initial: { chapter: string; section: string }, splitBekker = false): void {
  let blocks = new Blocks<string>();
  let section: Section<string> = { chapter: initial.chapter, section: initial.section, paragraph: false, blocks: [], notes: [] };
  let opening = true; // nothing of the section's text read yet
  let freshIndented = false; // an indented <p> just opened, before any non-whitespace text
  let quoted = 0; // inside a quotation
  let label: string | undefined; // a speaker in a quoted dialogue, printed before his next line
  const flush = (nextSection: string): void => {
    section.blocks = finalizeEnglish(blocks);
    if (section.blocks.length) out.push(section);
    blocks = new Blocks<string>();
    section = { chapter: initial.chapter, section: nextSection, paragraph: freshIndented, blocks: [], notes: [] };
    opening = true;
  };
  const walk = (node: Node): void => {
    if (node.nodeType === 3) {
      const text = node.nodeValue ?? "";
      if (/\S/u.test(text)) {
        opening = false;
        freshIndented = false;
      }
      return blocks.add(text, !/\S/u.test(text));
    }
    if (!isElement(node)) return;
    if (!setApart(node)) return element(node);
    blocks.add(BREAK, true);
    element(node);
    blocks.add(BREAK, true);
  };
  const element = (node: Element): void => {
    switch (node.localName) {
      case "div":
        return children(node).forEach(walk);
      case "p": {
        const indented = /indent/u.test(node.getAttribute("rend") ?? "");
        if (opening && indented) section.paragraph = true;
        freshIndented = indented;
        blocks.paragraph();
        return children(node).forEach(walk);
      }
      case "lb":
        blocks.paragraph();
        return;
      case "milestone": {
        const unit = node.getAttribute("unit") ?? "";
        const n = node.getAttribute("n") ?? "";
        blocks.add(BREAK, true); // Rackham's line numbers stand between words with no space
        if (splitBekker && (unit === "page" || unit === "section") && BEKKER.test(n)) {
          if (opening && !section.section) {
            section.section = n;
            if (freshIndented) section.paragraph = true;
          } else if (section.section !== n) {
            flush(n);
          }
          return;
        }
        if (opening && unit === "para") section.paragraph = true;
        return;
      }
      case "said":
      case "q": {
        if (node.getAttribute("who") && !section.speaker) section.speaker = node.getAttribute("who")!;
        if (!isQuotation(node)) return children(node).forEach(walk);
        const { open, close, continued } = marks(node);
        // As printed, a quotation run on from the section before opens again where a paragraph opens.
        if (open && (!continued || (opening && section.paragraph))) blocks.add(open, false);
        children(node).forEach(walk);
        return close ? blocks.add(close, false) : undefined;
      }
      case "sp":
      case "lg":
        return children(node).forEach(walk);
      case "list": {
        if (node.getAttribute("rend") === "row") {
          const items = children(node).filter(isElement).filter((c) => c.localName === "item");
          return blocks.line(() => {
            items.forEach((item, i) => {
              if (i > 0) blocks.add(" · ", false);
              children(item).forEach(walk);
            });
          });
        }
        return children(node).forEach(walk);
      }
      case "item":
        return children(node).forEach(walk);
      case "speaker":
        if (quoted) label = collapse(node.textContent ?? "");
        else section.speaker = collapse(node.textContent ?? "");
        return;
      case "note":
        section.notes.push(noteHtml(node, marks, where));
        return blocks.add(` ${NOTE_MARK} `, true);
      case "l":
        return blocks.line(() => {
          if (label) blocks.add(`${label}: `, false);
          label = undefined;
          children(node).forEach(walk);
        });
      case "label": // a speaker's name at the head of a quoted line (Long's Epictetus)
        return blocks.add(`${collapse(node.textContent ?? "")} `, false);
      case "reg":
      case "bibl":
      case "pb":
      case "sic":
      case "head":
        return;
      case "gap":
        return blocks.add(" … ", false);
      case "quote":
      case "cit":
        quoted++;
        children(node).forEach(walk);
        quoted--;
        return;
      case "name":
      case "mentioned":
      case "placeName":
      case "persName":
      case "surname":
      case "date":
      case "title":
      case "foreign":
      case "gloss":
      case "term":
      case "emph":
      case "hi":
      case "choice":
      case "corr":
        return children(node).forEach(walk);
      default:
        throw new Error(`${where}: unexpected element ${node.localName}`);
    }
  };
  children(root).forEach(walk);
  section.blocks = finalizeEnglish(blocks);
  if (section.blocks.length || !splitBekker) out.push(section);
}

/**
 * The English of a work (`book`, or the whole translation), section by section. Names are read as their text, without
 * the gazetteer's regularized form (<reg>); references (<bibl>) outside a note are left out; each <note> is cut out to
 * the section's notes, as HTML; quotations take their marks (quotationMarks). A section opens a paragraph when a
 * paragraph milestone or an indented <p> opens it.
 */
export function parseEnglish(xml: string, book: string | undefined, what: string): Section<string>[] {
  const work = workDiv(xml, book, what);
  const marks = quotationMarks(work);
  return sections<string>(work, what, (div, section, where) => {
    const out: Section<string>[] = [];
    walkEnglish(div, marks, where, out, { chapter: section.chapter, section: section.section });
    Object.assign(section, out[0]!);
  });
}

/**
 * The English of an Aristotle work or book, one section per Bekker page (`980a`, `1252a`, `1447a`): reads direct
 * `<div subtype="bekker_page">` divisions (Politics) or splits on Bekker page milestones (Metaphysics, Rhetoric,
 * Poetics, Ethics, Economics). `openingPage` names the Bekker page when a book opens mid-page.
 */
export function parseEnglishBekker(xml: string, book: string | undefined, what: string, openingPage = ""): Section<string>[] {
  const work = workDiv(xml, book, what);
  const marks = quotationMarks(work);
  const bekkerDivs = divs(work, "bekker_page");
  const out: Section<string>[] = [];
  if (bekkerDivs.length) {
    for (const div of bekkerDivs) {
      const page = div.getAttribute("n") ?? "";
      if (!BEKKER.test(page)) throw new Error(`${what}: bekker_page "${page}"`);
      walkEnglish(div, marks, `${what} ${page}`, out, { chapter: book ?? "", section: page });
    }
  } else {
    walkEnglish(work, marks, what, out, { chapter: book ?? "", section: openingPage }, true);
  }
  if (!out.length) throw new Error(`${what}: no Bekker pages`);
  for (const s of out) if (!BEKKER.test(s.section)) throw new Error(`${what}: missing Bekker page on section "${s.section}"`);
  return out;
}
