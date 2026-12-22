// Packages built readers from generated/<id>/ into offline-first wire packs under dist/packs/:
//   dist/packs/corpus-<id>.<hash>.pack.zst          single-collection corpus wire pack
//   dist/packs/corpus-<id>-<col>.<hash>.pack.zst    per-collection wire pack for multi-collection readers
//   dist/packs/lang-<pack>.<hash>.pack.zst          corpus-independent shared language dictionaries & canonical paradigms
//   dist/packs/catalog.json                         manifest for the offline-first app shell
//
// Usage:
//   bun run pack                        pack every reader whose generated/<id>/ exists
//   bun run pack edda italian           pack only the named readers
//   bun run pack --write-db             also hydrate local .db files alongside .pack.zst (for inspection/debugging)
//   bun run pack --no-fts               omit FTS5 index when writing local .db files
//   bun run pack --allow-partial        skip missing built works instead of failing
//   bun run pack --out dir              write packs to a custom directory (default: dist/packs)
import { existsSync } from "node:fs";
import { mkdir, readdir, rm } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import type { LanguagePack } from "../src/lang/types";
import type { DictHit } from "../src/lib/dict";
import { hydrateCatalogWorks, type PackCatalog } from "../src/lib/pack-codec";
import type { Paradigm } from "../src/lib/paradigm";
import { READERS, SECTIONS, type ReaderId, type ShelfId } from "../src/sites/registry";
import type { ReaderSite } from "../src/sites/types";
import { addCitedBy, citedByNotes } from "./core/cited-by";
import { corpusDir, ROOT } from "./core/outputs";
import {
  buildCorpusPack,
  buildCorpusWirePack,
  buildLangPack,
  buildLangWirePack,
  corpusDictionaryIds,
  mergeDictRecords,
  mergeParadigmRecords,
  PACK_SCHEMA_VERSION,
  readRowHashes,
  readShardDir,
  rowChanges,
  sliceCollectionData,
  splitDictRecords,
  splitParadigmRecords,
  writePackCatalog,
  writeSiteMetaFile,
  writeWirePackFile,
  type CatalogCollection,
  type CatalogLanguage,
  type CatalogReader,
  type RowHashes,
} from "./core/pack";
import type { LemmaStat, Work } from "./core/types";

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

/** Parses `scripts/pack.ts` CLI flags, failing fast on unknown flags or valueless `--out`. */
export function parsePackArgs(argv: readonly string[], defaultOutDir = join(ROOT, "dist", "packs")) {
  const { values, positionals } = parseArgs({
    args: [...argv],
    strict: true,
    allowPositionals: true,
    options: {
      "write-db": { type: "boolean", default: false },
      "no-fts": { type: "boolean", default: false },
      "allow-partial": { type: "boolean", default: false },
      out: { type: "string", multiple: true },
    },
  });
  if (values.out && values.out.length > 1) throw new Error("Duplicate --out flag.");
  const outDir = values.out?.[0];
  if (outDir !== undefined && (!outDir || outDir.startsWith("-"))) {
    throw new Error("--out requires a directory path.");
  }
  return {
    writeDb: values["write-db"],
    includeFts: !values["no-fts"],
    allowPartial: values["allow-partial"],
    outDir: outDir ?? defaultOutDir,
    requested: positionals,
  };
}

/** Loads built work JSON files for a reader; throws on missing works unless `allowPartial` is true. */
export async function loadBuiltWorks(
  id: string,
  site: ReaderSite,
  genDir: string,
  allowPartial: boolean,
  warn: (line: string) => void = console.warn,
): Promise<{ works: Work[]; activeSite: ReaderSite }> {
  const works: Work[] = [];
  const loadedWorkInfos: ReaderSite["works"][number][] = [];
  const missing: string[] = [];
  for (const w of site.works) {
    const wp = join(genDir, "data", "works", `${w.slug}.json`);
    if (!existsSync(wp)) {
      missing.push(w.slug);
      continue;
    }
    works.push((await Bun.file(wp).json()) as Work);
    loadedWorkInfos.push(w);
  }
  if (missing.length) {
    if (!allowPartial) {
      throw new Error(
        `${id}: missing built work(s) under generated/${id}/data/works/: ${missing.join(", ")}. `
        + `Rebuild the reader or pass --allow-partial to skip unbuilt works.`,
      );
    }
    for (const slug of missing) {
      warn(`warning: ${id}/${slug}.json missing under generated/${id}/data/works/; skipping unbuilt work`);
    }
  }
  const activeSite: ReaderSite = loadedWorkInfos.length === site.works.length ? site : { ...site, works: loadedWorkInfos };
  return { works, activeSite };
}

