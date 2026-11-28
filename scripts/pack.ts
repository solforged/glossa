// Packages built readers from generated/<id>/ into offline-first Wire v2 packs under dist/packs/:
//   dist/packs/corpus-<id>.<hash>.pack.zst          single-collection corpus wire pack
//   dist/packs/corpus-<id>-<col>.<hash>.pack.zst    per-collection wire pack for multi-collection readers
//   dist/packs/lang-<pack>.<hash>.pack.zst          corpus-independent shared language dictionaries & canonical paradigms
//   dist/packs/catalog.json                         manifest for the offline-first app shell
//
// Usage:
//   bun run pack                        pack every reader whose generated/<id>/ exists
//   bun run pack edda machiavelli       pack only the named readers
//   bun run pack --write-db             also hydrate local .db files alongside .pack.zst (for inspection/debugging)
//   bun run pack --out dir              write packs to a custom directory (default: dist/packs)
import { existsSync } from "node:fs";
import { mkdir, readdir, rm } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import type { LanguagePack } from "../src/lang/types";
import type { DictHit } from "../src/lib/dict";
import type { Paradigm } from "../src/lib/paradigm";
import { READERS, SECTIONS, type ReaderId } from "../src/sites/registry";
import type { ReaderSite } from "../src/sites/types";
import { ROOT } from "./core/outputs";
import {
  buildCorpusPack,
  buildCorpusWirePack,
  buildLangPack,
  buildLangWirePack,
  corpusDictionaryIds,
  mergeDictRecords,
  mergeParadigmRecords,
  PACK_SCHEMA_VERSION,
  sliceCollectionData,
  splitDictRecords,
  splitParadigmRecords,
  writePackCatalog,
  writeWirePackFile,
  type CatalogCollection,
  type CatalogLanguage,
  type CatalogReader,
} from "./core/pack";
import type { LemmaStat, Work } from "./core/types";

async function readShardDir<T>(dir: string): Promise<Map<string, T>> {
  const out = new Map<string, T>();
  if (!existsSync(dir)) return out;
  const files = (await readdir(dir)).filter((name) => name.endsWith(".json")).sort();
  for (const name of files) {
    const rec = (await Bun.file(join(dir, name)).json()) as Record<string, T>;
    for (const [key, value] of Object.entries(rec)) out.set(key, value);
  }
  return out;
}

const fmtMB = (bytes: number) => `${(bytes / 1e6).toFixed(2).padStart(6)} MB`;

function createLimiter(concurrency: number) {
  let active = 0;
  const queue: (() => void)[] = [];
  return async <T>(fn: () => Promise<T>): Promise<T> => {
    while (active >= concurrency) await new Promise<void>((resolve) => queue.push(resolve));
    active++;
    try {
      return await fn();
    } finally {
      active--;
      queue.shift()?.();
    }
  };
}

const compressConcurrency = Math.max(
  1,
  Math.min(Number(process.env.PACK_CONCURRENCY) || availableParallelism(), 6),
);
const limitCompress = createLimiter(compressConcurrency);

// Parse CLI flags
const args = process.argv.slice(2);
const writeDb = args.includes("--write-db");
const includeFts = !args.includes("--no-fts");
const outIdx = args.indexOf("--out");
const outDir = outIdx >= 0 && args[outIdx + 1] ? args[outIdx + 1]! : join(ROOT, "dist", "packs");
const requested = args.filter((arg, i) => !arg.startsWith("--") && (outIdx < 0 || i !== outIdx + 1));

const allIds = Object.keys(READERS) as ReaderId[];
let targets: ReaderId[];
if (requested.length) {
  for (const id of requested) {
    if (!Object.hasOwn(READERS, id)) {
      throw new Error(`unknown reader "${id}"; expected one of ${allIds.join(", ")}`);
    }
  }
  targets = requested as ReaderId[];
} else {
  targets = allIds.filter((id) => existsSync(join(ROOT, "generated", id, "data", "lexicon.json")));
  if (!targets.length) {
    console.error("No built reader data found under generated/<id>/. Run `READER=<id> bun run data` first.");
    process.exit(1);
  }
}

await mkdir(outDir, { recursive: true });

const langBundles = new Map<string, {
  pack: LanguagePack;
  dict: Map<string, DictHit>;
  paradigms: Map<string, Paradigm[]>;
}>();
const corpusJobs: Promise<CatalogReader>[] = [];

