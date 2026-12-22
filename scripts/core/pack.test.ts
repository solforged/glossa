import { Database } from "bun:sqlite";
import { afterAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { paradigmHtml as angParadigmHtml } from "../../packs/ang/tables";
import { pack as ara } from "../../packs/ara";
import { pack as ita } from "../../packs/ita";
import { pack as lat } from "../../packs/lat";
import { paradigmHtml as latParadigmHtml } from "../../packs/lat/tables";
import { pack as lzh } from "../../packs/lzh";
import { pack as non } from "../../packs/non";
import { pack as san } from "../../packs/san";
import { loadBuiltWorks, parsePackArgs } from "../pack";
import { buildFtsQuery } from "../../app/src/study";
import type { DictHit } from "../../src/lib/dict";
import {
  buildCompressedBlocks,
  compareCodePoints,
  decodeIdList,
  decodePostings,
  decodeRowSource,
  decodeRowTranslations,
  decodeTokenStream,
  encodeIdList,
  encodePostings,
  encodeRowSource,
  encodeRowTranslations,
  encodeTokenStream,
  ensureUserDbSchema,
  extractTokenExcerpt,
  findBlockKey,
  hydrateCatalogWorks,
  migrateMovedCorpora,
  pushVarint,
  readVarint,
  rowSearchSource,
  rowSearchSourceFromSpans,
  UNIT_SEP,
  type PackedWorkMeta,
  type TokenSpan,
} from "../../src/lib/pack-codec";
import {
  decodeCompactParadigmList,
  decodeWireContainer,
  encodeCompactParadigms,
  encodeCorpusWirePack,
  encodeWireContainer,
  hydrateCorpusPack,
  hydrateLangPack,
  ingestCorpusCollection,
  isWirePack,
  mergeParadigmLists,
  removeCorpusCollection,
  WIRE_KIND_CORPUS,
  type CompactParadigm,
} from "../../src/lib/pack-wire";
import type { Paradigm } from "../../src/lib/paradigm";
import type { ReaderSite } from "../../src/sites/types";
import { Concordance, Outputs } from "./outputs";
import {
  buildCorpusPack,
  buildCorpusWirePack,
  buildLangPack,
  buildLangWirePack,
  bunSqlTarget,
  compressPackFile,
  corpusDictionaryIds,
  inflateBlock,
  mergeDictRecords,
  mergeParadigmRecords,
  readRowHashes,
  rowChanges,
  sliceCollectionData,
  splitDictRecords,
  splitParadigmRecords,
  USER_DB_SCHEMA,
  type RowHashes,
  writePackCatalog,
  writeWirePackFile,
} from "./pack";
import type { LemmaStat, Row, SourceUnit, TextUnit, Work } from "./types";

const tempDirs: string[] = [];
async function makeTmp(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "classics-pack-test-"));
  tempDirs.push(dir);
  return dir;
}

