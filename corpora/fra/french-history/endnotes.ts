import type { CheerioAPI } from "cheerio";
import type { AnyNode, Element } from "domhandler";
import { hasClass } from "../../../scripts/core/html";
import type { Tome } from "./sources";
import { isTranslationLink, layouts, legacyNoteStart, type NotePrefix } from "./volume";

const definition = '[id^="footnote"]:not([id^="footnotetag"]), [name^="footnote"]:not([name^="footnotetag"])';
const backlink = 'a[href^="#footnotetag"]';
const prose = (s: string) => s.replace(/\s+/gu, " ").trim();
const significant = (nodes: AnyNode[]) => nodes.filter(n => n.type !== "comment" && (n.type !== "text" || n.data.trim()));

function elements(parent: Element, allowed: string[], context: string): Element[] {
  return significant(parent.children).map(node => {
    if (node.type !== "tag" || !allowed.includes(node.name)) {
      throw new Error(`${context}: stray text or unsupported block in <${parent.name}>`);
    }
    return node;
  });
}

function blockText(nodes: AnyNode[], skip?: AnyNode): string {
  const fragments: string[] = [];
  function visit(node: AnyNode): void {
    if (node.type === "text") fragments.push(node.data.replace(/\s+/gu, " "));
    else if (node.type === "tag" && !hasClass(node, "pagenum") && node !== skip && !isTranslationLink(node)) {
      if (node.name === "br") fragments.push("\n");
      else node.children.forEach(visit);
    }
  }
  nodes.forEach(visit);
  return fragments.join("").split("\n").map(prose).join("\n").trim();
}

// One JSON block per table, one array per row. Empty cells (including the
// separator in note 111) and spans are explicit; commas and pipes are literal text.
function tableBlock(table: Element, context: string): string {
  const rows: string[] = [];
  let caption: string | undefined;
  function addRow(row: Element): void {
    rows.push(JSON.stringify(elements(row, ["td", "th"], context).map(cell => {
      const text = blockText(cell.children);
      const { colspan, rowspan } = cell.attribs;
      return colspan === undefined && rowspan === undefined ? text : {
        text,
        ...(colspan === undefined ? {} : { colspan }),
        ...(rowspan === undefined ? {} : { rowspan }),
      };
    })));
  }
  for (const part of elements(table, ["caption", "colgroup", "tr", "thead", "tbody", "tfoot"], context)) {
    // Column widths (tome X, note 24) are layout, not printed text.
    if (part.name === "colgroup") elements(part, ["col"], context);
    else if (part.name === "caption") {
      if (caption !== undefined) throw new Error(`${context}: duplicate table caption`);
      caption = blockText(part.children);
    } else if (part.name === "tr") addRow(part);
    else elements(part, ["tr"], context).forEach(addRow);
  }
  if (!rows.length) throw new Error(`${context}: table without rows`);
  return `{${caption === undefined ? "" : `"caption":${JSON.stringify(caption)},`}"rows":[\n${rows.join(",\n")}\n]}`;
}

/**
 * Read a legacy transcription's endnotes: body paragraphs from note 1 to the end, each opening with
 * an anchor and a bold "Note N:" label, some closing with a "(retour)", "(Retour au texte)",
 * "[Retour au texte]" or "[Retour au texte principal.]" link. Neither is printed text, nor are the
 * transcriber's notes (NT-1, NT-2) that follow tome XVII's.
 */