for (const id of targets) {
  const packId = READERS[id].pack;
  const genDir = join(ROOT, "generated", id);
  const { site } = (await import(join(ROOT, "corpora", id, "site.ts"))) as { site: ReaderSite };
  const { pack } = (await import(join(ROOT, "packs", packId, "index.ts"))) as { pack: LanguagePack };

  const lexicon = (await Bun.file(join(genDir, "data", "lexicon.json")).json()) as LemmaStat[];
  const works: Work[] = [];
  const loadedWorkInfos: ReaderSite["works"][number][] = [];
  for (const w of site.works) {
    const wp = join(genDir, "data", "works", `${w.slug}.json`);
    if (!existsSync(wp)) {
      console.warn(`warning: ${id}/${w.slug}.json missing under generated/${id}/data/works/; skipping unbuilt work`);
      continue;
    }
    works.push((await Bun.file(wp).json()) as Work);
    loadedWorkInfos.push(w);
  }
  const activeSite: ReaderSite = loadedWorkInfos.length === site.works.length ? site : { ...site, works: loadedWorkInfos };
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

  const workColBySlug = new Map(activeSite.works.map((w) => [w.slug, w.collection]));
  const populatedCols = activeSite.collections
    .map((col) => ({
      col,
      workInfos: activeSite.works.filter((w) => w.collection === col.id),
      works: works.filter((w) => workColBySlug.get(w.slug) === col.id),
    }))
    .filter((g) => g.works.length > 0);

  if (populatedCols.length > 1) {
    const colJobs = populatedCols.map(({ col, workInfos, works: colWorks }) => {
      const sliced = sliceCollectionData(activeSite, pack, colWorks, lexicon, corpusRecords, allPara);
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
      return limitCompress(async (): Promise<CatalogCollection> => {
        const wire = await writeWirePackFile(built.wireBytes, `corpus-${id}.db`, outDir, {
          wireStem: `corpus-${id}-${col.id}`,
        });
        const bpt = built.stats.tokens ? (wire.zstBytes / built.stats.tokens).toFixed(2) : "0.00";
        console.log(
          `corpus-${`${id}-${col.id}`.padEnd(20)} ${fmtMB(wire.bytes)} raw  ${fmtMB(wire.zstBytes)} zst (${bpt} B/tok)`
          + `  (${built.stats.works} works, ${built.stats.rows} rows, ${built.stats.tokens.toLocaleString()} tokens)`,
        );
        return {
          id: col.id,
          title: col.title,
          ...(col.subtitle ? { subtitle: col.subtitle } : {}),
          rows: built.stats.rows,
          tokens: built.stats.tokens,
          lemmas: built.stats.lemmas,
          works: workInfos.map(({ slug, abbr, title, english, levels }) => ({ slug, abbr, title, english, levels })),
          ...wire,
        };
      });
    });

    corpusJobs.push(
      Promise.all(colJobs).then(async (collections): Promise<CatalogReader> => {
        let dbBytes: number | undefined;
        if (writeDb) {
          const fullLex = loadedWorkInfos.length === site.works.length
            ? lexicon
            : sliceCollectionData(activeSite, pack, works, lexicon, corpusRecords, allPara).lexicon;
          const dbStats = await buildCorpusPack({
            site: activeSite,
            pack,
            packId,
            works,
            lexicon: fullLex,
            corpusDict: corpusRecords,
            corpusPara,
            outPath: join(outDir, `corpus-${id}.db`),
            includeFts,
          });
          dbBytes = dbStats.bytes;
        }
        const totalRows = collections.reduce((n, c) => n + c.rows, 0);
        const totalTokens = collections.reduce((n, c) => n + c.tokens, 0);
        const totalBytes = collections.reduce((n, c) => n + c.bytes, 0);
        const totalZstBytes = collections.reduce((n, c) => n + c.zstBytes, 0);
        const hasher = new Bun.CryptoHasher("sha256");
        for (const c of collections) hasher.update(`${c.id}:${c.sha256}\n`);
        const combinedSha = hasher.digest("hex");
        const activeLemmas = lexicon.filter((l) => l.count > 0).length;
        return {
          id,
          pack: packId,
          section: READERS[id].section,
          name: activeSite.name,
          shortName: activeSite.shortName,
          language: pack.name,
          eyebrow: activeSite.eyebrow,
          ftsIncluded: includeFts,
          rows: totalRows,
          tokens: totalTokens,
          lemmas: activeLemmas,
          works: activeSite.works.map(({ slug, abbr, title, english, levels }) => ({ slug, abbr, title, english, levels })),
          file: `corpus-${id}.db`,
          zstFile: "",
          bytes: dbBytes ?? totalBytes,
          zstBytes: totalZstBytes,
          sha256: combinedSha,
          zstSha256: "",
          collections,
        };
      }),
    );
  } else {
    const activeLex = loadedWorkInfos.length === site.works.length
      ? lexicon
      : sliceCollectionData(activeSite, pack, works, lexicon, corpusRecords, allPara).lexicon;
    const built = buildCorpusWirePack({
      site: activeSite,
      pack,
      packId,
      works,
      lexicon: activeLex,
      corpusDict: corpusRecords,
      corpusPara,
    });
    let dbBytes: number | undefined;
    if (writeDb) {
      const dbStats = await buildCorpusPack({
        site: activeSite,
        pack,
        packId,
        works,
        lexicon: activeLex,
        corpusDict: corpusRecords,
        corpusPara,
        outPath: join(outDir, `corpus-${id}.db`),
        includeFts,
      });
      dbBytes = dbStats.bytes;
    }

    corpusJobs.push(
      limitCompress(async () => {
        const wire = await writeWirePackFile(built.wireBytes, `corpus-${id}.db`, outDir);
        const bpt = built.stats.tokens ? (wire.zstBytes / built.stats.tokens).toFixed(2) : "0.00";
        console.log(
          `corpus-${id.padEnd(20)} ${fmtMB(wire.bytes)} raw  ${fmtMB(wire.zstBytes)} zst (${bpt} B/tok)`
          + `${dbBytes !== undefined ? `  ${fmtMB(dbBytes)} db` : ""}`
          + `  (${built.stats.works} works, ${built.stats.rows} rows, ${built.stats.tokens.toLocaleString()} tokens)`,
        );
        return {
          id,
          pack: packId,
          section: READERS[id].section,
          name: activeSite.name,
          shortName: activeSite.shortName,
          language: pack.name,
          eyebrow: activeSite.eyebrow,
          ftsIncluded: includeFts,
          rows: built.stats.rows,
          tokens: built.stats.tokens,
          lemmas: built.stats.lemmas,
          works: activeSite.works.map(({ slug, abbr, title, english, levels }) => ({ slug, abbr, title, english, levels })),
          ...wire,
          ...(dbBytes !== undefined ? { bytes: dbBytes } : {}),
        };
      }),
    );
  }
}

