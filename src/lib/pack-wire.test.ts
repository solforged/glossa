import { Database } from "bun:sqlite";
import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { pack as ita } from "../../packs/ita";
import type { DictHit } from "./dict";
import {
  assertPackSchemaVersion,
  decodeTokenStream,
  ensureUserDbSchema,
  PACK_SCHEMA_VERSION,
  pushVarint,
  readVarint,
  type PackedSiteMeta,
  type PackedWorkMeta,
  type TokenSpan,
} from "./pack-codec";
import {
  decodeCompactParadigmList,
  decodeWireContainer,
  encodeCorpusWirePack,
  encodeLangWirePack,
  encodeWireContainer,
  hydrateCorpusPack,
  hydrateLangPack,
  ingestCorpusCollection,
  mergeParadigmLists,
  WIRE_KIND_CORPUS,
  type CompactParadigm,
  type CorpusWireInput,
  type PackSqlQueryTarget,
} from "./pack-wire";
import type { Paradigm } from "./paradigm";

const tempDirs: string[] = [];
async function makeTmp(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "glossa-wire-test-"));
  tempDirs.push(dir);
  return dir;
}

afterAll(async () => {
  await Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

function sqliteTarget(db: Database): PackSqlQueryTarget {
  return {
    exec: (sql) => {
      db.exec(sql);
    },
    prepare: (sql) => {
      const stmt = db.prepare(sql);
      return {
        run: (...params) => {
          stmt.run(...(params as never[]));
        },
        finalize: () => {
          stmt.finalize();
        },
      };
    },
    queryAll: <T extends Record<string, unknown>>(sql: string, bind?: unknown[]): T[] =>
      (bind ? db.query(sql).all(...(bind as never[])) : db.query(sql).all()) as T[],
  };
}

const MINI_SITE: PackedSiteMeta = {
  id: "test-reader",
  name: "Test Reader",
  shortName: "Test",
  eyebrow: "",
  lede: "",
  credits: "",
  corpus: "",
  searchHint: "",
  searchPlaceholder: "",
  countNote: "",
  sides: [{ id: "it", role: "source", label: "Italian" }],
  collections: [{ id: "c1", title: "C1" }, { id: "c2", title: "C2" }],
  groups: ["G"],
  sourceNotes: {},
};

const makeWork = (slug: string, collection: string): PackedWorkMeta => ({
  slug,
  abbr: slug,
  title: slug,
  english: slug,
  summary: "",
  collection,
  group: "G",
  levels: [{ name: "Sec" }],
  sources: { it: "" },
});

describe("varint bounds and wire container bounds", () => {
  test("readVarint round-trips MAX_SAFE_INTEGER and rejects 53-bit overflow", () => {
    const buf: number[] = [];
    pushVarint(buf, Number.MAX_SAFE_INTEGER);
    expect(buf).toHaveLength(8);
    expect(readVarint(Uint8Array.from(buf), 0)).toEqual([Number.MAX_SAFE_INTEGER, 8]);

    // 2^53 (8th byte low = 0x10) exceeds Number.MAX_SAFE_INTEGER.
    const twoTo53 = Uint8Array.from([0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x10]);
    expect(() => readVarint(twoTo53, 0)).toThrow(RangeError);

    // 9-byte overlong varint (8th byte has continuation bit set).
    const overlong = Uint8Array.from([0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x00]);
    expect(() => readVarint(overlong, 0)).toThrow(RangeError);

    // Unbounded continuation bytes fail promptly instead of producing Infinity/NaN.
    const runaway = new Uint8Array(32).fill(0x80);
    expect(() => readVarint(runaway, 0)).toThrow(/varint overflow/);

    expect(() => pushVarint([], Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError);
    expect(() => pushVarint([], -1)).toThrow(RangeError);
  });

  test("decodeWireContainer rejects truncated section names and bodies", () => {
    // Valid CRPK header (version 4, kind 1), section count 1, nameLen 50, only 3 bytes left.
    const badName = Uint8Array.from([0x43, 0x52, 0x50, 0x4b, 4, WIRE_KIND_CORPUS, 1, 50, 0x61, 0x62, 0x63]);
    expect(() => decodeWireContainer(badName)).toThrow(/Truncated wire section name/);

    // Crafted huge nameLen near MAX_SAFE_INTEGER does not overflow pos + nameLen.
    const hugeName: number[] = [0x43, 0x52, 0x50, 0x4b, 4, WIRE_KIND_CORPUS, 1];
    pushVarint(hugeName, Number.MAX_SAFE_INTEGER);
    expect(() => decodeWireContainer(Uint8Array.from(hugeName))).toThrow(/Truncated wire section name/);

    // Valid name "a", bodyLen 100 with only 2 bytes following.
    const valid = encodeWireContainer(WIRE_KIND_CORPUS, [{ name: "a", body: new Uint8Array(10) }]);
    expect(() => decodeWireContainer(valid.subarray(0, valid.length - 3))).toThrow(/Truncated wire section "a"/);
  });
});

describe("assertPackSchemaVersion and ensureUserDbSchema transaction", () => {
  test("assertPackSchemaVersion validates current version and reports actionable mismatch errors", () => {
    expect(assertPackSchemaVersion("corpus-lat.db", String(PACK_SCHEMA_VERSION))).toBe(PACK_SCHEMA_VERSION);
    expect(() => assertPackSchemaVersion("corpus-lat.db", undefined)).toThrow(/missing a valid schema version/);
    expect(() => assertPackSchemaVersion("corpus-lat.db", "abc")).toThrow(/missing a valid schema version/);
    expect(() => assertPackSchemaVersion("corpus-lat.db", String(PACK_SCHEMA_VERSION - 1))).toThrow(/incompatible schema/);
    expect(() => assertPackSchemaVersion("corpus-lat.db", String(PACK_SCHEMA_VERSION + 1))).toThrow(/reload the app/);
  });

  test("ensureUserDbSchema rolls back ALTER TABLE if backfill throws mid-migration", () => {
    const db = new Database(":memory:");
    db.exec(`
      CREATE TABLE vocab (
        lang TEXT NOT NULL,
        lemma TEXT NOT NULL,
        homograph TEXT NOT NULL DEFAULT '',
        status INTEGER NOT NULL DEFAULT 0,
        lookups INTEGER NOT NULL DEFAULT 0,
        due_at INTEGER,
        stability REAL,
        difficulty REAL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (lang, lemma, homograph)
      ) WITHOUT ROWID;
      CREATE TABLE cards (
        id INTEGER PRIMARY KEY,
        lang TEXT NOT NULL,
        lemma TEXT NOT NULL,
        homograph TEXT NOT NULL DEFAULT '',
        corpus_id TEXT NOT NULL,
        work_slug TEXT NOT NULL,
        cite TEXT NOT NULL,
        tok_idx INTEGER NOT NULL,
        morph_ud TEXT,
        user_note TEXT,
        created_at INTEGER NOT NULL
      );
      INSERT INTO vocab VALUES ('la', 'arma', '', 1, 2, 5000, 2.0, 4.0, 3000);
      INSERT INTO cards VALUES (1, 'la', 'arma', '', 'latin', 'aen-1', '1.1', 0, 'NOUN', NULL, 1000);
    `);
    let failOnce = true;
    const flakyAdapter = {
      exec: (sql: string) => {
        if (failOnce && sql.startsWith("UPDATE cards SET ")) {
          failOnce = false;
          throw new Error("simulated crash during backfill");
        }
        db.exec(sql);
      },
      tableColumns: (table: string) =>
        db.query<{ name: string }, []>(`PRAGMA table_info(${table})`).all().map((r) => r.name),
    };

    expect(() => ensureUserDbSchema(flakyAdapter)).toThrow("simulated crash during backfill");
    // Because ALTER TABLE + backfill ran in a transaction, due_at was rolled back so retry still runs the backfill!
    expect(flakyAdapter.tableColumns("cards")).not.toContain("due_at");
    expect(flakyAdapter.tableColumns("vocab")).not.toContain("status_at");

    ensureUserDbSchema(flakyAdapter);
    expect(db.query<{ due_at: number }, []>("SELECT due_at FROM cards WHERE id = 1").get()!.due_at).toBe(5000);
    expect(db.query<{ status_at: number }, []>("SELECT status_at FROM vocab WHERE lemma = 'arma'").get()!.status_at).toBe(3000);
    db.close();
  });
});

describe("pack hydration durability and incremental collection merge", () => {
  test("hydrateCorpusPack and hydrateLangPack restore DELETE journal mode and NORMAL synchronous", async () => {
    const dir = await makeTmp();
    const corpusWire = encodeCorpusWirePack({
      meta: { readerId: "test-reader", packId: "ita", collectionId: "c1", langCode: "it", langName: "Italian", site: MINI_SITE },
      works: [makeWork("w1", "c1")],
      fold: ita.fold,
      morphs: ["NOUN"],
      lemmas: [["amore", "", "", 1, "love"]],
      analyses: [{ lemmaId: 1, morphId: 1, src: "e", seg: null }],
      rows: [{
        workId: 1, cite: "1", continues: 0, srcText: "amore", trText: null,
        layoutJson: null, trLayoutJson: null, tokens: [{ start: 0, length: 5, analyses: [1], flags: 0 }],
      }],
      notes: [],
    });

    const corpusDb = new Database(join(dir, "corpus.db"));
    await hydrateCorpusPack(
      sqliteTarget(corpusDb),
      corpusWire,
      { fold: ita.fold, searchKey: ita.searchKey },
      (raw) => deflateRawSync(raw, { level: 6 }),
      { collectionSha256: "sha-1" },
    );
    expect(corpusDb.query<{ journal_mode: string }, []>("PRAGMA journal_mode").get()!.journal_mode).toBe("delete");
    expect(corpusDb.query<{ synchronous: number }, []>("PRAGMA synchronous").get()!.synchronous).toBe(1);
    // Rollback journal works after hydration completes.
    corpusDb.exec("BEGIN");
    corpusDb.exec("DELETE FROM works");
    corpusDb.exec("ROLLBACK");
    expect(corpusDb.query<{ n: number }, []>("SELECT COUNT(*) AS n FROM works").get()!.n).toBe(1);
    corpusDb.close();

    const langWire = encodeLangWirePack({
      meta: { packId: "ita", code: "it", name: "Italian", dictionaries: [], dictEntries: 1, paradigmKeys: 0 },
      dictRecords: new Map([["amore", { entries: { wikt: [{ head: "amore", sections: [{ senses: [{ gloss: "love" }] }] }] } }]]),
    });
    const langDb = new Database(join(dir, "lang.db"));
    await hydrateLangPack(sqliteTarget(langDb), langWire, (raw) => deflateRawSync(raw, { level: 6 }));
    expect(langDb.query<{ journal_mode: string }, []>("PRAGMA journal_mode").get()!.journal_mode).toBe("delete");
    expect(langDb.query<{ synchronous: number }, []>("PRAGMA synchronous").get()!.synchronous).toBe(1);
    langDb.close();
  });

  test("ingestCorpusCollection merges UPOS classes and drops stale dict_blocks/para_blocks when replaced", async () => {
    const dictHit: DictHit = {
      entries: { toynbee: [{ head: "Selva", works: ["w1"], sections: [{ senses: [{ gloss: "Dark wood" }] }] }] },
    };
    const para: Paradigm = {
      lemma: "stella",
      kind: "noun",
      cells: {},
      attested: { "|s": { stella: 1 }, "|p": { stelle: 1 } },
      source: "edition",
    };

    // Collection 1 has homograph ("vero", "", classes="NOUN") and ("vero", "v", classes="VERB"),
    // plus corpus-local dict and para entries.
    const wire1 = encodeCorpusWirePack({
      meta: { readerId: "test-reader", packId: "ita", collectionId: "c1", langCode: "it", langName: "Italian", site: MINI_SITE },
      works: [makeWork("w1", "c1")],
      fold: ita.fold,
      morphs: ["NOUN", "VERB"],
      lemmas: [
        ["vero", "", "NOUN", 1, "truth"],
        ["vero", "v", "VERB", 2, "be true"],
      ],
      analyses: [
        { lemmaId: 1, morphId: 1, src: "e", seg: null },
        { lemmaId: 2, morphId: 2, src: "e", seg: null },
      ],
      rows: [{
        workId: 1, cite: "1", continues: 0, srcText: "vero", trText: null,
        layoutJson: null, trLayoutJson: null, tokens: [{ start: 0, length: 4, analyses: [1], flags: 0 }],
      }],
      notes: [],
      corpusDict: new Map([["selva", dictHit]]),
      corpusPara: new Map([["stella", [para]]]),
    });

    // Collection 2 introduces an ADJ reading for existing ("vero", "") with classes="NOUN,ADJ".
    const wire2 = encodeCorpusWirePack({
      meta: { readerId: "test-reader", packId: "ita", collectionId: "c2", langCode: "it", langName: "Italian", site: MINI_SITE },
      works: [makeWork("w2", "c2")],
      fold: ita.fold,
      morphs: ["ADJ"],
      lemmas: [["vero", "", "NOUN,ADJ", 1, "true"]],
      analyses: [{ lemmaId: 1, morphId: 1, src: "e", seg: null }],
      rows: [{
        workId: 1, cite: "1", continues: 0, srcText: "vero", trText: null,
        layoutJson: null, trLayoutJson: null, tokens: [{ start: 0, length: 4, analyses: [1], flags: 0 }],
      }],
      notes: [],
    });

    // Replacement for Collection 1 drops its last corpus-local dict and para entries.
    const wire1WithoutExtras = encodeCorpusWirePack({
      meta: { readerId: "test-reader", packId: "ita", collectionId: "c1", langCode: "it", langName: "Italian", site: MINI_SITE },
      works: [makeWork("w1", "c1")],
      fold: ita.fold,
      morphs: ["NOUN", "VERB"],
      lemmas: [
        ["vero", "", "NOUN", 1, "truth"],
        ["vero", "v", "VERB", 2, "be true"],
      ],
      analyses: [
        { lemmaId: 1, morphId: 1, src: "e", seg: null },
        { lemmaId: 2, morphId: 2, src: "e", seg: null },
      ],
      rows: [{
        workId: 1, cite: "1", continues: 0, srcText: "vero", trText: null,
        layoutJson: null, trLayoutJson: null, tokens: [{ start: 0, length: 4, analyses: [1], flags: 0 }],
      }],
      notes: [],
    });

    const db = new Database(":memory:");
    const target = sqliteTarget(db);
    const spelling = { fold: ita.fold, searchKey: ita.searchKey };
    const compress = (raw: Uint8Array) => deflateRawSync(raw, { level: 6 });
    const decompress = (raw: Uint8Array) => inflateRawSync(raw);

    await ingestCorpusCollection(target, wire1, "c1-v1", spelling, compress, decompress);
    expect(db.query<{ n: number }, []>("SELECT COUNT(*) AS n FROM dict_blocks").get()!.n).toBe(1);
    expect(db.query<{ n: number }, []>("SELECT COUNT(*) AS n FROM para_blocks").get()!.n).toBe(1);

    await ingestCorpusCollection(target, wire2, "c2-v1", spelling, compress, decompress);
    const veroRow = db.query<{ classes: string; count: number }, []>(
      "SELECT classes, count FROM lemmas WHERE lemma = 'vero' AND homograph = ''",
    ).get()!;
    expect(veroRow.classes).toBe("NOUN,ADJ");
    expect(veroRow.count).toBe(2);

    await ingestCorpusCollection(target, wire1WithoutExtras, "c1-v2", spelling, compress, decompress);
    expect(db.query<{ n: number }, []>("SELECT COUNT(*) AS n FROM dict_blocks").get()!.n).toBe(0);
    expect(db.query<{ n: number }, []>("SELECT COUNT(*) AS n FROM para_blocks").get()!.n).toBe(0);
    expect(db.query<{ v: string }, []>("SELECT v FROM meta WHERE k = 'para_codec'").get()).toBeNull();
    expect(db.query<{ v: string }, []>("SELECT v FROM meta WHERE k = 'para_cell_keys'").get()).toBeNull();
    db.close();
  });

  test("replacing a collection takes the corrected gloss and morphology but keeps a gloss the update leaves empty", async () => {
    const wire = (morph: string, veroGloss: string, amoreGloss: string) => encodeCorpusWirePack({
      meta: { readerId: "test-reader", packId: "ita", collectionId: "c1", langCode: "it", langName: "Italian", site: MINI_SITE },
      works: [makeWork("w1", "c1")],
      fold: ita.fold,
      morphs: [morph],
      lemmas: [
        ["vero", "", "", 1, veroGloss],
        ["amore", "", "", 1, amoreGloss],
      ],
      analyses: [{ lemmaId: 1, morphId: 1, src: "e", seg: null }],
      rows: [{
        workId: 1, cite: "1", continues: 0, srcText: "vero", trText: null,
        layoutJson: null, trLayoutJson: null, tokens: [{ start: 0, length: 4, analyses: [1], flags: 0 }],
      }],
      notes: [],
    });

    const db = new Database(":memory:");
    const ingest = (bytes: Uint8Array, sha: string) => ingestCorpusCollection(
      sqliteTarget(db),
      bytes,
      sha,
      { fold: ita.fold, searchKey: ita.searchKey },
      (raw) => deflateRawSync(raw, { level: 6 }),
      (raw) => inflateRawSync(raw),
    );
    await ingest(wire("NOUN", "truth", "love"), "v1");
    await ingest(wire("ADJ", "true", ""), "v2");

    expect(db.query(
      "SELECT l.lemma, l.gloss, l.upos, m.ud FROM lemmas l JOIN morphs m ON m.id = l.morph_id ORDER BY l.id",
    ).all()).toEqual([
      { lemma: "vero", gloss: "true", upos: "ADJ", ud: "ADJ" },
      { lemma: "amore", gloss: "love", upos: "ADJ", ud: "ADJ" },
    ]);
    db.close();
  });

  test("mergeParadigmLists does not collide with Object.prototype keys like Latin constructor", () => {
    const langPara: Paradigm = {
      lemma: "constructor",
      kind: "noun",
      cells: { "Nom.Sing": ["constructor"] },
      attested: {},
      source: "wiktionary",
    };
    const corpusPara: Paradigm = {
      lemma: "constructor",
      kind: "noun",
      cells: {},
      attested: { "Nom.Sing": { constructor: 2, toString: 1 } },
      source: "attested",
    };
    const merged = mergeParadigmLists([langPara], [corpusPara]);
    const counts = merged[0]!.attested["Nom.Sing"]!;
    expect(Object.entries(counts)).toEqual([["constructor", 2], ["toString", 1]]);
  });
});

/** A token for each word, at its next occurrence in `text` after the one before. */
function spans(text: string, words: [word: string, analyses?: number[], flags?: number][]): TokenSpan[] {
  let from = 0;
  return words.map(([word, analyses = [1], flags = 0]) => {
    const start = text.indexOf(word, from);
    expect(start).toBeGreaterThanOrEqual(0);
    from = start + word.length;
    return { start, length: word.length, analyses, flags };
  });
}

/** The decoded records of a hydrated database's `dict_blocks` or `para_blocks`. */
function blockRecords<T>(db: Database, table: "dict_blocks" | "para_blocks"): Map<string, T> {
  const out = new Map<string, T>();
  for (const { body } of db.query<{ body: Uint8Array }, []>(`SELECT body FROM ${table}`).all()) {
    const block = JSON.parse(new TextDecoder().decode(inflateRawSync(body))) as Record<string, T>;
    for (const [key, value] of Object.entries(block)) out.set(key, value);
  }
  return out;
}

function hydratedParadigms(db: Database): Map<string, Paradigm[]> {
  const cellKeys = JSON.parse(
    db.query<{ v: string }, []>("SELECT v FROM meta WHERE k = 'para_cell_keys'").get()!.v,
  ) as string[];
  return new Map(
    [...blockRecords<CompactParadigm[]>(db, "para_blocks")].map(
      ([fold, list]) => [fold, decodeCompactParadigmList(list, cellKeys)],
    ),
  );
}

describe("corpus and language wire round trips", () => {
  const compress = (raw: Uint8Array) => deflateRawSync(raw, { level: 6 });
  const spelling = { fold: ita.fold, searchKey: ita.searchKey };

  const texts: [text: string, words: [word: string, analyses?: number[], flags?: number][]][] = [
    // Elided words close with an apostrophe (’ or ᾽).
    ["ἀλλ’ ἐγὼ δ᾽ οὐ", [["ἀλλ’"], ["ἐγὼ"], ["δ᾽"], ["οὐ"]]],
    // Sanskrit sandhi: one written word holds several adjacent tokens.
    ["tathāpi caiva na", [["tathā"], ["pi"], ["c", [2]], ["aiva", [3]], ["na"]]],
    // Han text has no spaces, and a token may hold several characters.
    ["子曰、學而時習之。", [["子"], ["曰"], ["學"], ["而"], ["時習"], ["之"]]],
    // Hebrew: the maqaf and prefixes put several tokens inside one written word.
    ["לֹא־כֵן וּבַתּוֹרָה", [["לֹא"], ["כֵן"], ["וּ"], ["בַ"], ["תּוֹרָה"]]],
    // Tokens that are no word of the text: a dash, the inside of a word, points after the last word.
    ["amo — XIIv . .", [["amo"], ["—"], ["Iv"], [".", [2]], [".", [3]]]],
    // Astral characters: a Han ideograph beyond the BMP, Gothic, Fraktur.
    ["𠀋人 𐌰𐍄𐍄𐌰 𝔘𝔫𝔡", [["𠀋"], ["人"], ["𐌰𐍄𐍄𐌰"], ["𝔘𝔫𝔡"]]],
    ["— * —", []],
    ["", []],
    // One form with several analysis lists and flags, each returned to.
    [
      "est est est est est est est est",
      [["est", [1]], ["est", [2]], ["est", [1, 2]], ["est", [1]], ["est", [2], 1], ["est", []], ["est", [1, 2]], ["est", [2]]],
    ],
    // A zero-length token, and ids far above the next unseen one.
    ["ab", [["", [200]], ["ab", [150, 4]]]],
  ];

  const paradigms = new Map<string, Paradigm[]>([
    // Keyed by the fold of the lemma, which the wire leaves out.
    [ita.fold("Città"), [{
      lemma: "Città",
      kind: "noun",
      cells: {},
      attested: { "|s": { città: 2 }, "|p": { cittadi: 1, Città: 1 } },
      source: "attested",
    }]],
    // These Gothic letters share their high surrogate, which front coding must not split; the key is not the fold.
    ["gabaurgs", [
      {
        lemma: "𐌰𐌱",
        kind: "noun",
        label: "irregular",
        note: "from the notes",
        cells: { "Nom.Sing": ["𐌰𐌲"] },
        attested: { "Nom.Sing": { "𐌰𐌳": 1, "𐌰𐌱": 3 } },
        source: "edition",
      },
      { lemma: "x", kind: "verb", cells: {}, attested: {}, source: "another" },
    ]],
  ]);

  const input: CorpusWireInput = {
    meta: { readerId: "test-reader", packId: "ita", langCode: "it", langName: "Italian", site: MINI_SITE },
    // The middle work has no rows.
    works: [makeWork("w1", "c1"), makeWork("empty", "c1"), makeWork("w3", "c1")],
    morphs: ["VERB", "NOUN"],
    lemmas: [["sum", "", "", 1, "be, “exist”\n<i>x</i>"], ["λόγος", "2", "NOUN,VERB", 2, ""]],
    analyses: Array.from({ length: 200 }, (_, i) => ({
      lemmaId: (i % 2) + 1,
      morphId: (i % 2) + 1,
      src: (["e", "a", "w", "n"] as const)[i % 4]!,
      seg: i === 0 ? "tathā api" : null,
    })),
    rows: texts.map(([srcText, words], i) => ({
      workId: i < 5 ? 1 : 3,
      cite: `${i + 1}`,
      continues: i === 1 ? 1 : 0,
      srcText,
      trText: i === 0 ? "But I…" : i === 1 ? "" : null,
      layoutJson: i === 2 ? "[[0,1]]" : null,
      trLayoutJson: i === 0 ? "[1]" : null,
      tokens: spans(srcText, words),
    })),
    notes: [[3, "n1", "<p>note</p>"]],
    corpusDict: new Map([["selva", { entries: { toynbee: [{ head: "Selva", sections: [{ senses: [{ gloss: "wood" }] }] }] } }]]),
    corpusPara: paradigms,
    fold: ita.fold,
  };

  test("hydrates rows, tokens, lemmas, analyses, notes, dictionary and paradigms as they were encoded", async () => {
    const db = new Database(":memory:");
    await hydrateCorpusPack(sqliteTarget(db), encodeCorpusWirePack(input), spelling, compress);

    const rows = db.query<{
      work_id: number; cite: string; continues: number; src_text: string; tr_text: string | null;
      layout_json: string | null; tr_layout_json: string | null; tok_blob: Uint8Array;
    }, []>("SELECT * FROM rows ORDER BY id").all();
    expect(rows.map((r) => ({
      workId: r.work_id,
      cite: r.cite,
      continues: r.continues,
      srcText: r.src_text,
      trText: r.tr_text,
      layoutJson: r.layout_json,
      trLayoutJson: r.tr_layout_json,
      tokens: decodeTokenStream(r.tok_blob),
    }))).toEqual<unknown>(input.rows);
    expect(db.query("SELECT lemma, homograph, classes, morph_id, gloss FROM lemmas ORDER BY id").values())
      .toEqual<unknown>(input.lemmas);
    expect(db.query("SELECT lemma_id, morph_id, src, seg FROM analyses ORDER BY id").values())
      .toEqual(input.analyses.map((a) => [a.lemmaId, a.morphId, a.src, a.seg]));
    expect(db.query("SELECT work_id, key, html FROM notes").values()).toEqual<unknown>(input.notes);
    expect(blockRecords<DictHit>(db, "dict_blocks")).toEqual(new Map(input.corpusDict));
    expect(hydratedParadigms(db)).toEqual(paradigms);
    db.close();
  });

  test("refuses overlapping tokens and strings holding a NUL", () => {
    const row = input.rows[0]!;
    const overlapping = [{ start: 0, length: 4, analyses: [1], flags: 0 }, { start: 3, length: 2, analyses: [1], flags: 0 }];
    expect(() => encodeCorpusWirePack({ ...input, rows: [{ ...row, tokens: overlapping }] })).toThrow(/overlapping token/);
    expect(() => encodeCorpusWirePack({ ...input, lemmas: [["a\0b", "", "", 1, ""]] })).toThrow(/NUL/);
  });

  test("language paradigm forms that begin with a digit are not read as drop counts", async () => {
    const para: Paradigm = {
      lemma: "amare",
      kind: "verb",
      cells: {
        // Written whole, after a form sharing nothing with them.
        a: ["amo", "2amus", "1st", "12"],
        // Coded against the one before, with a suffix that begins with a digit.
        b: ["ab1", "ab2", "ab23", "ab"],
        // More characters to drop than one digit can say, and a shared high surrogate.
        c: ["antidisestablishmentarianism", "antic", "𐌰𐌱", "𐌰𐌲", "𐌰𐌲𐌰"],
      },
      attested: {},
      source: "wiktionary",
    };
    const db = new Database(":memory:");
    const wire = encodeLangWirePack({
      meta: { packId: "ita", code: "it", name: "Italian", dictionaries: [], dictEntries: 0, paradigmKeys: 1 },
      dictRecords: new Map(),
      paradigms: new Map([["amare", [para]]]),
    });
    await hydrateLangPack(sqliteTarget(db), wire, compress);
    expect(hydratedParadigms(db).get("amare")).toEqual([para]);
    db.close();
  });

  test("decodes the array forms that installed databases hold", () => {
    const installed: CompactParadigm = ["amare", "verb", 0, [0, [[2, "o"], [2, "as"], "amor"], 1, [3, "r"]], []];
    expect(decodeCompactParadigmList([installed], ["a", "b"])).toEqual([{
      lemma: "amare",
      kind: "verb",
      cells: { a: ["amo", "amas", "amor"], b: ["amor"] },
      attested: {},
      source: "wiktionary",
    }]);
  });
});
