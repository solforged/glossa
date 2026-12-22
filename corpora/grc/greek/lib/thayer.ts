// Parses a Loeb translation as Bill Thayer's LacusCurtius pages give it (Diodorus's and Polybius's): pages in order,
// each a run of chapters, the text and then the Loeb's notes. Chapter and section anchors (<A CLASS="chapter"
// NAME="10">, <A CLASS="sec" NAME="10.1">) open the sections; a chapter anchor that no anchor of its first section
// follows opens that section itself. Paragraphs (<P>) break the prose, and verse is a table of lines (<TABLE
// CLASS="verse">, a <P> to a line). The headings within a book (Paton's over his fragments) head the section they
// stand before. Left out: the page titles, the Loeb's page numbers, the links to the Greek, the separators between
// notes (❦), and Thayer's own notes, the signs that open them, and the marks of his corrections, though not the corrections (he mends the Loeb's
// misprints in place: <SPAN CLASS="emend">). Each of the translator's notes, which link back to their references in
// the text (#ref19), becomes a note of the reference's section, in HTML, marked in its text by NOTE_MARK. Thayer's
// straight quotation marks are made curly.
import * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";
import { hasClass, inline } from "../../../../scripts/core/html";
import { NOTE_MARK, type Block, type Section } from "./prose";
import { tidyEnglish } from "./english";

