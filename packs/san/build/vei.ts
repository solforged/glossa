// Parser for Cologne Digital Sanskrit Dictionaries' digitization of A. A. Macdonell & A. B. Keith,
// Vedic Index of Names and Subjects (London, 1912), CC BY-SA 4.0 (sanskrit-lexicon/csl-orig v02/vei/vei.txt).
import type { Article } from "../../../src/lib/dict";
import { fold } from "../spelling";
import { slp1ToIast } from "./slp1";

export interface VeiEntry {
  head: string;
  html: string;
}

const esc = (s: string) =>
  s.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;").replace(/"/gu, "&quot;");

function cleanVeiBody(raw: string): { displayHead: string; html: string } {
  // Drop footnote bodies (<F>...</F>), inline footnote indices (<sup>...</sup>), page breaks, and table markers.
  let text = raw
    .replace(/<F>[\s\S]*?<\/F>/gu, " ")
    .replace(/<sup>[^<]*<\/sup>/gu, "")
    .replace(/\[Page[^\]]*\]/gu, " ")
    .replace(/<C\s+n="[^"]*"\s*\/>/gu, " ")
    .replace(/<HI>/gu, "")
    .replace(/<\/HI>/gu, "")
    .replace(/<H>[\s\S]*?<\/H>/gu, "")
    .replace(/<P>/gu, "\n\n")
    .replace(/<div\s+n="P"\s*\/>/gu, "\n\n")
    // Rejoin print-scan end-of-line hyphenation (e.g. "prepara-\ntion" -> "preparation").
    .replace(/([A-Za-zĀĪŪṚṜḶḸṄÑṬḌṆŚṢḤāīūṛṝḷḹṅñṭḍṇśṣḥ])-\r?\n([a-zāīūṛṝḷḹṅñṭḍṇśṣḥ])/gu, "$1$2");

  // Drop bare citation-only footnote lines like "^3 Rv. iii. 33, 5." that occasionally sit outside <F>.
  text = text
    .split(/\r?\n/)
    .filter((line) => !/^\s*\^\d+\s/u.test(line))
    .join("\n");

  const bar = text.indexOf("¦");
  let displayHead = "";
  if (bar >= 0) {
    displayHead = text
      .slice(0, bar)
      .replace(/\{[@%#]([^@%#]+)[@%#]\}/gu, "$1")
      .replace(/<[^>]+>/gu, "")
      .replace(/\s+/gu, " ")
      .trim();
    text = text.slice(bar + 1);
  }

  // Split into paragraphs, clean markup, and keep a concise, scannable excerpt (<= ~650 chars across 1-2 paragraphs).
  const rawParas = text
    .split(/\n{2,}/u)
    .map((p) => p.replace(/\s+/gu, " ").trim())
    .filter((p) => p.length > 0 && !/^\^\d+/u.test(p));

  const kept: string[] = [];
  let charBudget = 0;
  for (const p of rawParas) {
    if (kept.length >= 2 || charBudget >= 620) break;
    let chunk = p;
    if (charBudget + chunk.length > 680) {
      const limit = Math.max(240, 680 - charBudget);
      const slice = chunk.slice(0, limit);
      const cut = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("; "));
      let trimmed = cut > 160 ? slice.slice(0, cut + 1) : slice.trimEnd();
      // Avoid truncating mid-tag (`{%...`, `{@...`, `{#...`, `<...`).
      const beforeTag = trimmed.replace(/\{[%@#][^%@#}]*$/u, "").replace(/<[^>]*$/u, "");
      if (beforeTag !== trimmed) {
        trimmed = `${beforeTag.replace(/[,;:\s]+$/u, "")}…`;
      } else if (cut <= 160) {
        trimmed = `${trimmed.replace(/[,;:\s]+$/u, "")}…`;
      }
      chunk = trimmed;
    }
    charBudget += chunk.length;
    kept.push(chunk);
  }
  if (!kept.length) return { displayHead, html: "" };

  const formatPara = (p: string): string => {
    const cleaned = p
      .replace(/\{%([^%]+)%\}/gu, (_, inner: string) => `\uE002I${inner}\uE003I`)
      .replace(/\{@([^@]+)@\}/gu, (_, inner: string) => `\uE002B${inner}\uE003B`)
      .replace(/\{#([^#]+)#\}/gu, (_, slp: string) => `\uE002I${slp1ToIast(slp.trim())}\uE003I`)
      .replace(/\{\?\?\}/gu, "[?]")
      .replace(/<[^>]+>/gu, "");
    return `<p>${esc(cleaned)
      .replace(/\uE002I([\s\S]*?)\uE003I/gu, "<i>$1</i>")
      .replace(/\uE002B([\s\S]*?)\uE003B/gu, "<b>$1</b>")
      .replace(/[\uE000-\uE003]/gu, "")
      .replace(/\s+([,.;:])/gu, "$1")
      .trim()}</p>`;
  };

  // Prepend the display headword smoothly onto the opening sentence when VEI starts mid-clause ("is the name of...").
  if (displayHead && /^[a-z(’‘']/.test(kept[0]!)) {
    kept[0] = `${displayHead} ${kept[0]!}`;
  }
  return { displayHead, html: kept.map(formatPara).join("") };
}

/** Parses Cologne vei.txt into a folded-IAST lookup map of Vedic Index entries. */
export function parseVei(source: string): Map<string, VeiEntry[]> {
  const out = new Map<string, VeiEntry[]>();
  const blockRe = /<L>[^<]*<pc>[^<]*<k1>([^<\r\n]+)<k2>([^\r\n]*)\r?\n([\s\S]*?)<LEND>/gu;
  for (const match of source.matchAll(blockRe)) {
    const rawK1 = match[1]!.trim();
    const body = match[3]!;
    const head = slp1ToIast(rawK1).replace(/^-+|-+$/gu, "");
    if (!head || /\s/u.test(head)) continue;
    const { displayHead, html } = cleanVeiBody(body);
    if (!html) continue;
    const key = fold(head);
    const list = out.get(key) ?? [];
    list.push({ head: displayHead || head, html });
    out.set(key, list);
  }
  return out;
}

/** Converts a lemma's VEI entries into Article records formatted as multi-paragraph name entries. */
export function veiArticles(entries: readonly VeiEntry[]): Article[] {
  return entries.slice(0, 2).map((e) => ({
    head: e.head,
    sections: [{ senses: [{ gloss: e.html }] }],
  }));
}
