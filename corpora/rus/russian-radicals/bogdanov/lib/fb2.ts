// Extracts essays and chapters, numbered paragraphs, and footnote references from the pinned FictionBook (FB2) ZIPs of
// Alexander Bogdanov's Empiriomonism (Books I–III, Respublika 2003 critical edition) and Tektology (Ekonomika 1989).
import { inflateRawSync } from "node:zlib";
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { sha256 } from "../../../../../scripts/core/pins";

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;

/** Returns the bytes of the first ZIP member whose filename ends with `suffix`. */
export function zipMemberBySuffix(zip: Uint8Array, suffix: string): Uint8Array {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  let end = zip.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== EOCD) end--;
  if (end < 0) throw new Error("not a ZIP archive: no end-of-directory record");
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const decoder = new TextDecoder("latin1");
  for (let i = 0; i < count; i++) {
    if (view.getUint32(at, true) !== CENTRAL) throw new Error("ZIP central directory is damaged");
    const method = view.getUint16(at + 10, true);
    const packed = view.getUint32(at + 20, true);
    const size = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const entry = decoder.decode(zip.subarray(at + 46, at + 46 + nameLength));
    at += 46 + nameLength + extraLength + commentLength;
    if (!entry.endsWith(suffix)) continue;
    if (packed === 0xffffffff || size === 0xffffffff) throw new Error(`${entry}: ZIP64 entries are not supported`);
    if (view.getUint32(local, true) !== LOCAL) throw new Error(`${entry}: ZIP local header is damaged`);
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const data = zip.subarray(start, start + packed);
    const bytes = method === 0 ? data : method === 8 ? inflateRawSync(data) : undefined;
    if (!bytes) throw new Error(`${entry}: ZIP compression method ${method} is not supported`);
    if (bytes.length !== size) throw new Error(`${entry}: ${bytes.length} bytes, the directory says ${size}`);
    return bytes;
  }
  throw new Error(`ZIP archive has no member ending in ${suffix}`);
}

export interface Fb2Paragraph {
  /** 1-based paragraph index within the essay. */
  n: number;
  /** Clean paragraph text (inline footnote refs and editorial asterisks stripped). */
  text: string;
  /** FB2 note ids referenced in this paragraph (e.g. ["n_4", "n_5"]). */
  noteIds: string[];
}

export interface Fb2Section {
  /**
   * Section key within the essay: "intro" for the text before the first numeral, "1", "2", … for the Roman numerals, or
   * "end" (for "* * *"). In an essay divided into parts, the part's id and a hyphen come first: "a-1" (А, § I),
   * "a1-2" (А.1, § II), "1-intro" (part 1, before any numeral).
   */
  key: string;
  /** The titles of the parts this section opens, outermost first ("А. Основы метода", "1. Схема психоэнергетики"). */
  parts: string[];
  /** Section heading as printed (e.g. "I", or undefined for the opening intro). */
  heading?: string;
  paragraphs: Fb2Paragraph[];
}

export interface Fb2Essay {
  title: string;
  subtitle?: string;
  sections: Fb2Section[];
  notes: ReadonlyMap<string, string>;
}

const ROMAN_TO_KEY: Readonly<Record<string, string>> = {
  I: "1", II: "2", III: "3", IV: "4", V: "5", VI: "6", VII: "7", VIII: "8", IX: "9", X: "10", XI: "11", XII: "12",
  "* * *": "end",
};

/** A part's id from its title's mark: "А. …" → "a", "2. …" → "2". The marks А, В, С are Cyrillic letters for A, B, C. */
function partId(essay: string, title: string): string {
  const mark = /^([АВСABC\d])\.\s/u.exec(title)?.[1];
  if (!mark) throw new Error(`${essay}: part title "${title}" has no mark А., В., С. or a number`);
  return ({ А: "a", A: "a", В: "b", B: "b", С: "c", C: "c" } as Record<string, string>)[mark] ?? mark;
}

/**
 * Minor typographical cleanups on the FB2 transcription (Respublika 2003 editorial commentary asterisks after words and
 * a missing space after an ellipsis in paragraph 16).
 */
