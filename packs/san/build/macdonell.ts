// Parser for Cologne Digital Sanskrit Dictionaries' digitization of Arthur Anthony Macdonell,
// A Practical Sanskrit Dictionary (1893), CC BY-SA 4.0 (sanskrit-lexicon/csl-orig v02/md/md.txt).
import type { Article, ArticleSection } from "../../../src/lib/dict";
import { fold } from "../spelling";
import { slp1ToIast } from "./slp1";

export interface MacdonellEntry {
  k1: string;
  head: string;
  hom?: string;
  isVerbRoot: boolean;
  html: string;
}

const esc = (s: string) =>
  s.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;").replace(/"/gu, "&quot;");

// Trim trailing sub-compound runs (`; {@-kārmuka,@} ...`) when an entry is long so Scholia stays scannable.
const SUB_COMPOUND_RE = /[;:]\s*(?:\(\{@[^@]+@\}\)\s*)?\{@-/u;

function cleanBodyToHtml(raw: string): { isVerbRoot: boolean; html: string } {
  // Drop page markers, line-break dots (U+1F784), and normalize whitespace.
  let text = raw
    .replace(/\[Page[^\]]*\]/gu, " ")
    .replaceAll("\u{1F784}", "")
    .replace(/¤/gu, "")
    .replace(/\s+/gu, " ")
    .trim();

  // Strip the leading SLP1 headword + broken-bar separator `{#agni#}¦ `.
  const bar = text.indexOf("¦");
  if (bar >= 0) text = text.slice(bar + 1).trim();

  // Detect verb roots (e.g. `ĪḌ,`, `1. KṚ,`, `GAM,`): Macdonell prints verbal roots in ALL CAPS.
  const withoutHom = text.replace(/^<hom>[^<]*<\/hom>\s*/u, "");
  const firstWord = /^([A-ZĀĪŪṚṜḶḸṄÑṬḌṆŚṢḤ]+)/u.exec(withoutHom)?.[1] ?? "";
  const isVerbRoot = firstWord.length >= 1 && /^[A-ZĀĪŪṚṜḶḸṄÑṬḌṆŚṢḤ]+$/u.test(firstWord)
    && /^([A-ZĀĪŪṚṜḶḸṄÑṬḌṆŚṢḤ]+)(?:[,;\s(]|$)/u.test(withoutHom);

  // Trim nested sub-compound walls when the main entry already has content before them.
  const subIdx = text.search(SUB_COMPOUND_RE);
  if (subIdx > 25) {
    text = `${text.slice(0, subIdx).trimEnd()}.`;
  }

  // Cap exceptionally long prose entries at a clean clause boundary (~560 chars of source markup).
  if (text.length > 560) {
    const slice = text.slice(0, 560);
    const cut = Math.max(slice.lastIndexOf("; "), slice.lastIndexOf(". "));
    let head = cut > 240 ? slice.slice(0, cut) : slice.trimEnd();
    // Avoid truncating mid-tag (`{%...`, `{@...`, `{#...`, `<...`).
    head = head
      .replace(/\{[%@#][^%@#}]*$/u, "")
      .replace(/<[^>]*$/u, "")
      .replace(/[,;:\s]+$/u, "");
    text = `${head}…`;
  }

  // Escape HTML first, then restore Macdonell's small fixed tag set cleanly.
  // Convert SLP1 {#...#} spans before escaping.
  const tokens: string[] = [];
  const hold = (html: string) => {
    const id = tokens.length;
    tokens.push(html);
    return `\uE000${id}\uE001`;
  };

  text = text
    .replace(/\{#([^#]+)#\}/gu, (_, slp: string) => hold(`<i>${esc(slp1ToIast(slp.trim()))}</i>`))
    .replace(/\{%([^%]+)%\}/gu, (_, inner: string) => `\uE002I${inner}\uE003I`)
    .replace(/\{@([^@]+)@\}/gu, (_, inner: string) => `\uE002B${inner}\uE003B`)
    .replace(/\{\?\?\}/gu, "[?]")
    .replace(/<hom>([^<]+)<\/hom>/gu, (_, inner: string) => hold(`<b>${esc(inner)}</b>`))
    .replace(/<lex>([^<]+)<\/lex>/gu, (_, inner: string) => hold(`<i>${esc(inner)}</i>`))
    .replace(/<cl>([^<]+)<\/cl>/gu, (_, inner: string) => hold(`<span>${esc(inner)}</span>`))
    .replace(/<ab>([^<]+)<\/ab>/gu, (_, inner: string) => inner)
    .replace(/<per>([^<]+)<\/per>/gu, (_, inner: string) => inner)
    .replace(/<ls>([^<]+)<\/ls>/gu, (_, inner: string) => hold(`<span>${esc(inner)}</span>`))
    .replace(/<bot>([^<]+)<\/bot>/gu, (_, inner: string) => hold(`<i>${esc(inner)}</i>`))
    .replace(/<lang[^>]*>([^<]*)<\/lang>/gu, (_, inner: string) => inner)
    .replace(/<[^>]+>/gu, "");

  let html = esc(text)
    .replace(/\uE002I([\s\S]*?)\uE003I/gu, "<i>$1</i>")
    .replace(/\uE002B([\s\S]*?)\uE003B/gu, "<b>$1</b>")
    .replace(/\uE000(\d+)\uE001/gu, (_, idx: string) => tokens[Number(idx)] ?? "")
    // Strip any dangling unclosed marker if truncation fell inside a span.
    .replace(/[\uE000-\uE003]/gu, "")
    .replace(/\s+/gu, " ")
    .trim();

  // Remove empty italic/bold wrappers.
  html = html.replace(/<(i|b)>\s*<\/\1>/gu, "");
  return { isVerbRoot, html };
}

/** Parses Cologne md.txt into a folded-IAST lookup map of Macdonell entries. */
export function parseMacdonell(source: string): Map<string, MacdonellEntry[]> {
  const out = new Map<string, MacdonellEntry[]>();
  const blockRe = /<L>[^<]*<pc>[^<]*<k1>([^<\r\n]+)<k2>([^\r\n]*)\r?\n([\s\S]*?)<LEND>/gu;
  for (const match of source.matchAll(blockRe)) {
    const rawK1 = match[1]!.trim();
    const k2Rest = match[2]!;
    const body = match[3]!;
    const hom = /<h>([^<]+)/u.exec(k2Rest)?.[1]?.trim();
    const head = slp1ToIast(rawK1).replace(/^-+|-+$/gu, "");
    if (!head) continue;
    const { isVerbRoot, html } = cleanBodyToHtml(body);
    if (!html) continue;
    const key = fold(head);
    const list = out.get(key) ?? [];
    list.push({ k1: rawK1, head, ...(hom ? { hom } : {}), isVerbRoot, html });
    out.set(key, list);
  }
  return out;
}

const VERB_CLASSES: string[] = ["VERB", "AUX"];
const NON_VERB_CLASSES: string[] = ["NOUN", "PROPN", "ADJ", "PRON", "DET", "NUM", "ADV", "ADP", "PART", "CCONJ", "SCONJ", "INTJ", "X"];

/** Converts a lemma's Macdonell entries into one structured Article with POS-aware homograph sections. */
export function macdonellArticle(entries: readonly MacdonellEntry[]): Article | undefined {
  if (!entries.length) return undefined;
  const hasMixed = entries.some((e) => e.isVerbRoot) && entries.some((e) => !e.isVerbRoot);
  const sections: ArticleSection[] = entries.map((e, i) => ({
    ...(entries.length > 1 ? { label: `${e.hom ?? i + 1}. ` } : {}),
    ...(hasMixed ? { classes: e.isVerbRoot ? VERB_CLASSES : NON_VERB_CLASSES } : {}),
    senses: [{ gloss: e.html }],
  }));
  return { head: entries[0]!.head, sections };
}
