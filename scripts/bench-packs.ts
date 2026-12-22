// Repeatable pack size, hydration-speed and lossless-parity benchmark harness.
// Measures wire `.pack.zst` download size (MB & B/tok), hydrated local SQLite size (OPFS) and hydration latency (ms),
// and checks that every hydrated pack holds exactly what its wire pack was encoded from.
//
// Usage:
//   bun scripts/bench-packs.ts                     benchmark representative set (greek, vulgate, tanakh, latin, arabic)
//   bun scripts/bench-packs.ts --all               benchmark every reader built under generated/
//   bun scripts/bench-packs.ts greek italian       benchmark named readers
//   bun scripts/bench-packs.ts --level 19          test another zstd compression level (default: the shipped one)
import { Database } from "bun:sqlite";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import type { LanguagePack } from "../src/lang/types";
import type { DictHit } from "../src/lib/dict";
import { decodeTokenStream } from "../src/lib/pack-codec";
import {
  decodeCompactParadigmList,
  hydrateCorpusPack,
  hydrateLangPack,
  ingestCorpusCollection,
  mergeParadigmLists,
  type CompactParadigm,
  type CorpusWireInput,
  type HydrationSpelling,
} from "../src/lib/pack-wire";
import type { Paradigm } from "../src/lib/paradigm";
import { READERS, type ReaderId } from "../src/sites/registry";
import type { ReaderSite } from "../src/sites/types";
import { corpusDir, ROOT } from "./core/outputs";
import {
  buildCorpusWirePack,
  buildLangWirePack,
  bunSqlTarget,
  corpusDictionaryIds,
  inflateBlock,
  mergeDictRecords,
  mergeParadigmRecords,
  readShardDir,
  sliceCollectionData,
  splitDictRecords,
  splitParadigmRecords,
  wireZstdLevel,
} from "./core/pack";
import type { LemmaStat, Work } from "./core/types";

const args = process.argv.slice(2);
const allFlag = args.includes("--all");
const levelIdx = args.indexOf("--level");
const levelOverride = levelIdx >= 0 && args[levelIdx + 1] ? Number(args[levelIdx + 1]) : undefined;
const requested = args.filter((a, i) => !a.startsWith("--") && (levelIdx < 0 || i !== levelIdx + 1));

const DEFAULT_SAMPLE: ReaderId[] = ["greek", "vulgate", "tanakh", "latin", "arabic"];
const allBuilt = (Object.keys(READERS) as ReaderId[]).filter((id) =>
  existsSync(join(ROOT, "generated", id, "data", "lexicon.json")),
);
const targets: ReaderId[] = requested.length
  ? (requested as ReaderId[])
  : allFlag
    ? allBuilt
    : DEFAULT_SAMPLE.filter((id) => allBuilt.includes(id));

if (!targets.length) {
  console.error("No built readers found under generated/. Run `READER=<id> bun run data` first.");
  process.exit(1);
}

const fmtMB = (b: number) => `${(b / 1e6).toFixed(2).padStart(6)}M`;
const levelName = levelOverride === undefined ? "as shipped" : `level ${levelOverride}`;

const deflateFast = (raw: Uint8Array) => deflateRawSync(raw, { level: 6 });
const zstSize = async (wire: Uint8Array) =>
  (await Bun.zstdCompress(wire, { level: levelOverride ?? wireZstdLevel(wire) })).byteLength;

/** Every record of a hydrated DB's `dict_blocks` or `para_blocks`. */
function blockRecords<T>(db: Database, table: "dict_blocks" | "para_blocks"): Map<string, T> {
  const out = new Map<string, T>();
  for (const { body } of db.query<{ body: Uint8Array }, []>(`SELECT body FROM ${table}`).all()) {
    for (const [key, value] of Object.entries(inflateBlock<T>(body))) out.set(key, value);
  }
  return out;
}

function hydratedParadigms(db: Database): Map<string, Paradigm[]> {
  const keys = db.query<{ v: string }, []>("SELECT v FROM meta WHERE k = 'para_cell_keys'").get();
  const cellKeys = keys ? (JSON.parse(keys.v) as string[]) : [];
  return new Map(
    [...blockRecords<CompactParadigm[]>(db, "para_blocks")].map(
      ([fold, list]) => [fold, decodeCompactParadigmList(list, cellKeys)],
    ),
  );
}

