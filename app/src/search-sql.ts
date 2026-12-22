import type { WorkerMethods } from "./protocol";

type Search = Parameters<WorkerMethods["searchCorpus"]>[0];

/** Use the same predicate for the exact count and the bounded text page, including on pre-FTS packs. */
export function searchSql({ ftsQuery, rawTerms, trTerms, sideFilter, limit, offset }: Search, hasFts: boolean, workIds: number[] | null) {
  const usedFts = hasFts && !!ftsQuery;
  const plainTerms = trTerms?.length ? trTerms : rawTerms;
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
    const n = sideFilter === "tr" ? plainTerms.length : Math.max(rawTerms.length, plainTerms.length);
    for (let i = 0; i < n; i++) {
      const alternatives: string[] = [];
      if (sideFilter !== "tr") {
        alternatives.push("lower(r.src_text) LIKE ? ESCAPE '\\'");
        bind.push(like(rawTerms[i] ?? plainTerms[i]!));
      }
      if (sideFilter !== "src") {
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
  const pageSize = Number.isSafeInteger(limit) ? Math.max(0, limit) : 0;
  const pageOffset = offset !== undefined && Number.isSafeInteger(offset) ? Math.max(0, offset) : 0;
  return {
    usedFts, bind, pageSize, pageOffset,
    count: `SELECT count(*) AS n ${match}`,
    page: `SELECT r.work_id, r.cite, r.src_text, r.tr_text, r.tok_blob, r.layout_json ${match} ORDER BY r.id LIMIT ? OFFSET ?`,
    pageBind: [...bind, pageSize, pageOffset],
  };
}
