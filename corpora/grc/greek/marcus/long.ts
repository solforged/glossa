// Parses George Long's English of the Meditations as English Wikisource transcribes it: the MediaWiki API's answer
// for the twelve books' pages (sources.ts), each page one book. Long numbers the chapters as the Greek does ("4. If
// our intellectual part…"); the first, opened by a drop initial, has no number. A chapter is one section, "1", of
// paragraphs: prose, or verse (a quotation set apart in a {{center block}} or {{left block}}, or lines broken by
// <br>). Long's footnotes (<ref>) become the section's notes in HTML, marked in its text by NOTE_MARK.
import { NOTE_MARK, type Block, type Section } from "../lib/prose";
import { esc } from "../../../../scripts/core/html";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"] as const;

/** Marks standing for structure while the wikitext is read. */
const MARK = { verse: "\u0003", verseEnd: "\u0004", note: "\uE010", noteEnd: "\uE011", br: "\u0006" } as const;


/** Straight quotation marks made curly: a double mark opens after a space, a dash or an opening bracket; a single mark is an apostrophe. */
const curly = (text: string): string =>
  text.replace(/(^|[\s([—])"/gu, "$1“").replace(/"/gu, "”").replace(/'/gu, "’");

/** The text with its templates expanded, innermost first, for the text (html false) or a note (html true). */
function expand(text: string, html: boolean, what: string): string {
  let out = text.replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/gu, "$1");
  for (let before = ""; before !== out;) {
    before = out;
    out = out.replace(/\{\{([^{}]*)\}\}/u, (_, inner: string) => {
      const [name = "", ...args] = inner.split("|");
      switch (name.trim()) {
        case "sc":
        case "right": // a quotation's source, set on a line of its own
          return args[0] ?? "";
        case "gap": // an indented line of verse
          return html ? " " : "";
        case "clear":
          return "";
        case "...":
          return "…";
        case "center block":
        case "left block":
          if (html) throw new Error(`${what}: a block in a note`);
          return `\n\n${MARK.verse}${args.join("|").trim()}${MARK.verseEnd}\n\n`;
        default:
          throw new Error(`${what}: unexpected template {{${inner}}}`);
      }
    });
  }
  return out;
}

/** A footnote's wikitext as HTML: its paragraphs in <p> where it has several, Greek in <span lang="grc">. */
function noteHtml(wiki: string, what: string): string {
  const text = expand(esc(wiki.replace(/\s*<br\s*\/?>\s*/gu, MARK.br)), true, what);
  const paragraphs = text.split(/\n\s*\n/u).map((p) => curly(p.replace(/\s+/gu, " ").trim()
    .replace(/'''([^]*?)'''/gu, "<b>$1</b>").replace(/''([^]*?)''/gu, "<i>$1</i>")).replaceAll(MARK.br, "<br>")
    .replace(/[\p{Script=Greek}][\p{Script=Greek}\p{M}’ʼ]*(?:[\s,.·;:]+[\p{Script=Greek}][\p{Script=Greek}\p{M}’ʼ]*)*/gu,
      (greek) => `<span lang="grc">${greek}</span>`)).filter(Boolean);
  return paragraphs.length > 1 ? paragraphs.map((p) => `<p>${p}</p>`).join("") : paragraphs[0] ?? "";
}

interface ApiAnswer {
  query: { pages: { title: string; revisions: { slots: { main: { content: string } } }[] }[] };
}

/** The chapters of book `book` ("4"), each one section, from the API's answer for the books' pages. */
export function parseLong(json: string, book: string | undefined, what: string): Section<string>[] {
  const roman = ROMAN[Number(book) - 1];
  const title = `The Thoughts of the Emperor Marcus Aurelius Antoninus/Book ${roman}`;
  const page = (JSON.parse(json) as ApiAnswer).query.pages.find((p) => p.title === title);
  if (!roman || !page) throw new Error(`${what}: no page for book ${book}`);
  const wiki = page.revisions[0]!.slots.main.content.replace(/<!--[^]*?-->/gu, "");
  // The book's text runs from the drop initial of its first chapter to its footnotes.
  const start = wiki.indexOf("{{dropinitial|");
  const end = wiki.indexOf("==Footnotes==");
  if (start < 0 || end < start) throw new Error(`${what}: no drop initial, or no footnotes after it`);
  const notes: string[] = [];
  const body = expand(wiki.slice(start, end)
    .replace(/^\{\{dropinitial\|(\p{Lu})\}\}(\p{Lu}*)/u, (_, initial: string, rest: string) => initial + rest.toLowerCase())
    .replace(/<ref>([^]*?)<\/ref>/gu, (_, note: string) => {
      notes.push(noteHtml(note, what));
      return ` ${MARK.note}${notes.length - 1}${MARK.noteEnd} `;
    }), false, what);

  const out: Section<string>[] = [];
  let chapter: Section<string> = { chapter: "1", section: "1", paragraph: true, blocks: [], notes: [] };
  out.push(chapter);
  const plain = (text: string): string => {
    const odd = /[<>{}]|\[\[|\]\]/u.exec(text);
    if (odd) throw new Error(`${what} ${chapter.chapter}: unexpected markup near ${JSON.stringify(text.slice(odd.index - 40, odd.index + 40))}`);
    return curly(text.replace(/\s+/gu, " ").trim()).replace(/\s+([,.;:!?])/gu, "$1")
      .replace(new RegExp(`${MARK.note}(\\d+)${MARK.noteEnd}`, "gu"), (_, n: string) => {
        chapter.notes.push(notes[Number(n)]!);
        return NOTE_MARK;
      });
  };
  for (const raw of body.split(/\n\s*\n/u)) {
    let paragraph = raw.trim().replace(/''+/gu, "");
    if (!paragraph) continue;
    const quoted = paragraph.startsWith(MARK.verse);
    if (quoted) {
      if (!paragraph.endsWith(MARK.verseEnd)) throw new Error(`${what} ${chapter.chapter}: a block runs on`);
      paragraph = paragraph.slice(1, -1).trim();
    }
    const number = /^(\d+)\.\s+/u.exec(paragraph);
    if (number) {
      if (Number(number[1]) !== Number(chapter.chapter) + 1) throw new Error(`${what}: chapter ${number[1]} after ${chapter.chapter}`);
      chapter = { chapter: number[1]!, section: "1", paragraph: true, blocks: [], notes: [] };
      out.push(chapter);
      paragraph = paragraph.slice(number[0].length);
    }
    const block: Block<string> = quoted || /<br\s*\/?>/u.test(paragraph)
      ? { kind: "verse", lines: paragraph.split(/<br\s*\/?>|\n/u).map(plain).filter(Boolean) }
      : { kind: "prose", text: plain(paragraph) };
    chapter.blocks.push(block);
  }
  return out;
}