/** Throws unless `db`, hydrated from one corpus wire pack, holds what the pack was encoded from. */
function verifyCorpusDb(db: Database, input: CorpusWireInput): void {
  const check = (what: string, got: unknown, want: unknown) => {
    if (!isDeepStrictEqual(got, want)) {
      throw new Error(`${input.meta.readerId}: ${what} differ from the encoder's input`);
    }
  };
  const rows = db.query<{
    work_id: number; cite: string; continues: number; src_text: string; tr_text: string | null;
    layout_json: string | null; tr_layout_json: string | null; tok_blob: Uint8Array;
  }, []>(
    "SELECT work_id, cite, continues, src_text, tr_text, layout_json, tr_layout_json, tok_blob FROM rows ORDER BY id",
  ).all();
  check("row counts", rows.length, input.rows.length);
  rows.forEach((r, i) => check(`row ${i + 1} and its tokens`, {
    workId: r.work_id,
    cite: r.cite,
    continues: r.continues,
    srcText: r.src_text,
    trText: r.tr_text,
    layoutJson: r.layout_json,
    trLayoutJson: r.tr_layout_json,
    tokens: decodeTokenStream(r.tok_blob),
  }, input.rows[i]));
  check(
    "analyses",
    db.query("SELECT lemma_id, morph_id, src, seg FROM analyses ORDER BY id").values(),
    input.analyses.map((a) => [a.lemmaId, a.morphId, a.src, a.seg || null]),
  );
  check("lemmas", db.query("SELECT lemma, homograph, classes, morph_id, gloss FROM lemmas ORDER BY id").values(), input.lemmas);
  check("morphs", db.query("SELECT ud FROM morphs ORDER BY id").values().map(([ud]) => ud), input.morphs);
  check(
    "notes",
    new Map(db.query("SELECT work_id || ' ' || key, html FROM notes").values() as [string, string][]),
    new Map(input.notes.map(([workId, key, html]) => [`${workId} ${key}`, html])),
  );
  check("dictionary records", blockRecords<DictHit>(db, "dict_blocks"), new Map(input.corpusDict));
  check("paradigms", hydratedParadigms(db), new Map(input.corpusPara));
}

const tmpDir = await mkdtemp(join(tmpdir(), "classics-bench-packs-"));

