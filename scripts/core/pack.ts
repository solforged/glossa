// Builds offline-first SQLite packs from reader data (scripts/core/outputs.ts):
//   corpus-<id>.db   one reader's works, compact token spans, uncapped concordance postings, FTS5, corpus names dict
//   lang-<pack>.db   shared language dictionaries and inflection tables merged across all readers of that language
//   catalog.json     manifest of every language and corpus pack (hashes, sizes, works and citation abbreviations)
//
// Also exports USER_DB_SCHEMA for the local learner database (known vocabulary, FSRS cards, progress, bookmarks).
// Inside a corpus pack, rows/tokens/postings use compact local integer IDs (ordered by frequency for 1-byte varints);
// across packs, joins use stable natural keys (`fold` for dictionaries, `(lang, lemma, homograph)` for user state)
// so rebuilding or adding a reader never renumbers another pack or invalidates user data.
import { Database } from "bun:sqlite";
import { mkdir, rename, rm } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import type { LanguagePack } from "../../src/lang/types";
import type { DictHit } from "../../src/lib/dict";
import { parseMorph } from "../../src/lib/morph";
import {
  buildCompressedBlocks,
  decodeCompressedBlock,
  encodeIdList,
  encodePostings,
  encodeRowSource,
  encodeRowTranslations,
  PACK_SCHEMA_VERSION,
  rowSearchSource,
  SIDE_SEP,
  UNIT_SEP,
  USER_DB_SCHEMA,
  type CatalogLanguage,
  type CatalogReader,
  type CatalogWork,
  type CompressedPackInfo,
  type PackCatalog,
  type Posting,
} from "../../src/lib/pack-codec";
import type { Paradigm } from "../../src/lib/paradigm";
import type { ReaderSite } from "../../src/sites/types";
import { sourceUnits, textUnits, type Analysis, type LemmaStat, type Work } from "./types";

export {
  PACK_SCHEMA_VERSION,
  USER_DB_SCHEMA,
  type CatalogLanguage,
  type CatalogReader,
  type CatalogWork,
  type CompressedPackInfo,
  type PackCatalog,
};

/** SQLite DDL for a corpus pack (`corpus-<reader>.db`). */
export const CORPUS_DB_SCHEMA = `
CREATE TABLE meta (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
) WITHOUT ROWID;

CREATE TABLE works (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  meta_json TEXT NOT NULL
);

CREATE TABLE morphs (
  id INTEGER PRIMARY KEY,
  ud TEXT UNIQUE NOT NULL
);

CREATE TABLE lemmas (
  id INTEGER PRIMARY KEY,
  lemma TEXT NOT NULL,
  fold TEXT NOT NULL,
  search_key TEXT NOT NULL DEFAULT '',
  homograph TEXT NOT NULL DEFAULT '',
  classes TEXT NOT NULL DEFAULT '',
  upos TEXT NOT NULL,
  morph_id INTEGER NOT NULL,
  gloss TEXT NOT NULL,
  count INTEGER NOT NULL
);

CREATE TABLE analyses (
  id INTEGER PRIMARY KEY,
  lemma_id INTEGER NOT NULL,
  morph_id INTEGER NOT NULL,
  src TEXT NOT NULL,
  seg TEXT
);

CREATE TABLE rows (
  id INTEGER PRIMARY KEY,
  work_id INTEGER NOT NULL,
  ord INTEGER NOT NULL,
  cite TEXT NOT NULL,
  continues INTEGER NOT NULL DEFAULT 0,
  src_text TEXT NOT NULL,
  tr_text TEXT,
  layout_json TEXT,
  tr_layout_json TEXT,
  tok_blob BLOB NOT NULL,
  lemmas_blob BLOB NOT NULL
);

CREATE TABLE lemma_postings (
  lemma_id INTEGER NOT NULL,
  work_id INTEGER NOT NULL,
  count INTEGER NOT NULL,
  postings BLOB NOT NULL,
  PRIMARY KEY (lemma_id, work_id)
) WITHOUT ROWID;

CREATE TABLE notes (
  work_id INTEGER NOT NULL,
  key TEXT NOT NULL,
  html TEXT NOT NULL,
  PRIMARY KEY (work_id, key)
) WITHOUT ROWID;

CREATE TABLE dict_blocks (
  first_fold TEXT PRIMARY KEY,
  body BLOB NOT NULL
) WITHOUT ROWID;
`;

