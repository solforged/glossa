// Parses C. H. Oldfather's English of Diodorus, Book I (Loeb Classical Library, 1933), as Bill Thayer's LacusCurtius
// pages give it (sources.ts): four pages, each a run of chapters, the text and then the Loeb's notes. Chapter and section
// anchors (<A CLASS="chapter" NAME="10">, <A CLASS="sec" NAME="10.1">) open the sections; a chapter anchor that no
// anchor of its first section follows (chapter 92) opens that section itself. Paragraphs (<P>) break the prose, and verse
// is a table of lines (<TABLE CLASS="verse">, a <P> to a line). Left out: the Loeb's page numbers, the links to the
// Greek, the separators between notes (❦), and Thayer's own notes and the marks of his corrections, though not the
// corrections (he mends the Loeb's misprints in place: <SPAN CLASS="emend">). Each of Oldfather's notes, which link back
// to their references in the text (#ref19), becomes a note of the reference's section, in HTML, marked in its text by
// NOTE_MARK. Thayer's straight quotation marks are made curly.
import * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";
import { hasClass, inline } from "../../../../scripts/core/html";
import { NOTE_MARK, type Block, type Section } from "../lib/prose";

const NOTES = '<HR CLASS="endnotes"><A ID="endnotes">';
/** Thayer's notes follow Oldfather's, before the page's footer. */
const AFTER_NOTES = ['<HR CLASS="endnotes"><A ID="endnotes_T">', '<TABLE CLASS="footer"'];

/** What is not Oldfather's: a page number, a link to the Greek, Thayer's note or the mark of his correction. */
const skipped = (el: Element): boolean =>
  hasClass(el, "pagenum") || hasClass(el, "mynote") || hasClass(el, "correction") || hasClass(el, "ivy") || el.name === "img";

/** Soft hyphens (Thayer's hint for a word broken across the Loeb's pages) and word joiners (before a note's reference). */
const INVISIBLE = /[\u00ad\u2060]/gu;

/**
 * Oldfather's notes of a page, by number, in HTML. A note that two references share (the table of contents' 1a and 1b)
 * opens with a link back to each.
 */
function notesOf(html: string, what: string): Map<string, string> {
  const start = html.indexOf(NOTES);
  if (start < 0) throw new Error(`${what}: no notes`);
  const end = Math.min(...AFTER_NOTES.map((marker) => html.indexOf(marker, start)).filter((at) => at > 0));
  const notes = new Map<string, string>();
  for (const chunk of html.slice(start, end).split('<A CLASS="note"').slice(1)) {
    const n = chunk.match(/#ref(\d+)[a-z]?\s*"/u)?.[1];
    if (!n) throw new Error(`${what}: a note that links back to no reference`);
    const body = chunk.slice(chunk.indexOf("</A>") + 4).split('<P CLASS="ivy">')[0]!;
    const note = inline(cheerio.load(body, null, false).root().contents().toArray(), { italics: true, skip: skipped })
      .replace(INVISIBLE, "").replace(/\s+/gu, " ").trim();
    if (note) notes.set(n, note);
    else if (!/^\s*$/u.test(body)) throw new Error(`${what}: note ${n} is empty`); // else the next link back opens it
  }
  return notes;
}

/** The sections of one page, from its first chapter or section anchor to its notes. */
function parsePage(html: string, what: string): Section<string>[] {
  const notes = notesOf(html, what);
  const start = html.search(/<A CLASS="(?:chapter|sec)" NAME=/u);
  if (start < 0) throw new Error(`${what}: no chapter`);
  // Every note has a reference, though some stand before the first chapter, in the book's table of contents.
  const referenced = new Set([...html.slice(0, html.indexOf(NOTES)).matchAll(/CLASS="ref"[^>]*#note(\d+)\s*"/gu)].map((m) => m[1]!));
  const unreferenced = [...notes.keys()].filter((n) => !referenced.has(n));
  if (unreferenced.length) throw new Error(`${what}: notes without a reference: ${unreferenced.join(", ")}`);
  const $ = cheerio.load(html.slice(start, html.indexOf(NOTES)), null, false);

  const out: Section<string>[] = [];
  let section: Section<string> | undefined;
  let prose: string[] = [];
  let verse: string[][] | undefined;
  let paragraph = false; // a paragraph opened, and nothing of it read yet
  let last = " "; // the last character of the English so far, for the quotation marks

  const flushProse = (): void => {
    const text = prose.join("").replace(/\s+/gu, " ").replace(/\s+([,.;:!?])/gu, "$1").trim();
    if (text) section!.blocks.push({ kind: "prose", text });
    prose = [];
  };
  const open = (chapter: string, n: string): void => {
    if (section && section.chapter === chapter && section.section === n) return; // the chapter's anchor, then its first section's
    if (section) flushProse();
    section = { chapter, section: n, paragraph, blocks: [], notes: [] };
    out.push(section);
  };
  const add = (text: string): void => {
    if (!/\S/u.test(text)) {
      (verse ? verse.at(-1)! : prose).push(text);
      return;
    }
    if (!section) throw new Error(`${what}: text before the first section: ${text.trim().slice(0, 60)}`);
    paragraph = false;
    let curled = "";
    for (const c of text.replace(INVISIBLE, "")) {
      const opening = /[\s([—–“‘]/u.test(last);
      curled += c === '"' ? (opening ? "“" : "”") : c === "'" ? (opening ? "‘" : "’") : c;
      last = c;
    }
    (verse ? verse.at(-1)! : prose).push(curled);
  };
  const walk = (node: AnyNode): void => {
    if (node.type === "text") return add(node.data);
    if (node.type !== "tag") return;
    const el = node;
    if (skipped(el) || el.name === "script") return;
    const name = el.attribs.name;
    if (el.name === "a" && hasClass(el, "chapter")) return open(name!, "1");
    if (el.name === "a" && hasClass(el, "sec")) return open(name!.split(".")[0]!, name!.split(".")[1]!);
    if (el.name === "a" && hasClass(el, "ref")) {
      const ref = el.attribs.href?.match(/#note(\d+)\s*$/u)?.[1];
      if (!ref) return; // Thayer's own note ("#note:redheads")
      const note = notes.get(ref);
      if (!note) throw new Error(`${what}: reference ${ref} has no note`);
      section!.notes.push(note);
      (verse ? verse.at(-1)! : prose).push(` ${NOTE_MARK} `);
      return;
    }
    if (el.name === "table" && hasClass(el, "verse")) {
      flushProse();
      verse = [[]];
      el.children.forEach(walk);
      const lines = verse.map((line) => line.join("").replace(/\s+/gu, " ").trim()).filter(Boolean);
      verse = undefined;
      if (lines.length) section!.blocks.push({ kind: "verse", lines } satisfies Block<string>);
      return;
    }
    if (el.name === "p") {
      if (verse) verse.push([]);
      else {
        if (section) flushProse();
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

/** Oldfather's English of Book I, page by page. */
export const parseOldfather = (pages: readonly string[], what: string): Section<string>[] =>
  pages.flatMap((html, p) => parsePage(html, `${what}, page ${p + 1}`));
