import { Database, type SQLQueryBindings } from "bun:sqlite";
import { afterAll, expect, test } from "bun:test";
import { CORPUS_DB_SCHEMA, encodePostings, encodeTokenStream } from "../../src/lib/pack-codec";
import { glossaryPage, indexGlossary, lemmaConcordance, searchPassages, type ReferenceEdition } from "./reference-query";
import { VOCAB_KNOWN, type VocabStatus } from "./study";

// The two editions deliberately reuse a slug and numeric IDs for different words, works, rows and analyses.
function edition(readerId: string, collections: string[], hasFts: boolean) {
  const db = new Database(":memory:");
  afterAll(() => db.close());
  db.exec(CORPUS_DB_SCHEMA);
  if (hasFts) db.exec("CREATE VIRTUAL TABLE rows_fts USING fts5(src, tr, content='')");
  const worksById = new Map(collections.map((collection, i) => [i + 1, {
    slug: `book-${i + 1}`, meta: { collection, title: `${collection} ${i + 1}`, abbr: collection, sources: { tr: "edition" }, levels: [] },
  }]));
  const ed: ReferenceEdition = {
    readerId, worksById, hasFts, hasSearchKey: true, spelling: { searchKey: (text) => text.toLowerCase() },
    sides: [{ id: "src", role: "source", label: "Latin" }, { id: "tr", role: "translation", label: `Facing ${readerId}` }],
    sql: { queryAll: <T,>(s: string, bind: unknown[] = []) => db.query(s).all(...(bind as SQLQueryBindings[])) as T[] },
  };
  db.exec(`INSERT INTO morphs VALUES (1, 'NOUN'), (2, 'VERB'), (3, 'NOUN Case=Nom'), (4, 'NOUN Case=Acc')`);
  const passage = (id: number, work: number, source: string, analysis: number, facing: string) => {
    const tokens = encodeTokenStream([{ start: 0, length: source.length, flags: 0, analyses: [analysis] }]);
    db.query("INSERT INTO rows(id, work_id, ord, cite, src_text, tr_text, tok_blob, lemmas_blob) VALUES (?, ?, ?, ?, ?, ?, ?, X'')")
      .run(id, work, id, String(id), source, facing, tokens);
    if (hasFts) db.query("INSERT INTO rows_fts(rowid, src, tr) VALUES (?, ?, ?)").run(id, source, facing);
  };
  const postings = (lemma: number, work: number, ...rowIds: number[]) => {
    const blob = encodePostings(rowIds.map((rowId) => ({ rowId, tokIdx: 0, probable: false })));
    db.query("INSERT INTO lemma_postings VALUES (?, ?, ?, ?)").run(lemma, work, rowIds.length, blob);
  };
  return { ed, db, passage, postings };
}

const poems = edition("poems", ["vergil", "vergil", "horace"], true);
poems.db.exec(`INSERT INTO lemmas VALUES
  (1, 'arma', 'arma', 'arma', 'n', '', 'NOUN', 1, '', 3),
  (2, 'arma', 'arma', 'arma', 'v', '', 'VERB', 2, 'equip', 1);
  INSERT INTO analyses VALUES (1, 1, 3, 'e', NULL), (2, 2, 2, 'e', NULL)`);
poems.passage(1, 1, "arma", 1, "war");
poems.passage(2, 2, "arma", 1, "war");
poems.passage(3, 3, "arma", 1, "war");
poems.passage(4, 3, "arma", 2, "equip");
poems.postings(1, 1, 1);
poems.postings(1, 2, 2);
poems.postings(1, 3, 3);
poems.postings(2, 3, 4);

const prose = edition("prose", ["caesar"], false);
prose.db.exec(`INSERT INTO lemmas VALUES
  (1, 'pax', 'pax', 'pax', '', '', 'NOUN', 1, 'peace', 1),
  (2, 'arma', 'arma', 'arma', 'n', '', 'NOUN', 1, 'weapons', 2);
  INSERT INTO analyses VALUES (1, 2, 4, 'e', NULL), (2, 1, 3, 'e', NULL)`);
prose.passage(1, 1, "arma", 1, "war");
prose.passage(2, 1, "pax", 2, "peace");
prose.passage(3, 1, "arma", 1, "war");
prose.postings(2, 1, 1, 3);
prose.postings(1, 1, 2);

const editions = [poems.ed, prose.ed];
const scope = { readerId: "poems", packId: "lat", collection: "all" };
const glossary = { ...scope, sort: "freq", query: "", statusFilter: "all", limit: 10, offset: 0 } as const;
const noun = { id: 1, lemma: "arma", homograph: "n", morph: "NOUN" };
const detail = { ...scope, lemmaId: 1, concLimit: 2, concOffset: 0 };
const search = { ...scope, ftsQuery: 'tr:"war"', rawTerms: ["war"], sideFilter: "tr", limit: 2 } satisfies Parameters<typeof searchPassages>[1];

