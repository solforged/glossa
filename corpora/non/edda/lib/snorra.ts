// Prose Edda: Old Norse from Icelandic Wikisource wikitext; English from Brodeur (1916) rendered Wikisource HTML.
import * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";
import type { AnalysisTable } from "../../../../scripts/core/analyses";
import { tokenize } from "./bugge";
import { hasClass, inline } from "../../../../scripts/core/html";
import type { TextUnit, SourceUnit } from "../../../../scripts/core/types";

function cleanWiki(s: string): string {
  return s
    .replace(/'''|''/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/<\/?(span|div|center|small|big|sup|sub|font)[^>]*>/g, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/--/g, "–")
    .replace(/\s+/g, " ")
    .trim();
}

const ROMAN = /^(?:[IVXL]+)$/;

/** Old Norse chapters: `'''12. Title.'''` headings (Háttatal uses `'''I.'''` parts), paragraphs and numbered verse blockquotes. */
export function parseSnorra(wiki: string, table: AnalysisTable): SourceUnit[] {
  const units: SourceUnit[] = [];
  const body = wiki.replace(/^\{\{Verk[^\n]*\n/, "").replace(/<div[^>]*>[\s\S]*?<\/div>/g, "");
  let chapter = "0";
  let n = 0;
  const blocks = body.split(/(<blockquote>[\s\S]*?<\/blockquote>)/);
  for (const block of blocks) {
    if (block.startsWith("<blockquote>")) {
      const inner = block.replace(/<\/?blockquote>/g, "");
      const parts = inner.split(/<br\s*\/?>/).map(cleanWiki).filter(Boolean);
      let label: string | undefined;
      if (parts[0] && /^\d+\.$/.test(parts[0])) label = parts.shift()!.replace(".", "");
      if (parts.length)
        units.push({ key: `c${chapter}.s${++n}`, kind: "stanza", label, lines: parts.map((l) => tokenize(l, table)) });
      continue;
    }
    for (const para of block.split(/\n\s*\n/)) {
      const head = para.trim().match(/^'''(\d+|[IVXL]+)\.\s*([^']*)'''\s*$/);
      if (head) {
        chapter = head[1]!;
        n = 0;
        const title = cleanWiki(head[2] ?? "");
        units.push({
          key: `c${chapter}.h0`,
          kind: "head",
          label: chapter,
          lines: title ? [tokenize(title, table)] : [],
        });
        continue;
      }
      for (const piece of para.split(/<br\s*\/?>/)) {
        const t = cleanWiki(piece);
        if (!t || !/\p{L}/u.test(t)) continue;
        units.push({ key: `c${chapter}.p${++n}`, kind: "prose", lines: [tokenize(t, table)] });
      }
    }
  }
  return units;
}

const romanValue = (r: string) => {
  const v: Record<string, number> = { I: 1, V: 5, X: 10, L: 50 };
  let total = 0;
  for (let i = 0; i < r.length; i++) {
    const cur = v[r[i]!]!;
    const next = v[r[i + 1]!] ?? 0;
    total += cur < next ? -cur : cur;
  }
  return total;
};

const skipWs = (el: Element) =>
  hasClass(el, "pagenum") || hasClass(el, "ws-noexport") || hasClass(el, "reference") || el.name === "sup";

/** Misreadings in the pinned Wikisource transcription of Brodeur, as printed there and as they should read. */
const BRODEUR_ERRATA: readonly [string, string][] = [
  ["the soils of a certain giant and, herself", "the sons of a certain giant and herself"],
  ["the one who, sat", "the one who sat"],
  ["Janhárr", "Jafnhárr"],
  ["thereon,-one", "thereon,—one"],
  ["awoke arid said", "awoke and said"],
  ["may he well for thee", "may be well for thee"],
  ["must he esteemed", "must be esteemed"],
  ["rode furiously .", "rode furiously."],
  ["young -maids", "young maids"],
  ["should it he periphrased", "should it be periphrased"],
  ["of Ears, Eves,", "of Ears, Eyes,"],
  ["Sword of Heimdallr, arid", "Sword of Heimdallr, and"],
];
const corrected = (line: string): string => BRODEUR_ERRATA.reduce((text, [wrong, right]) => text.replace(wrong, right), line);

/**
 * Cuts English paragraphs where the original's chapters end inside one of them: "key@phrase" ends unit `key` before
 * `phrase` and makes the rest `keyb`. The footnotes stay with the first part.
 */
export function splitParagraphs(units: TextUnit[], markers: readonly string[]): TextUnit[] {
  const out = [...units];
  for (const marker of markers) {
    const [key, phrase] = marker.split("@") as [string, string];
    const i = out.findIndex((u) => u.key === key);
    const unit = out[i];
    const at = unit?.lines[0]?.indexOf(phrase) ?? -1;
    if (!unit || at < 1) throw new Error(`split ${marker}: phrase not found inside the unit`);
    const text = unit.lines[0]!;
    const { notes: _, ...rest } = unit;
    out.splice(i, 1, { ...unit, lines: [text.slice(0, at).trimEnd()] }, { ...rest, key: `${key}b`, lines: [text.slice(at)] });
  }
  return out;
}

