import type { SearchArgs } from "./protocol";
import type { ParsedSearchQuery } from "./study";

export interface SearchSql {
  bind: (string | number)[];
  /** Each work with matches, counted. */
  works: string;
  /** The matching rows' ids in reading order. */
  rows: string;
  /** The matching rows whole, for what only their text can settle. */
  texts: string;
}

/**
 * One database's predicate for a search, including on pre-FTS packs: its works with matches, counted, and the matching
 * rows in reading order. `workIds` narrows it (null: the whole edition). Null when the query names nothing.
 */
export function searchSql(
  { ftsQuery, terms: rawTerms, trTerms }: Pick<ParsedSearchQuery, "ftsQuery" | "terms" | "trTerms">,
  side: SearchArgs["side"],
  hasFts: boolean,
  workIds: number[] | null,
): SearchSql | null {
  const usedFts = hasFts && !!ftsQuery;
  const plainTerms = trTerms.length ? trTerms : rawTerms;
  if (!usedFts && !rawTerms.length && !plainTerms.length) return null;
  const where: string[] = [];
  const bind: (string | number)[] = [];
  let from = "FROM rows r";
  if (usedFts) {
    from = "FROM rows_fts JOIN rows r ON r.id = rows_fts.rowid";
    where.push("rows_fts MATCH ?");
    bind.push(ftsQuery);
  } else {
    const like = (term: string) => `%${term.replace(/[\\_%]/g, "\\$&")}%`;
    const n = side === "tr" ? plainTerms.length : Math.max(rawTerms.length, plainTerms.length);
    for (let i = 0; i < n; i++) {
      const alternatives: string[] = [];
      if (side !== "tr") {
        alternatives.push("lower(r.src_text) LIKE ? ESCAPE '\\'");
        bind.push(like(rawTerms[i] ?? plainTerms[i]!));
      }
      if (side !== "src") {
        alternatives.push("lower(coalesce(r.tr_text, '')) LIKE ? ESCAPE '\\'");
        bind.push(like(plainTerms[i] ?? rawTerms[i]!));
      }
      where.push(`(${alternatives.join(" OR ")})`);
    }
  }
  if (workIds) {
    where.push(workIds.length ? `r.work_id IN (${workIds.map(() => "?").join(",")})` : "0");
    bind.push(...workIds);
  }
  const match = `${from} WHERE ${where.join(" AND ")}`;
  return {
    bind,
    works: `SELECT r.work_id, count(*) AS n ${match} GROUP BY r.work_id`,
    rows: `SELECT r.id ${match} ORDER BY r.id`,
    texts: `SELECT r.id, r.work_id, r.cite, r.src_text, r.tr_text, r.tok_blob, r.layout_json ${match} ORDER BY r.id`,
  };
}