test("a named collection includes all its books but no counts, glossary entries or passages from its neighbours", () => {
  const collection = "vergil";
  const index = indexGlossary([poems.ed], collection);
  expect(glossaryPage(index, "la", new Map(), { ...glossary, collection })).toMatchObject({
    total: 1, filtered: 1, totalOccurrences: 2, rows: [{ lemma: "arma", homograph: "n", count: 2 }],
  });
  expect(lemmaConcordance([poems.ed], { ...detail, collection }, noun)).toMatchObject({
    totalPostings: 2, byWork: [{ slug: "book-1", count: 1 }, { slug: "book-2", count: 1 }],
  });
  const page = searchPassages([poems.ed], { ...search, collection });
  expect(page.total).toBe(2);
  expect(page.hits.map((h) => h.cite)).toEqual(["1", "2"]);
});

test("the language glossary merges by lemma and homograph, not local ID, and re-reads status without losing owner links", () => {
  const index = indexGlossary(editions, "all");
  const vocab = new Map<string, { status: VocabStatus; lookups: number }>();
  const page = glossaryPage(index, "la", vocab, glossary);
  expect(page).toMatchObject({ total: 3, filtered: 3, totalOccurrences: 7 });
  expect(page.rows[0]).toMatchObject({ readerId: "poems", id: 1, count: 5, homograph: "n", gloss: "weapons" });
  expect(page.rows.find((r) => r.lemma === "pax")).toMatchObject({ readerId: "prose", id: 1, count: 1 });
  vocab.set("arma\0n", { status: VOCAB_KNOWN, lookups: 4 });
  expect(glossaryPage(index, "la", vocab, { ...glossary, query: "weap", statusFilter: "known" })).toMatchObject({
    filtered: 1, rows: [{ lemma: "arma", homograph: "n", lookups: 4 }],
  });
  expect(glossaryPage(index, "la", vocab, { ...glossary, sort: "alpha", statusFilter: "new", offset: 1, limit: 1 }))
    .toMatchObject({ filtered: 2, rows: [{ readerId: "prose", lemma: "pax" }] });
});

test("a concordance page crossing the edition boundary resolves each analysis and card location in its own database", () => {
  const page = lemmaConcordance(editions, { ...detail, concOffset: 2 }, noun);
  expect(page.totalPostings).toBe(5);
  expect(page.concordance).toMatchObject([
    { readerId: "poems", workSlug: "book-3", rowCite: "3", morph: "NOUN Case=Nom" },
    { readerId: "prose", workSlug: "book-1", rowCite: "1", morph: "NOUN Case=Acc" },
  ]);
  const tail = lemmaConcordance(editions, { ...detail, readerId: "prose", lemmaId: 2, concOffset: 4 }, { ...noun, id: 2 });
  expect(tail.concordance).toMatchObject([{ readerId: "prose", rowCite: "3", excerpt: { match: "arma" } }]);
});

test("a hit cites the matched word's own line and names the word, in the original or else the translation", () => {
  const verse = edition("verse", ["iliad"], true);
  const source = "Μῆνιν ἄειδε\nθεὰ Πηληϊάδεω\nοὐλομένην ἣ";
  const spans = [...source.matchAll(/\p{L}+/gu)].map((m) => ({ start: m.index, length: m[0].length, flags: 0, analyses: [1] }));
  verse.db.query("INSERT INTO rows(id, work_id, ord, cite, src_text, tr_text, layout_json, tok_blob, lemmas_blob) VALUES (1, 1, 1, '5.33', ?, ?, ?, ?, X'')")
    .run(source, "Sing the anger,\ngoddess", JSON.stringify([[1, 3, null, 33]]), encodeTokenStream(spans));
  verse.db.query("INSERT INTO rows_fts(rowid, src, tr) VALUES (1, ?, ?)").run(source.toLowerCase(), "Sing the anger,\ngoddess");
  const find = (term: string, sideFilter: "all" | "src") => searchPassages([verse.ed], {
    ...search, ftsQuery: sideFilter === "src" ? `src:"${term}"*` : `"${term}"*`, rawTerms: [term], trTerms: [term], sideFilter,
  }).hits[0];
  expect(find("πηληϊάδεω", "src")).toMatchObject({ cite: "5.34", word: "Πηληϊάδεω" });
  expect(find("μῆνιν", "all")).toMatchObject({ cite: "5.33", word: "Μῆνιν" });
  expect(find("goddess", "all")).toMatchObject({ cite: "5.33", word: "goddess" });
  // A word begun in the original yields to the whole word in the translation.
  expect(find("the", "all")).toMatchObject({ cite: "5.33", word: "the" });
});

test("full text keeps one global cursor across FTS and LIKE editions, including a completely skipped edition", () => {
  const run = (offset: number) => searchPassages(editions, { ...search, offset });
  const first = run(0);
  expect(first.total).toBe(5);
  expect(first.hits.map((h) => h.cite)).toEqual(["1", "2"]);
  expect(run(2).hits).toMatchObject([
    { readerId: "poems", cite: "3", trSide: { label: "Facing poems" } },
    { readerId: "prose", cite: "1", trSide: { label: "Facing prose" } },
  ]);
  expect(run(4)).toMatchObject({ total: 5, hits: [{ readerId: "prose", cite: "3" }] });
});