afterAll(async () => {
  await Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

// ---------------------------------------------------------------------------------------------------------------
// Binary codecs

describe("varint and binary stream codecs", () => {
  test("round-trips varints across byte boundaries including large safe integers", () => {
    const values = [0, 1, 127, 128, 129, 16_383, 16_384, 2_097_151, 2_097_152, 2 ** 32 + 7, 2 ** 45 + 12345];
    const buf: number[] = [];
    for (const v of values) pushVarint(buf, v);
    const bytes = Uint8Array.from(buf);
    const decoded: number[] = [];
    let pos = 0;
    while (pos < bytes.length) {
      let v: number;
      [v, pos] = readVarint(bytes, pos);
      decoded.push(v);
    }
    expect(decoded).toEqual(values);
  });

  test("round-trips token streams with single, multi-word, empty, and flagged tokens", () => {
    const tokens: TokenSpan[] = [
      { start: 0, length: 5, analyses: [1], flags: 0 },
      { start: 6, length: 3, analyses: [2, 3, 4], flags: 0 }, // clitic / sandhi cluster
      { start: 10, length: 4, analyses: [], flags: 0 },       // unanalysed token
      { start: 15, length: 6, analyses: [999], flags: 1 },    // editorially supplied
      { start: 22, length: 2, analyses: [5, 6], flags: 1 },   // supplied + multi-analysis
    ];
    const blob = encodeTokenStream(tokens);
    expect(decodeTokenStream(blob)).toEqual(tokens);
  });

  test("round-trips postings and sorted id lists", () => {
    const postings = [
      { rowId: 1, tokIdx: 0, probable: false },
      { rowId: 1, tokIdx: 7, probable: true },
      { rowId: 42, tokIdx: 3, probable: false },
      { rowId: 1000, tokIdx: 250, probable: true },
    ];
    expect(decodePostings(encodePostings(postings))).toEqual(postings);
    expect(decodePostings(encodePostings(postings), 2)).toEqual(postings.slice(0, 2));

    const ids = [1, 2, 19, 128, 5000, 5001];
    expect(decodeIdList(encodeIdList(ids))).toEqual(ids);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Row source & translation layouts

describe("row source and translation encoding", () => {
  test("uses null layout fast-path for a single plain prose unit", () => {
    const units: SourceUnit[] = [{
      key: "p1",
      kind: "prose",
      lines: [[["Tutti", [10]], " ", ["gli", [11]], " ", ["Stati", [12]], "."]],
    }];
    const enc = encodeRowSource(units, (id) => id);
    expect(enc.layoutJson).toBeNull();
    expect(enc.text).toBe("Tutti gli Stati.");
    expect(decodeRowSource(enc.text, enc.tokBlob, enc.layoutJson)).toEqual([
      { kind: "prose", lines: units[0]!.lines },
    ]);
  });

  test("keeps contextual glosses on their own token across lines and units", () => {
    const units: SourceUnit[] = [
      { key: "p1", kind: "prose", lines: [[["hat", [0]]], [["hat", [0], 1, "owes"]]] },
      { key: "p2", kind: "prose", lines: [[["hat", [0], 0, "holds"], " ", ["hat", [0]]]] },
    ];
    const enc = encodeRowSource(units, (id) => id);
    expect(enc.text).toBe(`hat\nhat${UNIT_SEP}hat hat`);
    expect(decodeTokenStream(enc.tokBlob).map((t) => t.flags)).toEqual([0, 1, 0, 0]);
    expect(decodeRowSource(enc.text, enc.tokBlob, enc.layoutJson).map((u) => u.lines)).toEqual(units.map((u) => u.lines));
  });

  test("round-trips figure units on source and translation sides, keeping the image out of the row text", () => {
    const figure = { src: "data:image/png;base64,iVBORw==", alt: "Diagram: two black circles joined by a line." };
    const enc = encodeRowSource([{ key: "f1", kind: "figure", lines: [], figure: { ...figure, alt: "" } }], (id) => id);
    expect(enc.text).toBe("");
    expect(decodeRowSource(enc.text, enc.tokBlob, enc.layoutJson)).toEqual([
      { kind: "figure", lines: [], figure: { ...figure, alt: "" } },
    ]);
    const tr = encodeRowTranslations([[{ key: "f1", kind: "figure", lines: [], figure }]]);
    expect(tr.trText).toBe("");
    expect(decodeRowTranslations(tr.trText, tr.trLayoutJson, 1)).toEqual([[{ kind: "figure", lines: [], figure }]]);
  });

  test("losslessly encodes Genesis empty-line heading + stanza, epic firstLine, speaker, hemistichs, and empty sides", () => {
    // Genesis-style row: empty head with label + stanza with label
    const genesisUnits: SourceUnit[] = [
      { key: "c1", kind: "head", label: "1", lines: [] },
      { key: "v1", kind: "stanza", label: "1", lines: [[["בְּרֵאשִׁית", [1, 2]], " ", ["בָּרָא", [3]]]] },
    ];
    const gEnc = encodeRowSource(genesisUnits, (id) => id);
    expect(decodeRowSource(gEnc.text, gEnc.tokBlob, gEnc.layoutJson)).toEqual([
      { kind: "head", label: "1", lines: [] },
      { kind: "stanza", label: "1", lines: genesisUnits[1]!.lines },
    ]);

    // Epic stichic verse with firstLine + supplied word + multi-line excerpt citation
    const epicUnits: SourceUnit[] = [{
      key: "aen-1",
      kind: "stanza",
      firstLine: 10,
      lines: [
        [["Arma", [1]], " ", ["virumque", [2, 3]], " ", ["cano", [4]]],
        [["Troiae", [5], 1], " ", ["qui", [6]], " ", ["primus", [7]]],
      ],
    }];
    const eEnc = encodeRowSource(epicUnits, (id) => id);
    expect(decodeRowSource(eEnc.text, eEnc.tokBlob, eEnc.layoutJson)).toEqual([
      { kind: "stanza", firstLine: 10, lines: epicUnits[0]!.lines },
    ]);
    // Token index 4 is "primus" on line index 1 -> citation 1.11 (firstLine 10 + 1)
    const ex = extractTokenExcerpt("1.10", eEnc.text, eEnc.layoutJson, eEnc.tokens[5]!);
    expect(ex).toEqual({ cite: "1.11", before: "Troiae qui ", match: "primus", after: "" });

    // Dialogue speaker & Arabic hemistichs
    const dialogueUnits: SourceUnit[] = [
      { key: "d1", kind: "prose", speaker: "Fabrizio", lines: [[["Io", [1]], " ", ["dico", [2]]]] },
      { key: "v2", kind: "stanza", hemistichs: true, lines: [[["بيت", [3]], " ... ", ["شعر", [4]]]] },
    ];
    const dEnc = encodeRowSource(dialogueUnits, (id) => id);
    expect(decodeRowSource(dEnc.text, dEnc.tokBlob, dEnc.layoutJson)).toEqual([
      { kind: "prose", speaker: "Fabrizio", lines: dialogueUnits[0]!.lines },
      { kind: "stanza", hemistichs: true, lines: dialogueUnits[1]!.lines },
    ]);

    // Empty source side (missing Old English Mark verses)
    const emptyEnc = encodeRowSource([], (id) => id);
    expect(decodeRowSource(emptyEnc.text, emptyEnc.tokBlob, emptyEnc.layoutJson)).toEqual([]);
  });

  test("round-trips 0, 1, and 2 translation sides with notes, stichic, speaker, and empty headings", () => {
    // 0 sides (source-only work like Háttatal)
    const none = encodeRowTranslations([]);
    expect(none).toEqual({ trText: null, trLayoutJson: null });
    expect(decodeRowTranslations(none.trText, none.trLayoutJson, 0)).toEqual([]);

    // 1 plain prose side -> null layout fast path
    const plain: TextUnit[] = [{ key: "e1", kind: "prose", lines: ["In the beginning."] }];
    const pEnc = encodeRowTranslations([plain]);
    expect(pEnc.trLayoutJson).toBeNull();
    expect(decodeRowTranslations(pEnc.trText, pEnc.trLayoutJson, 1)).toEqual([[{ kind: "prose", lines: ["In the beginning."] }]]);

    // 2 sides with rich metadata
    const side1: TextUnit[] = [
      { key: "h1", kind: "head", label: "1", lines: [] },
      { key: "s1", kind: "stanza", label: "1", stichic: true, speaker: "Cosimo", lines: ["Line one", "Line two"], notes: ["n1"] },
    ];
    const side2: TextUnit[] = [{ key: "f1", kind: "prose", lines: ["Traduction française."] }];
    const multi = encodeRowTranslations([side1, side2]);
    expect(decodeRowTranslations(multi.trText, multi.trLayoutJson, 2)).toEqual([
      [
        { kind: "head", label: "1", lines: [] },
        { kind: "stanza", label: "1", stichic: true, speaker: "Cosimo", lines: ["Line one", "Line two"], notes: ["n1"] },
      ],
      [{ kind: "prose", lines: ["Traduction française."] }],
    ]);

    // Intra-line newlines (as in Brodeur's Prose Edda stanzas) collapse to spaces like HTML
    const wrapped = encodeRowTranslations([[{ key: "c2.s4", kind: "stanza", lines: ["ere one goes out\nShould one scan:"] }]]);
    expect(decodeRowTranslations(wrapped.trText, wrapped.trLayoutJson, 1)).toEqual([
      [{ kind: "stanza", lines: ["ere one goes out Should one scan:"] }],
    ]);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Code-point sorting & SQLite BINARY collation compatibility

describe("dictionary block sorting and SQLite BINARY lookup", () => {
  test("matches SQLite BINARY collation across BMP and supplementary Unicode planes", () => {
    // U+20000 (CJK Ext B) has UTF-16 lead surrogate 0xD840 < 0xFF01, but UTF-8 0xF0 > 0xEF!
    const keys = ["\u{20000}", "\uff01", "α", "π", "ἀ", "علم", "þórr", "a"];
    const records: [string, { v: string }][] = keys.map((k) => [k, { v: k }]);
    const blocks = buildCompressedBlocks(records, (raw) => deflateRawSync(raw, { level: 9 }), 20);
    // Verify blocks are strictly ascending in code-point order
    for (let i = 1; i < blocks.length; i++) {
      expect(compareCodePoints(blocks[i - 1]!.firstFold, blocks[i]!.firstFold)).toBeLessThan(0);
    }

    const db = new Database(":memory:");
    db.run("CREATE TABLE dict_blocks (first_fold TEXT PRIMARY KEY, body BLOB NOT NULL) WITHOUT ROWID");
    const ins = db.prepare("INSERT INTO dict_blocks VALUES (?, ?)");
    for (const b of blocks) ins.run(b.firstFold, b.body);
    const lookup = db.prepare<{ body: Uint8Array }, [string]>(
      "SELECT body FROM dict_blocks WHERE first_fold <= ? ORDER BY first_fold DESC LIMIT 1",
    );
    for (const k of keys) {
      const row = lookup.get(k);
      expect(row).toBeDefined();
      const map = inflateBlock<{ v: string }>(row!.body);
      expect(map[k]).toEqual({ v: k });
    }
    db.close();
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Dict splitting & cross-reader merging

describe("dictionary and paradigm splitting & merging", () => {
  test("splits corpus proper-name dictionaries from language dictionaries and merges across readers", () => {
    const corpusIds = corpusDictionaryIds(ita);
    expect(corpusIds).toContain("toynbee");
    expect(corpusIds).not.toContain("wikt");

    const danteDict = new Map<string, DictHit>([
      ["amore", { entries: { wikt: [{ head: "amore", sections: [{ senses: [{ gloss: "love" }] }] }] } }],
      ["virgilio", {
        entries: {
          wikt: [{ head: "Virgilio", sections: [{ senses: [{ gloss: "Virgil" }] }] }],
          toynbee: [{ head: "Virgilio", works: ["inferno-1"], sections: [{ senses: [{ gloss: "Roman poet" }] }] }],
        },
      }],
    ]);
    const machiavelliDict = new Map<string, DictHit>([
      ["amore", { entries: { wikt: [{ head: "amore", sections: [{ senses: [{ gloss: "love" }] }] }] } }],
      ["principe", { entries: { wikt: [{ head: "principe", sections: [{ senses: [{ gloss: "prince" }] }] }] } }],
    ]);

    const dSplit = splitDictRecords(danteDict, corpusIds);
    const mSplit = splitDictRecords(machiavelliDict, corpusIds);

    expect([...dSplit.corpusRecords.keys()]).toEqual(["virgilio"]);
    expect(dSplit.corpusRecords.get("virgilio")!.entries.wikt).toBeUndefined();
    expect(dSplit.langRecords.get("virgilio")!.entries.toynbee).toBeUndefined();

    const merged = new Map<string, DictHit>();
    mergeDictRecords(merged, dSplit.langRecords);
    mergeDictRecords(merged, mSplit.langRecords);
    expect([...merged.keys()].sort()).toEqual(["amore", "principe", "virgilio"]);
    // "amore" should not duplicate its Wiktionary article across Dante + Machiavelli
    expect(merged.get("amore")!.entries.wikt).toHaveLength(1);
  });

  test("keeps distinct senses of a shared headword and orders lowercase headwords before capitalized ones", () => {
    const hit = (gloss: string) => new Map<string, DictHit>([["ordo", { entries: {
      latin: [{ head: "ordo", sections: [{ senses: [{ gloss }] }] }],
    } }]]);
    const merged = new Map<string, DictHit>();
    for (const gloss of ["rank", "order", "rank", "order"]) mergeDictRecords(merged, hit(gloss));
    expect(merged.get("ordo")!.entries.latin!.map((a) => a.sections[0]!.senses![0]!.gloss)).toEqual(["rank", "order"]);

    // Common lowercase headword always stays before capitalized proper noun regardless of merge order.
    const common = new Map<string, DictHit>([["правда", { entries: { wikt: [{ head: "правда", sections: [{ senses: [{ gloss: "truth" }] }] }] } }]]);
    const proper = new Map<string, DictHit>([["правда", { entries: { wikt: [{ head: "Правда", sections: [{ senses: [{ gloss: "Pravda" }] }] }] } }]]);
    const ab = new Map<string, DictHit>();
    mergeDictRecords(ab, common);
    mergeDictRecords(ab, proper);
    const ba = new Map<string, DictHit>();
    mergeDictRecords(ba, proper);
    mergeDictRecords(ba, common);
    expect(ab.get("правда")!.entries.wikt!.map((a) => a.head)).toEqual(["правда", "Правда"]);
    expect(ab.get("правда")).toEqual(ba.get("правда"));
  });

  test("merges paradigms losslessly across sources, extra cells, and variant forms", () => {
    const wiktDante: Paradigm = {
      lemma: "patire",
      kind: "verb",
      label: "3rd conjugation",
      cells: { "|inf": ["patire"], "|p": ["moto"] },
      attested: { "|inf": { patire: 3 } },
      source: "wiktionary",
    };
    const wiktMach: Paradigm = {
      lemma: "patire",
      kind: "verb",
      cells: { "|inf": ["patire"], "|ppres": ["patente"], "|p": ["moti"] },
      attested: { "|inf": { patire: 5 }, "|ppres": { patente: 1 } },
      source: "wiktionary",
    };
    const edOnly: Paradigm = {
      lemma: "caesar",
      kind: "noun",
      cells: {},
      attested: { "Nom.Sing": { Caesar: 2 } },
      source: "edition",
    };
    const wiktFull: Paradigm = {
      lemma: "caesar",
      kind: "noun",
      label: "3rd declension",
      cells: { "Nom.Sing": ["Caesar"], "Gen.Sing": ["Caesaris"] },
      attested: { "Gen.Sing": { Caesaris: 4 } },
      source: "wiktionary",
    };

    const merged = new Map<string, Paradigm[]>();
    mergeParadigmRecords(merged, new Map([["patire", [wiktDante]], ["caesar", [edOnly]]]));
    mergeParadigmRecords(merged, new Map([["patire", [wiktMach]], ["caesar", [wiktFull]]]));

    const patire = merged.get("patire")![0]!;
    expect(patire.attested["|inf"]!.patire).toBe(8);
    expect(patire.cells["|ppres"]).toEqual(["patente"]);
    expect(patire.cells["|p"]).toEqual(["moto", "moti"]);
    expect(patire.label).toBe("3rd conjugation");

    // Promoting edition -> wiktionary produces the same record in either merge order.
    const reversed = new Map<string, Paradigm[]>();
    mergeParadigmRecords(reversed, new Map([["caesar", [wiktFull]]]));
    mergeParadigmRecords(reversed, new Map([["caesar", [edOnly]]]));

    const caesar = merged.get("caesar")![0]!;
    expect(caesar.source).toBe("wiktionary");
    expect(caesar.label).toBe("3rd declension");
    expect(caesar.cells["Gen.Sing"]).toEqual(["Caesaris"]);
    expect(caesar.attested["Nom.Sing"]!.Caesar).toBe(2);
    expect(caesar.attested["Gen.Sing"]!.Caesaris).toBe(4);
    expect(merged.get("caesar")).toEqual(reversed.get("caesar"));
  });

  test("preserves primary-first paradigm form order and sorts attested forms by descending frequency", () => {
    const wiktIl: Paradigm = {
      lemma: "il",
      kind: "det",
      cells: { "|ms": ["il", "lo", "l'"], "|mp": ["i", "gli"] },
      attested: { "|mp": { gli: 2, i: 10, li: 2 } },
      source: "wiktionary",
    };
    // Single-reader pack must preserve primary-first form ordering (never sort ["i", "gli"] -> ["gli", "i"]).
    const single = new Map<string, Paradigm[]>();
    mergeParadigmRecords(single, new Map([["il", [wiktIl]]]));
    expect(single.get("il")![0]!.cells["|ms"]).toEqual(["il", "lo", "l'"]);
    expect(single.get("il")![0]!.cells["|mp"]).toEqual(["i", "gli"]);
    expect(Object.keys(single.get("il")![0]!.attested["|mp"]!)).toEqual(["i", "gli", "li"]);

    // Merging with an edition variant preserves Wiktionary's primary-first forms in either order.
    const edIl: Paradigm = {
      lemma: "il",
      kind: "det",
      cells: { "|mp": ["z-variant", "a-variant", "i"] },
      attested: { "|mp": { li: 5, gli: 5 } },
      source: "edition",
    };
    const m1 = new Map<string, Paradigm[]>();
    mergeParadigmRecords(m1, new Map([["il", [wiktIl]]]));
    mergeParadigmRecords(m1, new Map([["il", [edIl]]]));
    const m2 = new Map<string, Paradigm[]>();
    mergeParadigmRecords(m2, new Map([["il", [edIl]]]));
    mergeParadigmRecords(m2, new Map([["il", [wiktIl]]]));

    expect(m1.get("il")).toEqual(m2.get("il"));
    expect(m1.get("il")![0]!.cells["|mp"]).toEqual(["i", "gli", "z-variant", "a-variant"]);
    expect(Object.keys(m1.get("il")![0]!.attested["|mp"]!)).toEqual(["i", "gli", "li"]);
    expect(m1.get("il")![0]!.attested["|mp"]).toEqual({ i: 10, gli: 7, li: 7 });

    // Same-tier merge preserves primary-first order and deduplicates incoming forms in order.
    const wiktShort: Paradigm = {
      lemma: "il",
      kind: "det",
      cells: { "|ms": ["lo", "el"] },
      attested: {},
      source: "wiktionary",
    };
    const p1 = new Map<string, Paradigm[]>();
    mergeParadigmRecords(p1, new Map([["il", [wiktIl]]]));
    mergeParadigmRecords(p1, new Map([["il", [wiktShort]]]));
    expect(p1.get("il")![0]!.cells["|ms"]).toEqual(["il", "lo", "l'", "el"]);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// End-to-end SQLite corpus + lang + user ATTACH pack test

describe("buildCorpusPack, buildLangPack, and ATTACH queries", () => {
  test("packs homographs, uncapped >400 postings, duplicate note keys, CJK/Arabic FTS5, and joins user.db", async () => {
    const dir = await makeTmp();

    const miniSite: ReaderSite = {
      id: "mini-edda",
      name: "Mini Edda",
      shortName: "Mini Edda",
      eyebrow: "Test",
      lede: "",
      credits: "",
      corpus: "Mini Edda",
      searchHint: "",
      searchPlaceholder: "",
      countNote: "",
      sides: [
        { id: "non", role: "source", label: "Old Norse" },
        { id: "en", role: "translation", label: "English", lang: "en" },
      ],
      collections: [{ id: "poetic", title: "Poetic" }],
      groups: ["Poems"],
      works: [
        {
          slug: "w1", abbr: "W1", title: "Work 1", english: "First", summary: "",
          collection: "poetic", group: "Poems", levels: [{ name: "Stanza" }], sources: { non: "Ed", en: "Tr" },
        },
        {
          slug: "w2", abbr: "W2", title: "Work 2", english: "Second", summary: "",
          collection: "poetic", group: "Poems", levels: [{ name: "Stanza" }], sources: { non: "Ed", en: "Tr" },
        },
      ],
      sourceNotes: {},
    };

    // Build >420 occurrences of "vit" (NOUN) + 3 of "vit" (PRON) + an ambiguous candidate straddling both homographs
    // + a candidate-only lemma ("gandr") that never wins a concordance entry.
    const w1Rows: Row[] = [];
    for (let i = 1; i <= 420; i++) {
      w1Rows.push({
        id: String(i),
        sides: {
          non: [{ key: `s${i}`, kind: "stanza", label: String(i), lines: [[["vit", [0]], " ", ["vildu", [1, 2]]]] }],
          en: [{ key: `e${i}`, kind: "stanza", lines: [`wisdom ${i}`], ...(i === 1 ? { notes: ["n1"] } : {}) }],
        },
      });
    }
    const w1: Work = {
      slug: "w1",
      rows: w1Rows,
      analyses: [
        ["vit", "NOUN Case=Nom|Number=Sing", "e"],
        ["vilja", "VERB Mood=Ind|Number=Sing|Person=2|Tense=Past", "e", "vild"],
        ["þú", "PRON Case=Nom|Number=Sing", "e", "u"],
      ],
      notes: { n1: "<p>Work 1 note</p>" },
      intro: ["Work 1 intro"],
    };

    const w2: Work = {
      slug: "w2",
      rows: [{
        id: "1",
        sides: {
          non: [{
            key: "s1", kind: "prose", lines: [[
              ["vit", [0]], " ",        // PRON edition -> homograph "pron"
              ["vit", [1, 2]], " ",     // candidate straddling NOUN + PRON -> skipped by concordance!
              ["gandr", [3, 4]],        // ambiguous between 2 lemmas -> candidate-only (count=0)
            ]],
          }],
          en: [{ key: "e1", kind: "prose", lines: ["we two"], notes: ["n1"] }], // same note key "n1" in w2!
        },
      }],
      analyses: [
        ["vit", "PRON Case=Nom|Number=Dual", "e"],
        ["vit", "NOUN Case=Nom|Number=Sing", "a"],
        ["vit", "PRON Case=Nom|Number=Dual", "a"],
        ["gandr", "NOUN Case=Nom|Number=Sing", "a"],
        ["gandr2", "NOUN Case=Nom|Number=Sing", "a"],
      ],
      notes: { n1: "<p>Work 2 note</p>" },
    };

    // Run real Concordance (same logic as every corpora/*/build.ts) to generate authoritative lexicon metadata!
    const conc = new Concordance(miniSite.sides);
    conc.addWork(w1.slug, w1.rows, w1.analyses);
    conc.addWork(w2.slug, w2.rows, w2.analyses);
    const lexiconPath = join(dir, "lexicon.json");
    const fakeOutputs = { data: dir, public: dir, glosses: async () => ({}) } as unknown as Outputs;
    await conc.write(
      fakeOutputs,
      (lemma, morph) => (lemma === "vit" ? (morph.startsWith("PRON") ? "we two" : "wisdom") : "want"),
      (lemma, morph) => (lemma === "vit" ? (morph.startsWith("PRON") ? "pron" : "noun") : ""),
    );
    const lexicon = (await Bun.file(lexiconPath).json()) as LemmaStat[];
    const vitNoun = lexicon.find((l) => l.lemma === "vit" && !l.homograph)!;
    expect(vitNoun.count).toBe(420);

    // Corpus + Lang packs
    const allDict = new Map<string, DictHit>([
      ["vit", {
        entries: {
          zoega: [{ head: "vit", sections: [{ senses: [{ gloss: "<i>wisdom</i>" }] }] }],
          bellows: [{ head: "Vit", sections: [{ senses: [{ gloss: "Test name" }] }] }],
        },
      }],
    ]);
    const { langRecords, corpusRecords } = splitDictRecords(allDict, corpusDictionaryIds(non));

    const corpusPath = join(dir, "corpus-mini-edda.db");
    const langPath = join(dir, "lang-non.db");
    const corpusStats = await buildCorpusPack({
      site: miniSite, pack: non, works: [w1, w2], lexicon, corpusDict: corpusRecords, outPath: corpusPath,
    });
    const langStats = await buildLangPack({
      packId: "non", pack: non, dictRecords: langRecords, outPath: langPath,
    });
    const wire = await compressPackFile(corpusPath);

    expect(corpusStats.works).toBe(2);
    expect(corpusStats.rows).toBe(421);
    expect(corpusStats.dictBlocks).toBe(1);
    expect(langStats.dictBlocks).toBe(1);
    expect(wire.zstBytes).toBeLessThan(wire.bytes);

    // Open user.db and ATTACH both packs — verify every query works seamlessly!
    const userDb = new Database(":memory:");
    userDb.exec(USER_DB_SCHEMA);
    userDb.run(`ATTACH '${corpusPath.replace(/'/g, "''")}' AS corpus`);
    userDb.run(`ATTACH '${langPath.replace(/'/g, "''")}' AS lang`);

    // 1. Uncapped concordance: ALL 420 occurrences of vit (NOUN) are stored, not capped at 400!
    const vitRow = userDb.query<{ id: number; count: number }, []>(
      "SELECT id, count FROM corpus.lemmas WHERE lemma = 'vit' AND homograph = ''",
    ).get()!;
    expect(vitRow.count).toBe(420);
    const pRow = userDb.query<{ count: number; postings: Uint8Array }, [number]>(
      "SELECT count, postings FROM corpus.lemma_postings WHERE lemma_id = ?",
    ).get(vitRow.id)!;
    expect(pRow.count).toBe(420);
    expect(decodePostings(pRow.postings)).toHaveLength(420);

    // 2. Candidate-only lemma ("gandr") exists in corpus.lemmas with count = 0
    const gandr = userDb.query<{ count: number }, []>("SELECT count FROM corpus.lemmas WHERE lemma = 'gandr'").get()!;
    expect(gandr.count).toBe(0);

    // 3. Duplicate note keys across w1 & w2 both survive
    const notes = userDb.query<{ work_id: number; html: string }, []>("SELECT work_id, html FROM corpus.notes ORDER BY work_id").all();
    expect(notes).toEqual([
      { work_id: 1, html: "<p>Work 1 note</p>" },
      { work_id: 2, html: "<p>Work 2 note</p>" },
    ]);

    // 4. FTS5 finds segmented enclitic ("vild u" -> "vildu") and English
    const segHits = userDb.query<{ rowid: number }, []>("SELECT rowid FROM corpus.rows_fts WHERE src MATCH 'vild' LIMIT 5").all();
    expect(segHits).toHaveLength(5);

    // 5. Dictionary lookup across BOTH lang.dict_blocks (zoega) and corpus.dict_blocks (bellows)
    const langBlock = userDb.query<{ body: Uint8Array }, [string]>(
      "SELECT body FROM lang.dict_blocks WHERE first_fold <= ? ORDER BY first_fold DESC LIMIT 1",
    ).get("vit")!;
    const corpusBlock = userDb.query<{ body: Uint8Array }, [string]>(
      "SELECT body FROM corpus.dict_blocks WHERE first_fold <= ? ORDER BY first_fold DESC LIMIT 1",
    ).get("vit")!;
    expect(inflateBlock<DictHit>(langBlock.body)["vit"]!.entries.zoega).toHaveLength(1);
    expect(inflateBlock<DictHit>(corpusBlock.body)["vit"]!.entries.bellows).toHaveLength(1);

    // 6. User vocab joins against corpus.lemmas by stable natural key (lang, lemma, homograph)
    userDb.run("INSERT INTO vocab (lang, lemma, homograph, status, updated_at) VALUES ('non', 'vit', '', 3, 1000)");
    const knownIds = new Set(
      userDb.query<{ id: number }, []>(
        "SELECT l.id FROM corpus.lemmas l JOIN main.vocab v ON v.lang = 'non' AND v.lemma = l.lemma AND v.homograph = l.homograph WHERE v.status = 3",
      ).all().map((r) => r.id),
    );
    expect(knownIds.has(vitRow.id)).toBe(true);
    const firstRowBlob = userDb.query<{ lemmas_blob: Uint8Array }, []>("SELECT lemmas_blob FROM corpus.rows WHERE id = 1").get()!.lemmas_blob;
    const rowLids = decodeIdList(firstRowBlob);
    expect(rowLids).toContain(vitRow.id);

    // 7. On a multi-row corpus, SQLite uses idx_rows_work_cite for (work_id, cite) lookups.
    const rowPlan = userDb.query<{ detail: string }, []>(
      "EXPLAIN QUERY PLAN SELECT ord, cite FROM corpus.rows WHERE work_id = 1 AND cite = '42'",
    ).all();
    expect(rowPlan.some((r) => r.detail.includes("idx_rows_work_cite"))).toBe(true);
    userDb.close();
  });

  test("indexes Classical Chinese (no spaces) and Arabic (folded vowels/hamza) cleanly in FTS5", async () => {
    const dir = await makeTmp();

    // Classical Chinese: no whitespace between characters
    const lzhSite: ReaderSite = {
      id: "mini-lzh", name: "Mini LZH", shortName: "LZH",
      eyebrow: "", lede: "", credits: "", corpus: "", searchHint: "", searchPlaceholder: "", countNote: "",
      sides: [{ id: "lzh", role: "source", label: "Chinese" }, { id: "en", role: "translation", label: "English", lang: "en" }],
      collections: [{ id: "c", title: "C" }], groups: ["G"],
      works: [{ slug: "b1", abbr: "B1", title: "B1", english: "B1", summary: "", collection: "c", group: "G", levels: [{ name: "Ch" }], sources: { lzh: "", en: "" } }],
      sourceNotes: {},
    };
    const lzhWork: Work = {
      slug: "b1",
      rows: [{
        id: "1",
        sides: {
          lzh: [{ key: "k1", kind: "stanza", lines: [[["學", [0]], ["而", [1]], ["時", [2]], ["習", [3]], ["之", [4]], "。"]] }],
          en: [{ key: "e1", kind: "prose", lines: ["To learn and practice in due time."] }],
        },
      }],
      analyses: [["學", "VERB", "e"], ["而", "CCONJ", "e"], ["時", "ADV", "e"], ["習", "VERB", "e"], ["之", "PRON", "e"]],
      notes: {},
    };
    const lzhLex: LemmaStat[] = ["學", "而", "時", "習", "之"].map((lemma, i) => ({
      lemma, morph: lzhWork.analyses[i]![1], count: 1, works: { b1: 1 }, gloss: "",
    }));
    const lzhDbPath = join(dir, "corpus-mini-lzh.db");
    await buildCorpusPack({ site: lzhSite, pack: lzh, works: [lzhWork], lexicon: lzhLex, outPath: lzhDbPath });

    const lzhDb = new Database(lzhDbPath, { readonly: true });
    // Phrase search on CJK characters works cleanly with space-separated Han FTS tokens
    expect(lzhDb.query("SELECT rowid FROM rows_fts WHERE src MATCH '\"時 習\"'").all()).toHaveLength(1);
    lzhDb.close();

    // Arabic: unvocalized surface + vocalized clitic segments
    const araSite: ReaderSite = {
      id: "mini-ara", name: "Mini ARA", shortName: "ARA",
      eyebrow: "", lede: "", credits: "", corpus: "", searchHint: "", searchPlaceholder: "", countNote: "",
      sides: [{ id: "ar", role: "source", label: "Arabic" }, { id: "en", role: "translation", label: "English", lang: "en" }],
      collections: [{ id: "c", title: "C" }], groups: ["G"],
      works: [{ slug: "p", abbr: "P", title: "P", english: "P", summary: "", collection: "c", group: "G", levels: [{ name: "Par" }], sources: { ar: "", en: "" } }],
      sourceNotes: {},
    };
    const araWork: Work = {
      slug: "p",
      rows: [{
        id: "1",
        continues: true,
        sides: {
          ar: [{ key: "a1", kind: "prose", lines: [[["وبالعلم", [0, 1, 2]], " ", ["العصبية", [3]]]] }],
          en: [{ key: "e1", kind: "prose", lines: ["And by knowledge, group feeling."] }],
        },
      }],
      analyses: [
        ["وَ", "CCONJ", "e", "وَ"],
        ["بِ", "ADP", "e", "بِ"],
        ["عِلْم", "NOUN", "e", "العِلْمِ"],
        ["عَصَبِيَّة", "NOUN", "e", "العَصَبِيَّةِ"],
      ],
      notes: {},
    };
    const araLex: LemmaStat[] = araWork.analyses.map((a) => ({
      lemma: a[0], morph: a[1], count: 1, works: { p: 1 }, gloss: "",
    }));
    const araDbPath = join(dir, "corpus-mini-ara.db");
    await buildCorpusPack({ site: araSite, pack: ara, works: [araWork], lexicon: araLex, outPath: araDbPath });

    const araDb = new Database(araDbPath, { readonly: true });
    // Search for folded "العلم" matches segmented clitic cluster "وبالعلم" and "العصبيه" matches "العصبية"!
    expect(araDb.query("SELECT rowid FROM rows_fts WHERE src MATCH ?").all(ara.searchKey("العلم"))).toHaveLength(1);
    expect(araDb.query("SELECT rowid FROM rows_fts WHERE src MATCH ?").all(ara.searchKey("العصبيه"))).toHaveLength(1);
    expect(araDb.query<{ continues: number }, []>("SELECT continues FROM rows WHERE id = 1").get()!.continues).toBe(1);
    araDb.close();
  });

  test("throws if lexicon.json counts disagree with work tokens", async () => {
    const dir = await makeTmp();
    const site: ReaderSite = {
      id: "bad", name: "Bad", shortName: "Bad",
      eyebrow: "", lede: "", credits: "", corpus: "", searchHint: "", searchPlaceholder: "", countNote: "",
      sides: [{ id: "it", role: "source", label: "Italian" }],
      collections: [{ id: "c", title: "C" }], groups: ["G"],
      works: [{ slug: "w", abbr: "W", title: "W", english: "W", summary: "", collection: "c", group: "G", levels: [{ name: "P" }], sources: { it: "" } }],
      sourceNotes: {},
    };
    const work: Work = {
      slug: "w",
      rows: [{ id: "1", sides: { it: [{ key: "u1", kind: "prose", lines: [[["amore", [0]]]] }] } }],
      analyses: [["amore", "NOUN", "e"]],
      notes: {},
    };
    const badLexicon: LemmaStat[] = [{ lemma: "amore", morph: "NOUN", count: 99, works: { w: 99 }, gloss: "love" }];
    await expect(
      buildCorpusPack({ site, pack: ita, works: [work], lexicon: badLexicon, outPath: join(dir, "bad.db") }),
    ).rejects.toThrow(/counted 1 postings, expected 99/);
  });

  test("ensureUserDbSchema idempotently migrates legacy cards tables, backfills FSRS schedules and vocab status times", () => {
    const db = new Database(":memory:");
    // Simulate a legacy user.db created before cards gained per-card due_at / stability / difficulty / reviewed_at.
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
    `);
    db.run("INSERT INTO vocab VALUES ('it', 'arrecare', '', 1, 2, 20000, 3.0, 5.0, 15000)");
    db.run("INSERT INTO vocab VALUES ('it', 'vedere', '', 3, 1, NULL, NULL, NULL, 16000)");
    db.run("INSERT INTO vocab VALUES ('it', 'dire', '', 0, 0, NULL, NULL, NULL, 17000)");
    db.run("INSERT INTO vocab VALUES ('it', 'essere', '', 0, 4, NULL, NULL, NULL, 18000)");
    db.run("INSERT INTO cards VALUES (1, 'it', 'arrecare', '', 'machiavelli', 'discorsi-1', '1.0.1', 3, 'VERB', NULL, 10000)");
    db.run("INSERT INTO cards VALUES (2, 'it', 'vedere', '', 'machiavelli', 'discorsi-1', '1.0.2', 7, 'VERB VerbForm=Conv', NULL, 12000)");

    const adapter = {
      exec: (sql: string) => db.exec(sql),
      tableColumns: (table: string) => db.query<{ name: string }, []>(`PRAGMA table_info(${table})`).all().map((r) => r.name),
    };
    ensureUserDbSchema(adapter);

    const rows = db.query<{ id: number; due_at: number | null; stability: number | null; difficulty: number | null; reviewed_at: number | null }, []>(
      "SELECT id, due_at, stability, difficulty, reviewed_at FROM cards ORDER BY id",
    ).all();
    expect(rows).toEqual([
      { id: 1, due_at: 20000, stability: 3, difficulty: 5, reviewed_at: 15000 },
      { id: 2, due_at: 12000, stability: null, difficulty: null, reviewed_at: null },
    ]);
    // A chosen status (including New without lookups) takes updated_at; a row only looked up has none.
    const statusTimes = () => db.query<{ lemma: string; status_at: number | null }, []>(
      "SELECT lemma, status_at FROM vocab ORDER BY lemma",
    ).all();
    expect(statusTimes()).toEqual([
      { lemma: "arrecare", status_at: 15000 },
      { lemma: "dire", status_at: 17000 },
      { lemma: "essere", status_at: null },
      { lemma: "vedere", status_at: 16000 },
    ]);

    // Subsequent per-card updates must not be clobbered by re-running ensureUserDbSchema on next boot.
    db.run("UPDATE cards SET due_at = 99999, stability = 7, difficulty = 3.5, reviewed_at = 50000 WHERE id = 2");
    db.run("UPDATE vocab SET status_at = 60000 WHERE lemma = 'essere'");
    ensureUserDbSchema(adapter);
    const after = db.query<{ due_at: number; stability: number }, []>("SELECT due_at, stability FROM cards WHERE id = 2").get()!;
    expect(after).toEqual({ due_at: 99999, stability: 7 });
    expect(statusTimes()[2]).toEqual({ lemma: "essere", status_at: 60000 });
    db.close();
  });

  test("ensureUserDbSchema adds introduced_at to existing cards and highlights, leaving their rows as they were", () => {
    const db = new Database(":memory:");
    db.exec(`
      CREATE TABLE cards (
        id INTEGER PRIMARY KEY, lang TEXT NOT NULL, lemma TEXT NOT NULL, homograph TEXT NOT NULL DEFAULT '',
        corpus_id TEXT NOT NULL, work_slug TEXT NOT NULL, cite TEXT NOT NULL, tok_idx INTEGER NOT NULL,
        kind TEXT NOT NULL DEFAULT 'word', morph_ud TEXT, user_note TEXT, due_at INTEGER, stability REAL,
        difficulty REAL, reviewed_at INTEGER, created_at INTEGER NOT NULL, changed_at INTEGER
      );
      CREATE TABLE highlights (
        id TEXT PRIMARY KEY, lang TEXT NOT NULL, corpus_id TEXT NOT NULL, work_slug TEXT NOT NULL,
        start_cite TEXT NOT NULL, start_tok INTEGER NOT NULL, end_cite TEXT NOT NULL, end_tok INTEGER NOT NULL,
        note TEXT, tags_json TEXT NOT NULL DEFAULT '[]', review_state TEXT NOT NULL DEFAULT 'active', due_at INTEGER,
        stability REAL, difficulty REAL, reviewed_at INTEGER, created_at INTEGER NOT NULL, changed_at INTEGER NOT NULL
      ) WITHOUT ROWID;
    `);
    db.run(
      "INSERT INTO cards (lang, lemma, corpus_id, work_slug, cite, tok_idx, due_at, created_at, changed_at) "
      + "VALUES ('la', 'arma', 'latin', 'aeneid-1', '1.1', 0, 5000, 1000, 1000)",
    );
    db.run(
      "INSERT INTO highlights (id, lang, corpus_id, work_slug, start_cite, start_tok, end_cite, end_tok, due_at, created_at, changed_at) "
      + "VALUES ('h1', 'la', 'latin', 'aeneid-1', '1.1', 0, '1.1', 3, 6000, 1000, 1000)",
    );
    const adapter = {
      exec: (sql: string) => db.exec(sql),
      tableColumns: (table: string) => db.query<{ name: string }, []>(`PRAGMA table_info(${table})`).all().map((r) => r.name),
    };
    ensureUserDbSchema(adapter);
    ensureUserDbSchema(adapter);

    expect(db.query("SELECT due_at, introduced_at FROM cards").all()).toEqual([{ due_at: 5000, introduced_at: null }]);
    expect(db.query("SELECT due_at, introduced_at FROM highlights").all()).toEqual([{ due_at: 6000, introduced_at: null }]);
    db.close();
  });

  test("ensureUserDbSchema restores vocab schedule columns missing alongside the cards ones", () => {
    const db = new Database(":memory:");
    // The shape of a user.db found on reader.solforged.io: neither table has its schedule columns.
    db.exec(`
      CREATE TABLE vocab (
        lang TEXT NOT NULL, lemma TEXT NOT NULL, homograph TEXT NOT NULL DEFAULT '',
        status INTEGER NOT NULL DEFAULT 0, lookups INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL, status_at INTEGER,
        PRIMARY KEY (lang, lemma, homograph)
      ) WITHOUT ROWID;
      CREATE TABLE cards (
        id INTEGER PRIMARY KEY, lang TEXT NOT NULL, lemma TEXT NOT NULL, homograph TEXT NOT NULL DEFAULT '',
        corpus_id TEXT NOT NULL, work_slug TEXT NOT NULL, cite TEXT NOT NULL, tok_idx INTEGER NOT NULL,
        kind TEXT NOT NULL DEFAULT 'word', morph_ud TEXT, user_note TEXT, created_at INTEGER NOT NULL, changed_at INTEGER
      );
    `);
    db.run("INSERT INTO vocab VALUES ('la', 'arma', '', 1, 2, 15000, 15000)");
    db.run("INSERT INTO cards VALUES (1, 'la', 'arma', '', 'latin', 'aeneid-1', '1.1', 0, 'word', NULL, NULL, 10000, 10000)");

    ensureUserDbSchema({
      exec: (sql: string) => db.exec(sql),
      tableColumns: (table: string) => db.query<{ name: string }, []>(`PRAGMA table_info(${table})`).all().map((r) => r.name),
    });

    expect(db.query("SELECT lemma, status, due_at, stability, difficulty FROM vocab").all()).toEqual([
      { lemma: "arma", status: 1, due_at: null, stability: null, difficulty: null },
    ]);
    expect(db.query("SELECT id, due_at, stability, reviewed_at FROM cards").all()).toEqual([
      { id: 1, due_at: 10000, stability: null, reviewed_at: null },
    ]);
    db.close();
  });

  test("indexes Latin FTS translation & source queries, search_key, and lookup indexes", async () => {
    const dir = await makeTmp();
    const latSite: ReaderSite = {
      id: "mini-lat", name: "Mini Lat", shortName: "Lat",
      eyebrow: "", lede: "", credits: "", corpus: "", searchHint: "", searchPlaceholder: "", countNote: "",
      sides: [{ id: "la", role: "source", label: "Latin" }, { id: "en", role: "translation", label: "English", lang: "en" }],
      collections: [{ id: "c", title: "C" }], groups: ["G"],
      works: [{ slug: "a1", abbr: "Aen. 1", title: "Aeneid 1", english: "Aeneid 1", summary: "", collection: "c", group: "G", levels: [{ name: "Book" }, { name: "Line" }], sources: { la: "", en: "" } }],
      sourceNotes: {},
    };
    const latWork: Work = {
      slug: "a1",
      rows: [{
        id: "1.1",
        sides: {
          la: [{ key: "s1", kind: "stanza", firstLine: 1, lines: [[["Arma", [0]], " ", ["virumque", [1, 2]], " ", ["veniō", [3]]]] }],
          en: [{ key: "e1", kind: "prose", lines: ["Arms and the man, Juno's love."] }],
        },
      }],
      analyses: [
        ["arma", "NOUN", "e"],
        ["vir", "NOUN", "e", "virum"],
        ["-que", "CCONJ", "e", "que"],
        ["veniō", "VERB", "e"],
      ],
      notes: {},
    };
    const latLex: LemmaStat[] = latWork.analyses.map((a) => ({
      lemma: a[0], morph: a[1], count: 1, works: { a1: 1 }, gloss: "",
    }));
    const dbPath = join(dir, "corpus-mini-lat.db");
    await buildCorpusPack({ site: latSite, pack: lat, works: [latWork], lexicon: latLex, outPath: dbPath });

    const db = new Database(dbPath, { readonly: true });
    // Searching English "love" and "Juno's" succeeds in both tr-only and all-columns modes despite Latin v->u/j->i folding!
    const qLoveTr = buildFtsQuery("love", lat.searchKey, lat.searchContext, "tr");
    const qLoveAll = buildFtsQuery("love", lat.searchKey, lat.searchContext);
    const qJunoAll = buildFtsQuery("Juno's", lat.searchKey, lat.searchContext);
    const qVirumAll = buildFtsQuery("virum", lat.searchKey, lat.searchContext);
    expect(db.query("SELECT rowid FROM rows_fts WHERE rows_fts MATCH ?").all(qLoveTr.ftsQuery)).toHaveLength(1);
    expect(db.query("SELECT rowid FROM rows_fts WHERE rows_fts MATCH ?").all(qLoveAll.ftsQuery)).toHaveLength(1);
    expect(db.query("SELECT rowid FROM rows_fts WHERE rows_fts MATCH ?").all(qJunoAll.ftsQuery)).toHaveLength(1);
    expect(db.query("SELECT rowid FROM rows_fts WHERE rows_fts MATCH ?").all(qVirumAll.ftsQuery)).toHaveLength(1);

    // lemmas.search_key lets plain "venio" find "veniō" even though fold is "uenio".
    const venio = db.query<{ lemma: string; search_key: string }, []>(
      "SELECT lemma, search_key FROM lemmas WHERE lemma = 'veniō'",
    ).get()!;
    expect(venio.search_key).toBe("uenio");
    expect(venio.search_key.includes(lat.searchKey("venio"))).toBe(true);

    // Hot lookup indexes exist on rows(work_id, cite) and lemmas(lemma, homograph) and are chosen by SQLite.
    const indexNames = db.query<{ name: string }, []>(
      "SELECT name FROM sqlite_master WHERE type = 'index' AND name IN ('idx_rows_work_cite', 'idx_lemmas_lemma') ORDER BY name",
    ).all().map((r) => r.name);
    expect(indexNames).toEqual(["idx_lemmas_lemma", "idx_rows_work_cite"]);
    db.close();
  });

  test("rowSearchSource supports cross-boundary segmented phrases without false-positive joins or vocalized bloat", () => {
    const sanRow: Row = {
      id: "1",
      sides: {
        san: [{
          key: "u1",
          kind: "stanza",
          lines: [[
            ["śraddhayā", [0]], " ",
            ["parayopetāste", [1, 2, 3]], " ",
            ["yuktā", [4]], " ",
            ["manome", [5, 6]],
          ]],
        }],
      },
    };
    const sanAnalyses: Work["analyses"] = [
      ["śraddhā", "NOUN", "e"],
      ["para", "ADJ", "e", "parayā"],
      ["upe", "VERB", "e", "upetāḥ"],
      ["tad", "PRON", "e", "te"],
      ["yuj", "VERB", "e"],
      ["manas", "NOUN", "e", "manaḥ"],
      ["mad", "PRON", "e", "me"],
    ];
    const fts = rowSearchSource(sanRow, ["san"], sanAnalyses, san.searchKey, san.searchContext);
    // Cross-boundary phrase into a sandhi cluster matches in-place.
    expect(fts).toContain("sraddhaya paraya upetah te yukta manah me");
    // Distant segmented clusters do NOT get concatenated adjacently ("te manah" must not appear).
    expect(fts).not.toContain("te manah");

    // Arabic non-clitic vocalized segments whose folded key equals surface do not trigger redundant duplication.
    const araRow: Row = {
      id: "2",
      sides: { ar: [{ key: "u2", kind: "prose", lines: [[["الحمد", [0]], " ", ["لله", [1]]]] }] },
    };
    const araAnalyses: Work["analyses"] = [
      ["حَمْد", "NOUN", "e", "الحَمْدُ"],
      ["اللّٰه", "PROPN", "e", "لِلَّهِ"],
    ];
    const araFts = rowSearchSource(araRow, ["ar"], araAnalyses, ara.searchKey, ara.searchContext);
    expect(araFts.split(" ")).toEqual(["الحمد", "لله"]);
  });

  test("migrateMovedCorpora re-keys cards, bookmarks, progress, and lookup_log idempotently", () => {
    const db = new Database(":memory:");
    const adapter = {
      exec: (sql: string, bind?: unknown[]) => (bind ? db.query(sql).run(...(bind as never[])) : db.exec(sql)),
      tableColumns: (table: string) => db.query<{ name: string }, []>(`PRAGMA table_info(${table})`).all().map((r) => r.name),
    };
    ensureUserDbSchema(adapter);
    db.run("INSERT INTO cards (lang, lemma, homograph, corpus_id, work_slug, cite, tok_idx, created_at) VALUES ('grc', 'μῆνις', '', 'homer', 'iliad-1', '1.1', 0, 100)");
    db.run("INSERT INTO lookup_log VALUES (100, 'grc', 'μῆνις', 'homer', 'iliad-1', '1.1', 0)");
    db.run("INSERT INTO bookmarks (corpus_id, work_slug, cite, label, created_at) VALUES ('homer', 'iliad-1', '1.1', 'opening', 100)");
    db.run("INSERT INTO bookmarks (corpus_id, work_slug, cite, label, created_at) VALUES ('greek', 'iliad-1', '1.1', 'dup', 200)");
    const progress = "INSERT INTO progress (corpus_id, work_slug, last_cite, furthest_ord, updated_at, quote) VALUES";
    db.run(`${progress} ('homer', 'iliad-1', '1.50', 12, 500, 'at 1.50')`);
    db.run(`${progress} ('greek', 'iliad-1', '1.10', 4, 300, 'at 1.10')`);

    const moved = { homer: { reader: "greek" }, pindar: { reader: "greek" } };
    migrateMovedCorpora(adapter, moved);
    migrateMovedCorpora(adapter, moved); // idempotent

    expect(db.query<{ corpus_id: string }, []>("SELECT corpus_id FROM cards").all()).toEqual([{ corpus_id: "greek" }]);
    expect(db.query<{ corpus_id: string }, []>("SELECT corpus_id FROM lookup_log").all()).toEqual([{ corpus_id: "greek" }]);
    expect(db.query<{ corpus_id: string; cite: string }, []>("SELECT corpus_id, cite FROM bookmarks").all())
      .toEqual([{ corpus_id: "greek", cite: "1.1" }]);
    expect(db.query<{ corpus_id: string; last_cite: string; furthest_ord: number; updated_at: number; quote: string }, []>(
      "SELECT corpus_id, last_cite, furthest_ord, updated_at, quote FROM progress",
    ).all()).toEqual([{ corpus_id: "greek", last_cite: "1.50", furthest_ord: 12, updated_at: 500, quote: "at 1.50" }]);
    db.close();
  });

  test("CRPK wire container, compact paradigms, and span-based FTS match originals losslessly", async () => {
    // 1. Named-section container round-trip
    const s1 = new TextEncoder().encode("hello");
    const s2 = new Uint8Array([0, 1, 2, 255]);
    const container = encodeWireContainer(WIRE_KIND_CORPUS, [{ name: "a", body: s1 }, { name: "b", body: s2 }]);
    expect(isWirePack(container)).toBe(true);
    expect(isWirePack(new Uint8Array([0x53, 0x51, 0x4c, 0x69, 0x74, 0x65]))).toBe(false); // "SQLite"
    const decoded = decodeWireContainer(container);
    expect(decoded.kind).toBe(WIRE_KIND_CORPUS);
    expect(decoded.sections.get("a")).toEqual(s1);
    expect(decoded.sections.get("b")).toEqual(s2);

    // 2. Compact paradigm codec round-trips single/multi/empty forms, labels, notes, and custom sources
    const paraMap = new Map<string, Paradigm[]>([
      ["abnuo", [{
        lemma: "abnuō",
        kind: "verb",
        label: "3rd conjugation",
        cells: {
          "act|pres_ind_1sg": ["abnuō"],
          "act|pres_ind_2sg": ["abnuis"],
          "act|perf_ind_3pl": ["abnuērunt", "abnuēre"],
          "empty_cell": [],
          "short": ["a"],
        },
        attested: { "act|pres_ind_1sg": { abnuo: 2 } },
        source: "wiktionary",
      }]],
      ["vit", [{
        lemma: "vit",
        kind: "noun",
        cells: { "Nom.Sing": ["vit"] },
        attested: { "Nom.Sing": { vit: 4 } },
        source: "edition",
        note: "generated from Zoëga",
      }, {
        lemma: "vit",
        kind: "pron",
        cells: { "Nom.Dual": ["vit", "mit"] },
        attested: {},
        source: "custom",
      }]],
    ]);
    const compact = encodeCompactParadigms(paraMap.entries());
    expect(compact.entries.map(([k]) => k)).toEqual(["abnuo", "vit"]);
    for (const [fold, list] of compact.entries) {
      expect(decodeCompactParadigmList(list, compact.cellKeys)).toEqual(paraMap.get(fold)!);
    }

    // 3. rowSearchSourceFromSpans matches rowSearchSource character-for-character on sandhi & clitics
    const sanRow: Row = {
      id: "1",
      sides: {
        san: [{
          key: "u1",
          kind: "stanza",
          lines: [[
            ["śraddhayā", [0]], " ",
            ["parayopetāste", [1, 2, 3]], " ",
            ["yuktā", [4]], " ",
            ["manome", [5, 6]],
          ]],
        }],
      },
    };
    const sanAnalyses: Work["analyses"] = [
      ["śraddhā", "NOUN", "e"],
      ["para", "ADJ", "e", "parayā"],
      ["upe", "VERB", "e", "upetāḥ"],
      ["tad", "PRON", "e", "te"],
      ["yuj", "VERB", "e"],
      ["manas", "NOUN", "e", "manaḥ"],
      ["mad", "PRON", "e", "me"],
    ];
    const enc = encodeRowSource(sanRow.sides.san as SourceUnit[], (id) => id + 1);
    const aSrc = ["", ...sanAnalyses.map((a) => a[2])];
    const aSeg = [null, ...sanAnalyses.map((a) => a[3] ?? null)];
    expect(rowSearchSourceFromSpans(enc.text, enc.tokens, aSrc, aSeg, san.searchKey, san.searchContext))
      .toBe(rowSearchSource(sanRow, ["san"], sanAnalyses, san.searchKey, san.searchContext));

    // 4. End-to-end corpus/lang wire encode -> zstd -> hydrateCorpusPack / hydrateLangPack round-trip
    const dir = await makeTmp();
    const site: ReaderSite = {
      id: "wire-lat", name: "Wire Lat", shortName: "WLat",
      eyebrow: "", lede: "", credits: "", corpus: "", searchHint: "", searchPlaceholder: "", countNote: "",
      sides: [{ id: "la", role: "source", label: "Latin" }, { id: "en", role: "translation", label: "English", lang: "en" }],
      collections: [{ id: "c", title: "C" }], groups: ["G"],
      works: [{
        slug: "b1", abbr: "B1", title: "Book 1", english: "Book 1", summary: "",
        collection: "c", group: "G", levels: [{ name: "Chapter", list: true, opening: true }, { name: "Sec" }],
        sources: { la: "", en: "" },
      }],
      sourceNotes: {},
    };
    const work: Work = {
      slug: "b1",
      rows: [{
        id: "1.1",
        sides: {
          la: [{ key: "u1", kind: "prose", lines: [[["Arma", [0]], " ", ["virumque", [1, 2]]]] }],
          en: [{ key: "e1", kind: "prose", lines: ["Arms and the man."] }],
        },
      }],
      analyses: [
        ["arma", "NOUN Case=Acc|Number=Plur", "e"],
        ["vir", "NOUN Case=Acc|Number=Sing", "e", "virum"],
        ["-que", "CCONJ", "e", "que"],
      ],
      notes: {},
    };
    const lex: LemmaStat[] = work.analyses.map((a) => ({
      lemma: a[0], morph: a[1], count: 1, works: { b1: 1 }, gloss: a[0],
    }));

    const { wireBytes: corpusWire } = buildCorpusWirePack({ site, pack: lat, packId: "lat", works: [work], lexicon: lex });
    const corpusWireInfo = await writeWirePackFile(corpusWire, "corpus-wire-lat.db", dir);
    expect(corpusWireInfo.zstFile).toMatch(/^corpus-wire-lat\.[0-9a-f]{12}\.pack\.zst$/);
    const stableWireInfo = await writeWirePackFile(corpusWire, "corpus-wire-lat.db", dir, { contentAddressed: false });
    expect(stableWireInfo.zstFile).toBe("corpus-wire-lat.pack.zst");

    const corpusDb = new Database(":memory:");
    await hydrateCorpusPack(
      bunSqlTarget(corpusDb),
      corpusWire,
      { fold: lat.fold, searchKey: lat.searchKey },
      (raw) => deflateRawSync(raw, { level: 6 }),
    );
    const workMeta = JSON.parse(
      corpusDb.query<{ meta_json: string }, []>("SELECT meta_json FROM works WHERE id = 1").get()!.meta_json,
    ) as PackedWorkMeta;
    expect(workMeta.activeSideIds).toEqual(["la", "en"]);
    expect(workMeta.outline).toEqual([{ cite: "1.1", ord: 0, num: "1", text: "Arma virumque" }]);
    // Latin searchKey folds v -> u, so segmented "virum" is indexed as "uirum"
    expect(corpusDb.query("SELECT rowid FROM rows_fts WHERE rows_fts MATCH 'src:\"uirum\"'").all()).toHaveLength(1);
    expect(corpusDb.query("SELECT rowid FROM rows_fts WHERE rows_fts MATCH 'tr:\"arms\"'").all()).toHaveLength(1);
    corpusDb.close();

    const { wireBytes: langWire } = buildLangWirePack({
      packId: "lat",
      pack: lat,
      dictRecords: new Map([["abnuo", { entries: { frieze: [{ head: "abnuō", sections: [{ senses: [{ gloss: "refuse" }] }] }] } }]]),
      paradigms: paraMap,
    });
    const langDb = new Database(":memory:");
    await hydrateLangPack(bunSqlTarget(langDb), langWire, (raw) => deflateRawSync(raw, { level: 6 }));
    const keys = JSON.parse(
      langDb.query<{ v: string }, []>("SELECT v FROM meta WHERE k = 'para_cell_keys'").get()!.v,
    ) as string[];
    const pBlock = langDb.query<{ body: Uint8Array }, []>("SELECT body FROM para_blocks LIMIT 1").get()!;
    const pMap = inflateBlock<CompactParadigm[]>(pBlock.body);
    expect(decodeCompactParadigmList(pMap["abnuo"]!, keys)).toEqual(paraMap.get("abnuo")!);
    langDb.close();
  });

  test("corpus wire rows round-trip exactly through predicted analyses and terminated text streams", async () => {
    const tok = (start: number, length: number, analyses: number[], flags = 0): TokenSpan => ({ start, length, analyses, flags });
    const rows: { workId: number; cite: string; srcText: string; trText: string | null; tokens: TokenSpan[] }[] = [
      { workId: 1, cite: "1.1", srcText: "amat amat amat", trText: "Loves.", tokens: [tok(0, 4, [1]), tok(5, 4, [1]), tok(10, 4, [1])] },
      // Same surface with a different analysis than the predicted one, and a multi-analysis token.
      { workId: 1, cite: "1.2", srcText: "amat puer", trText: "", tokens: [tok(0, 4, [2]), tok(5, 4, [3, 4])] },
      // Flagged token on a predicted surface must keep its flags; repeated multi-analysis list is predicted.
      { workId: 1, cite: "§3", srcText: "puer puer amat", trText: null, tokens: [tok(0, 4, [3, 4]), tok(5, 4, [3, 4]), tok(10, 4, [1], 1)] },
      { workId: 2, cite: "", srcText: "", trText: null, tokens: [] },
      // Unanalysed tokens predicted as an empty list; zero-length token never predicted.
      {
        workId: 2, cite: "4", srcText: "x x x\x1ey", trText: "ἀγαθός\x1dsecond",
        tokens: [tok(0, 1, []), tok(2, 1, []), tok(4, 1, []), tok(6, 0, [2]), tok(6, 1, [200])],
      },
    ];
    const workMeta = (slug: string): PackedWorkMeta => ({
      slug, abbr: slug, title: slug, english: slug, summary: "", collection: "c", group: "G",
      levels: [{ name: "Sec" }], sources: { la: "" },
    });
    const wire = encodeCorpusWirePack({
      meta: {
        readerId: "wire-rt", packId: "lat", langCode: "lat", langName: "Latin",
        site: {
          id: "wire-rt", name: "", shortName: "", eyebrow: "", lede: "", credits: "", corpus: "",
          searchHint: "", searchPlaceholder: "", countNote: "",
          sides: [{ id: "la", role: "source", label: "Latin" }], collections: [], groups: [], sourceNotes: {},
        },
      },
      works: [workMeta("a"), workMeta("b")],
      morphs: ["VERB", "NOUN"],
      lemmas: [["amo", "", "", 1, ""], ["puer", "", "", 2, ""]],
      analyses: Array.from({ length: 200 }, (_, i) => ({ lemmaId: (i % 2) + 1, morphId: (i % 2) + 1, src: "e" as const, seg: null })),
      rows: rows.map((r) => ({ ...r, continues: 0, layoutJson: null, trLayoutJson: null })),
      notes: [],
    });
    const forms = decodeWireContainer(wire).sections.get("tok_forms")!;
    expect(new TextDecoder().decode(forms)).toBe("amat\npuer\nx");

    const db = new Database(":memory:");
    await hydrateCorpusPack(bunSqlTarget(db), wire, { fold: lat.fold, searchKey: lat.searchKey }, (raw) => deflateRawSync(raw));
    const stored = db.query<{ work_id: number; cite: string; src_text: string; tr_text: string | null; tok_blob: Uint8Array }, []>(
      "SELECT work_id, cite, src_text, tr_text, tok_blob FROM rows ORDER BY id",
    ).all();
    expect(stored.map((r) => ({ ...r, tok_blob: [...r.tok_blob] }))).toEqual(rows.map((r) => ({
      work_id: r.workId,
      cite: r.cite,
      src_text: r.srcText,
      tr_text: r.trText,
      tok_blob: [...encodeTokenStream(r.tokens)],
    })));
    db.close();
  });

  test("findBlockKey matches SQLite BINARY block lookup across BMP and supplementary planes", () => {
    const keys = ["\u{20000}", "\uff01", "α", "π", "ἀ", "علم", "þórr", "a"];
    const records: [string, { v: string }][] = keys.map((k) => [k, { v: k }]);
    const blocks = buildCompressedBlocks(records, (raw) => deflateRawSync(raw, { level: 9 }), 20);
    const firstFolds = blocks.map((b) => b.firstFold);

    expect(findBlockKey([], "a")).toBeNull();
    expect(findBlockKey(firstFolds, "0")).toBeNull(); // before smallest key "a"
    for (const k of keys) {
      const hit = findBlockKey(firstFolds, k);
      expect(hit).not.toBeNull();
      const block = blocks.find((b) => b.firstFold === hit)!;
      expect(inflateBlock<{ v: string }>(block.body)[k]).toEqual({ v: k });
    }
    expect(findBlockKey(firstFolds, "\u{20001}")).toBe(firstFolds.at(-1)!);
  });

  test("splitParadigmRecords decouples lang-* bytes from attestations and mergeParadigmLists restores losslessly", () => {
    const makeParas = (countA: number, countB: number) => new Map<string, Paradigm[]>([
      ["amo", [{
        lemma: "amō",
        kind: "verb",
        label: "1st conjugation",
        cells: { "act|pres_ind_1sg": ["amō"], "act|pres_ind_2sg": ["amās"] },
        attested: { "act|pres_ind_1sg": { amo: countA } },
        source: "wiktionary",
      }]],
      ["caesar", [{
        lemma: "Caesar",
        kind: "noun",
        label: "proper noun",
        cells: {},
        attested: { "Nom.Sing": { Caesar: countB }, "Gen.Sing": { Caesaris: 1 } },
        source: "edition",
        note: "edition attested only",
      }]],
    ]);

    const s1 = splitParadigmRecords(makeParas(3, 2));
    const s2 = splitParadigmRecords(makeParas(99, 50));

    // Canonical lang-* wire bytes must be bit-identical even when corpus attestation counts change.
    const langWire1 = buildLangWirePack({ packId: "lat", pack: lat, dictRecords: new Map(), paradigms: s1.langRecords }).wireBytes;
    const langWire2 = buildLangWirePack({ packId: "lat", pack: lat, dictRecords: new Map(), paradigms: s2.langRecords }).wireBytes;
    expect(langWire1).toEqual(langWire2);
    expect(s1.langRecords.has("caesar")).toBe(false);
    expect(s1.corpusRecords.get("amo")![0]!.source).toBe("attested");
    expect(s1.corpusRecords.get("caesar")![0]!.source).toBe("edition");

    // Merging lang + corpus restores exact original Paradigm[] lists for both canonical and >=2-cell edition-only entries,
    // while suppressing single-cell edition fragments until >=2 cells are attested.
    expect(mergeParadigmLists(s1.langRecords.get("amo") ?? [], s1.corpusRecords.get("amo") ?? []))
      .toEqual(makeParas(3, 2).get("amo")!);
    expect(mergeParadigmLists(s1.langRecords.get("caesar") ?? [], s1.corpusRecords.get("caesar") ?? []))
      .toEqual(makeParas(3, 2).get("caesar")!);
    expect(mergeParadigmLists([], [{
      lemma: "hapax", kind: "noun", cells: {}, attested: { "Nom.Sing": { hapax: 1 } }, source: "edition",
    }])).toEqual([]);
  });

  test("ingestCorpusCollection & removeCorpusCollection install, merge, replace, and prune collections atomically", async () => {
    const site: ReaderSite = {
      id: "split-ita", name: "Split Italian", shortName: "Split IT",
      eyebrow: "", lede: "", credits: "", corpus: "", searchHint: "", searchPlaceholder: "", countNote: "",
      sides: [{ id: "it", role: "source", label: "Italian" }, { id: "en", role: "translation", label: "English", lang: "en" }],
      collections: [
        { id: "c1", title: "Part One" },
        { id: "c2", title: "Part Two" },
      ],
      groups: ["G"],
      works: [
        { slug: "w1", abbr: "W1", title: "Work 1", english: "Work 1", summary: "", collection: "c1", group: "G", levels: [{ name: "Sec" }], sources: { it: "", en: "" } },
        { slug: "w2", abbr: "W2", title: "Work 2", english: "Work 2", summary: "", collection: "c2", group: "G", levels: [{ name: "Sec" }], sources: { it: "", en: "" } },
      ],
      sourceNotes: {},
    };
    const w1: Work = {
      slug: "w1",
      rows: [{
        id: "1",
        sides: {
          it: [{ key: "u1", kind: "prose", lines: [[["amore", [0]], " ", ["selva", [1]], " ", ["stella", [2]]]] }],
          en: [{ key: "e1", kind: "prose", lines: ["love in the dark wood under a star"], notes: ["n1"] }],
        },
      }],
      analyses: [
        ["amore", "NOUN Gender=Masc|Number=Sing", "e"],
        ["selva", "NOUN Gender=Fem|Number=Sing", "e"],
        ["stella", "NOUN Gender=Fem|Number=Sing", "e"],
      ],
      notes: { n1: "<p>Note 1</p>" },
    };
    const w2: Work = {
      slug: "w2",
      rows: [{
        id: "1",
        sides: {
          it: [{ key: "u1", kind: "prose", lines: [[["amore", [0]], " ", ["stelle", [1], 0, "stars"]]] }],
          en: [{ key: "e1", kind: "prose", lines: ["love moves the stars"], notes: ["n1"] }],
        },
      }],
      analyses: [
        ["amore", "NOUN Gender=Masc|Number=Sing", "e"],
        ["stella", "NOUN Gender=Fem|Number=Plur", "e"],
      ],
      notes: { n1: "<p>Note 2</p>" },
    };

    const fullLex: LemmaStat[] = [
      { lemma: "amore", morph: "NOUN Gender=Masc|Number=Sing", count: 2, works: { w1: 1, w2: 1 }, gloss: "love" },
      { lemma: "selva", morph: "NOUN Gender=Fem|Number=Sing", count: 1, works: { w1: 1 }, gloss: "forest" },
      { lemma: "stella", morph: "NOUN Gender=Fem|Number=Plur", count: 2, works: { w1: 1, w2: 1 }, gloss: "star" },
    ];
    const fullCorpusDict = new Map<string, DictHit>([
      ["selva", { entries: { toynbee: [{ head: "Selva", works: ["w1"], sections: [{ senses: [{ gloss: "Dark wood" }] }] }] } }],
      ["stella", { entries: { toynbee: [{ head: "Stella", works: ["w2"], sections: [{ senses: [{ gloss: "Stars" }] }] }] } }],
    ]);
    const fullReaderPara = new Map<string, Paradigm[]>([
      ["amore", [{
        lemma: "amore", kind: "noun", cells: { "|s": ["amore"], "|p": ["amori"] },
        attested: { "|s": { amore: 2 } }, source: "wiktionary",
      }]],
      ["stella", [{
        lemma: "stella", kind: "noun", cells: {},
        attested: { "|s": { stella: 1 }, "|p": { stelle: 1 } }, source: "edition",
      }]],
    ]);

    const slice1 = sliceCollectionData(site, ita, [w1], fullLex, fullCorpusDict, fullReaderPara, new Map());
    const slice2 = sliceCollectionData(site, ita, [w2], fullLex, fullCorpusDict, fullReaderPara, new Map());
    const wire1 = buildCorpusWirePack({
      site, pack: ita, packId: "ita", collectionId: "c1", works: [w1],
      lexicon: slice1.lexicon, corpusDict: slice1.corpusDict, corpusPara: slice1.corpusPara,
    }).wireBytes;
    const wire2 = buildCorpusWirePack({
      site, pack: ita, packId: "ita", collectionId: "c2", works: [w2],
      lexicon: slice2.lexicon, corpusDict: slice2.corpusDict, corpusPara: slice2.corpusPara,
    }).wireBytes;

    const db = new Database(":memory:");
    const target = bunSqlTarget(db);
    const spelling = { fold: ita.fold, searchKey: ita.searchKey };
    const compress = (raw: Uint8Array) => deflateRawSync(raw, { level: 6 });
    const decompress = (raw: Uint8Array) => inflateRawSync(raw);

    // 1. Ingest c1 into fresh DB
    const r1 = await ingestCorpusCollection(target, wire1, "sha-c1-v1", spelling, compress, decompress);
    expect(r1.installedCollections).toEqual({ c1: "sha-c1-v1" });
    expect(db.query<{ count: number }, []>("SELECT count FROM lemmas WHERE lemma = 'amore'").get()!.count).toBe(1);

    // 2. Ingest c2 into same DB -> shared lemma counts sum, FTS spans both, dict & para merge cleanly
    const r2 = await ingestCorpusCollection(target, wire2, "sha-c2-v1", spelling, compress, decompress);
    expect(r2.installedCollections).toEqual({ c1: "sha-c1-v1", c2: "sha-c2-v1" });
    expect(db.query<{ count: number }, []>("SELECT count FROM lemmas WHERE lemma = 'amore'").get()!.count).toBe(2);
    expect(db.query("SELECT rowid FROM rows_fts WHERE rows_fts MATCH 'tr:\"love\"'").all()).toHaveLength(2);
    expect(db.query("SELECT rowid FROM rows_fts WHERE rows_fts MATCH 'src:\"stelle\"'").all()).toHaveLength(1);
    expect(db.query<{ n: number }, []>("SELECT COUNT(*) AS n FROM notes").get()!.n).toBe(2);
    const packedRow = db.query<{ src_text: string; tok_blob: Uint8Array; layout_json: string | null }, []>(
      "SELECT src_text, tok_blob, layout_json FROM rows JOIN works ON works.id = rows.work_id WHERE works.slug = 'w2'",
    ).get()!;
    const decoded = decodeRowSource(packedRow.src_text, packedRow.tok_blob, packedRow.layout_json)[0]!.lines[0]!;
    expect(decoded[0]?.[3]).toBeUndefined();
    expect(decoded[2]?.[3]).toBe("stars");

    const readMergedCorpusPara = (foldKey: string): Paradigm[] | null => {
      const keysRow = db.query<{ v: string }, []>("SELECT v FROM meta WHERE k = 'para_cell_keys'").get();
      const blk = db.query<{ body: Uint8Array }, [string]>(
        "SELECT body FROM para_blocks WHERE first_fold <= ? ORDER BY first_fold DESC LIMIT 1",
      ).get(foldKey);
      if (!keysRow || !blk) return null;
      const map = inflateBlock<CompactParadigm[]>(blk.body);
      return map[foldKey] ? decodeCompactParadigmList(map[foldKey]!, JSON.parse(keysRow.v) as string[]) : null;
    };
    const { langRecords } = splitParadigmRecords(fullReaderPara);
    expect(mergeParadigmLists(langRecords.get("amore") ?? [], readMergedCorpusPara("amore") ?? []))
      .toEqual(fullReaderPara.get("amore")!);
    expect(mergeParadigmLists(langRecords.get("stella") ?? [], readMergedCorpusPara("stella") ?? []))
      .toEqual(fullReaderPara.get("stella")!);

    // 3. Replace c1 with updated text ("bright meadow") -> old FTS term vanishes, new matches, integrity passes
    const w1v2: Work = {
      ...w1,
      rows: [{
        id: "1",
        sides: {
          it: [{ key: "u1", kind: "prose", lines: [[["amore", [0]], " ", ["selva", [1]], " ", ["stella", [2]]]] }],
          en: [{ key: "e1", kind: "prose", lines: ["love in the bright meadow under a star"], notes: ["n1"] }],
        },
      }],
    };
    const wire1v2 = buildCorpusWirePack({
      site, pack: ita, packId: "ita", collectionId: "c1", works: [w1v2],
      lexicon: slice1.lexicon, corpusDict: slice1.corpusDict, corpusPara: slice1.corpusPara,
    }).wireBytes;
    const r1v2 = await ingestCorpusCollection(target, wire1v2, "sha-c1-v2", spelling, compress, decompress);
    expect(r1v2.installedCollections).toEqual({ c1: "sha-c1-v2", c2: "sha-c2-v1" });
    expect(db.query("SELECT rowid FROM rows_fts WHERE rows_fts MATCH 'tr:\"wood\"'").all()).toHaveLength(0);
    expect(db.query("SELECT rowid FROM rows_fts WHERE rows_fts MATCH 'tr:\"meadow\"'").all()).toHaveLength(1);
    expect(db.query<{ count: number }, []>("SELECT count FROM lemmas WHERE lemma = 'amore'").get()!.count).toBe(2);
    expect(() => db.exec("INSERT INTO rows_fts(rows_fts) VALUES('integrity-check')")).not.toThrow();

    // 4. Remove c2 -> only c1 remains, c2 FTS/postings/dict/para are gone, stella drops below 2 attested cells, FTS integrity still passes
    const rem = await removeCorpusCollection(target, "c2", spelling, compress, decompress);
    expect(rem.remainingWorks).toBe(1);
    expect(rem.installedCollections).toEqual({ c1: "sha-c1-v2" });
    expect(db.query<{ count: number }, []>("SELECT count FROM lemmas WHERE lemma = 'amore'").get()!.count).toBe(1);
    expect(db.query("SELECT rowid FROM rows_fts WHERE rows_fts MATCH 'src:\"stelle\"'").all()).toHaveLength(0);
    expect(mergeParadigmLists(langRecords.get("stella") ?? [], readMergedCorpusPara("stella") ?? [])).toEqual([]);
    expect(mergeParadigmLists(langRecords.get("amore") ?? [], readMergedCorpusPara("amore") ?? [])![0]!.attested["|s"]!.amore).toBe(1);
    expect(() => db.exec("INSERT INTO rows_fts(rows_fts) VALUES('integrity-check')")).not.toThrow();
    db.close();
  });

  test("collection wire pack bytes stay unchanged when sibling collections or reader prose change, and catalog omits duplicate works", async () => {
    const baseSite: ReaderSite = {
      id: "split-ita", name: "Split Italian", shortName: "Split IT",
      eyebrow: "Old", lede: "Old lede", credits: "Old credits", corpus: "the texts",
      searchHint: "Old hint", searchPlaceholder: "old", countNote: "old count",
      sides: [{ id: "it", role: "source", label: "Italian" }, { id: "en", role: "translation", label: "English", lang: "en" }],
      collections: [{ id: "c1", title: "Part One" }, { id: "c2", title: "Part Two" }],
      groups: ["G1", "G2"],
      works: [
        { slug: "w1", abbr: "W1", title: "Work 1", english: "Work 1", summary: "", collection: "c1", group: "G1", levels: [{ name: "Sec" }], sources: { it: "", en: "" } },
        { slug: "w2", abbr: "W2", title: "Work 2", english: "Work 2", summary: "", collection: "c2", group: "G2", levels: [{ name: "Sec" }], sources: { it: "", en: "" } },
      ],
      sourceNotes: {},
    };
    const updatedSite: ReaderSite = {
      ...baseSite,
      eyebrow: "New eyebrow",
      lede: "New lede",
      credits: "New credits",
      searchHint: "New hint",
      collections: [...baseSite.collections, { id: "c3", title: "Part Three" }],
      groups: [...baseSite.groups, "G3"],
    };
    const w1: Work = {
      slug: "w1",
      rows: [{ id: "1", sides: { it: [{ key: "u1", kind: "prose", lines: [[["amore", [0]]]] }], en: [{ key: "e1", kind: "prose", lines: ["love"] }] } }],
      analyses: [["amore", "NOUN Gender=Masc|Number=Sing", "e"]],
      notes: {},
    };
    const lex: LemmaStat[] = [{ lemma: "amore", morph: "NOUN Gender=Masc|Number=Sing", count: 1, works: { w1: 1 }, gloss: "love" }];
    const a = buildCorpusWirePack({ site: baseSite, pack: ita, packId: "ita", collectionId: "c1", works: [w1], lexicon: lex }).wireBytes;
    const b = buildCorpusWirePack({ site: updatedSite, pack: ita, packId: "ita", collectionId: "c1", works: [w1], lexicon: lex }).wireBytes;
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);

    const dir = await mkdtemp(join(tmpdir(), "classics-cat-test-"));
    try {
      const catPath = await writePackCatalog(dir, {
        schemaVersion: 2,
        languages: {},
        readers: [{
          id: "split-ita", pack: "ita", name: "Split IT", shortName: "Split IT", language: "Italian", eyebrow: "",
          ftsIncluded: true, rows: 1, tokens: 1, lemmas: 1,
          works: [{ slug: "w1", abbr: "W1", title: "Work 1", english: "Work 1", levels: [{ name: "Sec" }] }],
          file: "corpus-split-ita.db", zstFile: "", bytes: 1, zstBytes: 1, sha256: "a", zstSha256: "",
          collections: [{
            id: "c1", title: "Part One", rows: 1, tokens: 1, lemmas: 1,
            works: [{ slug: "w1", abbr: "W1", title: "Work 1", english: "Work 1", levels: [{ name: "Sec" }] }],
            file: "corpus-split-ita.db", zstFile: "corpus-split-ita-c1.a.pack.zst", bytes: 1, zstBytes: 1, sha256: "a", zstSha256: "a",
          }],
        }],
      });
      const raw = JSON.parse(await Bun.file(catPath).text()) as { readers: Record<string, unknown>[] };
      expect(Object.hasOwn(raw.readers[0]!, "works")).toBe(false);
      const hydrated = hydrateCatalogWorks(JSON.parse(await Bun.file(catPath).text()));
      expect(hydrated.readers[0]!.works).toHaveLength(1);
      expect(hydrated.readers[0]!.works[0]!.slug).toBe("w1");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test("lists what each work holds for citations, and reports rows a repack moved or changed", () => {
    const site: ReaderSite = {
      id: "cites", name: "Cites", shortName: "Cites",
      eyebrow: "", lede: "", credits: "", corpus: "", searchHint: "", searchPlaceholder: "", countNote: "",
      sides: [{ id: "it", role: "source", label: "Italian" }, { id: "en", role: "translation", label: "English", lang: "en" }],
      collections: [{ id: "c", title: "C" }], groups: ["G"],
      works: [
        { slug: "mk", abbr: "Mk", title: "Mark", english: "Mark", summary: "", collection: "c", group: "G", levels: [{ name: "Chapter" }, { name: "Verse" }], sources: {} },
        { slug: "rv", abbr: "RV 1", title: "Maṇḍala I", english: "I", summary: "", collection: "c", group: "G", levels: [{ name: "Hymn" }, { name: "Line" }], sources: {} },
      ],
      sourceNotes: {},
    };
    const row = (id: string, text: string, verses: number[] = [], firstLine?: number): Row => ({
      id,
      sides: {
        it: [{ key: id, kind: "stanza", lines: [[text]], ...(firstLine ? { firstLine } : {}) }],
        en: verses.map((v) => ({ key: `x-2-${v}`, kind: "prose" as const, lines: ["…"] })),
      },
    });
    const mark: Work = { slug: "mk", rows: [row("1.1", "a"), row("2.1", "b", [1, 2]), row("2.3", "c", [3])], analyses: [], notes: {} };
    const rigveda: Work = { slug: "rv", rows: [row("1.1", "d", [], 1), row("2.1", "e", [], 7)], analyses: [], notes: {} };
    const build = (works: Work[]) => buildCorpusWirePack({ site, pack: ita, works, lexicon: [] });
    const built = build([mark, rigveda]);

    // 2.2 has no row of its own: its English stands in 2.1's.
    expect(built.catalogWorks[0]!.span).toEqual(["1.1", "2.3", "1:1 3"]);
    expect(built.catalogWorks[1]!.span).toEqual(["1.1", "2.7", "1:1 7"]);
    expect(built.catalogWorks[1]!.levels[0]).toHaveProperty("belowAbbr", true);
    const packed = decodeWireContainer(built.wireBytes).sections.get("works")!;
    expect((JSON.parse(new TextDecoder().decode(packed)) as PackedWorkMeta[])[0]!.joined).toEqual({ "2.2": "2.1" });

    const recut: Work = { ...mark, rows: [row("1.1", "a"), row("2.1", "b changed"), row("2.4", "c")] };
    const before: RowHashes = new Map();
    const after: RowHashes = new Map();
    readRowHashes(built.wireBytes, before);
    readRowHashes(build([recut, rigveda]).wireBytes, after);
    expect(rowChanges(before, after)).toEqual(["mk: 1 gone (2.3); 1 added (2.4); 1 with changed text (2.1)"]);
  });

  test("Concordance.write and sliceCollectionData sort homographs deterministically regardless of work order", async () => {
    const dirA = await makeTmp();
    const dirB = await makeTmp();
    const sides = [{ id: "non", role: "source" as const, label: "Old Norse" }];
    const wNoun: Work = {
      slug: "w-noun",
      rows: [{ id: "1", sides: { non: [{ key: "u1", kind: "prose", lines: [[["vit", [0]]]] }] } }],
      analyses: [["vit", "NOUN", "e"]],
      notes: {},
    };
    const wPron: Work = {
      slug: "w-pron",
      rows: [{ id: "1", sides: { non: [{ key: "u1", kind: "prose", lines: [[["vit", [0]]]] }] } }],
      analyses: [["vit", "PRON", "e"]],
      notes: {},
    };
    const glossFor = (_l: string, m: string) => (m === "NOUN" ? "wisdom" : "we two");
    const classFor = (_l: string, m: string) => (m === "NOUN" ? "noun" : "pron");

    const concA = new Concordance(sides);
    concA.addWork(wNoun.slug, wNoun.rows, wNoun.analyses);
    concA.addWork(wPron.slug, wPron.rows, wPron.analyses);
    // A gloss the language gives itself leads the reader's, for its own word class only.
    const glosses = async () => ({ "vit NOUN": "wit" });
    await concA.write({ data: dirA, public: dirA, glosses } as unknown as Outputs, glossFor, classFor);

    const concB = new Concordance(sides);
    concB.addWork(wPron.slug, wPron.rows, wPron.analyses);
    concB.addWork(wNoun.slug, wNoun.rows, wNoun.analyses);
    await concB.write({ data: dirB, public: dirB, glosses } as unknown as Outputs, glossFor, classFor);

    const lexA = (await Bun.file(join(dirA, "lexicon.json")).json()) as LemmaStat[];
    const lexB = (await Bun.file(join(dirB, "lexicon.json")).json()) as LemmaStat[];
    expect(lexA).toEqual(lexB);
    expect(lexA.map((l) => l.gloss)).toEqual(["wit", "we two"]);
    expect(lexA.map((l) => [l.classes, l.homograph ?? ""])).toEqual([
      [["NOUN"], ""],
      [["PRON"], "pron"],
    ]);

    // sliceCollectionData preserves homograph tie-breaker when counts tie across reversed inputs.
    const site: ReaderSite = {
      id: "hom-test", name: "H", shortName: "H", eyebrow: "", lede: "", credits: "", corpus: "",
      searchHint: "", searchPlaceholder: "", countNote: "",
      sides, collections: [{ id: "c", title: "C" }], groups: ["G"],
      works: [
        { slug: "w-noun", abbr: "N", title: "N", english: "N", summary: "", collection: "c", group: "G", levels: [{ name: "P" }], sources: { non: "" } },
        { slug: "w-pron", abbr: "P", title: "P", english: "P", summary: "", collection: "c", group: "G", levels: [{ name: "P" }], sources: { non: "" } },
      ],
      sourceNotes: {},
    };
    const sliced1 = sliceCollectionData(site, non, [wNoun, wPron], lexA, new Map(), new Map(), new Map());
    const sliced2 = sliceCollectionData(site, non, [wNoun, wPron], [...lexA].reverse(), new Map(), new Map(), new Map());
    expect(sliced1.lexicon).toEqual(sliced2.lexicon);
    expect(sliced1.lexicon.map((l) => l.homograph ?? "")).toEqual(["", "pron"]);
  });

  test("cleans up .tmp-* SQLite files on hydration error and leaves no .part files after atomic writes", async () => {
    const dir = await makeTmp();
    const outPath = join(dir, "fail-lang.db");
    // targetBlockBytes <= 0 or invalid target path causes buildLangPack to fail inside hydration/rename; use bad outPath target (a directory)
    const dirTarget = join(dir, "occupied.db");
    await mkdir(dirTarget, { recursive: true });
    await expect(
      buildLangPack({
        packId: "lat",
        pack: lat,
        dictRecords: new Map([["amo", { entries: { frieze: [{ head: "amō", sections: [{ senses: [{ gloss: "love" }] }] }] } }]]),
        outPath: dirTarget,
      }),
    ).rejects.toThrow();
    const leftovers = (await readdir(dir)).filter((name) => name.includes(".tmp-"));
    expect(leftovers).toEqual([]);

    // Atomic wire pack & catalog writes leave no .part files.
    const wire = buildLangWirePack({ packId: "lat", pack: lat, dictRecords: new Map() }).wireBytes;
    const info = await writeWirePackFile(wire, "lang-lat.db", dir);
    const files = await readdir(dir);
    expect(files).toContain(info.zstFile);
    expect(files.some((name) => name.endsWith(".part"))).toBe(false);
    expect(outPath).toBeTruthy();
  });

  test("parsePackArgs rejects unknown flags or valueless --out, and loadBuiltWorks fails on missing works unless --allow-partial", async () => {
    expect(parsePackArgs(["--write-db", "--no-fts", "--allow-partial", "--out", "/tmp/p", "edda"], "/def")).toEqual({
      writeDb: true,
      includeFts: false,
      allowPartial: true,
      outDir: "/tmp/p",
      requested: ["edda"],
    });
    for (const bad of [["--write_db"], ["--dry-run"], ["--out"], ["--out", "--write-db"], ["--out", "a", "--out", "b"]]) {
      expect(() => parsePackArgs(bad, "/def")).toThrow();
    }

    const genDir = await makeTmp();
    await mkdir(join(genDir, "data", "works"), { recursive: true });
    const w1: Work = { slug: "w1", rows: [], analyses: [], notes: {} };
    await Bun.write(join(genDir, "data", "works", "w1.json"), JSON.stringify(w1));
    const site: ReaderSite = {
      id: "partial-test", name: "P", shortName: "P", eyebrow: "", lede: "", credits: "", corpus: "",
      searchHint: "", searchPlaceholder: "", countNote: "",
      sides: [{ id: "la", role: "source", label: "Latin" }],
      collections: [{ id: "c", title: "C" }], groups: ["G"],
      works: [
        { slug: "w1", abbr: "W1", title: "W1", english: "W1", summary: "", collection: "c", group: "G", levels: [{ name: "P" }], sources: { la: "" } },
        { slug: "w2", abbr: "W2", title: "W2", english: "W2", summary: "", collection: "c", group: "G", levels: [{ name: "P" }], sources: { la: "" } },
      ],
      sourceNotes: {},
    };
    await expect(loadBuiltWorks("partial-test", site, genDir, false)).rejects.toThrow(/missing built work.*w2.*--allow-partial/);
    const warnings: string[] = [];
    const partial = await loadBuiltWorks("partial-test", site, genDir, true, (line) => warnings.push(line));
    expect(partial.works.map((w) => w.slug)).toEqual(["w1"]);
    expect(partial.activeSite.works.map((w) => w.slug)).toEqual(["w1"]);
    expect(warnings).toHaveLength(1);
  });

  test("packs/{ang,lat}/tables.ts do not expand $ replacement patterns in the 'here' form note", () => {
    const angPara: Paradigm = {
      lemma: "cyning",
      kind: "noun",
      cells: { "|ns": ["cyning"] },
      attested: {},
      source: "wiktionary",
    };
    const angOut = angParadigmHtml(angPara, { id: "t1", highlight: ["|ns"], form: "$&" });
    expect(angOut).toContain('<small class="para-here">here: <span lang="ang">$&amp;</span></small>');

    const latPara: Paradigm = {
      lemma: "rex",
      kind: "noun",
      cells: { "|ns": ["rēx"] },
      attested: {},
      source: "wiktionary",
    };
    const latOut = latParadigmHtml(latPara, { id: "t2", highlight: ["|ns"], form: "$'" });
    expect(latOut).toContain('<small class="para-here">here: <span lang="la">$&#39;</span></small>');
  });
});