try {
  const langBundles = new Map<string, {
    pack: LanguagePack;
    dict: Map<string, DictHit>;
    paradigms: Map<string, Paradigm[]>;
  }>();

  console.log(`\n=== CORPUS PACK BENCHMARK (zstd ${levelName}) ===`);
  console.log(`${"reader".padEnd(13)} ${"tokens".padStart(9)} | ${"zst".padStart(7)} ${"B/tok".padStart(6)} | ${"db".padStart(7)} | ${"hydr".padStart(6)}  parity`);
  console.log("-".repeat(72));

  let sumCorpusZst = 0;
  let sumCorpusDb = 0;
  let sumTokens = 0;

  for (const id of targets) {
    const packId = READERS[id].pack;
    const genDir = join(ROOT, "generated", id);
    const { site } = (await import(join(corpusDir(id), "site.ts"))) as { site: ReaderSite };
    const { pack } = (await import(join(ROOT, "packs", packId, "index.ts"))) as { pack: LanguagePack };

    const lexicon = (await Bun.file(join(genDir, "data", "lexicon.json")).json()) as LemmaStat[];
    const works: Work[] = [];
    for (const w of site.works) {
      const wp = join(genDir, "data", "works", `${w.slug}.json`);
      if (existsSync(wp)) works.push((await Bun.file(wp).json()) as Work);
    }
    const allDict = await readShardDir<DictHit>(join(genDir, "public", "lex"));
    const allPara = await readShardDir<Paradigm[]>(join(genDir, "public", "para"));
    const { langRecords, corpusRecords } = splitDictRecords(allDict, corpusDictionaryIds(pack));
    const { langRecords: langPara, corpusRecords: corpusPara } = splitParadigmRecords(allPara);

    let bundle = langBundles.get(packId);
    if (!bundle) {
      bundle = { pack, dict: new Map(), paradigms: new Map() };
      langBundles.set(packId, bundle);
    }
    mergeDictRecords(bundle.dict, langRecords);
    mergeParadigmRecords(bundle.paradigms, langPara);

    const activeSite: ReaderSite = works.length === site.works.length
      ? site
      : { ...site, works: site.works.filter((w) => works.some((lw) => lw.slug === w.slug)) };
    const workColBySlug = new Map(activeSite.works.map((w) => [w.slug, w.collection]));
    const populatedCols = activeSite.collections
      .map((col) => ({ col, works: works.filter((w) => workColBySlug.get(w.slug) === col.id) }))
      .filter((g) => g.works.length > 0);

    const dbPath = join(tmpDir, `corpus-${id}.db`);
    const db = new Database(dbPath, { create: true });
    let zst = 0;
    let hydrMs = 0;
    let totalTokens = 0;
    let totalRows = 0;
    let totalPostings = 0;
    const spelling: HydrationSpelling = { fold: pack.fold, searchKey: pack.searchKey, searchContext: pack.searchContext };

    if (populatedCols.length > 1) {
      for (const { col, works: colWorks } of populatedCols) {
        const sliced = sliceCollectionData(activeSite, pack, colWorks, lexicon, corpusRecords, allPara, langRecords);
        const built = buildCorpusWirePack({
          site: activeSite,
          pack,
          packId,
          collectionId: col.id,
          works: colWorks,
          lexicon: sliced.lexicon,
          corpusDict: sliced.corpusDict,
          corpusPara: sliced.corpusPara,
        });
        zst += await zstSize(built.wireBytes);
        totalTokens += built.stats.tokens;
        totalRows += built.stats.rows;
        totalPostings += built.stats.postings;
        const t0 = performance.now();
        await ingestCorpusCollection(
          bunSqlTarget(db),
          built.wireBytes,
          col.id,
          spelling,
          deflateFast,
          (buf) => inflateRawSync(buf),
          { includeFts: true },
        );
        hydrMs += performance.now() - t0;

        // Merging renumbers, so the pack is checked in a database of its own.
        const own = new Database(":memory:");
        await hydrateCorpusPack(bunSqlTarget(own), built.wireBytes, spelling, deflateFast, { includeFts: false });
        verifyCorpusDb(own, built.wireInput);
        own.close();
      }
    } else {
      const activeLex = works.length === site.works.length
        ? lexicon
        : sliceCollectionData(activeSite, pack, works, lexicon, corpusRecords, allPara, langRecords).lexicon;
      const built = buildCorpusWirePack({
        site: activeSite,
        pack,
        packId,
        works,
        lexicon: activeLex,
        corpusDict: corpusRecords,
        corpusPara,
      });
      zst = await zstSize(built.wireBytes);
      totalTokens = built.stats.tokens;
      totalRows = built.stats.rows;
      totalPostings = built.stats.postings;
      const t0 = performance.now();
      await hydrateCorpusPack(bunSqlTarget(db), built.wireBytes, spelling, deflateFast, { includeFts: true });
      hydrMs = performance.now() - t0;
      verifyCorpusDb(db, built.wireInput);
    }
    const dbBytes = Bun.file(dbPath).size;

    // Verify lossless paradigm reconstruction (lang canonical + corpus attested == original allPara)
    if (allPara.size > 0) {
      const corpusParaDecoded = hydratedParadigms(db);
      for (const [foldKey, expectedList] of allPara) {
        const merged = mergeParadigmLists(langPara.get(foldKey) ?? [], corpusParaDecoded.get(foldKey) ?? []);
        if (merged.length !== expectedList.length) {
          throw new Error(`${id}: paradigm count mismatch for "${foldKey}" (${merged.length} vs ${expectedList.length})`);
        }
        for (const exp of expectedList) {
          const got = merged.find((p) => p.lemma === exp.lemma && p.kind === exp.kind);
          if (!got || !isDeepStrictEqual(got, exp)) {
            throw new Error(`${id}: paradigm mismatch for "${foldKey}" (${exp.lemma}/${exp.kind})`);
          }
        }
      }
    }

    const sum = (sql: string) => db.query<{ n: number }, []>(sql).get()!.n;
    const rowCnt = sum("SELECT count(*) n FROM rows");
    const postSum = sum("SELECT sum(count) n FROM lemma_postings");
    const lemSum = sum("SELECT sum(count) n FROM lemmas");
    if (rowCnt !== totalRows || postSum !== totalPostings || lemSum !== totalPostings) {
      throw new Error(`${id}: internal parity mismatch (rows=${rowCnt}/${totalRows}, post=${postSum}/${totalPostings}, lem=${lemSum})`);
    }
    db.close();
    await rm(dbPath, { force: true });

    sumTokens += totalTokens;
    sumCorpusZst += zst;
    sumCorpusDb += dbBytes;

    const parity = populatedCols.length > 1 ? `exact, cols(${populatedCols.length})` : "exact";
    console.log(
      `${id.padEnd(13)} ${totalTokens.toLocaleString().padStart(9)} | ${fmtMB(zst)} ${(zst / totalTokens).toFixed(2).padStart(6)} | ${fmtMB(dbBytes)} | ${`${hydrMs.toFixed(0)}ms`.padStart(6)}  ${parity}`,
    );
  }
  console.log("-".repeat(72));
  console.log(
    `${"CORPUS TOTAL".padEnd(13)} ${sumTokens.toLocaleString().padStart(9)} | ${fmtMB(sumCorpusZst)} ${(sumCorpusZst / sumTokens).toFixed(2).padStart(6)} | ${fmtMB(sumCorpusDb)} |`,
  );

  console.log(`\n=== LANGUAGE PACK BENCHMARK (zstd ${levelName}) ===`);
  console.log(`${"lang".padEnd(13)} ${"keys".padStart(9)} | ${"zst".padStart(7)} | ${"db".padStart(7)} | ${"hydr".padStart(6)}  parity`);
  console.log("-".repeat(64));

  let sumLangZst = 0;
  let sumLangDb = 0;

  for (const [packId, bundle] of langBundles) {
    const built = buildLangWirePack({
      packId,
      pack: bundle.pack,
      dictRecords: bundle.dict,
      paradigms: bundle.paradigms,
    });
    const zst = await zstSize(built.wireBytes);

    const dbPath = join(tmpDir, `lang-${packId}.db`);
    const db = new Database(dbPath, { create: true });
    const t0 = performance.now();
    await hydrateLangPack(bunSqlTarget(db), built.wireBytes, deflateFast);
    const hydrMs = performance.now() - t0;
    const dbBytes = Bun.file(dbPath).size;

    // Exact round-trip verification of EVERY dictionary entry and EVERY compact paradigm!
    for (const [what, got, want] of [
      ["dictionary records", blockRecords<DictHit>(db, "dict_blocks"), bundle.dict],
      ["paradigms", hydratedParadigms(db), bundle.paradigms],
    ] as const) {
      if (!isDeepStrictEqual(got, want)) throw new Error(`lang-${packId}: ${what} differ from the encoder's input`);
    }
    db.close();
    await rm(dbPath, { force: true });

    sumLangZst += zst;
    sumLangDb += dbBytes;
    console.log(
      `${packId.padEnd(13)} ${(bundle.dict.size + bundle.paradigms.size).toLocaleString().padStart(9)} | ${fmtMB(zst)} | ${fmtMB(dbBytes)} | ${`${hydrMs.toFixed(0)}ms`.padStart(6)}  exact`,
    );
  }
  console.log("-".repeat(64));
  console.log(`${"LANG TOTAL".padEnd(13)} ${"".padStart(9)} | ${fmtMB(sumLangZst)} | ${fmtMB(sumLangDb)} |`);
  console.log(`\nCOMBINED: wire ${fmtMB(sumCorpusZst + sumLangZst)}  |  OPFS DB ${fmtMB(sumCorpusDb + sumLangDb)}\n`);
} finally {
  await rm(tmpDir, { recursive: true, force: true });
}
