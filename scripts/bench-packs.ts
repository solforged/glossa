// Repeatable pack size, hydration-speed, and lossless-parity benchmark harness.
// Measures wire `.pack.zst` download size (MB & B/tok), hydrated local SQLite size (OPFS),
// hydration latency (ms), and lossless equivalence against any existing v1 `.db` / `.db.zst` baseline.
//
// Usage:
//   bun scripts/bench-packs.ts                     benchmark representative set (greek, vulgate, tanakh, latin, arabic)
//   bun scripts/bench-packs.ts --all               benchmark every reader built under generated/
//   bun scripts/bench-packs.ts greek italian       benchmark named readers
//   bun scripts/bench-packs.ts --level 22          test another zstd compression level (default: 19)
import { Database } from "bun:sqlite";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import type { LanguagePack } from "../src/lang/types";
import type { DictHit } from "../src/lib/dict";
import { decodePostings, decodeRowSource, decodeRowTranslations } from "../src/lib/pack-codec";
import {
  decodeCompactParadigmList,
  hydrateCorpusPack,
  hydrateLangPack,
  ingestCorpusCollection,
  mergeParadigmLists,
  type CompactParadigm,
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
  mergeDictRecords,
  mergeParadigmRecords,
  readShardDir,
  sliceCollectionData,
  splitDictRecords,
  splitParadigmRecords,
} from "./core/pack";
import type { LemmaStat, Work } from "./core/types";

const args = process.argv.slice(2);
const allFlag = args.includes("--all");
const levelIdx = args.indexOf("--level");
const zstdLevel = levelIdx >= 0 && args[levelIdx + 1] ? Number(args[levelIdx + 1]) : 19;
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
const fmtPct = (before: number, after: number) =>
  before > 0 ? `${(((after - before) / before) * 100).toFixed(1).padStart(6)}%` : "   n/a ";

const deflateFast = (raw: Uint8Array) => deflateRawSync(raw, { level: 6 });
const tmpDir = await mkdtemp(join(tmpdir(), "classics-bench-packs-"));
const packsDir = join(ROOT, "dist", "packs");