/**
 * Prints what a repack did to the citations of a reader's installed pack: saved places, links and notes point at them.
 * Reads the previous pack named by `outDir`'s catalog, before this run prunes it.
 */
async function reportRowChanges(
  id: string,
  previous: CatalogReader | undefined,
  outDir: string,
  wires: readonly Uint8Array[],
): Promise<void> {
  if (!previous) return;
  const files = previous.collections?.length ? previous.collections.map((c) => c.zstFile) : [previous.zstFile];
  const before: RowHashes = new Map();
  try {
    for (const file of files) {
      readRowHashes(await Bun.zstdDecompress(await Bun.file(join(outDir, file)).bytes()), before);
    }
  } catch (error) {
    // A missing file or an older wire format: the pack is still built, only unchecked.
    console.warn(`warning: ${id}: citations not compared with the previous pack: ${(error as Error).message}`);
    return;
  }
  const after: RowHashes = new Map();
  for (const wire of wires) readRowHashes(wire, after);
  const changes = rowChanges(before, after);
  console.log(changes.length
    ? `${id}: citations changed since the previous pack, in ${changes.length} works:\n  ${changes.join("\n  ")}`
    : `${id}: same citations and source texts as the previous pack`);
}

/** A reader's shelf and the section holding it. */
function shelfFields(id: ReaderId): { section: string; shelf: ShelfId } {
  const shelf = READERS[id].shelf;
  const section = SECTIONS.find((s) => s.shelves.some((sh) => sh.id === shelf))!;
  return { section: section.id, shelf };
}