export interface BrodeurPage {
  units: TextUnit[];
  /** The footnotes the units cite, by key. */
  notes: Record<string, string>;
}

/**
 * Brodeur: paragraphs whose bold Roman numeral starts a chapter, and <dl><dd> verse blocks. A unit that carries a
 * footnote mark lists the note, keyed under `page`.
 */
export function parseBrodeur(html: string, page: string): BrodeurPage {
  const $ = cheerio.load(html);
  const root = $(".mw-parser-output").first();
  const scope = root.length ? root : $("body");
  const units: TextUnit[] = [];
  const notes: Record<string, string> = {};
  const noteKeys = (el: Element): string[] =>
    $(el).find('sup.reference a[href*="#cite_note-"]').toArray().map((a) => {
      const id = a.attribs.href!.slice(a.attribs.href!.indexOf("#") + 1);
      const key = `${page}.n${id.slice("cite_note-".length)}`;
      const text = $(`li[id="${id}"] .reference-text`).get(0);
      if (!text) throw new Error(`Brodeur ${page}: footnote ${id} has no text`);
      notes[key] = corrected(inline(text, { italics: true }));
      return key;
    });
  const push = (unit: TextUnit, el: Element) => {
    // A named footnote is marked wherever it applies; the unit lists it once.
    const keys = [...new Set(noteKeys(el))];
    units.push(keys.length ? { ...unit, notes: keys } : unit);
  };
  let chapter = "0";
  let n = 0;
  const elements = scope.find("p, dl, div.wst-center, div.poem").toArray();
  for (const el of elements) {
    if ($(el).parents('dl, .poem, .references, .reflist, .mw-references-wrap, table, [class*="wst-header"]').length) continue;
    if ($(el).find("#dynamic_layout_overrider").length) continue;
    if (hasClass(el, "poem")) {
      // The gap Brodeur leaves between half-lines is typed as spaces.
      const lines = corrected(inline(el, { skip: skipWs }))
        .replace(/\u200b/g, "")
        .split("\n")
        .map((line) => line.replace(/\s+/g, " ").trim())
        .filter(Boolean);
      push({ key: `c${chapter}.s${++n}`, kind: "stanza", lines }, el);
      continue;
    }
    if (el.name === "div") continue; // centered titles are handled through their <p> children
    if (el.name === "dl") {
      // Nested <dl> blocks hold the following verse lines, which `find("dd")` returns in their own right.
      const lines = $(el)
        .find("dd")
        .toArray()
        .map((dd) => corrected(inline(dd, { skip: (c) => skipWs(c) || c.name === "dl" }).replace(/\u200b/g, "").replace(/\s{2,}/g, "  ").trim()))
        .filter(Boolean);
      if (lines.length) push({ key: `c${chapter}.s${++n}`, kind: "stanza", lines }, el);
      continue;
    }
    const centered = $(el).closest(".wst-center").length > 0;
    const plain = inline(el, { skip: skipWs }).replace(/\u200b/g, "").replace(/\n/g, " ").trim();
    if (centered && ROMAN.test(plain)) {
      // Prologue divisions are centered numerals.
      chapter = String(romanValue(plain));
      n = 0;
      units.push({ key: `c${chapter}.h0`, kind: "head", label: plain, lines: [] });
      continue;
    }
    // Other chapters start with a bold Roman numeral, possibly after page-number spans or an editorial "[".
    const meaningful = (c: AnyNode) =>
      c.type === "text"
        ? c.data.replace(/[\s\u200b[]/g, "") !== ""
        : c.type === "tag" && !skipWs(c) && c.name !== "link" && c.name !== "style" && $(c).text().replace(/[\s\u200b]/g, "") !== "";
    const lead = $(el).contents().toArray().find(meaningful);
    if (!lead) continue;
    const leadText = lead.type === "tag" && lead.name === "b" ? $(lead).text().trim().replace(/\.$/, "") : "";
    if (leadText && ROMAN.test(leadText)) {
      chapter = String(romanValue(leadText));
      n = 0;
      units.push({ key: `c${chapter}.h0`, kind: "head", label: leadText, lines: [] });
      $(lead).remove();
    } else if (chapter === "0" && !centered && units.some((u) => u.kind === "head")) {
      // Untitled first division (Prologue I).
      chapter = "1";
      n = 0;
      units.push({ key: "c1.h0", kind: "head", label: "I", lines: [] });
    }
    const text = corrected(inline(el, { skip: skipWs }).replace(/\u200b/g, "").replace(/\n/g, " ").trim());
    if (!text) continue;
    push({ key: `c${chapter}.${centered ? "h" : "p"}${++n}`, kind: centered ? "head" : "prose", lines: [text] }, el);
  }
  return { units, notes };
}
