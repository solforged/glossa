// Parses E. J. Chinnock's English of the Anabasis (1884), as Project Gutenberg gives it (sources.ts): his preface to
// Arrian's (chapter "pr" of Book I), then each book's chapters, each with its title and paragraphs. He divides no chapter
// into sections, so a chapter is the section "1" (corpora/grc/greek/prose.ts joinUnmarked). His footnotes, gathered
// after the books, become the notes of their chapters, in HTML, marked in the text by NOTE_MARK. Left out: the page
// numbers and the rules between chapters.
import * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";
import { hasClass, inline } from "../../../../scripts/core/html";
import { NOTE_MARK, type Section } from "../lib/prose";
import { tidyEnglish } from "../lib/english";

const pageNumber = (el: Element): boolean => hasClass(el, "pagenum") || hasClass(el, "pagenum2") || hasClass(el, "pagenum3");
const collapse = (text: string): string => text.replace(/\s+/gu, " ").trim();
const roman: Readonly<Record<string, number>> = { I: 1, V: 5, X: 10 };
const number = (numeral: string): number =>
  [...numeral].reduce((n, c, i, all) => n + (roman[c]! < (roman[all[i + 1]!] ?? 0) ? -roman[c]! : roman[c]!), 0);

/** The sections of book `book`, a chapter each. */
export function parseChinnock(html: string, book: string, what: string): Section<string>[] {
  const $ = cheerio.load(html);
  const out: Section<string>[] = [];
  let at: string | undefined; // the book read
  let section: Section<string> | undefined;
  let titled = false; // the next paragraph is the chapter's title

  const open = (chapter: string): void => {
    section = { chapter, section: "1", paragraph: false, blocks: [], notes: [] };
    if (at === book) out.push(section);
  };
  /** A paragraph's text; its footnote references take their notes. */
  const read = (node: AnyNode): string => {
    if (node.type === "text") return node.data;
    if (node.type !== "tag" || pageNumber(node)) return "";
    if (node.name === "a" && hasClass(node, "fnanchor")) {
      const id = node.attribs.href!.slice(1);
      const note = $(`#${id}`).closest("div.footnote").find("p");
      if (!note.length) throw new Error(`${what}: no footnote ${id}`);
      section!.notes.push(tidyEnglish(note.toArray()
        .map((p) => inline(p.children, { italics: true, skip: (el) => el.name === "a" || pageNumber(el) })).join(" ")));
      return NOTE_MARK;
    }
    if (node.name === "br") return " ";
    return node.children.map(read).join("");
  };

  for (const el of $("body").children().toArray()) {
    const text = collapse($(el).text());
    if (el.name === "h2") {
      if (text === "FOOTNOTES:") break;
      const next = text.match(/^BOOK ([IVX]+)\.$/u)?.[1];
      if (next) {
        at = String(number(next));
        section = undefined;
      } else if (text === "ARRIAN'S PREFACE.") {
        at = "1";
        open("pr");
      }
      continue;
    }
    if (at === undefined || el.name === "hr") continue; // the front matter
    if (el.name === "h3") {
      const chapter = text.match(/^CHAPTER ([IVXL]+)\.$/u)?.[1];
      if (!chapter) throw new Error(`${what}: heading "${text}"`);
      open(String(number(chapter.replace(/XL/u, "XXXX"))));
      titled = true;
      continue;
    }
    // Between the preface and Book I stand a page number and the work's title.
    if (!section || (section.chapter === "pr" && (!text || hasClass(el, "center")))) continue;
    if (el.name !== "p") throw new Error(`${what}: ${el.name} in a chapter`);
    if (titled) {
      if (!hasClass(el, "center")) throw new Error(`${what}: chapter ${section.chapter} has no title`);
      section.heading = collapse(el.children.map((c) => (c.type === "tag" && pageNumber(c) ? "" : $(c).text())).join(""));
      titled = false;
      continue;
    }
    const paragraph = tidyEnglish(read(el));
    if (paragraph) section.blocks.push({ kind: "prose", text: paragraph });
  }
  return out;
}
