// Parses Gummere's English of a letter of Seneca as English Wikisource transcribes it: the wikitext of the scanned
// pages the letter's page transcludes (the MediaWiki API's answer for their revisions, sources.ts), from the page
// section that opens the letter to the one that closes it. Gummere numbers his sections as the Latin does
// ({{verse||'''2.'''}}); everything before the first is the letter's heading and is left out. A section's English
// becomes paragraphs: prose, or the lines of a verse quotation set apart ({{center block}}, or {{c}} after the
// heading); Gummere's footnotes (<ref>) become notes in HTML, on the paragraph they are marked in.

import { esc } from "../../../../../scripts/core/html";

export interface Paragraph {
  kind: "prose" | "verse";
  /** Prose: the paragraph's text; verse: its lines. Plain text. */
  lines: string[];
  /** Gummere's notes on this paragraph, in HTML. */
  notes: string[];
}

export interface EnglishSection {
  n: string;
  paragraphs: Paragraph[];
}

/** Control characters standing for structure while the templates are expanded. */
const MARK = {
  section: "\u0001", // opens a section: \u0001 n \u0002
  sectionEnd: "\u0002",
  verse: "\u0003", // a verse quotation: \u0003 lines \u0004
  verseEnd: "\u0004",
  join: "\u0005", // a page ending with a broken word or a dash runs on into the next without a space
  note: "\uE000", // a footnote: \uE000 index \uE001
  noteEnd: "\uE001",
} as const;

const ROMAN: readonly (readonly [number, string])[] = [
  [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"],
];

/** A letter's number in lowercase Roman numerals, the name of its page section (47 → xlvii). */
export function roman(n: number): string {
  let out = "";
  for (const [value, numeral] of ROMAN) for (; n >= value; n -= value) out += numeral;
  return out;
}

const ENTITIES: Readonly<Record<string, string>> = { "&nbsp;": " ", "&ndash;": "–", "&mdash;": "—", "&amp;": "&" };

/** The index of the }} that closes the template opened at `start`, counting nested templates. */
function closing(text: string, start: number, what: string): number {
  let depth = 0;
  for (let i = start; i < text.length - 1; i++) {
    if (text.startsWith("{{", i)) {
      depth++;
      i++;
    } else if (text.startsWith("}}", i)) {
      depth--;
      i++;
      if (depth === 0) return i - 1;
    }
  }
  throw new Error(`${what}: unclosed template near ${JSON.stringify(text.slice(start, start + 60))}`);
}

/** A template's inner text cut at its own pipes, not those of templates or links inside it. */
function split(inner: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < inner.length; i++) {
    if (inner.startsWith("{{", i) || inner.startsWith("[[", i)) depth++;
    if (inner.startsWith("}}", i) || inner.startsWith("]]", i)) depth--;
    if (inner[i] === "|" && depth === 0) {
      parts.push(inner.slice(from, i));
      from = i + 1;
    }
  }
  return [...parts, inner.slice(from)];
}

/**
 * The text with its templates expanded, for the letter's text (html false: plain text with the marks of MARK) or for a
 * note (html true). Throws on a template it does not know.
 */
function expand(text: string, html: boolean, what: string): string {
  let out = "";
  let i = 0;
  for (let start = text.indexOf("{{"); start >= 0; start = text.indexOf("{{", i)) {
    out += text.slice(i, start);
    const end = closing(text, start, what);
    const [name = "", ...args] = split(text.slice(start + 2, end)).map((part) => expand(part, html, what));
    const positional = args.filter((arg) => !/^\s*[\w-]+\s*=/u.test(arg));
    const named = Object.fromEntries(args.flatMap((arg) => {
      const m = /^\s*([\w-]+)\s*=([^]*)$/u.exec(arg);
      return m ? [[m[1]!, m[2]!]] : [];
    }));
    out += template(name.trim(), positional, named, html, what);
    i = end + 2;
  }
  return out + text.slice(i);
}

