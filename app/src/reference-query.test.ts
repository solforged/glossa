import { Database, type SQLQueryBindings } from "bun:sqlite";
import { afterAll, expect, test } from "bun:test";
import { CORPUS_DB_SCHEMA, encodePostings, encodeTokenStream } from "../../src/lib/pack-codec";
import {
  glossaryPage, indexGlossary, lemmaConcordance, searchWorkHits, searchWorks, textMatcher, type ReferenceEdition,
} from "./reference-query";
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
    readerId, worksById, hasFts, hasSearchKey: true, spelling: { searchKey: (text) => text.toLowerCase() }, cache: { searchNotes: null },
    sides: [{ id: "src", role: "source", label: "Latin" }, { id: "tr", role: "translation", label: `Facing ${readerId}` }],
    sql: { queryAll: <T,>(s: string, bind: unknown[] = []) => db.query(s).all(...(bind as SQLQueryBindings[])) as T[] },
  };
  db.exec(`INSERT INTO morphs VALUES (1, 'NOUN'), (2, 'VERB'), (3, 'NOUN Case=Nom'), (4, 'NOUN Case=Acc')`);
  const passage = (id: number, work: number, source: string, analysis: number, facing: string, notes?: string[]) => {
    const tokens = encodeTokenStream([{ start: 0, length: source.length, flags: 0, analyses: [analysis] }]);
    db.query("INSERT INTO rows(id, work_id, ord, cite, src_text, tr_text, tr_layout_json, tok_blob, lemmas_blob) VALUES (?, ?, ?, ?, ?, ?, ?, ?, X'')")
      .run(id, work, id, String(id), source, facing, notes ? JSON.stringify([[0, 1, null, null, null, notes]]) : null, tokens);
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

test("a named collection includes all its books but no counts, glossary entries or passages from its neighbours", () => {
  const collection = "vergil";
  const index = indexGlossary([poems.ed], collection);
  expect(glossaryPage(index, "la", new Map(), { ...glossary, collection })).toMatchObject({
    total: 1, filtered: 1, totalOccurrences: 2, rows: [{ lemma: "arma", homograph: "n", count: 2 }],
  });
  expect(lemmaConcordance([poems.ed], { ...detail, collection }, noun)).toMatchObject({
    totalPostings: 2, byWork: [{ slug: "book-1", count: 1 }, { slug: "book-2", count: 1 }],
  });
  expect(searchWorks(poems.ed, { readerId: "poems", collection, query: "war", side: "tr" }))
    .toMatchObject([{ slug: "book-1", passages: 1 }, { slug: "book-2", passages: 1 }]);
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

test("a concordance confined to one work pages only its occurrences and still counts every work", () => {
  const page = lemmaConcordance(editions, { ...detail, work: { readerId: "poems", slug: "book-3" } }, noun);
  expect(page.totalPostings).toBe(1);
  expect(page.concordance).toMatchObject([{ readerId: "poems", workSlug: "book-3", rowCite: "3" }]);
  expect(page.byWork.map((w) => [w.readerId, w.slug, w.count]))
    .toEqual(lemmaConcordance(editions, detail, noun).byWork.map((w) => [w.readerId, w.slug, w.count]));
});

test("a hit cites the matched word's own line and names the word, in the original or else the translation", () => {
  const verse = edition("verse", ["iliad"], true);
  const source = "Μῆνιν ἄειδε\nθεὰ Πηληϊάδεω\nοὐλομένην ἣ";
  const spans = [...source.matchAll(/\p{L}+/gu)].map((m) => ({ start: m.index, length: m[0].length, flags: 0, analyses: [1] }));
  verse.db.query("INSERT INTO rows(id, work_id, ord, cite, src_text, tr_text, layout_json, tok_blob, lemmas_blob) VALUES (1, 1, 1, '5.33', ?, ?, ?, ?, X'')")
    .run(source, "Sing the anger,\ngoddess", JSON.stringify([[1, 3, null, 33]]), encodeTokenStream(spans));
  verse.db.query("INSERT INTO rows_fts(rowid, src, tr) VALUES (1, ?, ?)").run(source.toLowerCase(), "Sing the anger,\ngoddess");
  const find = (query: string, side: "all" | "src") =>
    searchWorkHits(verse.ed, { readerId: "verse", workSlug: "book-1", query, side, offset: 0, limit: 5 }).hits[0];
  expect(find("πηληϊάδεω", "src")).toMatchObject({ cite: "5.34", word: "Πηληϊάδεω" });
  expect(find("μῆνιν", "all")).toMatchObject({ cite: "5.33", word: "Μῆνιν" });
  expect(find("goddess", "all")).toMatchObject({ cite: "5.33", word: "goddess" });
  // Only the translation has this word.
  expect(find("the", "all")).toMatchObject({ cite: "5.33", word: "the" });
});

test("a word is found whole, with the accents typed on it, and a beginning only when asked for", () => {
  const book = edition("accents", ["goethe"], true);
  book.ed.spelling = { searchKey: (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase() };
  book.passage(1, 1, "schon", 1, "already");
  book.passage(2, 1, "schön", 1, "fair");
  book.passage(3, 1, "Schöne", 1, "beauty");
  const found = (query: string) => searchWorkHits(book.ed, {
    readerId: "accents", workSlug: "book-1", query, side: "all", offset: 0, limit: 5,
  }).hits.map((hit) => hit.cite);
  expect(found("schön")).toEqual(["2"]);
  expect(found("schon")).toEqual(["1", "2"]);
  expect(found("schön*")).toEqual(["2", "3"]);
  expect(searchWorks(book.ed, { readerId: "accents", collection: "all", query: "schön", side: "all" }))
    .toMatchObject([{ passages: 1 }]);
});

for (const hasFts of [true, false]) {
  test(`footnotes are found, open at the passage that calls them and page with its matches (${hasFts ? "FTS" : "LIKE"})`, () => {
    const book = edition(`annotated-${hasFts}`, ["droysen"], hasFts);
    book.passage(1, 1, "bellum", 1, "war", ["n1"]);
    book.passage(2, 1, "pax", 1, "peace", ["n2"]);
    book.passage(3, 1, "bellum", 1, "war");
    book.db.exec(`INSERT INTO notes VALUES
      (1, 'n1', '<p lang="de">Der Krieg.</p><p>Servius on the war.</p>'),
      (1, 'n2', '<p>Of war &amp; peace: Grysar &#39;55.</p>'),
      (1, 'n3', '<p>A war note no passage calls.</p>')`);
    const works = (query: string, side: "all" | "tr" = "all") =>
      searchWorks(book.ed, { readerId: book.ed.readerId, collection: "all", query, side });
    const hits = (query: string, offset = 0, limit = 10) =>
      searchWorkHits(book.ed, { readerId: book.ed.readerId, workSlug: "book-1", query, side: "all", offset, limit }).hits;

    expect(works("war")).toMatchObject([{ slug: "book-1", passages: 2, notes: 2 }]);
    expect(works("war", "tr")).toMatchObject([{ passages: 2, notes: 0 }]);
    expect(hits("war").map((h) => [h.cite, "note" in h ? h.note.key : "text"]))
      .toEqual([["1", "text"], ["1", "n1"], ["2", "n2"], ["3", "text"]]);
    expect(hits("war", 2, 2)).toMatchObject([{ note: { key: "n2" } }, { cite: "3" }]);
    // A word only a footnote has, quoted from the paragraph that has it.
    expect(works("Grysar")).toMatchObject([{ passages: 0, notes: 1 }]);
    expect(hits("Grysar")).toEqual([{ cite: "2", note: { key: "n2", text: "Of war & peace: Grysar '55." } }]);
    expect(hits("krieg")).toEqual([{ cite: "1", note: { key: "n1", text: "Der Krieg.", lang: "de" } }]);
    expect(works("rysar")).toEqual([]);
  });
}

test("a filter box matches whole words, the last one only begun while typing, and Chinese without spaces", () => {
  expect(textMatcher("rex")("Grex et rēx.")).toBe(true);
  expect(textMatcher("rex")("Grex.")).toBe(false);
  expect(textMatcher("dux reg")("Regis dux")).toBe(true);
  expect(textMatcher("dux reg", false)("Regis dux")).toBe(false);
  expect(textMatcher("reg dux")("Regis dux")).toBe(false);
  expect(textMatcher('"dux et rex"')("Dux, et rex")).toBe(true);
  expect(textMatcher('"dux et rex"')("rex et dux")).toBe(false);
  expect(textMatcher("可道")("道可道非常道")).toBe(true);
  expect(textMatcher("")("anything")).toBe(true);
});
