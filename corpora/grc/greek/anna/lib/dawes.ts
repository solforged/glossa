// Parses Elizabeth Dawes's English of a book of the Alexiad as English Wikisource gives it (wikitext): its chapters
// (=== Chapter IV ===, or in the Preface, which has no headings, Dawes's numeral opening the chapter's first paragraph:
// "II These deeds …"), each its paragraphs as plain text. The page's notes (<ref>) are the bracketed glosses and
// references of the Internet Medieval Sourcebook's text of Dawes, not Dawes's own, and are left out with the page's
// header, its links and its typography.
import { tidyEnglish } from "../../lib/english";

export interface EnglishChapter {
  /** The chapter's number; "" for text before the first heading or numeral (the Preface's first chapter). */
  n: string;
  paragraphs: string[];
}

const ROMAN: Readonly<Record<string, number>> = { I: 1, V: 5, X: 10, L: 50 };

/** A Roman numeral's value (XIV → 14). */
function roman(numeral: string): number {
  const values = [...numeral].map((c) => ROMAN[c]!);
  return values.reduce((sum, v, i) => sum + (v < (values[i + 1] ?? 0) ? -v : v), 0);
}

const ENTITIES: Readonly<Record<string, string>> = { "&nbsp;": " ", "&mdash;": "—", "&ndash;": "–", "&amp;": "&" };

export function parseDawes(wikitext: string, what: string): EnglishChapter[] {
  let text = wikitext.replace(/^==\s*Notes\s*==[^]*$/mu, "");
  // Templates, innermost first: only the page's header is expected.
  for (let inner = /\{\{([^{}|]*)[^{}]*\}\}/u; inner.test(text);) {
    text = text.replace(inner, (_, name: string) => {
      if (name.trim() !== "header") throw new Error(`${what}: unexpected template {{${name}}}`);
      return "";
    });
  }
  text = text
    .replace(/<ref\b[^>]*\/>|<ref\b[^>]*>[^]*?<\/ref>/gu, "")
    .replace(/<references\s*\/>/gu, "")
    .replace(/\[\[(?:Category|[a-z]{2,3}):[^\]]*\]\]/gu, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/gu, "$1")
    .replace(/'''?/gu, "")
    // Dawes's page numbers, which the Sourcebook keeps in brackets: "from [108] both sides".
    .replace(/ \[\d+\](?= )/gu, "")
    .replace(/&\w+;/gu, (entity) => {
      const plain = ENTITIES[entity];
      if (plain === undefined) throw new Error(`${what}: unexpected entity ${entity}`);
      return plain;
    });
  const odd = text.match(/[<>{}]|\[\[|\]\]/u);
  if (odd) throw new Error(`${what}: unexpected markup near ${JSON.stringify(text.slice(Math.max(0, odd.index! - 40), odd.index! + 40))}`);

  const chapters: EnglishChapter[] = [{ n: "", paragraphs: [] }];
  let lines: string[] = [];
  const close = () => {
    let paragraph = tidyEnglish(lines.join(" "));
    const numeral = paragraph.match(/^([IVXL]+) (?=\p{Lu})/u);
    if (numeral) {
      chapters.push({ n: String(roman(numeral[1]!)), paragraphs: [] });
      paragraph = paragraph.slice(numeral[0].length);
    }
    if (paragraph) chapters.at(-1)!.paragraphs.push(paragraph);
    lines = [];
  };
  for (const line of text.split("\n")) {
    const heading = line.match(/^=+\s*(.*?)\s*=+\s*$/u);
    if (heading) {
      close();
      const chapter = heading[1]!.match(/^Chapter ([IVXL]+)$/u);
      if (!chapter) throw new Error(`${what}: unexpected heading "${heading[1]}"`);
      chapters.push({ n: String(roman(chapter[1]!)), paragraphs: [] });
    } else if (line.trim()) {
      lines.push(line);
    } else {
      close();
    }
  }
  close();
  return chapters[0]!.paragraphs.length ? chapters : chapters.slice(1);
}