function template(name: string, args: readonly string[], named: Readonly<Record<string, string>>, html: boolean, what: string): string {
  switch (name) {
    case "verse": { // {{verse||'''12.'''}}
      const n = /^'''(\d+)\.'''$/u.exec(args[1]?.trim() ?? "")?.[1];
      if (!n || html) throw new Error(`${what}: unexpected section mark {{verse|${args.join("|")}}}`);
      return `${MARK.section}${n}${MARK.sectionEnd}`;
    }
    case "c":
    case "center block":
      return html ? args[0] ?? "" : `${MARK.verse}${args[0] ?? ""}${MARK.verseEnd}`;
    case "center block/s": // a block that runs across pages, opened and closed
      return html ? "" : MARK.verse;
    case "center block/e":
      return html ? "" : MARK.verseEnd;
    case "fine block/s":
    case "fine block/e":
      return "";
    case "fine":
    case "fine block":
    case "smaller":
    case "x-larger":
    case "sc":
    case "asc":
    case "fqm": // a quotation mark hung outside a verse quotation
    case "tooltip": // Wikisource's literal rendering of a phrase Gummere softened, in its second argument
    case "SIC": // a misprint, with its correction in the second argument
      return args[0] ?? "";
    case "greek":
      return html ? `<span lang="grc">${args[0] ?? ""}</span>` : args[0] ?? "";
    case "gap":
    case "em":
      return "";
    case "dhr":
    case "nop":
      return "\n\n";
    case "...":
      return "…";
    case "hws": // a word broken across pages: printed whole at its start, nothing at its end
      return named.s !== undefined ? `${named.s}${named.e ?? ""}` : args[1] ?? args[0] ?? "";
    case "hwe":
      return "";
    case "peh": // a dash ending the page, running on into the next
      return `${args[0] ?? ""}${MARK.join}`;
    case "upe":
      return MARK.join;
    default:
      // Quotation marks set together: {{’ ”}}.
      if (/^[‘’“”](?: [‘’“”])+$/u.test(name)) return name.replaceAll(" ", "");
      throw new Error(`${what}: unexpected template {{${name}}}`);
  }
}

