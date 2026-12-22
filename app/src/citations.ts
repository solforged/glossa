// Citations in the panel's dictionary entries and notes made into links, where the library holds the passage, and the
// marks on the lines that notes cite; a click peeks (peek.ts). The finding is src/lib/citelinks.ts's; the links are
// made on the text as set, never inside a tag or a link already there.

import { formatCite, type CiteWork } from "../../src/lib/cite";
import {
  dictStyle, findCitations, findPrinted, noteCitations, resolveCitation, type Citation, type CitedBy,
} from "../../src/lib/citelinks";
import { db } from "./db.client";
import { openPeek, peekHref, type PeekView } from "./peek";
import { appState, findCatalogReader, isWorkInstalled } from "./state";

const BLOCKS = "p, div, li, section, article, details, summary, h3, h4, tr, td, th, dd, dt, blockquote, ul, ol, table, figure";

interface Piece {
  node: Text;
  at: number;
}

/** An element's words as htmlText reads them, a new line between blocks, and where each text node stands in them. */
function readText(root: Element): { text: string; pieces: Piece[] } {
  let text = "";
  const pieces: Piece[] = [];
  let block: Element | null = null;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (node) => {
      if (node instanceof Element && node.matches("a, button, rt")) {
        text += "\n";
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node instanceof Element) {
      if (node.tagName === "BR") text += "\n";
      continue;
    }
    const own = node.parentElement!.closest(BLOCKS);
    if (own !== block) text += "\n";
    block = own;
    pieces.push({ node: node as Text, at: text.length });
    text += (node as Text).data;
  }
  return { text, pieces };
}

/** The text node and offset of character `at`: of the node it opens, or with `end`, of the node it closes. */
function position(pieces: readonly Piece[], at: number, end: boolean): [Text, number] {
  let low = 0;
  let high = pieces.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (end ? pieces[mid]!.at < at : pieces[mid]!.at <= at) low = mid;
    else high = mid - 1;
  }
  const { node, at: start } = pieces[low]!;
  return [node, at - start];
}

function wrap(pieces: readonly Piece[], { start, end }: Citation, href: string): void {
  const range = document.createRange();
  range.setStart(...position(pieces, start, false));
  range.setEnd(...position(pieces, end, true));
  // Whole elements the citation opens or closes go inside the link entire ("<i>Il.</i> 1.1").
  while (range.startContainer !== range.commonAncestorContainer && range.startOffset === 0) {
    range.setStartBefore(range.startContainer);
  }
  while (range.endContainer !== range.commonAncestorContainer
    && range.endOffset === (range.endContainer instanceof Text ? range.endContainer.length : range.endContainer.childNodes.length)) {
    range.setEndAfter(range.endContainer);
  }
  const link = document.createElement("a");
  link.className = "cite-ref";
  link.href = href;
  link.append(range.extractContents());
  range.insertNode(link);
}

/** Links the citations of one entry or note, once the texts they name are known to hold the places. */
async function linkBlock(block: Element, cite: (text: string) => Citation[]): Promise<void> {
  const { text, pieces } = readText(block);
  const links = await Promise.all(cite(text).map(async (citation) => {
    const reader = findCatalogReader(citation.reader);
    const target = reader && resolveCitation(citation, reader.works);
    if (!target) return null;
    const place = { readerId: citation.reader, slug: target.work.slug, cite: target.cite };
    // Before download the catalogue's span answers; a text on the device answers for itself.
    if (isWorkInstalled(place.readerId, place.slug) && !(await db.call("findRowOrd", place))) return null;
    return { citation, href: peekHref(place) };
  }));
  // From the last, so that a link made does not move the text the earlier ones stand in.
  for (const link of links.reverse()) if (link) wrap(pieces, link.citation, link.href);
}

/** What each mark lists. */
const marked = new WeakMap<Element, PeekView>();

/**
 * Marks the lines and passages of `work`'s rows under `scope` that other texts' notes cite, as `cited` (the work's
 * CITED_BY note) has them by row. A mark is drawn by the style sheet, so a copy of the text leaves it out.
 */
export function markCited(scope: ParentNode, cited: Readonly<Record<string, readonly CitedBy[]>>, work: CiteWork): void {
  scope.querySelectorAll<HTMLElement>(".row").forEach((row) => {
    const entries = cited[row.dataset.cite!];
    if (!entries || row.querySelector(".cited-mark")) return;
    const places = new Map<Element, { cite: string; entries: CitedBy[] }>();
    for (const entry of entries) {
      const line = entry.line === undefined ? null : row.querySelector(`.col.source .l[data-n="${entry.line}"]`);
      const at = line ?? row.querySelector(".row-gutter")!;
      let place = places.get(at);
      // A numbered line is cited as the row's book and its own number.
      if (!place) places.set(at, place = { cite: line ? row.dataset.cite!.replace(/[^.]*$/, String(entry.line)) : row.dataset.cite!, entries: [] });
      place.entries.push(entry);
    }
    for (const [at, { cite, entries: here }] of places) {
      const mark = document.createElement("button");
      mark.type = "button";
      mark.className = "cited-mark no-print";
      mark.title = here.length === 1 ? here[0]!.label : `Quoted or cited in ${here.length} passages`;
      mark.setAttribute("aria-label", mark.title);
      marked.set(mark, { title: formatCite(work, cite), items: here });
      at.append(mark);
    }
  });
}

document.addEventListener("click", (event) => {
  const mark = (event.target as Element).closest<HTMLElement>(".cited-mark");
  if (mark) openPeek(marked.get(mark)!, mark);
});

/**
 * Links the citations in the dictionary entries and notes under `root`, which shows a text of reader `readerId` in
 * language `packCode`. `slug` is the work a note belongs to.
 */
export function linkCitations(root: Element, readerId: string, packCode: string, slug?: string): void {
  const library = appState.catalog?.readers;
  if (!library) return;
  const note = root.querySelector(".wp-note");
  if (note) void linkBlock(note, (text) => noteCitations(text, readerId, slug!, library));
  const style = dictStyle(packCode);
  root.querySelectorAll(".dict .dict-article, .dict .name-gloss, .dict .dict-source > p, .dict .dict-collapsed > p").forEach((entry) => {
    if (entry.parentElement!.closest(".dict-article")) return;
    // Names and glossaries written for the library cite its texts as it prints them.
    const names = entry.matches(".name-entry, .name-gloss");
    void linkBlock(entry, (text) => (names ? findPrinted(text, library, readerId) : findCitations(text, style)));
  });
}
