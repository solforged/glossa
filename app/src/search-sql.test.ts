import { Database } from "bun:sqlite";
import { afterAll, expect, test } from "bun:test";
import { searchSql } from "./search-sql";

const db = new Database(":memory:");
afterAll(() => db.close());
db.exec(`CREATE TABLE rows(id INTEGER PRIMARY KEY, work_id INTEGER, cite TEXT, src_text TEXT, tr_text TEXT,
    tok_blob BLOB, layout_json TEXT);
  CREATE VIRTUAL TABLE rows_fts USING fts5(src, tr, content='');`);
const put = db.prepare("INSERT INTO rows(id, work_id, cite, src_text, tr_text) VALUES (?, ?, ?, ?, ?)");
const index = db.prepare("INSERT INTO rows_fts(rowid,src,tr) VALUES (?,?,?)");
for (let i = 1; i <= 250; i++) {
  const src = i % 5 ? "other" : "word 20% _";
  const tr = i % 4 ? "the word" : null;
  put.run(i, i % 2, String(i), src, tr);
  index.run(i, src, tr);
}
const the: Parameters<typeof searchSql>[0] = { ftsQuery: "tr:the", terms: ["the"], trTerms: ["the"] };
function run(fts: boolean, ids: number[] | null, query = the, side: Parameters<typeof searchSql>[1] = "tr") {
  const sql = searchSql(query, side, fts, ids)!;
  return {
    works: db.query<{ work_id: number; n: number }, (number | string)[]>(sql.works).all(...sql.bind),
    rows: db.query<{ id: number }, (number | string)[]>(sql.rows).all(...sql.bind).map((r) => r.id),
  };
}
const all = Array.from({ length: 250 }, (_, i) => i + 1);
for (const fts of [true, false]) {
  test(`each work's matches are counted and every one is listed in reading order (${fts ? "FTS" : "LIKE"})`, () => {
    const expected = all.filter((i) => i % 4 !== 0);
    const [evens, odds] = [expected.filter((i) => i % 2 === 0), expected.filter((i) => i % 2)];
    expect(run(fts, null)).toEqual({ works: [{ work_id: 0, n: evens.length }, { work_id: 1, n: odds.length }], rows: expected });
    expect(run(fts, [1])).toEqual({ works: [{ work_id: 1, n: odds.length }], rows: odds });
    expect(run(fts, [])).toEqual({ works: [], rows: [] });
  });
}
test("LIKE uses literal wildcards and keeps source and translation terms distinct", () => {
  const src = all.filter((i) => i % 5 === 0);
  expect(run(false, null, { ftsQuery: "", terms: ["%", "_"], trTerms: [] }, "src").rows).toEqual(src);
  expect(run(false, null, { ftsQuery: "", terms: ["unmatched"], trTerms: ["the"] }, "all").rows).toHaveLength(188);
  expect(run(false, null, { ftsQuery: "", terms: ["word", "20%"], trTerms: [] }, "all").rows).toEqual(src);
  expect(searchSql({ ftsQuery: "", terms: [], trTerms: [] }, "all", true, null)).toBeNull();
});
