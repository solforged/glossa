// Strict parser for Chinese Wikisource raw wikitext of Han Feizi chapters.
// Extracts <onlyinclude>…</onlyinclude> and leaves the rest to packs/lzh/build/stanza.ts parseWikisourceBody:
// {{另|primary|variant}} reading templates, leftover markup, paragraphs and their split at sentence boundaries.
import { parseWikisourceBody, type ParsedChapter } from "../../../../../packs/lzh/build/stanza";

const ALLOWED = /^[\p{Script=Han}，。、；：？！「」『』《》〈〉—…]+$/u;

export function parseHanfeiziChapter(raw: string, label: string): ParsedChapter {
  const match = /<onlyinclude>([\s\S]*?)<\/onlyinclude>/u.exec(raw);
  if (!match) throw new Error(`${label}: missing <onlyinclude>…</onlyinclude>`);
  return parseWikisourceBody(match[1]!, ALLOWED, label);
}