function legacyEndnotes($: CheerioAPI, prefix: NotePrefix, tails: Readonly<Record<string, string>> = {}): Map<string, string[]> {
  const body = $("body")[0]!;
  const opening = legacyNoteStart(prefix);
  const start = significant(body.children).findIndex(node => $(node).is(opening));
  const markers = new Set($(`[id^="${prefix}"]:not([id^="${prefix}tag"]), a[href^="#${prefix}tag"]`).toArray());
  const notes = new Map<string, string[]>();
  let blocks: string[] | undefined;
  let n = "";
  let transcriber: string | undefined;
  if (start < 0) throw new Error("No endnotes found");
  for (const block of significant(body.children).slice(start)) {
    if (block.type === "tag" && block.name === "pre" && block === body.children.findLast(c => c.type === "tag")) break;
    if (block.type === "text" && blocks?.length && prose(block.data) === tails[n]) {
      blocks.push(`${blocks.pop()} ${tails[n]}`);
      continue;
    }
    if (block.type !== "tag") throw new Error(`Endnote ${n}: stray text`);
    let children = significant(block.children);
    if ($(block).is(opening)) {
      const [anchor, label] = children;
      const id = anchor?.type === "tag" ? anchor.attribs.id : undefined;
      transcriber = new RegExp(`^${prefix}(NT-[1-9]\\d*)$`, "u").exec(id ?? "")?.[1];
      n = transcriber ?? new RegExp(`^${prefix}([1-9]\\d*)$`, "u").exec(id ?? "")?.[1] ?? "";
      // Tomes XVIII and XIX set the label in <strong>.
      if (!n || anchor?.type !== "tag" || anchor.attribs.name !== id || significant(anchor.children).length ||
          label?.type !== "tag" || !["b", "strong"].includes(label.name) || prose($(label).text()) !== `Note ${n}:`) {
        throw new Error(`Endnote after ${notes.size}: malformed anchor or label`);
      }
      if (transcriber) {
        const links = $(block).find(`a[href^="#${prefix}tag"]`).toArray();
        if (links.length !== 1 || $(links[0]!).attr("href") !== `#${prefix}tag${transcriber}`) throw new Error(`Transcriber's note ${transcriber}: invalid backlink`);
        markers.delete(anchor);
        markers.delete(links[0]!);
        continue;
      }
      if (notes.has(n)) throw new Error(`Duplicate endnote ${n}`);
      markers.delete(anchor);
      blocks = [];
      notes.set(n, blocks);
      children = children.slice(2);
    }
    if (transcriber) throw new Error(`Transcriber's note ${transcriber}: unexpected continuation`);
    if (!blocks) throw new Error("Stray block before first endnote");
    // The backlink closes the note's last block, sometimes inside a closing span.
    const links = $(block).find(`a[href^="#${prefix}tag"]`).toArray();
    const back = links[0];
    if (back) {
      if (links.length > 1 || block.name !== "p" || $(back).attr("href") !== `#${prefix}tag${n}` ||
          blockText(children).replace(/\s*(?:\((?:retour|Retour au texte)\)|\[Retour au texte(?: principal\.)?\])$/u, "") !== blockText(children, back)) {
        throw new Error(`Endnote ${n}: invalid backlink`);
      }
      markers.delete(back);
    }
    const texts = block.name === "p" ? [blockText(children, back)]
      : block.name === "div" && hasClass(block, "poem") ? elements(block, ["p"], `Endnote ${n}`).map(p => blockText(p.children))
      : [];
    if (!texts.length) throw new Error(`Endnote ${n}: unsupported <${block.name}>`);
    for (const text of texts) if (text) blocks.push(text);
  }
  const [stray] = markers;
  if (stray) throw new Error(`Stray endnote marker: ${$(stray).attr("id") ?? $(stray).attr("href")}`);
  for (const [n, texts] of notes) if (!texts.length) throw new Error(`Endnote ${n}: missing body`);
  return notes;
}