export function cleanParagraphText(raw: string): string {
  return raw
    .replace(/\u00a0/gu, " ")
    // Book 2 of Tektology spells hyphens as non-breaking ones («каких‑то»), which UDPipe does not take for hyphens.
    .replace(/\u2011/gu, "-")
    // Strip Respublika 2003 back-matter commentary asterisks attached to words (e.g. "эмпириокритицизм*").
    .replace(/([а-яА-ЯёЁ])\*/gu, "$1")
    // Restore missing space after ellipsis before a capitalized Russian word ("эмоциональные…Собственно").
    .replace(/…([А-ЯЁ])/gu, "… $1")
    .replace(/\s+/gu, " ")
    .trim();
}

function childElements(el: Element): Element[] {
  const out: Element[] = [];
  for (let n = el.firstChild; n; n = n.nextSibling) {
    if (n.nodeType === 1) out.push(n as Element);
  }
  return out;
}

function localName(el: Element): string {
  return el.localName ?? el.nodeName.replace(/^.*:/u, "");
}

/**
 * A paragraph's text without its note links, and the ids those links point to. Every internal link is a note reference:
 * FB2 footnotes (`type="note"`) and the Ekonomika 1989 edition's commentary links (`#c_4`, printed as a superscript
 * "{4}"). The build decides which notes to keep.
 */
function collectParagraph(el: Element): { text: string; noteIds: string[] } {
  const parts: string[] = [];
  const noteIds: string[] = [];
  const walk = (node: Node) => {
    for (let ch = node.firstChild; ch; ch = ch.nextSibling) {
      if (ch.nodeType === 3) {
        parts.push(ch.nodeValue ?? "");
      } else if (ch.nodeType === 1) {
        const child = ch as Element;
        const href = localName(child) === "a"
          ? child.getAttribute("l:href") ?? child.getAttribute("xlink:href") ?? child.getAttribute("href") ?? ""
          : "";
        if (href.startsWith("#")) {
          noteIds.push(href.slice(1));
        } else {
          walk(child);
        }
      }
    }
  };
  walk(el);
  return { text: cleanParagraphText(parts.join("")), noteIds };
}

function plainText(el: Element): string {
  // Note texts carry the 1989 edition's commentary markers ("{23}") inline.
  return cleanParagraphText((el.textContent ?? "").replace(/\{\d+\}/gu, ""));
}

/** Decodes the FB2 XML from the pinned ZIP bytes (handles windows-1251 or UTF-8 declaration). */
export function decodeFb2Zip(zip: Uint8Array): string {
  const raw = zipMemberBySuffix(zip, ".fb2");
  const asciiHead = new TextDecoder("latin1").decode(raw.subarray(0, 128));
  const enc = /encoding=["']([^"']+)["']/iu.exec(asciiHead)?.[1]?.toLowerCase() ?? "utf-8";
  return new TextDecoder(enc).decode(raw);
}

/** The FB2 XML of a cached ZIP, after its bytes are checked against the pin. `label` names the file in the error. */
export async function readFb2Zip(path: string, sha: string, label: string): Promise<string> {
  const bytes = await Bun.file(path).bytes();
  const actual = sha256(bytes);
  if (actual !== sha) throw new Error(`${label}: SHA-256 ${actual}, expected ${sha}`);
  return decodeFb2Zip(bytes);
}

interface Fb2Document {
  main: Element;
  notes: Map<string, string>;
  /** The book's <binary> images by id, as data: URIs. */
  images: Map<string, string>;
}

function readDocument(xml: string): Fb2Document {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const root = doc.documentElement;
  if (!root) throw new Error("FB2 has no root element");
  const bodies = childElements(root).filter((el) => localName(el) === "body");
  const main = bodies.find((b) => !b.getAttribute("name"));
  if (!main) throw new Error("FB2 has no main <body>");

  const notes = new Map<string, string>();
  for (const body of bodies) {
    if (body.getAttribute("name") !== "notes") continue;
    for (const sec of childElements(body)) {
      if (localName(sec) !== "section") continue;
      const id = sec.getAttribute("id");
      if (!id) continue;
      const text = childElements(sec)
        .filter((el) => localName(el) === "p")
        .map(plainText)
        .filter(Boolean)
        .join(" ");
      notes.set(id, text);
    }
  }
  const images = new Map<string, string>();
  for (const bin of childElements(root).filter((el) => localName(el) === "binary")) {
    const id = bin.getAttribute("id");
    const type = bin.getAttribute("content-type");
    if (id && type) images.set(id, `data:${type};base64,${(bin.textContent ?? "").replace(/\s+/gu, "")}`);
  }
  return { main, notes, images };
}

