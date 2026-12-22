// Builds a corpus-specific glossary lookup map from plain-text headword/POS/gloss items, escaping HTML for article
// rendering while keeping plain text for lexicon short glosses. Items share a folded headword only to gloss different
// word classes: they make one article with a section each.
import { readFileSync } from "node:fs";
import type { Article } from "../../src/lib/dict";

export interface GlossaryItem {
  head: string;
  pos: string;
  gloss: string;
  /** UPOS classes this gloss is for; the panel opens the section fitting the reading. */
  classes?: string[];
}

export interface GlossaryEntry {
  article: Article;
  /** Each section's gloss in plain text. */
  glosses: string[];
}

const esc = (text: string): string => text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;");

const isClasses = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length > 0 && value.every((c) => typeof c === "string");

/** Reads one `{ head, pos, gloss, classes? }` JSON object per line, skipping blank lines, so large glossaries stay out of `tsc`. */
export function readGlossaryJsonl(path: string): GlossaryItem[] {
  return readFileSync(path, "utf8")
    .split("\n")
    .flatMap((line, i) => {
      if (!line.trim()) return [];
      const { head, pos, gloss, classes } = JSON.parse(line) as Partial<GlossaryItem>;
      if (typeof head !== "string" || typeof pos !== "string" || typeof gloss !== "string"
        || (classes !== undefined && !isClasses(classes))) {
        throw new Error(`${path}:${i + 1}: expected { head, pos, gloss, classes? }`);
      }
      return [{ head, pos, gloss, ...(classes && { classes }) }];
    });
}

export function buildGlossary(
  items: readonly GlossaryItem[],
  fold: (text: string) => string,
  label = "glossary",
): Map<string, GlossaryEntry> {
  const map = new Map<string, GlossaryEntry>();
  for (const { head, pos, gloss, classes } of items) {
    const key = fold(head);
    let entry = map.get(key);
    if (!entry) map.set(key, entry = { article: { head, sections: [] }, glosses: [] });
    else if (!classes || !entry.article.sections.every((s) => s.classes && !s.classes.some((c) => classes.includes(c)))) {
      throw new Error(`${label}: duplicate headword ${head}`);
    }
    entry.article.sections.push({ label: `<i>${esc(pos)}</i> `, senses: [{ gloss: esc(gloss) }], ...(classes && { classes }) });
    entry.glosses.push(gloss);
  }
  return map;
}

/** The lexicon gloss of a reading: that of the section fitting its class, else the first, as the panel opens them. */
export const glossFor = ({ article, glosses }: GlossaryEntry, upos: string): string =>
  glosses[Math.max(0, article.sections.findIndex((s) => s.classes?.includes(upos)))]!;