/** Extract a tome's endnotes as printed, not as numbered by position or by note call. */
export function extractEndnotes($: CheerioAPI, tome: Tome): Map<string, string[]> {
  const { legacy, notes: count, uncalledNotes } = layouts[tome];
  if (legacy) return legacyEndnotes($, legacy.notePrefix, legacy.noteTails);
  const section = $("div.footnote");
  // Tome XI prints no endnotes; still reject any note markup it might carry.
  if (!count) {
    const [stray] = $(`div.footnote, ${definition}, ${backlink}, a[href^="#footnote"]`).toArray();
    if (stray) throw new Error(`Unexpected endnote markup in a tome without notes: <${stray.type === "tag" ? stray.name : stray.type}>`);
    return new Map();
  }
  if (section.length !== 1) throw new Error(`Expected one endnote section, found ${section.length}`);
  const markers = new Set($(definition + ", " + backlink).toArray());
  const notes = new Map<string, string[]>();
  let blocks: string[] | undefined;
  let context = "Endnotes";

  // Tome V's notes end with the transcriber's French translations of Latin and other quotations,
  // under their own heading; they are not printed text.
  let parts = significant(section[0]!.children);
  const translations = parts.findIndex(node => node.type === "tag" && node.name === "h2" &&
    prose($(node).text()) === "Traductions effectuées lors de la préparation de ce fichier.");
  if (translations >= 0) {
    if (parts.slice(translations + 1).some(node => node.type !== "tag" || !$(node).is('p:has(> a[id^="trad"]:first-child)'))) {
      throw new Error("Translations: unexpected block");
    }
    parts = parts.slice(0, translations);
  }
  const blockElements = parts.map(node => {
    if (node.type !== "tag" || !["p", "div", "table"].includes(node.name)) throw new Error(`${context}: stray text or unsupported block in <div>`);
    return node;
  });
  for (const block of blockElements) {
    let children = block.children;
    if (block.name === "p") {
      const [anchor, label] = significant(children);
      if (anchor && $(anchor).is(definition)) {
        if (anchor.type !== "tag" || anchor.name !== "a" || significant(anchor.children).length) {
          throw new Error(`${context}: malformed endnote anchor`);
        }
        const { id, name } = anchor.attribs;
        const n = /^footnote(\d+)$/u.exec(id ?? name ?? "")?.[1];
        if (!n || (name !== undefined && name !== `footnote${n}`)) throw new Error(`${context}: malformed endnote anchor`);
        if (notes.has(n)) throw new Error(`Duplicate endnote ${n}`);
        const back = label?.type === "tag" && label.name === "b" ? significant(label.children) : [];
        const link = back[0];
        // A note without a call in the text has a bare number for its label.
        const uncalled = Object.hasOwn(uncalledNotes ?? {}, n);
        if (uncalled ? back.length !== 1 || link?.type !== "text" || link.data.trim() !== n
          : back.length !== 1 || !link || !$(link).is(backlink) || $(link).attr("href") !== `#footnotetag${n}` || $(link).text().trim() !== n) {
          throw new Error(`Endnote ${n}: invalid backlink`);
        }
        markers.delete(anchor);
        if (!uncalled) markers.delete(link!);
        context = `Endnote ${n}`;
        blocks = [];
        notes.set(n, blocks);
        children = children.slice(children.indexOf(label!) + 1); // Keep the printed colon, even in a label-only paragraph.
      }
    }

    if (!blocks) throw new Error("Stray block before first endnote");
    if (block.name === "table") blocks.push(tableBlock(block, context));
    else {
      if (block.name === "div" && !hasClass(block, "center_poem")) throw new Error(`${context}: stray div`);
      const texts = block.name === "p" ? [blockText(children)]
        : elements(block, ["p"], context).map(p => blockText(p.children));
      for (const text of texts) if (text) blocks.push(text);
    }
  }

  const [stray] = markers;
  if (stray) {
    const marker = $(stray);
    throw new Error(`Stray endnote marker: ${marker.attr("id") ?? marker.attr("name") ?? marker.attr("href")}`);
  }
  if (!notes.size) throw new Error("No endnotes found");
  for (const [n, texts] of notes) {
    if (!texts.length || (texts.length === 1 && texts[0] === ":")) throw new Error(`Endnote ${n}: missing body`);
  }
  return notes;
}
