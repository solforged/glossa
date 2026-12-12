// Strict parser for Chinese Wikisource raw wikitext of Zhuangzi chapters.
// Strips {{header2 …}}, {{footer}}, and [[Category:…]], preserves editorial parentheses （…）, and leaves the rest to
// packs/lzh/build/stanza.ts parseWikisourceBody: {{另|primary|variant}} reading templates, leftover markup, paragraphs
// and their split at sentence boundaries.
import { parseWikisourceBody, type ParsedChapter } from "../../../../../packs/lzh/build/stanza";

const ALLOWED = /^[\p{Script=Han}，。、；：？！「」『』《》〈〉（）—…]+$/u;

export function parseZhuangziChapter(raw: string, label: string): ParsedChapter {
  const body = raw
    .replace(/\{\{header2[\s\S]*?\n\}\}/u, "")
    .replace(/\{\{footer[^}]*\}\}/gu, "")
    .replace(/\[\[Category:[^\]]+\]\]/gu, "");
  return parseWikisourceBody(body, ALLOWED, label);
}
