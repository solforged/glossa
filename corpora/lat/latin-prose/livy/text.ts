// Livy from Conway and Walters's Oxford text (Perseus lat3) beside Roberts's English (eng3). Rows are cited by
// book.chapter.section, as the Latin numbers them. Perseus's section marks in Roberts fall where its encoder put them,
// often inside a sentence, and a chapter's mark now and then a chapter late, so his sentences are aligned to the Latin
// sections afresh, a book at a time, each drawn to the chapter it is marked for; sections one sentence covers share a row.
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { join } from "node:path";
import { align, sentences } from "../lib/align";
import { outlineOf, readHeadings, type Passage, type WorkText } from "../lib/passage";
import { LIVY_BOOKS } from "./books";

interface Chapter {
  n: string;
  sections: { n: string; text: string }[];
}

/** An element's text without notes, headings and page marks; an editor's correction in place of what it corrects. */
function plain(node: Node): string {
  if (node.nodeType === 3) return node.nodeValue ?? "";
  if (node.nodeType !== 1) return "";
  const tag = (node as Element).localName;
  if (tag === "note" || tag === "head" || tag === "pb" || tag === "sic") return tag === "pb" ? " " : "";
  let out = "";
  for (let child = node.firstChild; child; child = child.nextSibling) out += plain(child);
  return tag === "p" ? `${out} ` : out;
}

const divisions = (element: Element, subtype: string): Element[] =>
  Array.from(element.getElementsByTagName("div")).filter((div) => div.getAttribute("subtype") === subtype);

/** The books wanted, each its chapters and their sections. */
function books(xml: string): Map<number, Chapter[]> {
  const root = new DOMParser().parseFromString(xml, "text/xml").documentElement!;
  const out = new Map<number, Chapter[]>();
  for (const book of divisions(root, "book")) {
    const n = Number(book.getAttribute("n"));
    if (!(LIVY_BOOKS as readonly number[]).includes(n)) continue;
    out.set(n, divisions(book, "chapter").map((chapter) => ({
      n: chapter.getAttribute("n")!,
      sections: divisions(chapter, "section").map((section) =>
        ({ n: section.getAttribute("n")!, text: plain(section).replace(/\s+/gu, " ").trim() })).filter((s) => s.text),
    })));
  }
  return out;
}

export async function livy(latin: string, english: string): Promise<WorkText[]> {
  const text = books(latin);
  const translation = books(english);
  const headings = await readHeadings(join(import.meta.dir, "headings.tsv"));
  return LIVY_BOOKS.map((book) => {
    const roberts = new Map(translation.get(book)!.map((c) => [c.n === "0" ? "pr" : c.n, c]));
    const chapters = text.get(book)!;
    const sections = chapters.flatMap((chapter, c) => chapter.sections.map((s) => ({ ...s, chapter: chapter.n, c })));
    // Each sentence with the chapter Perseus puts it in, which is now and then a chapter out.
    const english = chapters.flatMap((chapter, c) => {
      const facing = roberts.get(chapter.n);
      roberts.delete(chapter.n);
      return facing ? sentences(facing.sections.map((s) => s.text).join(" ")).map((sentence) => ({ sentence, c })) : [];
    });
    if (roberts.size) throw new Error(`Livy ${book}: the Latin lacks Roberts's chapters ${[...roberts.keys()].join(", ")}`);
    const breaks = new Set(sections.flatMap((s, i) => i && s.c !== sections[i - 1]!.c ? [i] : []));
    const groups = align(sections.map((s) => s.text), english.map((e) => e.sentence), {
      maxLatin: 4, maxEnglish: 8, breaks, band: 80,
      extra: (i, _a, j, b) => {
        let cost = 0;
        for (let k = j; k < j + b; k++) if (english[k]!.c !== sections[i]!.c) cost += 0.6;
        return cost;
      },
    });
    const passages: Passage[] = [];
    let s = 0;
    let e = 0;
    for (const [a, b] of groups) {
      const held = sections.slice(s, s += a);
      const id = (section: { chapter: string; n: string }) => `${book}.${section.chapter}.${section.n}`;
      const first = held[0]!;
      passages.push({
        id: id(first),
        ...(held.length > 1 ? { holds: held.slice(1).map(id) } : {}),
        ...(s - a && sections[s - a - 1]!.c === first.c ? { continues: true as const } : {}),
        la: held.map((h) => h.text).join(" "),
        en: [english.slice(e, e += b).map((x) => x.sentence).join(" ")],
      });
    }
    return { slug: `livy-${book}`, passages, outline: outlineOf(passages, headings, book) };
  });
}