const langJobs: Promise<[string, CatalogLanguage]>[] = [];
for (const [packId, bundle] of langBundles) {
  const built = buildLangWirePack({
    packId,
    pack: bundle.pack,
    dictRecords: bundle.dict,
    paradigms: bundle.paradigms,
  });
  let dbBytes: number | undefined;
  if (writeDb) {
    const dbStats = await buildLangPack({
      packId,
      pack: bundle.pack,
      dictRecords: bundle.dict,
      paradigms: bundle.paradigms,
      outPath: join(outDir, `lang-${packId}.db`),
    });
    dbBytes = dbStats.bytes;
  }

  langJobs.push(
    limitCompress(async () => {
      const wire = await writeWirePackFile(built.wireBytes, `lang-${packId}.db`, outDir);
      console.log(
        `lang-${packId.padEnd(15)} ${fmtMB(wire.bytes)} raw  ${fmtMB(wire.zstBytes)} zst`
        + `${dbBytes !== undefined ? `  ${fmtMB(dbBytes)} db` : ""}`
        + `  (${built.stats.dictEntries.toLocaleString()} dict keys`
        + `${built.stats.paradigmKeys ? `, ${built.stats.paradigmKeys.toLocaleString()} paradigm keys` : ""})`,
      );
      return [
        packId,
        {
          id: packId,
          code: bundle.pack.code,
          name: bundle.pack.name,
          ...(bundle.pack.dir ? { dir: bundle.pack.dir } : {}),
          dictEntries: built.stats.dictEntries,
          paradigmKeys: built.stats.paradigmKeys,
          ...wire,
          ...(dbBytes !== undefined ? { bytes: dbBytes } : {}),
        },
      ] as [string, CatalogLanguage];
    }),
  );
}

const catalogReaders = await Promise.all(corpusJobs);
const catalogLanguages: Record<string, CatalogLanguage> = Object.fromEntries(await Promise.all(langJobs));
const activeSectionIds = new Set(catalogReaders.map((r) => r.section));
const catalogSections = SECTIONS
  .filter((s) => activeSectionIds.has(s.id))
  .map(({ id, title, subtitle }) => ({ id, title, subtitle }));

const catalogPath = await writePackCatalog(outDir, {
  schemaVersion: PACK_SCHEMA_VERSION,
  sections: catalogSections,
  languages: catalogLanguages,
  readers: catalogReaders,
});
// When packing the full set, remove stale corpus/lang packs from older formats or removed readers.
if (!requested.length) {
  const expected = new Set<string>([
    "catalog.json",
    ...catalogReaders.flatMap((r) => [
      ...(r.collections?.length ? r.collections.map((c) => c.zstFile) : [r.zstFile]),
      ...(writeDb ? [r.file] : []),
    ]),
    ...Object.values(catalogLanguages).flatMap((l) => [l.zstFile, ...(writeDb ? [l.file] : [])]),
  ]);
  for (const name of await readdir(outDir)) {
    if ((name.endsWith(".db") || name.endsWith(".db.zst") || name.endsWith(".pack.zst")) && !expected.has(name)) {
      await rm(join(outDir, name), { force: true });
      console.log(`pruned stale ${name}`);
    }
  }
}
const totalRaw = catalogReaders.reduce((n, r) => n + r.bytes, 0)
  + Object.values(catalogLanguages).reduce((n, l) => n + l.bytes, 0);
const totalZst = catalogReaders.reduce((n, r) => n + r.zstBytes, 0)
  + Object.values(catalogLanguages).reduce((n, l) => n + l.zstBytes, 0);
console.log(`TOTAL${" ".repeat(15)} ${fmtMB(totalRaw)} raw  ${fmtMB(totalZst)} zst  → ${catalogPath}`);
