// Shortens a dictionary article that is too long for the word panel (packs/grc, packs/lat).
import type { Article } from "../../src/lib/dict";

/**
 * An article cut to about `limit` characters of senses, whole senses only (the first always stays); a last sense says
 * how many were left out. The longest entries of the LSJ (λόγος, ἐπί) and of Lewis and Short (volo, cum) run to
 * 100–200 KB, which no word panel should fetch.
 */
export function abridge(article: Article, limit: number, where: string): Article {
  return {
    ...article,
    sections: article.sections.map((section) => {
      const senses = section.senses ?? [];
      let used = 0;
      const kept = senses.findIndex((sense, i) => {
        used += sense.gloss.length + (sense.examples?.length ?? 0);
        return i > 0 && used > limit;
      });
      if (kept < 0) return section;
      return { ...section, senses: [...senses.slice(0, kept), { gloss: `… ${senses.length - kept} more senses are not shown here: ${where}.` }] };
    }),
  };
}