/** A section's anchor, by its name: Thayer gives a few no class or another one. */
const SECTION = /^\d+[a-z]?\.\d+[a-z]?$/u;
const ANCHOR = /<A (?:CLASS="(?:chapter|sec)" NAME=|(?:CLASS="[^"]*" )?NAME="\d+[a-z]?\.\d+[a-z]?">)/u;
/** Headings with nothing but markup between them and what follows: those over the first chapter, not a table of contents'. */
const OPENING_HEADINGS =
  /(?:<H[3-6][ >](?:(?!<H[3-6][ >])[\s\S])*?<\/H[3-6]>(?:\s|<P[^>]*>|<A ID="[^"]*">|<\/A>|<SPAN CLASS="pagenum">[^<]*<\/SPAN>)*)+$/u;

/** What is not the translator's: a page number, a link to the Greek, Thayer's note or the mark of his correction. */
const skipped = (el: Element): boolean =>
  hasClass(el, "pagenum") || hasClass(el, "mynote") || hasClass(el, "correction") || hasClass(el, "ivy") || el.name === "img"
  // His signs that open a comment, a unit converted or a word explained (º, •): the words are in attributes.
  || hasClass(el, "comment") || hasClass(el, "conversion") || hasClass(el, "glossary");

/** Soft hyphens (Thayer's hint for a word broken across the Loeb's pages) and word joiners (before a note's reference). */
const INVISIBLE = /[\u00ad\u2060]/gu;

/** An edition's number, set above the line ("Nauck²"): in Unicode's raised figures, as the page sets it. */
const raised = (html: string): string => html.replace(/<SPAN CLASS="superscript">(\d+)<\/SPAN>/gu,
  (_, n: string) => n.replace(/\d/gu, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]!));

/** Thayer sets a page reference closed up ("pp87"): "pp. 87". */
const paged = (text: string): string => text.replace(/\b(pp?)(?=\d)/gu, "$1. ");

/** Where the translator's notes, a note after a note under a rule, stand in a page; Thayer's own follow them. */
function notesSpan(html: string): { from: number; to: number } {
  const footer = html.indexOf('<TABLE CLASS="footer"');
  const end = footer < 0 ? html.length : footer;
  const first = html.indexOf('<A CLASS="note"');
  const from = first < 0 ? end : html.lastIndexOf("<HR", first);
  const thayer = html.indexOf('<A ID="endnotes_T">', from);
  return { from, to: thayer < 0 ? end : thayer };
}

/**
 * The translator's notes of a page, by number, in HTML. A note that two references share (a table of contents' 1a and
 * 1b) opens with a link back to each.
 */
function notesOf(html: string, what: string): Map<string, string> {
  const notes = new Map<string, string>();
  const { from, to } = notesSpan(html);
  for (const chunk of html.slice(from, to).split('<A CLASS="note"').slice(1)) {
    const n = chunk.match(/#ref(\d+)[a-z]?\s*"/u)?.[1];
    if (!n) throw new Error(`${what}: a note that links back to no reference`);
    const body = chunk.slice(chunk.indexOf("</A>") + 4).split('<P CLASS="ivy">')[0]!;
    const note = inline(cheerio.load(body, null, false).root().contents().toArray(), { italics: true, skip: skipped })
      .replace(INVISIBLE, "").replace(/\s+/gu, " ").trim();
    if (note) notes.set(n, paged(note));
    else if (!/^\s*$/u.test(body)) throw new Error(`${what}: note ${n} is empty`); // else the next link back opens it
  }
  return notes;
}

/** The sections of one page, from its first heading or anchor after the page's title to its notes. */
function parsePage(html: string, what: string): Section<string>[] {
  const notes = notesOf(html, what);
  const first = html.search(ANCHOR);
  if (first < 0) throw new Error(`${what}: no chapter`);
  const heading = html.slice(0, first).search(OPENING_HEADINGS);
  const start = heading < 0 ? first : heading;
  const end = notesSpan(html).from;
  const body = html.slice(start, end);
  // Every note has a reference, though some stand before the first chapter, in the book's table of contents.
  const referenced = new Set([...html.slice(0, end).matchAll(/CLASS="ref"[^>]*#note(\d+)\s*"/gu)].map((m) => m[1]!));
  const unreferenced = [...notes.keys()].filter((n) => !referenced.has(n));
  if (unreferenced.length) throw new Error(`${what}: notes without a reference: ${unreferenced.join(", ")}`);
  const $ = cheerio.load(body, null, false);

  const out: Section<string>[] = [];
  let section: Section<string> | undefined;
  let prose: string[] = [];
  let verse: string[][] | undefined;
  let paragraph = false; // a paragraph opened, and nothing of it read yet
  // What stands between sections and belongs to the next: headings, a fragment's source (Paton prints it before the
  // excerpt, "(Cp. Livy XXI. 5)"), and the notes referred to in either.
  let headings: string[] = [];
  let leadNotes: string[] = [];
  let lead: string[] | undefined;
  let inHeading: string[] | undefined;
  let last = " "; // the last character of the English so far, for the quotation marks

  const flushProse = (): void => {
    const text = paged(tidyEnglish(prose.join("")));
    if (text) section!.blocks.push({ kind: "prose", text });
    prose = [];
  };
  const open = (chapter: string, n: string): void => {
    if (section && section.chapter === chapter && section.section === n) return; // the chapter's anchor, then its first section's
    if (section) flushProse();
    const before = lead && paged(tidyEnglish(lead.join("")));
    section = {
      chapter, section: n, paragraph, blocks: before ? [{ kind: "prose", text: before }] : [], notes: leadNotes,
      ...(headings.length ? { heading: headings.join(" · ") } : {}),
    };
    headings = [];
    leadNotes = [];
    lead = undefined;
    out.push(section);
  };
  const add = (text: string): void => {
    if (!inHeading && !lead && (!section || headings.length) && /\S/u.test(text)) lead = [];
    const to = inHeading ?? lead ?? (verse ? verse.at(-1)! : prose);
    if (!/\S/u.test(text)) {
      to.push(text);
      return;
    }
    if (!inHeading && !lead) paragraph = false;
    let curled = "";
    for (const c of text.replace(INVISIBLE, "")) {
      const opening = /[\s([—–“‘]/u.test(last);
      curled += c === '"' ? (opening ? "“" : "”") : c === "'" ? (opening ? "‘" : "’") : c;
      last = c;
    }
    to.push(curled);
  };
  const walk = (node: AnyNode): void => {
    if (node.type === "text") return add(node.data);
    if (node.type !== "tag") return;
    const el = node;
    if (skipped(el) || el.name === "script" || el.name === "h1" || el.name === "h2") return;
    const name = el.attribs.name?.toLowerCase();
    if (el.name === "a" && hasClass(el, "chapter")) return open(name!, "1");
    if (el.name === "a" && name && (hasClass(el, "sec") || SECTION.test(name))) {
      const [chapter, n] = name.split(".") as [string, string];
      // A section of an earlier chapter than the one open is a slip for this one (Polybius 3.57's "56.2").
      const slip = section && parseInt(chapter, 10) < parseInt(section.chapter, 10);
      return open(slip ? section!.chapter : chapter, n);
    }
    if (el.name === "a" && hasClass(el, "ref")) {
      const ref = el.attribs.href?.match(/#note(\d+)\s*$/u)?.[1];
      if (!ref) return; // Thayer's own note ("#note:redheads")
      const note = notes.get(ref);
      if (!note) throw new Error(`${what}: reference ${ref} has no note`);
      if (inHeading) {
        leadNotes.push(note);
        return;
      }
      (lead ? leadNotes : section!.notes).push(note);
      (lead ?? (verse ? verse.at(-1)! : prose)).push(` ${NOTE_MARK} `);
      return;
    }
    if (/^h[3-6]$/u.test(el.name)) {
      if (section) flushProse();
      inHeading = [];
      el.children.forEach(walk);
      const text = inHeading.join("").replace(/\s+/gu, " ").trim();
      inHeading = undefined;
      if (text) headings.push(text);
      return;
    }
    if (el.name === "table" && hasClass(el, "verse")) {
      flushProse();
      verse = [[]];
      el.children.forEach(walk);
      const lines = verse.map((line) => tidyEnglish(line.join(""))).filter(Boolean);
      verse = undefined;
      if (lines.length) section!.blocks.push({ kind: "verse", lines } satisfies Block<string>);
      return;
    }
    if (el.name === "p" && !verse && hasClass(el, "center") && /^\s*\(/u.test($(el).text())) {
      if (section) flushProse();
      lead ??= [];
      el.children.forEach(walk);
      lead.push(" ");
      return;
    }
    if (el.name === "p") {
      if (verse) verse.push([]);
      else {
        if (section && !headings.length) flushProse();
        paragraph = true;
      }
    }
    if (el.name === "br") return add(" ");
    el.children.forEach(walk);
  };
  $.root().contents().toArray().forEach(walk);
  if (section) flushProse();
  return out;
}

/**
 * The translator's English of a book, page by page. `fixes` mends slips in the pages' markup ([as a page has it, as
 * meant]); each must match exactly one place in the book.
 */
export function parseThayer(pages: readonly string[], what: string, fixes: readonly (readonly [string, string])[] = []):
  Section<string>[] {
  const mended = [...pages];
  for (const [from, to] of fixes) {
    const hits = mended.flatMap((html, p) => (html.split(from).length > 1 ? [[p, html.split(from).length - 1]] : []));
    if (hits.length !== 1 || hits[0]![1] !== 1) throw new Error(`${what}: page fix "${from}" matches ${hits.length ? "more than one place" : "nothing"}`);
    const p = hits[0]![0]!;
    mended[p] = mended[p]!.replace(from, () => to);
  }
  const seen = new Set<string>();
  // A page that carries on a chapter opens with the chapter's anchor again, before its next section's.
  return mended.flatMap((html, p) => parsePage(raised(html), `${what}, page ${p + 1}`)).filter((section) => {
    const at = `${section.chapter}.${section.section}`;
    if (!section.blocks.length && seen.has(at)) return false;
    seen.add(at);
    return true;
  });
}