/** SQLite DDL for a shared language pack (`lang-<pack>.db`). */
export const LANG_DB_SCHEMA = `
CREATE TABLE meta (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
) WITHOUT ROWID;

CREATE TABLE dict_blocks (
  first_fold TEXT PRIMARY KEY,
  body BLOB NOT NULL
) WITHOUT ROWID;

CREATE TABLE para_blocks (
  first_fold TEXT PRIMARY KEY,
  body BLOB NOT NULL
) WITHOUT ROWID;
`;

const deflate = (raw: Uint8Array): Uint8Array => deflateRawSync(raw, { level: 9 });
export const inflateBlock = <T>(body: Uint8Array): Record<string, T> =>
  decodeCompressedBlock<T>(body, (buf) => inflateRawSync(buf));

// ---------------------------------------------------------------------------------------------------------------
// Splitting & merging language-shared vs corpus-specific dictionaries and paradigms

/** Dictionary ids that belong to one corpus rather than the shared language (currently proper-name indices). */
export function corpusDictionaryIds(pack: LanguagePack): Set<string> {
  return new Set(pack.dictionaries.filter((d) => d.style === "names").map((d) => d.id));
}

/** Splits a reader's dictionary records into shared language entries and corpus-local entries (e.g. Toynbee, Bellows). */
export function splitDictRecords(
  records: ReadonlyMap<string, DictHit>,
  corpusIds: ReadonlySet<string>,
): { langRecords: Map<string, DictHit>; corpusRecords: Map<string, DictHit> } {
  const langRecords = new Map<string, DictHit>();
  const corpusRecords = new Map<string, DictHit>();
  for (const [key, hit] of records) {
    const langEntries: DictHit["entries"] = {};
    const corpusEntries: DictHit["entries"] = {};
    const langNotes: Record<string, string> = {};
    const corpusNotes: Record<string, string> = {};
    for (const [dictId, articles] of Object.entries(hit.entries)) {
      if (!articles.length) continue;
      if (corpusIds.has(dictId)) {
        corpusEntries[dictId] = articles;
        if (hit.notes?.[dictId]) corpusNotes[dictId] = hit.notes[dictId]!;
      } else {
        langEntries[dictId] = articles;
        if (hit.notes?.[dictId]) langNotes[dictId] = hit.notes[dictId]!;
      }
    }
    const hasLang = Object.keys(langEntries).length > 0 || Boolean(hit.parts?.length) || Boolean(hit.reading);
    if (hasLang) {
      langRecords.set(key, {
        entries: langEntries,
        ...(hit.via ? { via: hit.via } : {}),
        ...(hit.parts?.length ? { parts: hit.parts } : {}),
        ...(hit.reading ? { reading: hit.reading } : {}),
        ...(Object.keys(langNotes).length ? { notes: langNotes } : {}),
      });
    }
    if (Object.keys(corpusEntries).length > 0) {
      corpusRecords.set(key, {
        entries: corpusEntries,
        ...(Object.keys(corpusNotes).length ? { notes: corpusNotes } : {}),
      });
    }
  }
  return { langRecords, corpusRecords };
}

/** Keep distinct articles under the same headword, including reader-specific senses and examples. */
export function mergeDictRecords(target: Map<string, DictHit>, incoming: ReadonlyMap<string, DictHit>): void {
  for (const [key, hit] of incoming) {
    const existing = target.get(key);
    if (!existing) {
      target.set(key, {
        entries: Object.fromEntries(Object.entries(hit.entries).map(([id, list]) => [id, [...list]])),
        ...(hit.via ? { via: hit.via } : {}),
        ...(hit.parts?.length ? { parts: [...hit.parts] } : {}),
        ...(hit.reading ? { reading: hit.reading } : {}),
        ...(hit.notes ? { notes: { ...hit.notes } } : {}),
      });
      continue;
    }
    for (const [dictId, articles] of Object.entries(hit.entries)) {
      const current = existing.entries[dictId];
      if (!current) {
        existing.entries[dictId] = [...articles];
        continue;
      }
      for (const article of articles) {
        if (!current.some((a) => a.head === article.head && isDeepStrictEqual(a, article))) current.push(article);
      }
    }
    if (!existing.via && hit.via) existing.via = hit.via;
    if (!existing.parts && hit.parts?.length) existing.parts = [...hit.parts];
    if (!existing.reading && hit.reading) existing.reading = hit.reading;
    if (hit.notes) existing.notes = { ...hit.notes, ...existing.notes };
  }
}