try {
  const langBundles = new Map<string, {
    pack: LanguagePack;
    dict: Map<string, DictHit>;
    paradigms: Map<string, Paradigm[]>;
  }>();

  console.log(`\n=== CORPUS PACK BENCHMARK (zstd level ${zstdLevel}) ===`);
  console.log(
    `${"reader".padEnd(13)} ${"tokens".padStart(9)} | ${"v1 zst".padStart(7)} ${"v2 zst".padStart(7)} ${"wire Δ".padStart(7)} ${"v2 B/t".padStart(6)} | ${"v1 db".padStart(7)} ${"v2 db".padStart(7)} ${"db Δ".padStart(7)} | ${"hydr".padStart(6)}  parity`,
  );
  console.log("-".repeat(108));

  let sumV1CorpusZst = 0;
  let sumV2CorpusZst = 0;
  let sumV1CorpusDb = 0;
  let sumV2CorpusDb = 0;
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
    let v2Zst = 0;
    let hydrMs = 0;
    let totalTokens = 0;
    let totalRows = 0;
    let totalPostings = 0;
    const spelling = { fold: pack.fold, searchKey: pack.searchKey, searchContext: pack.searchContext };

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
        v2Zst += (await Bun.zstdCompress(built.wireBytes, { level: zstdLevel })).byteLength;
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
      v2Zst = (await Bun.zstdCompress(built.wireBytes, { level: zstdLevel })).byteLength;
      totalTokens = built.stats.tokens;
      totalRows = built.stats.rows;
      totalPostings = built.stats.postings;
      const t0 = performance.now();
      await hydrateCorpusPack(bunSqlTarget(db), built.wireBytes, spelling, deflateFast, { includeFts: true });
      hydrMs = performance.now() - t0;
    }
    const v2Db = Bun.file(dbPath).size;

    // Verify lossless paradigm reconstruction (lang canonical + corpus attested == original allPara)
    if (allPara.size > 0) {
      const keysRow = db.query("SELECT v FROM meta WHERE k = 'para_cell_keys'").get() as { v: string } | null;
      const cKeys = keysRow ? (JSON.parse(keysRow.v) as string[]) : [];
      const corpusParaDecoded = new Map<string, Paradigm[]>();
      for (const row of db.query("SELECT body FROM para_blocks").all() as { body: Uint8Array }[]) {
        const map = JSON.parse(new TextDecoder().decode(inflateRawSync(row.body))) as Record<string, CompactParadigm[]>;
        for (const [k, v] of Object.entries(map)) corpusParaDecoded.set(k, decodeCompactParadigmList(v, cKeys));
      }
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

    // Parity verification against existing v1 DB if present in dist/packs/
    const v1DbPath = join(packsDir, `corpus-${id}.db`);
    const v1ZstPath = join(packsDir, `corpus-${id}.db.zst`);
    const hasV1 = existsSync(v1DbPath) && existsSync(v1ZstPath);
    const v1Db = hasV1 ? Bun.file(v1DbPath).size : 0;
    const v1Zst = hasV1 ? Bun.file(v1ZstPath).size : 0;

    let parity = populatedCols.length > 1 ? `cols(${populatedCols.length})` : "checked";
    const rowCnt = (db.query("SELECT count(*) n FROM rows").get() as { n: number }).n;
    const postSum = (db.query("SELECT sum(count) n FROM lemma_postings").get() as { n: number }).n;
    const lemSum = (db.query("SELECT sum(count) n FROM lemmas").get() as { n: number }).n;
    if (rowCnt !== totalRows || postSum !== totalPostings || lemSum !== totalPostings) {
      throw new Error(`${id}: internal parity mismatch (rows=${rowCnt}/${totalRows}, post=${postSum}/${totalPostings}, lem=${lemSum})`);
    }
    if (hasV1) {
      const oldDb = new Database(v1DbPath, { readonly: true });
      const oldRows = (oldDb.query("SELECT count(*) n FROM rows").get() as { n: number }).n;
      const oldPost = (oldDb.query("SELECT sum(count) n FROM lemma_postings").get() as { n: number }).n;
      if (oldRows === rowCnt && oldPost === postSum) {
        const trSides = site.sides.filter((s) => s.role === "translation").length;
        for (const rid of [1, Math.max(1, Math.floor(rowCnt / 2)), rowCnt]) {
          const r1 = oldDb.query("SELECT cite, src_text, tr_text, layout_json, tr_layout_json, tok_blob FROM rows WHERE id = ?").get(rid) as any;
          const r2 = db.query("SELECT cite, src_text, tr_text, layout_json, tr_layout_json, tok_blob FROM rows WHERE id = ?").get(rid) as any;
          if (
            r1.cite !== r2.cite
            || !isDeepStrictEqual(decodeRowTranslations(r1.tr_text, r1.tr_layout_json, trSides), decodeRowTranslations(r2.tr_text, r2.tr_layout_json, trSides))
            || (populatedCols.length <= 1 && !isDeepStrictEqual(decodeRowSource(r1.src_text, r1.tok_blob, r1.layout_json), decodeRowSource(r2.src_text, r2.tok_blob, r2.layout_json)))
          ) {
            throw new Error(`${id}: row #${rid} mismatch vs v1 DB`);
          }
        }
        const f1 = (oldDb.query("SELECT count(*) n FROM rows_fts WHERE tr MATCH 'the'").get() as { n: number }).n;
        const f2 = (db.query("SELECT count(*) n FROM rows_fts WHERE tr MATCH 'the'").get() as { n: number }).n;
        if (f1 !== f2) throw new Error(`${id}: FTS mismatch on tr:'the' (${f1} vs ${f2})`);
        parity = populatedCols.length > 1 ? `cols(${populatedCols.length})=v1` : "exact=v1";
      } else {
        parity = populatedCols.length > 1 ? `cols(${populatedCols.length})` : "rebuilt";
      }
      oldDb.close();
    }
    db.close();
    await rm(dbPath, { force: true });

    sumTokens += totalTokens;
    sumV1CorpusZst += v1Zst;
    sumV2CorpusZst += v2Zst;
    sumV1CorpusDb += v1Db;
    sumV2CorpusDb += v2Db;

    console.log(
      `${id.padEnd(13)} ${totalTokens.toLocaleString().padStart(9)} | ${hasV1 ? fmtMB(v1Zst) : "    n/a"} ${fmtMB(v2Zst)} ${fmtPct(v1Zst, v2Zst)} ${(v2Zst / totalTokens).toFixed(2).padStart(6)} | ${hasV1 ? fmtMB(v1Db) : "    n/a"} ${fmtMB(v2Db)} ${fmtPct(v1Db, v2Db)} | ${`${hydrMs.toFixed(0)}ms`.padStart(6)}  ${parity}`,
    );
  }
  console.log("-".repeat(108));
  console.log(
    `${"CORPUS TOTAL".padEnd(13)} ${sumTokens.toLocaleString().padStart(9)} | ${sumV1CorpusZst ? fmtMB(sumV1CorpusZst) : "    n/a"} ${fmtMB(sumV2CorpusZst)} ${fmtPct(sumV1CorpusZst, sumV2CorpusZst)} ${(sumV2CorpusZst / sumTokens).toFixed(2).padStart(6)} | ${sumV1CorpusDb ? fmtMB(sumV1CorpusDb) : "    n/a"} ${fmtMB(sumV2CorpusDb)} ${fmtPct(sumV1CorpusDb, sumV2CorpusDb)} |`,
  );

  console.log(`\n=== LANGUAGE PACK BENCHMARK (zstd level ${zstdLevel}) ===`);
  console.log(
    `${"lang".padEnd(13)} ${"keys".padStart(9)} | ${"v1 zst".padStart(7)} ${"v2 zst".padStart(7)} ${"wire Δ".padStart(7)}        | ${"v1 db".padStart(7)} ${"v2 db".padStart(7)} ${"db Δ".padStart(7)} | ${"hydr".padStart(6)}  parity`,
  );
  console.log("-".repeat(108));

  let sumV1LangZst = 0;
  let sumV2LangZst = 0;
  let sumV1LangDb = 0;
  let sumV2LangDb = 0;

  for (const [packId, bundle] of langBundles) {
    const built = buildLangWirePack({
      packId,
      pack: bundle.pack,
      dictRecords: bundle.dict,
      paradigms: bundle.paradigms,
    });
    const v2Zst = (await Bun.zstdCompress(built.wireBytes, { level: zstdLevel })).byteLength;

    const dbPath = join(tmpDir, `lang-${packId}.db`);
    const db = new Database(dbPath, { create: true });
    const t0 = performance.now();
    await hydrateLangPack(bunSqlTarget(db), built.wireBytes, deflateFast);
    const hydrMs = performance.now() - t0;
    const v2Db = Bun.file(dbPath).size;

    // Exact round-trip verification of EVERY dictionary entry and EVERY compact paradigm!
    let decodedDict = 0;
    for (const row of db.query("SELECT body FROM dict_blocks").all() as { body: Uint8Array }[]) {
      const map = JSON.parse(new TextDecoder().decode(inflateRawSync(row.body))) as Record<string, DictHit>;
      for (const [k, v] of Object.entries(map)) {
        if (!isDeepStrictEqual(v, bundle.dict.get(k))) throw new Error(`lang-${packId}: dict mismatch for "${k}"`);
        decodedDict++;
      }
    }
    if (decodedDict !== bundle.dict.size) throw new Error(`lang-${packId}: dict count ${decodedDict} != ${bundle.dict.size}`);

    const keysRow = db.query("SELECT v FROM meta WHERE k = 'para_cell_keys'").get() as { v: string } | null;
    const cellKeys = keysRow ? (JSON.parse(keysRow.v) as string[]) : [];
    let decodedPara = 0;
    for (const row of db.query("SELECT body FROM para_blocks").all() as { body: Uint8Array }[]) {
      const map = JSON.parse(new TextDecoder().decode(inflateRawSync(row.body))) as Record<string, CompactParadigm[]>;
      for (const [k, v] of Object.entries(map)) {
        const expanded = decodeCompactParadigmList(v, cellKeys);
        if (!isDeepStrictEqual(expanded, bundle.paradigms.get(k))) {
          throw new Error(`lang-${packId}: paradigm mismatch for "${k}"`);
        }
        decodedPara++;
      }
    }
    if (decodedPara !== bundle.paradigms.size) {
      throw new Error(`lang-${packId}: para count ${decodedPara} != ${bundle.paradigms.size}`);
    }
    db.close();
    await rm(dbPath, { force: true });

    const v1DbPath = join(packsDir, `lang-${packId}.db`);
    const v1ZstPath = join(packsDir, `lang-${packId}.db.zst`);
    const hasV1 = existsSync(v1DbPath) && existsSync(v1ZstPath);
    const v1Db = hasV1 ? Bun.file(v1DbPath).size : 0;
    const v1Zst = hasV1 ? Bun.file(v1ZstPath).size : 0;
    sumV1LangZst += v1Zst;
    sumV2LangZst += v2Zst;
    sumV1LangDb += v1Db;
    sumV2LangDb += v2Db;

    console.log(
      `${packId.padEnd(13)} ${(bundle.dict.size + bundle.paradigms.size).toLocaleString().padStart(9)} | ${hasV1 ? fmtMB(v1Zst) : "    n/a"} ${fmtMB(v2Zst)} ${fmtPct(v1Zst, v2Zst)}        | ${hasV1 ? fmtMB(v1Db) : "    n/a"} ${fmtMB(v2Db)} ${fmtPct(v1Db, v2Db)} | ${`${hydrMs.toFixed(0)}ms`.padStart(6)}  100% exact`,
    );
  }
  console.log("-".repeat(108));
  console.log(
    `${"LANG TOTAL".padEnd(13)} ${"".padStart(9)} | ${sumV1LangZst ? fmtMB(sumV1LangZst) : "    n/a"} ${fmtMB(sumV2LangZst)} ${fmtPct(sumV1LangZst, sumV2LangZst)}        | ${sumV1LangDb ? fmtMB(sumV1LangDb) : "    n/a"} ${fmtMB(sumV2LangDb)} ${fmtPct(sumV1LangDb, sumV2LangDb)} |`,
  );
  if (sumV1CorpusZst + sumV1LangZst > 0) {
    const totV1Z = sumV1CorpusZst + sumV1LangZst;
    const totV2Z = sumV2CorpusZst + sumV2LangZst;
    const totV1D = sumV1CorpusDb + sumV1LangDb;
    const totV2D = sumV2CorpusDb + sumV2LangDb;
    console.log(
      `\nCOMBINED: wire ${fmtMB(totV1Z)} -> ${fmtMB(totV2Z)} (${fmtPct(totV1Z, totV2Z)})  |  OPFS DB ${fmtMB(totV1D)} -> ${fmtMB(totV2D)} (${fmtPct(totV1D, totV2D)})\n`,
    );
  }
} finally {
  await rm(tmpDir, { recursive: true, force: true });
}
