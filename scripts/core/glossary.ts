// Builds a corpus-specific glossary lookup map from plain-text headword/POS/gloss items, escaping HTML for article
// rendering while keeping plain text for lexicon short glosses and rejecting duplicate folded headwords.
import { readFileSync } from "node:fs";
import type { Article } from "../../src/lib/dict";

export interface GlossaryItem {
  head: string;
  pos: string;
  gloss: string;
}

const esc = (text: string): string => text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;");

/** Reads one `{ head, pos, gloss }` JSON object per line, skipping blank lines, so large glossaries stay out of `tsc`. */
export function readGlossaryJsonl(path: string): GlossaryItem[] {
  return readFileSync(path, "utf8")
    .split("\n")
    .flatMap((line, i) => {
      if (!line.trim()) return [];
      const item = JSON.parse(line) as Partial<GlossaryItem>;
      if (typeof item.head !== "string" || typeof item.pos !== "string" || typeof item.gloss !== "string") {
        throw new Error(`${path}:${i + 1}: expected { head, pos, gloss }`);
      }
      return [{ head: item.head, pos: item.pos, gloss: item.gloss }];
    });
}

export function buildGlossary(
  items: readonly GlossaryItem[],
  fold: (text: string) => string,
  label = "glossary",
): Map<string, { article: Article; gloss: string }> {
  const map = new Map<string, { article: Article; gloss: string }>();
  for (const item of items) {
    const key = fold(item.head);
    if (map.has(key)) throw new Error(`${label}: duplicate headword ${item.head}`);
    map.set(key, {
      article: {
        head: item.head,
        sections: [{ label: `<i>${esc(item.pos)}</i> `, senses: [{ gloss: esc(item.gloss) }] }],
      },
      gloss: item.gloss,
    });
  }
  return map;
}