const titleOf = (section: Element): Element | undefined => childElements(section).find((c) => localName(c) === "title");

/** The first <section>, in document order, whose title satisfies `match`. */
function findSection(el: Element, match: (title: string) => boolean): Element | undefined {
  for (const child of childElements(el)) {
    if (localName(child) !== "section") continue;
    const titleEl = titleOf(child);
    if (titleEl && match(plainText(titleEl))) return child;
    const nested = findSection(child, match);
    if (nested) return nested;
  }
  return undefined;
}

/**
 * Extracts a named essay (e.g. "Идеал познания") and the document's footnote map from FB2 XML. Paragraphs are numbered
 * through the whole essay. An essay may be divided into parts (titled subsections, "А. Область переживаний"), and parts
 * into parts; a part's title opens its first section, and an untitled subsection (the essay's opening) is read as if
 * its text stood in the essay. A parenthesized subtitle before any text is the essay's subtitle. Each paragraph of a
 * block quotation (<cite>) is a paragraph of its own. Elements the reader cannot show, a numeral without text, a part
 * without text or an essay without any throw.
 */
export function parseFb2Essay(xml: string, essayTitle: string): Fb2Essay {
  const { main, notes } = readDocument(xml);
  const essayEl = findSection(main, (title) => title === essayTitle);
  if (!essayEl) throw new Error(`FB2 has no essay titled "${essayTitle}"`);

  let subtitle: string | undefined;
  const sections: Fb2Section[] = [];
  /** The titles of the parts entered since the last section opened. */
  let parts: string[] = [];
  let n = 0;

  const walk = (el: Element, path: string) => {
    let current: Fb2Section | undefined;
    const close = () => {
      if (!current) return;
      if (!current.paragraphs.length) throw new Error(`${essayTitle}: section ${current.key} has no text`);
      sections.push(current);
      current = undefined;
    };
    const open = (key: string, heading?: string) => {
      close();
      current = { key: path ? `${path}-${key}` : key, parts, ...(heading ? { heading } : {}), paragraphs: [] };
      parts = [];
    };
    const paragraph = (p: Element) => {
      const { text, noteIds } = collectParagraph(p);
      if (!text) return;
      if (!current) open("intro");
      current!.paragraphs.push({ n: ++n, text, noteIds });
    };
    for (const child of childElements(el)) {
      const tag = localName(child);
      if (tag === "title" || tag === "empty-line") continue;
      if (tag === "section") {
        close();
        const title = titleOf(child);
        if (!title) {
          walk(child, path);
          continue;
        }
        const text = plainText(title);
        parts.push(text);
        walk(child, path + partId(essayTitle, text));
      } else if (tag === "subtitle") {
        const text = plainText(child);
        if (!subtitle && n === 0 && !parts.length && text.startsWith("(") && text.endsWith(")")) {
          subtitle = text.slice(1, -1);
          continue;
        }
        const key = ROMAN_TO_KEY[text];
        if (!key) throw new Error(`${essayTitle}: unexpected subtitle "${text}"`);
        open(key, text);
      } else if (tag === "p") {
        paragraph(child);
      } else if (tag === "cite") {
        for (const p of childElements(child)) {
          if (localName(p) !== "p") throw new Error(`${essayTitle}: unsupported <${localName(p)}> in a quotation`);
          paragraph(p);
        }
      } else {
        throw new Error(`${essayTitle}: unsupported <${tag}> in the text`);
      }
    }
    close();
  };
  walk(essayEl, "");
  if (parts.length) throw new Error(`${essayTitle}: part titles without text: ${parts.join(", ")}`);
  if (!sections.length) throw new Error(`${essayTitle}: no text`);
  const keys = sections.map((s) => s.key);
  if (new Set(keys).size !== keys.length) throw new Error(`${essayTitle}: repeated section keys in ${keys.join(", ")}`);
  return { title: essayTitle, subtitle, sections, notes };
}

/** A heading, a numbered paragraph or an illustration (a data: URI) of a chapter, in reading order. */
export type Fb2Block =
  | { kind: "head"; text: string }
  | { kind: "par"; n: number; text: string; noteIds: string[] }
  | { kind: "figure"; src: string };