/** Wikitext's markup made plain text (html false) or HTML. */
function markup(text: string, html: boolean, what: string): string {
  let out = text
    .replace(/&#(\d+);/gu, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&\w+;/gu, (entity) => {
      const plain = ENTITIES[entity];
      if (plain === undefined) throw new Error(`${what}: unexpected entity ${entity}`);
      return plain;
    })
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/gu, "$1");
  if (html) {
    // A line break is a <br>; a newline of the wikitext is a space.
    out = esc(out.replace(/\s*<br\s*\/?>\s*/gu, "\u0006").replace(/\s+/gu, " "))
      .replace(/'''([^]*?)'''/gu, "<b>$1</b>").replace(/''([^]*?)''/gu, "<i>$1</i>").replaceAll("\u0006", "<br>")
      .replace(/&lt;(\/?)(span(?: lang="grc")?)&gt;/gu, "<$1$2>");
  } else out = out.replace(/\s*<br\s*\/?>\s*/gu, "\n").replace(/'''|''/gu, "");
  const odd = out.match(html ? /\{\{|\}\}|\[\[|\]\]/u : /[<>{}]|\[\[|\]\]/u);
  if (odd) throw new Error(`${what}: unexpected markup near ${JSON.stringify(out.slice(Math.max(0, odd.index! - 40), odd.index! + 40))}`);
  return out;
}

interface ApiAnswer {
  query: { pages: { title: string; revisions: { slots: { main: { content: string } } }[] }[] };
}

/** Wikisource's misreadings of Gummere's print, by letter: what the transcription has and what it should. */
const MISPRINTS: Readonly<Record<number, readonly (readonly [string, string])[]>> = {
  12: [["light and and darkness", "light and darkness"]],
  15: [["should l crave", "should I crave"]],
  16: [["and and whatever", "and whatever"]],
  41: [["hune, inquit", "hunc, inquit"], ["speciem quantem", "speciem quantam"], ["Quintillian", "Quintilian"]],
  82: [["no ’must’", "no ‘must’"]],
  87: [["phrase ’that which", "phrase ‘that which"]],
  88: [["the ’morrow never", "the ‘morrow never"], ["the ’liberal studies", "the ‘liberal studies"], ["the whole ’spiritual", "the whole ‘spiritual"]],
  92: [["deserve that. virtue", "deserve that virtue"]],
};

/** The sections of letter `letter` from the API's answer for its pages; throws on what it does not expect. */
export function parseGummere(json: string, letter: number): EnglishSection[] {
  const what = `Gummere, letter ${letter}`;
  const section = roman(letter);
  const begin = new RegExp(`<section begin="?${section}"?\\s*/>`, "u");
  const all = (JSON.parse(json) as ApiAnswer).query.pages
    .map((page) => ({ n: Number(/\/(\d+)$/u.exec(page.title)?.[1]), text: page.revisions[0]!.slots.main.content.replace(/<!--[^]*?-->/gu, "") }))
    .sort((a, b) => a.n - b.n);
  // The letter's text: the page section named for it on its first and last pages, all of the pages between. The page
  // before the first may be transcluded for nothing (letter 31's).
  const first = all.findIndex((page) => begin.test(page.text));
  if (first < 0) throw new Error(`${what}: no page opens section ${section}`);
  const pages = all.slice(first);
  let text = pages.map(({ n, text: page }, p) => {
    let body = page.replace(/<noinclude>[^]*?<\/noinclude>/gu, "");
    if (p === 0) {
      const opened = begin.exec(body);
      if (!opened) throw new Error(`${what}: page ${n} opens section ${section} in its header`);
      body = body.slice(opened.index + opened[0].length);
    }
    if (p === pages.length - 1) {
      const end = new RegExp(`<section end="?${section}"?\\s*/>`, "u").exec(body);
      if (!end) throw new Error(`${what}: page ${n} does not end section ${section}`);
      body = body.slice(0, end.index);
    }
    return body.replace(/<section (?:begin|end)="?\w+"?\s*\/>/gu, "").trim();
  }).reduce((joined, page) => {
    if (/\{\{(?:upe|peh\|[^}]*)\}\}$/u.test(joined)) return joined + page;
    // A word the transcription leaves broken at the foot of a page ("bless-", "ing").
    return /\p{L}-$/u.test(joined) && /^\p{Ll}/u.test(page) ? joined.slice(0, -1) + page : `${joined} ${page}`;
  });
  for (const [printed, meant] of MISPRINTS[letter] ?? []) {
    if (!text.includes(printed)) throw new Error(`${what}: misprint fix not used: ${printed}`);
    text = text.replace(printed, meant);
  }

  // Footnotes out, each a mark in the text; a named note used again repeats it.
  const notes: string[] = [];
  const byName = new Map<string, number>();
  const body = text.replace(/<ref(?:\s+name="([^"]+)")?\s*(\/>|>([^]*?)<\/ref>)/gu, (_, name: string | undefined, close: string, note: string | undefined) => {
    let index: number | undefined;
    if (close === "/>") {
      index = name === undefined ? undefined : byName.get(name);
      if (index === undefined) throw new Error(`${what}: note ${name} used before it is given`);
    } else {
      index = notes.push(markup(expand(note!.trim(), true, what), true, what).trim()) - 1;
      if (name !== undefined) byName.set(name, index);
    }
    return `${MARK.note}${index}${MARK.noteEnd}`;
  });
  const plain = markup(expand(body, false, what), false, what).replaceAll(MARK.join, "")
    // A section that opens inside a verse quotation breaks it in two.
    .replace(new RegExp(`${MARK.verse}[^${MARK.verseEnd}]*${MARK.verseEnd}`, "gu"), (verse) =>
      verse.replace(new RegExp(`${MARK.section}\\d+${MARK.sectionEnd}`, "gu"), (mark) => `${MARK.verseEnd}${mark}${MARK.verse}`));

  const parts = plain.split(new RegExp(`${MARK.section}(\\d+)${MARK.sectionEnd}`, "u"));
  const sections: EnglishSection[] = [];
  for (let k = 1; k < parts.length; k += 2) {
    const n = parts[k]!;
    if (n !== String(sections.length + 1)) throw new Error(`${what}: section ${n} after ${sections.length}`);
    sections.push({ n, paragraphs: paragraphs(parts[k + 1]!, notes, `${what}.${n}`) });
  }
  if (!sections.length) throw new Error(`${what}: no sections`);
  return sections;
}

/** A section's text cut into paragraphs, each with its notes. */
function paragraphs(text: string, notes: readonly string[], what: string): Paragraph[] {
  const out: Paragraph[] = [];
  const noteMark = new RegExp(`${MARK.note}(\\d+)${MARK.noteEnd}`, "gu");
  const take = (kind: Paragraph["kind"], lines: string[]) => {
    const own: string[] = [];
    const clean = lines.map((line) => line.replace(noteMark, (_, k: string) => {
      own.push(notes[Number(k)]!);
      return "";
    }).replace(/\s+/gu, " ").replace(/\s+([,.;:!?”]|’(?!\p{L}))/gu, "$1").trim()).filter(Boolean);
    if (clean.length) out.push({ kind, lines: clean, notes: own });
    else if (own.length) {
      const last = out.at(-1);
      if (!last) throw new Error(`${what}: a note with no text`);
      last.notes.push(...own);
    }
  };
  for (const [k, part] of text.split(new RegExp(`${MARK.verse}([^${MARK.verseEnd}]*)${MARK.verseEnd}`, "u")).entries()) {
    if (k % 2 === 1) take("verse", part.split("\n"));
    else for (const prose of part.split(/\n\s*\n/u)) take("prose", [prose]);
  }
  const left = /[\u0001-\u0005\uE000\uE001]/u.exec(out.flatMap((p) => p.lines).join("\n"));
  if (left) throw new Error(`${what}: marks left in the text: ${JSON.stringify(left.input.slice(Math.max(0, left.index - 80), left.index + 80))}`);
  if (!out.length) throw new Error(`${what}: empty`);
  return out;
}
