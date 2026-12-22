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
  ensureUserDbSchema,
  PACK_SCHEMA_VERSION,
  pushVarint,
  readVarint,
  type PackedSiteMeta,
  type PackedWorkMeta,
} from "./pack-codec";
import {
  decodeWireContainer,
  encodeCorpusWirePack,
  encodeLangWirePack,
  encodeWireContainer,
  hydrateCorpusPack,
  hydrateLangPack,
  ingestCorpusCollection,
  mergeParadigmLists,
  WIRE_KIND_CORPUS,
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
    // Valid CRPK header (version 3, kind 1), section count 1, nameLen 50, only 3 bytes left.
    const badName = Uint8Array.from([0x43, 0x52, 0x50, 0x4b, 3, WIRE_KIND_CORPUS, 1, 50, 0x61, 0x62, 0x63]);
    expect(() => decodeWireContainer(badName)).toThrow(/Truncated wire section name/);

    // Crafted huge nameLen near MAX_SAFE_INTEGER does not overflow pos + nameLen.
    const hugeName: number[] = [0x43, 0x52, 0x50, 0x4b, 3, WIRE_KIND_CORPUS, 1];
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