async function runPack(argv: readonly string[]): Promise<void> {
  const { writeDb, includeFts, allowPartial, outDir, requested } = parsePackArgs(argv);

  const allIds = Object.keys(READERS) as ReaderId[];
  let targets: ReaderId[];
  if (requested.length) {
    for (const id of requested) {
      if (!Object.hasOwn(READERS, id)) {
        throw new Error(`unknown reader "${id}"; expected one of ${allIds.join(", ")}`);
      }
    }
    const wanted = new Set(requested);
    targets = allIds.filter((id) => wanted.has(id));
  } else {
    targets = allIds.filter((id) => existsSync(join(ROOT, "generated", id, "data", "lexicon.json")));
    if (!targets.length) {
      console.error("No built reader data found under generated/<id>/. Run `READER=<id> bun run data` first.");
      process.exit(1);
    }
  }

  await mkdir(outDir, { recursive: true });
  const previousPath = join(outDir, "catalog.json");
  const previous = existsSync(previousPath)
    ? hydrateCatalogWorks((await Bun.file(previousPath).json()) as PackCatalog)
    : undefined;

  const langBundles = new Map<string, {
    pack: LanguagePack;
    dict: Map<string, DictHit>;
    paradigms: Map<string, Paradigm[]>;
  }>();
  const corpusJobs: Promise<CatalogReader>[] = [];

  const mergeLangShards = async (id: ReaderId): Promise<{
    packId: string;
    pack: LanguagePack;
    langRecords: Map<string, DictHit>;
    corpusRecords: Map<string, DictHit>;
    allPara: Map<string, Paradigm[]>;
    corpusPara: Map<string, Paradigm[]>;
  }> => {
    const packId = READERS[id].pack;
    const genDir = join(ROOT, "generated", id);
    const { pack } = (await import(join(ROOT, "packs", packId, "index.ts"))) as { pack: LanguagePack };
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
    return { packId, pack, langRecords, corpusRecords, allPara, corpusPara };
  };

  const citedBy = await citedByNotes();
  for (const id of targets) {
    const genDir = join(ROOT, "generated", id);
    const { site } = (await import(join(corpusDir(id), "site.ts"))) as { site: ReaderSite };
    const { packId, pack, langRecords, corpusRecords, allPara, corpusPara } = await mergeLangShards(id);

    const lexicon = (await Bun.file(join(genDir, "data", "lexicon.json")).json()) as LemmaStat[];
    const { works, activeSite } = await loadBuiltWorks(id, site, genDir, allowPartial);
    addCitedBy(id, works, citedBy);
    const loadedWorkInfos = activeSite.works;

    const workColBySlug = new Map(activeSite.works.map((w) => [w.slug, w.collection]));
    const populatedCols = activeSite.collections
      .map((col) => ({
        col,
        works: works.filter((w) => workColBySlug.get(w.slug) === col.id),
      }))
      .filter((g) => g.works.length > 0);
    const wires: Uint8Array[] = [];

    if (populatedCols.length > 1) {
      const colJobs = populatedCols.map(({ col, works: colWorks }) => {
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
        wires.push(built.wireBytes);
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
            ...(col.group ? { group: col.group } : {}),
            rows: built.stats.rows,
            tokens: built.stats.tokens,
            lemmas: built.stats.lemmas,
            works: built.catalogWorks,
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
              : sliceCollectionData(activeSite, pack, works, lexicon, corpusRecords, allPara, langRecords).lexicon;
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
          const { siteFile, siteSha256 } = await writeSiteMetaFile(activeSite, outDir);
          return {
            id,
            pack: packId,
            ...shelfFields(id),
            name: activeSite.name,
            shortName: activeSite.shortName,
            language: pack.name,
            eyebrow: activeSite.eyebrow,
            ftsIncluded: includeFts,
            rows: totalRows,
            tokens: totalTokens,
            lemmas: activeLemmas,
            works: [],
            file: `corpus-${id}.db`,
            zstFile: "",
            bytes: dbBytes ?? totalBytes,
            zstBytes: totalZstBytes,
            sha256: combinedSha,
            zstSha256: "",
            collections,
            siteFile,
            siteSha256,
          };
        }),
      );
    } else {
      const activeLex = loadedWorkInfos.length === site.works.length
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
      wires.push(built.wireBytes);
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
            ...shelfFields(id),
            name: activeSite.name,
            shortName: activeSite.shortName,
            language: pack.name,
            eyebrow: activeSite.eyebrow,
            ftsIncluded: includeFts,
            rows: built.stats.rows,
            tokens: built.stats.tokens,
            lemmas: built.stats.lemmas,
            works: built.catalogWorks,
            ...wire,
            ...(dbBytes !== undefined ? { bytes: dbBytes } : {}),
          };
        }),
      );
    }

    await reportRowChanges(id, previous?.readers.find((r) => r.id === id), outDir, wires);
  }

  // When packing a subset of readers, still merge lex/para shards from every other built reader sharing the same
  // language pack so lang-<pack> never silently drops sibling readers' dictionary entries.
  if (requested.length) {
    const targetSet = new Set(targets);
    for (const id of allIds) {
      if (targetSet.has(id) || !langBundles.has(READERS[id].pack)) continue;
      if (!existsSync(join(ROOT, "generated", id, "data", "lexicon.json"))) {
        console.warn(`warning: ${id} shares lang-${READERS[id].pack} but is not built under generated/${id}/; lang-${READERS[id].pack} will omit it`);
        continue;
      }
      await mergeLangShards(id);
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
        // Ultra level 22 trims grc and lat 3–4% but the smaller packs under 0.5%; keeping those at 19 keeps their
        // content-addressed names, so installed copies aren't re-downloaded for nothing.
        const level = built.wireBytes.byteLength >= 32 * 1024 * 1024 ? 22 : 19;
        const wire = await writeWirePackFile(built.wireBytes, `lang-${packId}.db`, outDir, { level });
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

  const builtReaders = await Promise.all(corpusJobs);
  const builtLanguages: Record<string, CatalogLanguage> = Object.fromEntries(await Promise.all(langJobs));

  let catalogReaders = builtReaders;
  let catalogLanguages = builtLanguages;
  const existingCatalogPath = join(outDir, "catalog.json");
  if (requested.length && existsSync(existingCatalogPath)) {
    const existing = hydrateCatalogWorks((await Bun.file(existingCatalogPath).json()) as PackCatalog);
    const byId = new Map<string, CatalogReader>();
    for (const r of existing.readers) {
      if (Object.hasOwn(READERS, r.id)) byId.set(r.id, r);
    }
    for (const r of builtReaders) byId.set(r.id, r);
    catalogReaders = allIds.map((id) => byId.get(id)).filter((r): r is CatalogReader => r !== undefined);
    catalogLanguages = { ...existing.languages, ...builtLanguages };
  }

  const activeShelfIds = new Set(catalogReaders.map((r) => r.shelf));
  const catalogSections = SECTIONS
    .map(({ id, title, subtitle, shelves }) => ({
      id,
      title,
      subtitle,
      shelves: shelves.filter((s) => activeShelfIds.has(s.id)),
    }))
    .filter((s) => s.shelves.length > 0);

  const catalogPath = await writePackCatalog(outDir, {
    schemaVersion: PACK_SCHEMA_VERSION,
    sections: catalogSections,
    languages: catalogLanguages,
    readers: catalogReaders,
  });
  // Prune stale pack/site artifacts. Full runs prune all unreferenced files; partial runs prune only rebuilt readers/langs.
  const expected = new Set<string>([
    "catalog.json",
    ...catalogReaders.flatMap((r) => [
      ...(r.collections?.length ? r.collections.map((c) => c.zstFile) : [r.zstFile]),
      ...(r.siteFile ? [r.siteFile] : []),
      ...(writeDb ? [r.file] : []),
    ]),
    ...Object.values(catalogLanguages).flatMap((l) => [l.zstFile, ...(writeDb ? [l.file] : [])]),
  ]);
  const isArtifact = (name: string) =>
    name.endsWith(".db") || name.endsWith(".db.zst") || name.endsWith(".pack.zst") || (name.startsWith("site-") && name.endsWith(".json"));
  const matchesReader = (name: string, id: string): boolean => {
    if (name === `corpus-${id}.db` || name === `corpus-${id}.db.zst`) return true;
    if (name.startsWith(`corpus-${id}.`) || name.startsWith(`site-${id}.`)) return true;
    if (!name.startsWith(`corpus-${id}-`)) return false;
    return !allIds.some((other) => other !== id && other.startsWith(`${id}-`) && (name.startsWith(`corpus-${other}-`) || name.startsWith(`corpus-${other}.`)));
  };
  const inPartialScope = (name: string) =>
    targets.some((id) => matchesReader(name, id))
    || Object.keys(builtLanguages).some((p) => name.startsWith(`lang-${p}.`));
  for (const name of await readdir(outDir)) {
    if (isArtifact(name) && !expected.has(name) && (!requested.length || inPartialScope(name))) {
      await rm(join(outDir, name), { force: true });
      console.log(`pruned stale ${name}`);
    }
  }
  const totalRaw = catalogReaders.reduce((n, r) => n + r.bytes, 0)
    + Object.values(catalogLanguages).reduce((n, l) => n + l.bytes, 0);
  const totalZst = catalogReaders.reduce((n, r) => n + r.zstBytes, 0)
    + Object.values(catalogLanguages).reduce((n, l) => n + l.zstBytes, 0);
  console.log(`TOTAL${" ".repeat(15)} ${fmtMB(totalRaw)} raw  ${fmtMB(totalZst)} zst  → ${catalogPath}`);
}

if (import.meta.main) {
  await runPack(process.argv.slice(2));
}