export interface Fb2Chapter {
  /** The chapter title's lines ("Глава 1. Введение", "Историческая необходимость …"). */
  title: string[];
  /**
   * The chapter cut at its innermost sections (a Tektology §), each a list of blocks. A section's title, and the
   * titles of the sections it opens, are its first heads; subtitles inside it are heads too. Paragraphs are numbered
   * through the whole chapter.
   */
  parts: Fb2Block[][];
  notes: ReadonlyMap<string, string>;
}

/**
 * Extracts the chapter whose title starts with `prefix` ("Глава 1."). A § subtitle (Book 2 marks its §§ so, Book 1 with
 * sections) starts a new part. A poem becomes one paragraph, its verses joined by " / ". An image, alone or alone in a
 * paragraph, becomes a figure. Elements the reader cannot show yet (tables, epigraphs) throw, so a chapter that has
 * them is handled deliberately. A note on the title itself (an appendix's "a report read in 1921") is linked from the
 * first paragraph, ahead of that paragraph's own notes.
 */
export function parseFb2Chapter(xml: string, prefix: string): Fb2Chapter {
  const { main, notes, images } = readDocument(xml);
  const chapter = findSection(main, (title) => title.startsWith(prefix));
  if (!chapter) throw new Error(`FB2 has no chapter titled "${prefix}…"`);
  const titleLines = childElements(titleOf(chapter)!).filter((el) => localName(el) === "p").map(collectParagraph);
  const title = titleLines.map((line) => line.text).filter(Boolean);

  const parts: Fb2Block[][] = [];
  let pending: Fb2Block[] = [];
  let n = 0;
  // A <title> holds one or more <p>; a <subtitle> is one line.
  const heading = (el: Element): Extract<Fb2Block, { kind: "head" }> => {
    const lines = localName(el) === "title" ? childElements(el).filter((p) => localName(p) === "p") : [el];
    const read = lines.map(collectParagraph);
    const text = read.map((r) => r.text).filter(Boolean).join(" ");
    if (read.some((r) => r.noteIds.length)) throw new Error(`${prefix} heading "${text}" has note links`);
    return { kind: "head", text };
  };
  const figure = (image: Element): Fb2Block => {
    const href = image.getAttribute("l:href") ?? image.getAttribute("xlink:href") ?? "";
    const src = images.get(href.replace(/^#/u, ""));
    if (!src) throw new Error(`${prefix}: image ${href} has no <binary>`);
    return { kind: "figure", src };
  };
  const walk = (section: Element, top: boolean) => {
    const children = childElements(section);
    const own = children.filter((el) => localName(el) !== "section" && localName(el) !== "title");
    const nested = children.filter((el) => localName(el) === "section");
    if (own.length && nested.length) throw new Error(`${prefix}: a section mixes text and subsections`);
    if (!top) {
      const t = titleOf(section);
      if (t) pending.push(heading(t));
    }
    for (const sub of nested) walk(sub, false);
    if (!own.length) return;
    let blocks = pending;
    pending = [];
    for (const el of own) {
      const tag = localName(el);
      if (tag === "empty-line") continue;
      if (tag === "subtitle") {
        const head = heading(el);
        if (head.text.startsWith("§") && blocks.some((b) => b.kind === "par")) {
          parts.push(blocks);
          blocks = [];
        }
        blocks.push(head);
      } else if (tag === "image") {
        blocks.push(figure(el));
      } else if (tag === "p") {
        const inner = childElements(el);
        const { text, noteIds } = collectParagraph(el);
        if (!text && inner.length === 1 && localName(inner[0]!) === "image") blocks.push(figure(inner[0]!));
        else if (text) blocks.push({ kind: "par", n: ++n, text, noteIds });
      } else if (tag === "poem") {
        const verses = el.getElementsByTagName("v");
        const lines = Array.from({ length: verses.length }, (_, k) => collectParagraph(verses.item(k)!));
        blocks.push({ kind: "par", n: ++n, text: lines.map((l) => l.text).join(" / "), noteIds: lines.flatMap((l) => l.noteIds) });
      } else {
        throw new Error(`${prefix}: unsupported <${tag}> in the text`);
      }
    }
    parts.push(blocks);
  };
  walk(chapter, true);
  if (pending.length) throw new Error(`${prefix}: headings without text: ${pending.map((b) => b.kind === "head" && b.text).join(", ")}`);
  const first = parts.flat().find((b) => b.kind === "par");
  if (first) first.noteIds.unshift(...titleLines.flatMap((line) => line.noteIds));
  return { title, parts, notes };
}
