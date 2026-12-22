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
const base: Parameters<typeof searchSql>[0] = {
  readerId: "test", ftsQuery: "tr:the", sideFilter: "tr", collection: "all", rawTerms: ["the"], limit: 100,
};
function run(fts: boolean, ids: number[] | null, options: Partial<Parameters<typeof searchSql>[0]> = {}) {
  const sql = searchSql({ ...base, ...options }, fts, ids)!;
  return {
    total: db.query<{ n: number }, (number | string)[]>(sql.count).get(...sql.bind)!.n,
    cites: db.query<{ cite: string }, (number | string)[]>(sql.page).all(...sql.pageBind).map(r => r.cite),
  };
}
const all = Array.from({ length: 250 }, (_, i) => i + 1);
for (const fts of [true, false]) {
  test(`exact total but at most one ordered text page (${fts ? "FTS" : "LIKE"})`, () => {
    const expected = all.filter(i => i % 4 !== 0);
    expect(run(fts, null)).toEqual({ total: expected.length, cites: expected.slice(0, 100).map(String) });
    const odds = expected.filter(i => i % 2);
    expect(run(fts, [1])).toEqual({ total: odds.length, cites: odds.slice(0, 100).map(String) });
    expect(run(fts, [])).toEqual({ total: 0, cites: [] });
    expect(run(fts, null, { offset: 100 })).toEqual({ total: expected.length, cites: expected.slice(100, 200).map(String) });
    expect(run(fts, null, { limit: 0 })).toEqual({ total: expected.length, cites: [] });
  });
}
test("LIKE uses literal wildcards and keeps source and translation terms distinct", () => {
  const src = all.filter(i => i % 5 === 0);
  expect(run(false, null, { rawTerms: ["%", "_"], sideFilter: "src" }).cites).toEqual(src.map(String));
  expect(run(false, null, { rawTerms: ["unmatched"], trTerms: ["the"], sideFilter: "all" }).total).toBe(188);
  expect(run(false, null, { rawTerms: ["word", "20%"], sideFilter: "all" }).cites).toEqual(src.map(String));
  expect(searchSql({ ...base, ftsQuery: "", rawTerms: [] }, true, null)).toBeNull();
});