/**
 * Merges paradigm records from another reader of the same language: prefers non-edition sources
 * (e.g. Wiktionary) over attested-only edition tables, unions distinct cell forms across readers
 * so extra/variant cells survive regardless of merge order, and sums attested form counts.
 */
export function mergeParadigmRecords(target: Map<string, Paradigm[]>, incoming: ReadonlyMap<string, Paradigm[]>): void {
  for (const [key, list] of incoming) {
    const existing = target.get(key);
    if (!existing) {
      target.set(key, structuredClone(list));
      continue;
    }
    for (const para of list) {
      const match = existing.find((p) => p.lemma === para.lemma && p.kind === para.kind);
      if (!match) {
        existing.push(structuredClone(para));
        continue;
      }
      const promoteIncoming = match.source === "edition" && para.source !== "edition";
      if (promoteIncoming) {
        const prevCells = match.cells;
        match.cells = structuredClone(para.cells);
        match.source = para.source;
        if (para.label) match.label = para.label;
        if (para.note) match.note = para.note;
        for (const [cell, forms] of Object.entries(prevCells)) {
          const dst = (match.cells[cell] ??= []);
          for (const form of forms) if (!dst.includes(form)) dst.push(form);
        }
      } else {
        for (const [cell, forms] of Object.entries(para.cells)) {
          const dst = (match.cells[cell] ??= []);
          for (const form of forms) if (!dst.includes(form)) dst.push(form);
        }
        if (!match.label && para.label) match.label = para.label;
        if (!match.note && para.note) match.note = para.note;
      }
      for (const [cell, forms] of Object.entries(para.attested)) {
        const dst = (match.attested[cell] ??= {});
        for (const [form, count] of Object.entries(forms)) dst[form] = (dst[form] ?? 0) + count;
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Corpus pack builder (`corpus-<id>.db`)

export interface CorpusPackInput {
  site: ReaderSite;
  pack: LanguagePack;
  works: readonly Work[];
  /** Lexicon metadata from `generated/<id>/data/lexicon.json` (glosses, homographs, expected counts). */
  lexicon: readonly LemmaStat[];
  /** Corpus-specific dictionary entries (style === "names"), keyed by `pack.fold(lemma)`. */
  corpusDict?: ReadonlyMap<string, DictHit>;
  /** Output path for the `.db` file (written via temp file and atomically renamed). */
  outPath: string;
  /** Build FTS5 index into the DB (default true). Pass false to let clients build FTS5 locally on install. */
  includeFts?: boolean;
  /** Target uncompressed block size for corpus `dict_blocks` (default 16 KB). */
  targetBlockBytes?: number;
}

export interface CorpusPackStats {
  works: number;
  rows: number;
  tokens: number;
  morphs: number;
  lemmas: number;
  analyses: number;
  postings: number;
  dictBlocks: number;
  bytes: number;
}

interface LemmaEntry {
  id: number;
  lemma: string;
  fold: string;
  searchKey: string;
  homograph: string;
  classes: string[];
  upos: string;
  morphId: number;
  gloss: string;
  expectedCount?: number;
  count: number;
}

/** Builds a self-contained `corpus-<id>.db` SQLite pack. */
export async function buildCorpusPack(input: CorpusPackInput): Promise<CorpusPackStats> {
  const { site, pack, works, lexicon, corpusDict, outPath, includeFts = true, targetBlockBytes = 16_384 } = input;
  const sourceSides = site.sides.filter((s) => s.role === "source");
  if (sourceSides.length !== 1) {
    throw new Error(`${site.id}: pack builder expects exactly 1 source side, got ${sourceSides.length}`);
  }
  const sourceSideId = sourceSides[0]!.id;
  const translationSideIds = site.sides.filter((s) => s.role === "translation").map((s) => s.id);

  const workInfoBySlug = new Map(site.works.map((w) => [w.slug, w]));
  for (const work of works) {
    if (!workInfoBySlug.has(work.slug)) throw new Error(`${site.id}: work "${work.slug}" is not listed in site.ts`);
  }

  // 1. Intern morph strings across the corpus.
  const morphIds = new Map<string, number>();
  const getMorphId = (ud: string): number => {
    let id = morphIds.get(ud);
    if (id === undefined) {
      id = morphIds.size + 1;
      morphIds.set(ud, id);
    }
    return id;
  };

  // 2. Register lexicon lemmas first (already sorted by descending frequency → top 127 lemmas get 1-byte varints!).
  const lemmas: LemmaEntry[] = [];
  const lemmasByText = new Map<string, LemmaEntry[]>();
  const registerLemma = (entry: Omit<LemmaEntry, "id">): LemmaEntry => {
    const full: LemmaEntry = { ...entry, id: lemmas.length + 1 };
    lemmas.push(full);
    const list = lemmasByText.get(full.lemma);
    if (list) list.push(full);
    else lemmasByText.set(full.lemma, [full]);
    return full;
  };

  for (const stat of lexicon) {
    const upos = parseMorph(stat.morph).upos;
    registerLemma({
      lemma: stat.lemma,
      fold: pack.fold(stat.lemma),
      searchKey: pack.searchKey(stat.lemma),
      homograph: stat.homograph ?? "",
      classes: stat.classes ? [...stat.classes] : [],
      upos,
      morphId: getMorphId(stat.morph),
      gloss: stat.gloss,
      expectedCount: stat.count,
      count: 0,
    });
  }

  /** Resolves a single analysis (lemma + UPOS) to its `lemmas.id`, creating a count=0 entry for candidate-only lemmas. */
  const resolveAnalysisLemma = (lemma: string, morph: string): LemmaEntry => {
    const upos = parseMorph(morph).upos;
    const list = lemmasByText.get(lemma);
    if (list?.length) {
      if (list.length === 1) return list[0]!;
      return list.find((entry) => entry.classes.includes(upos)) ?? list.find((entry) => !entry.homograph) ?? list[0]!;
    }
    return registerLemma({
      lemma,
      fold: pack.fold(lemma),
      searchKey: pack.searchKey(lemma),
      homograph: "",
      classes: [],
      upos,
      morphId: getMorphId(morph),
      gloss: "",
      count: 0,
    });
  };

  /**
   * Resolves a token's readings for one lemma to a single concordance entry, matching `scripts/core/outputs.ts`:
   * when a lemma is split into homographs, all readings of the token must agree on one homograph entry.
   */
  const resolveConcordanceLemma = (lemma: string, readings: readonly Analysis[]): LemmaEntry | undefined => {
    const list = lemmasByText.get(lemma);
    if (!list?.length) return undefined;
    if (list.length === 1 && !list[0]!.classes.length) return list[0]!;
    const matched = new Set<LemmaEntry | undefined>();
    for (const reading of readings) {
      const upos = parseMorph(reading[1]).upos;
      matched.add(list.find((entry) => entry.classes.includes(upos)));
    }
    if (matched.size !== 1 || matched.has(undefined)) return undefined;
    return [...matched][0]!;
  };

  // 3. Pass 1: count corpus-wide analysis frequencies so the most frequent analyses get the lowest IDs (1-byte varints!).
  interface UniqueAnalysis {
    key: string;
    lemmaId: number;
    morphId: number;
    src: Analysis[2];
    seg: string | null;
    freq: number;
    id: number;
  }
  const analysisByKey = new Map<string, UniqueAnalysis>();
  const analysisKey = (lemmaId: number, morphId: number, src: string, seg: string | null) =>
    `${lemmaId}\t${morphId}\t${src}\t${seg ?? ""}`;

  // Cache work-local analysis id -> UniqueAnalysis per work.
  const workAnalysisLookup = new Map<string, UniqueAnalysis[]>();
  for (const work of works) {
    const mapped: UniqueAnalysis[] = work.analyses.map((a) => {
      const lemmaEntry = resolveAnalysisLemma(a[0], a[1]);
      const morphId = getMorphId(a[1]);
      const seg = a[3] ?? null;
      const key = analysisKey(lemmaEntry.id, morphId, a[2], seg);
      let rec = analysisByKey.get(key);
      if (!rec) {
        rec = { key, lemmaId: lemmaEntry.id, morphId, src: a[2], seg, freq: 0, id: 0 };
        analysisByKey.set(key, rec);
      }
      return rec;
    });
    workAnalysisLookup.set(work.slug, mapped);
    for (const row of work.rows) {
      for (const unit of sourceUnits(row, sourceSideId)) {
        for (const line of unit.lines) {
          for (const piece of line) {
            if (typeof piece === "string") continue;
            for (const localId of piece[1]) mapped[localId]!.freq++;
          }
        }
      }
    }
  }
  const sortedAnalyses = [...analysisByKey.values()].sort(
    (a, b) =>
      b.freq - a.freq
      || a.lemmaId - b.lemmaId
      || a.morphId - b.morphId
      || (a.src < b.src ? -1 : a.src > b.src ? 1 : 0)
      || ((a.seg ?? "") < (b.seg ?? "") ? -1 : (a.seg ?? "") > (b.seg ?? "") ? 1 : 0),
  );
  sortedAnalyses.forEach((a, i) => { a.id = i + 1; });

  // 4. Pass 2: encode rows, postings, and per-row unique lemma sets.
  const postingsByKey = new Map<string, { lemmaId: number; workId: number; list: Posting[] }>();
  const addPosting = (lemmaId: number, workId: number, posting: Posting) => {
    const key = `${lemmaId}:${workId}`;
    let bucket = postingsByKey.get(key);
    if (!bucket) {
      bucket = { lemmaId, workId, list: [] };
      postingsByKey.set(key, bucket);
    }
    bucket.list.push(posting);
  };

  interface PackedRow {
    id: number;
    workId: number;
    ord: number;
    cite: string;
    continues: number;
    srcText: string;
    trText: string | null;
    layoutJson: string | null;
    trLayoutJson: string | null;
    tokBlob: Uint8Array;
    lemmasBlob: Uint8Array;
    ftsSrc: string;
    ftsTr: string;
  }
  const packedRows: PackedRow[] = [];
  let totalTokens = 0;
  let totalPostings = 0;
  let nextRowId = 1;

  for (let wIdx = 0; wIdx < works.length; wIdx++) {
    const work = works[wIdx]!;
    const workId = wIdx + 1;
    const mapped = workAnalysisLookup.get(work.slug)!;

    for (let ord = 0; ord < work.rows.length; ord++) {
      const row = work.rows[ord]!;
      const rowId = nextRowId++;
      const srcUnits = sourceUnits(row, sourceSideId);
      const encodedSrc = encodeRowSource(srcUnits, (localId) => mapped[localId]!.id);
      const trSides = translationSideIds.map((sideId) => textUnits(row, sideId));
      const encodedTr = encodeRowTranslations(trSides);

      // Walk source tokens in exact same order as `encodeRowSource` to collect postings and row lemma IDs.
      const rowLemmaIds = new Set<number>();
      let tokIdx = 0;
      for (const unit of srcUnits) {
        for (const line of unit.lines) {
          for (const piece of line) {
            if (typeof piece === "string") continue;
            const as = piece[1].map((id) => work.analyses[id]!);
            const hasEdition = as.some((a) => a[2] === "e");
            const lemmaNames = new Set(as.filter((a) => a[2] === "e").map((a) => a[0]));
            let probable = false;
            if (!lemmaNames.size) {
              const cands = new Set(as.map((a) => a[0]));
              if (cands.size === 1) {
                lemmaNames.add([...cands][0]!);
                probable = true;
              }
            }
            for (const lemmaName of lemmaNames) {
              const readings = as.filter((a) => a[0] === lemmaName && (!hasEdition || a[2] === "e"));
              const entry = resolveConcordanceLemma(lemmaName, readings);
              if (!entry) continue;
              entry.count++;
              rowLemmaIds.add(entry.id);
              addPosting(entry.id, workId, { rowId, tokIdx, probable });
              totalPostings++;
            }
            tokIdx++;
          }
        }
      }
      if (tokIdx !== encodedSrc.tokens.length) {
        throw new Error(`${site.id}/${work.slug}#${row.id}: token count mismatch (${tokIdx} vs ${encodedSrc.tokens.length})`);
      }
      totalTokens += tokIdx;

      const ftsSrc = includeFts
        ? rowSearchSource(row, [sourceSideId], work.analyses, pack.searchKey, pack.searchContext)
        : "";
      const ftsTr = includeFts && encodedTr.trText
        ? encodedTr.trText.replaceAll(SIDE_SEP, " ").replaceAll(UNIT_SEP, " ").replace(/\n+/g, " ")
        : "";

      packedRows.push({
        id: rowId,
        workId,
        ord,
        cite: row.id,
        continues: row.continues ? 1 : 0,
        srcText: encodedSrc.text,
        trText: encodedTr.trText,
        layoutJson: encodedSrc.layoutJson,
        trLayoutJson: encodedTr.trLayoutJson,
        tokBlob: encodedSrc.tokBlob,
        lemmasBlob: encodeIdList([...rowLemmaIds].sort((a, b) => a - b)),
        ftsSrc,
        ftsTr,
      });
    }
  }

  // Exactness invariant: our uncapped posting totals must equal lexicon.json counts for every lexicon entry.
  for (const entry of lemmas) {
    if (entry.expectedCount !== undefined && entry.count !== entry.expectedCount) {
      throw new Error(
        `${site.id}: lemma "${entry.lemma}" (${entry.homograph || "default"}) counted ${entry.count} postings, expected ${entry.expectedCount}`,
      );
    }
  }

  // 5. Write SQLite database atomically.
  await mkdir(dirname(outPath), { recursive: true });
  const tmpPath = `${outPath}.tmp-${process.pid}-${Date.now()}`;
  await rm(tmpPath, { force: true });

  const db = new Database(tmpPath, { create: true });
  let dictBlockCount = 0;
  try {
    db.run("PRAGMA page_size = 4096");
    db.run("PRAGMA journal_mode = OFF");
    db.run("PRAGMA synchronous = OFF");
    db.exec(CORPUS_DB_SCHEMA);

    const siteMeta = {
      id: site.id,
      name: site.name,
      shortName: site.shortName,
      eyebrow: site.eyebrow,
      lede: site.lede,
      credits: site.credits,
      corpus: site.corpus,
      searchHint: site.searchHint,
      searchPlaceholder: site.searchPlaceholder,
      countNote: site.countNote,
      sides: site.sides,
      collections: site.collections,
      groups: site.groups,
      sourceNotes: site.sourceNotes,
      ...(site.notes ? { notes: site.notes } : {}),
    };

    const insertMeta = db.prepare("INSERT INTO meta (k, v) VALUES (?, ?)");
    const insertWork = db.prepare("INSERT INTO works (id, slug, meta_json) VALUES (?, ?, ?)");
    const insertMorph = db.prepare("INSERT INTO morphs (id, ud) VALUES (?, ?)");
    const insertLemma = db.prepare(
      "INSERT INTO lemmas (id, lemma, fold, search_key, homograph, classes, upos, morph_id, gloss, count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    );
    const insertAnalysis = db.prepare("INSERT INTO analyses (id, lemma_id, morph_id, src, seg) VALUES (?, ?, ?, ?, ?)");
    const insertRow = db.prepare(
      "INSERT INTO rows (id, work_id, ord, cite, continues, src_text, tr_text, layout_json, tr_layout_json, tok_blob, lemmas_blob) "
      + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    );
    const insertPosting = db.prepare("INSERT INTO lemma_postings (lemma_id, work_id, count, postings) VALUES (?, ?, ?, ?)");
    const insertNote = db.prepare("INSERT INTO notes (work_id, key, html) VALUES (?, ?, ?)");
    const insertDictBlock = db.prepare("INSERT INTO dict_blocks (first_fold, body) VALUES (?, ?)");

    db.transaction(() => {
      insertMeta.run("schema_version", String(PACK_SCHEMA_VERSION));
      insertMeta.run("kind", "corpus");
      insertMeta.run("reader_id", site.id);
      insertMeta.run("lang_code", pack.code);
      insertMeta.run("lang_name", pack.name);
      if (pack.dir) insertMeta.run("lang_dir", pack.dir);
      insertMeta.run("fts_included", includeFts ? "1" : "0");
      insertMeta.run("dict_compression", "deflate-raw");
      insertMeta.run("site_json", JSON.stringify(siteMeta));

      works.forEach((work, i) => {
        const info = workInfoBySlug.get(work.slug)!;
        const meta = work.intro?.length ? { ...info, intro: work.intro } : info;
        insertWork.run(i + 1, work.slug, JSON.stringify(meta));
        for (const [key, html] of Object.entries(work.notes)) {
          insertNote.run(i + 1, key, html);
        }
      });

      for (const [ud, id] of morphIds) insertMorph.run(id, ud);
      for (const l of lemmas) {
        insertLemma.run(l.id, l.lemma, l.fold, l.searchKey, l.homograph, l.classes.join(","), l.upos, l.morphId, l.gloss, l.count);
      }
      for (const a of sortedAnalyses) insertAnalysis.run(a.id, a.lemmaId, a.morphId, a.src, a.seg);
      for (const r of packedRows) {
        insertRow.run(
          r.id, r.workId, r.ord, r.cite, r.continues, r.srcText, r.trText, r.layoutJson, r.trLayoutJson, r.tokBlob, r.lemmasBlob,
        );
      }
      for (const bucket of postingsByKey.values()) {
        insertPosting.run(bucket.lemmaId, bucket.workId, bucket.list.length, encodePostings(bucket.list));
      }
      if (corpusDict?.size) {
        const blocks = buildCompressedBlocks(corpusDict.entries(), deflate, targetBlockBytes);
        dictBlockCount = blocks.length;
        for (const block of blocks) insertDictBlock.run(block.firstFold, block.body);
      }
    })();

    db.run("CREATE INDEX idx_rows_work ON rows(work_id, ord)");
    db.run("CREATE INDEX idx_rows_work_cite ON rows(work_id, cite)");
    db.run("CREATE INDEX idx_lemmas_fold ON lemmas(fold)");
    db.run("CREATE INDEX idx_lemmas_lemma ON lemmas(lemma, homograph)");

    if (includeFts) {
      db.run("CREATE VIRTUAL TABLE rows_fts USING fts5(src, tr, content='', tokenize='unicode61')");
      const insertFts = db.prepare("INSERT INTO rows_fts(rowid, src, tr) VALUES (?, ?, ?)");
      db.transaction(() => {
        for (const r of packedRows) insertFts.run(r.id, r.ftsSrc, r.ftsTr);
      })();
    }

    db.run("VACUUM");
    db.run("PRAGMA optimize");
  } finally {
    db.close();
  }

  await rename(tmpPath, outPath);
  const bytes = Bun.file(outPath).size;
  return {
    works: works.length,
    rows: packedRows.length,
    tokens: totalTokens,
    morphs: morphIds.size,
    lemmas: lemmas.length,
    analyses: sortedAnalyses.length,
    postings: totalPostings,
    dictBlocks: dictBlockCount,
    bytes,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Language pack builder (`lang-<pack>.db`)

export interface LangPackInput {
  packId: string;
  pack: LanguagePack;
  dictRecords: ReadonlyMap<string, DictHit>;
  paradigms?: ReadonlyMap<string, Paradigm[]>;
  outPath: string;
  targetBlockBytes?: number;
}

export interface LangPackStats {
  dictEntries: number;
  dictBlocks: number;
  paradigmKeys: number;
  paradigmBlocks: number;
  bytes: number;
}

/** Builds a shared `lang-<pack>.db` SQLite pack with sorted 16 KB raw-deflate blocks. */
export async function buildLangPack(input: LangPackInput): Promise<LangPackStats> {
  const { packId, pack, dictRecords, paradigms, outPath, targetBlockBytes = 16_384 } = input;
  await mkdir(dirname(outPath), { recursive: true });
  const tmpPath = `${outPath}.tmp-${process.pid}-${Date.now()}`;
  await rm(tmpPath, { force: true });

  const dictBlocks = buildCompressedBlocks(dictRecords.entries(), deflate, targetBlockBytes);
  const paraBlocks = paradigms?.size ? buildCompressedBlocks(paradigms.entries(), deflate, targetBlockBytes) : [];

  const db = new Database(tmpPath, { create: true });
  try {
    db.run("PRAGMA page_size = 4096");
    db.run("PRAGMA journal_mode = OFF");
    db.run("PRAGMA synchronous = OFF");
    db.exec(LANG_DB_SCHEMA);

    const insertMeta = db.prepare("INSERT INTO meta (k, v) VALUES (?, ?)");
    const insertDict = db.prepare("INSERT INTO dict_blocks (first_fold, body) VALUES (?, ?)");
    const insertPara = db.prepare("INSERT INTO para_blocks (first_fold, body) VALUES (?, ?)");

    db.transaction(() => {
      insertMeta.run("schema_version", String(PACK_SCHEMA_VERSION));
      insertMeta.run("kind", "lang");
      insertMeta.run("pack_id", packId);
      insertMeta.run("code", pack.code);
      insertMeta.run("name", pack.name);
      if (pack.dir) insertMeta.run("dir", pack.dir);
      insertMeta.run("dict_compression", "deflate-raw");
      insertMeta.run("dict_entries", String(dictRecords.size));
      insertMeta.run("paradigm_keys", String(paradigms?.size ?? 0));
      insertMeta.run("dictionaries_json", JSON.stringify(
        pack.dictionaries.map(({ id, title, fullTitle, style, collapsed, fallbackFor }) => ({
          id, title, fullTitle, style,
          ...(collapsed ? { collapsed } : {}),
          ...(fallbackFor ? { fallbackFor } : {}),
        })),
      ));
      for (const block of dictBlocks) insertDict.run(block.firstFold, block.body);
      for (const block of paraBlocks) insertPara.run(block.firstFold, block.body);
    })();

    db.run("VACUUM");
    db.run("PRAGMA optimize");
  } finally {
    db.close();
  }

  await rename(tmpPath, outPath);
  return {
    dictEntries: dictRecords.size,
    dictBlocks: dictBlocks.length,
    paradigmKeys: paradigms?.size ?? 0,
    paradigmBlocks: paraBlocks.length,
    bytes: Bun.file(outPath).size,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Wire compression (.db.zst) & pack catalog (catalog.json)

const sha256Hex = (data: Uint8Array): string => {
  const hasher = new Bun.CryptoHasher("sha256");
  hasher.update(data);
  return hasher.digest("hex");
};

/** Writes `<dbPath>.zst` (level 19) alongside `<dbPath>` and returns exact byte sizes and SHA-256 digests. */
export async function compressPackFile(dbPath: string, level = 19): Promise<CompressedPackInfo> {
  const raw = new Uint8Array(await Bun.file(dbPath).arrayBuffer());
  const compressed = new Uint8Array(await Bun.zstdCompress(raw, { level }));
  const zstPath = `${dbPath}.zst`;
  await Bun.write(zstPath, compressed);
  return {
    file: basename(dbPath),
    zstFile: basename(zstPath),
    bytes: raw.byteLength,
    zstBytes: compressed.byteLength,
    sha256: sha256Hex(raw),
    zstSha256: sha256Hex(compressed),
  };
}

/** Writes `catalog.json` into `packsDir`. */
export async function writePackCatalog(packsDir: string, catalog: PackCatalog): Promise<string> {
  const outPath = join(packsDir, "catalog.json");
  await Bun.write(outPath, JSON.stringify(catalog, null, 2) + "\n");
  return outPath;
}
