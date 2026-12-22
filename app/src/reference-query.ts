// A language can span several independent SQLite databases. Row, lemma, analysis and work IDs are local to one.
import {
  decodePostings, decodeTokenStream, extractTokenExcerpt,
  type PackedSiteMeta, type PackedWorkMeta, type Posting, type TokenExcerpt, type TokenSpan,
} from "../../src/lib/pack-codec";
import type { HydrationSpelling, PackSqlQueryTarget } from "../../src/lib/pack-wire";
import { foldTranslation } from "../../src/lib/search-highlight";
import type { ConcordanceHit, LemmaDetailData, LexiconPage, LexiconRow, SearchResponse, WorkerMethods } from "./protocol";
import { searchSql } from "./search-sql";
import { foldGloss, VOCAB_KNOWN, VOCAB_LEARNING, VOCAB_NEW, type VocabStatus } from "./study";

type Work = { slug: string; meta: Pick<PackedWorkMeta, "collection" | "title" | "abbr" | "levels" | "sources"> };
export interface ReferenceEdition {
  readerId: string;
  sql: Pick<PackSqlQueryTarget, "queryAll">;
  worksById: ReadonlyMap<number, Work>;
  sides: PackedSiteMeta["sides"];
  hasFts: boolean;
  hasSearchKey: boolean;
  /** The language's search folding, which the query's source terms went through. */
  spelling: Pick<HydrationSpelling, "searchKey" | "searchContext">;
}

function workIds(edition: ReferenceEdition, collection: string): number[] | null {
  if (collection === "all") return null;
  const ids: number[] = [];
  for (const [id, w] of edition.worksById) if (w.meta.collection === collection) ids.push(id);
  return ids;
}

const HAN = /\p{Script=Han}/gu;
/** A word of a translation as the full-text index splits it. */
const TRANSLATION_WORD = /[\p{L}\p{M}\p{N}]+/gu;

/** A query term or a token as words, one per Han character as the index has them. */
const keyWords = (key: string): string[] => key.replace(HAN, " $& ").split(/\s+/).filter(Boolean);

/**
 * Where a term first matches `words`: as whole words if anywhere, else with the last one begun, else with it inside a
 * word (`quality` 0, 1, 2).
 */
function firstTerm(words: readonly string[], terms: readonly string[][]): { at: number; quality: number } | undefined {
  let best: { at: number; quality: number } | undefined;
  for (let at = 0; at < words.length && best?.quality !== 0; at++) {
    for (const term of terms) {
      const end = term.length - 1;
      const word = words[at + end];
      if (word === undefined || !term.every((part, i) => i === end || words[at + i] === part)) continue;
      const quality = word === term[end] ? 0 : word.startsWith(term[end]!) ? 1 : word.includes(term[end]!) ? 2 : undefined;
      if (quality !== undefined && (!best || quality < best.quality)) best = { at, quality };
    }
  }
  return best;
}

/** `extractTokenExcerpt`, keeping a split line's own citation ("299b") where the row opens on that line. */
function excerptAt(
  row: { cite: string; src_text: string; layout_json: string | null },
  tok: TokenSpan,
  contextChars?: number,
): TokenExcerpt {
  const excerpt = extractTokenExcerpt(row.cite, row.src_text, row.layout_json, tok, contextChars);
  const last = (cite: string) => cite.slice(cite.lastIndexOf(".") + 1);
  if (Number.parseInt(last(row.cite), 10) === Number(last(excerpt.cite))) excerpt.cite = row.cite;
  return excerpt;
}

type SearchRow = { work_id: number; cite: string; src_text: string; tr_text: string | null; tok_blob: Uint8Array; layout_json: string | null };

/** The first token of the row that a source term names, in its printed form or an editor's segmented reading of it. */
function sourceMatch(ed: ReferenceEdition, row: SearchRow, terms: readonly string[][]): { tok: TokenSpan; quality: number } | undefined {
  const { searchKey, searchContext } = ed.spelling;
  const tokens = decodeTokenStream(row.tok_blob);
  const words: string[] = [];
  const owners: TokenSpan[] = [];
  const add = (text: string, tok: TokenSpan) => {
    const key = searchKey(text);
    for (const word of keyWords(searchContext ? searchContext(key) : key)) {
      words.push(word);
      owners.push(tok);
    }
  };
  for (const tok of tokens) add(row.src_text.slice(tok.start, tok.start + tok.length), tok);
  let hit = firstTerm(words, terms);
  if (!hit) {
    const ids = tokens.flatMap((tok) => tok.analyses);
    const segs = new Map(ed.sql.queryAll<{ id: number; seg: string }>(
      `SELECT id, seg FROM analyses WHERE src = 'e' AND seg IS NOT NULL AND id IN (${ids.map(() => "?").join(",")})`, ids,
    ).map((a) => [a.id, a.seg]));
    if (!segs.size) return undefined;
    words.length = owners.length = 0;
    for (const tok of tokens) {
      for (const id of tok.analyses) {
        const seg = segs.get(id);
        if (seg) add(seg, tok);
      }
    }
    hit = firstTerm(words, terms);
  }
  return hit && { tok: owners[hit.at]!, quality: hit.quality };
}

/** The citation and printed form of the word a result was found by: in the original, else in the translation. */
function firstMatch(
  ed: ReferenceEdition,
  row: SearchRow,
  sideFilter: "all" | "src" | "tr",
  srcTerms: readonly string[][],
  trTerms: readonly string[][],
): { cite: string; word?: string } {
  const source = sideFilter === "tr" || !srcTerms.length ? undefined : sourceMatch(ed, row, srcTerms);
  if (source?.quality !== 0 && sideFilter !== "src" && row.tr_text && trTerms.length) {
    const found = row.tr_text.match(TRANSLATION_WORD) ?? [];
    const hit = firstTerm(found.map(foldTranslation), trTerms);
    if (hit && (!source || hit.quality < source.quality)) return { cite: row.cite, word: found[hit.at]! };
  }
  if (!source) return { cite: row.cite };
  const excerpt = excerptAt(row, source.tok);
  return { cite: excerpt.cite, word: excerpt.match };
}

/** Count every edition but fetch only the part of the requested page that falls within each one. */
export function searchPassages(editions: ReferenceEdition[], args: Parameters<WorkerMethods["searchCorpus"]>[0]): SearchResponse {
  const result: SearchResponse = { total: 0, hits: [], usedFts: true };
  const srcTerms = args.rawTerms.map(keyWords).filter((term) => term.length);
  const trTerms = (args.trTerms?.length ? args.trTerms : args.rawTerms).map(keyWords).filter((term) => term.length);
  for (const ed of editions) {
    const offset = Math.max(0, (args.offset ?? 0) - result.total);
    const limit = args.limit - result.hits.length;
    const sql = searchSql({ ...args, limit, offset }, ed.hasFts, workIds(ed, args.collection));
    if (!sql) continue;
    result.usedFts &&= sql.usedFts;
    const matched = sql.pageSize ? ed.sql.queryAll<SearchRow>(sql.page, sql.pageBind) : [];
    // A nonzero offset can skip past this entire edition, in which case it tells us nothing about the total.
    result.total += matched.length < sql.pageSize && (!sql.pageOffset || matched.length)
      ? sql.pageOffset + matched.length
      : ed.sql.queryAll<{ n: number }>(sql.count, sql.bind)[0]!.n;
    if (!matched.length) continue;
    const srcLabel = ed.sides.find((s) => s.role === "source")?.label;
    const translations = ed.sides.filter((s) => s.role === "translation");
    for (const row of matched) {
      const w = ed.worksById.get(row.work_id)!;
      result.hits.push({
        readerId: ed.readerId,
        workSlug: w.slug,
        workTitle: w.meta.title,
        workAbbr: w.meta.abbr,
        collection: w.meta.collection,
        ...firstMatch(ed, row, args.sideFilter, srcTerms, trTerms),
        srcText: row.src_text,
        trText: row.tr_text,
        srcLabel,
        trSide: translations.find((side) => w.meta.sources[side.id]) ?? translations[0],
      });
    }
  }
  return result;
}

type Entry = Omit<LexiconRow, "readerId" | "status" | "lookups"> & { fold: string; search_key?: string };
type Word = Entry & { readerId: string; key: string };
export interface GlossaryIndex {
  words: Word[];
  alphabetical?: Word[];
  totalOccurrences: number;
}

/** Count only the collection's postings, or merge whole editions by the same word identity as Words and Review. */
export function indexGlossary(editions: ReferenceEdition[], collection: string): GlossaryIndex {
  const words: Word[] = [];
  const merged = editions.length > 1 ? new Map<string, Word>() : null;
  let totalOccurrences = 0;
  for (const ed of editions) {
    const ids = workIds(ed, collection);
    if (ids && !ids.length) continue;
    const counts = ids
      ? `JOIN (SELECT lemma_id, SUM(count) AS n FROM lemma_postings WHERE work_id IN (${ids.map(() => "?").join(",")}) GROUP BY lemma_id) p ON p.lemma_id = l.id`
      : "WHERE l.count > 0";
    const entries = ed.sql.queryAll<Entry>(
      `SELECT l.id, l.lemma, l.homograph, l.fold, ${ed.hasSearchKey ? "l.search_key," : ""} l.upos, m.ud AS morph,
         l.gloss, ${ids ? "p.n" : "l.count"} AS count FROM lemmas l JOIN morphs m ON m.id = l.morph_id ${counts}`,
      ids ?? undefined,
    );
    for (const entry of entries) {
      totalOccurrences += entry.count;
      const key = `${entry.lemma}\0${entry.homograph}`;
      const word = merged?.get(key);
      if (word) {
        word.count += entry.count;
        word.gloss ||= entry.gloss;
      } else {
        const first = Object.assign(entry, { readerId: ed.readerId, key });
        merged?.set(key, first);
        words.push(first);
      }
    }
  }
  words.sort((a, b) => b.count - a.count || a.id - b.id);
  return { words, totalOccurrences };
}

/** The index holds only text data. Always read statuses afresh, including after a page-wide change or its undo. */
export function glossaryPage(
  index: GlossaryIndex,
  langCode: string,
  vocab: ReadonlyMap<string, { status: VocabStatus; lookups: number }>,
  { sort, statusFilter, query, queryKey, queryFold, offset, limit }: Parameters<WorkerMethods["getLexicon"]>[0],
  cardLemmas: ReadonlySet<string> = new Set(),
): LexiconPage {
  const q = query.trim().toLowerCase();
  const qGloss = q ? foldGloss(q) : "";
  const qKey = queryKey?.trim();
  const qFold = queryFold?.trim();
  const page: LexiconPage = { total: index.words.length, totalOccurrences: index.totalOccurrences, filtered: 0, rows: [] };
  let ordered = index.words;
  if (sort === "alpha") {
    if (!index.alphabetical) {
      const compare = new Intl.Collator(langCode === "hbo" ? "he" : langCode).compare;
      index.alphabetical = index.words.toSorted((a, b) => compare(a.lemma, b.lemma) || b.count - a.count);
    }
    ordered = index.alphabetical;
  }
  const unfiltered = !q && statusFilter === "all";
  if (unfiltered) page.filtered = page.total;
  const end = unfiltered ? Math.min(offset + limit, ordered.length) : ordered.length;
  for (let i = unfiltered ? offset : 0; i < end; i++) {
    const r = ordered[i]!;
    const uv = vocab.get(r.key);
    const status = uv?.status ?? VOCAB_NEW;
    if (statusFilter === "new" && status !== VOCAB_NEW) continue;
    if (statusFilter === "learning" && status !== VOCAB_LEARNING) continue;
    if (statusFilter === "known" && status !== VOCAB_KNOWN) continue;
    if (q && !r.lemma.toLowerCase().includes(q) && !r.fold.includes(q)
      && !(qFold && r.fold.includes(qFold)) && !(qKey && r.search_key?.includes(qKey))
      && !r.gloss.toLowerCase().includes(q) && !(qGloss && foldGloss(r.gloss).includes(qGloss))) continue;
    if (!unfiltered && (page.filtered++ < offset || page.rows.length >= limit)) continue;
    page.rows.push({
      readerId: r.readerId, id: r.id, lemma: r.lemma, homograph: r.homograph, upos: r.upos, morph: r.morph,
      gloss: r.gloss, count: r.count, status, hasCards: cardLemmas.has(r.key), lookups: uv?.lookups ?? 0,
    });
  }
  return page;
}

type ExcerptRow = { id: number; cite: string; src_text: string; layout_json: string | null; tok_blob: Uint8Array };
type LocalPosting = Posting & { work: Work };

function appendHits(ed: ReferenceEdition, lemmaId: number, morph: string, postings: LocalPosting[], hits: ConcordanceHit[]): void {
  const rowIds = [...new Set(postings.map((p) => p.rowId))];
  const rows = new Map<number, ExcerptRow>();
  for (let i = 0; i < rowIds.length; i += 400) {
    const slice = rowIds.slice(i, i + 400);
    for (const row of ed.sql.queryAll<ExcerptRow>(
      `SELECT id, cite, src_text, layout_json, tok_blob FROM rows WHERE id IN (${slice.map(() => "?").join(",")})`, slice,
    )) rows.set(row.id, row);
  }
  const tokens = new Map<number, TokenSpan[]>();
  const pending: { posting: LocalPosting; row: ExcerptRow; tok: TokenSpan }[] = [];
  const analyses = new Set<number>();
  for (const posting of postings) {
    const row = rows.get(posting.rowId);
    if (!row) continue;
    let spans = tokens.get(row.id);
    if (!spans) {
      spans = decodeTokenStream(row.tok_blob);
      tokens.set(row.id, spans);
    }
    const tok = spans[posting.tokIdx];
    if (!tok) continue;
    for (const id of tok.analyses) analyses.add(id);
    pending.push({ posting, row, tok });
  }
  // A review card needs this token's actual analysis of this lemma, not the dictionary form's morphology.
  const morphByAnalysis = new Map<number, string>();
  const ids = [...analyses];
  for (let i = 0; i < ids.length; i += 400) {
    const slice = ids.slice(i, i + 400);
    for (const r of ed.sql.queryAll<{ id: number; ud: string }>(
      `SELECT a.id, m.ud FROM analyses a JOIN morphs m ON m.id = a.morph_id WHERE a.id IN (${slice.map(() => "?").join(",")}) AND a.lemma_id = ?`,
      [...slice, lemmaId],
    )) morphByAnalysis.set(r.id, r.ud);
  }
  for (const { posting, row, tok } of pending) {
    const { work, tokIdx, probable } = posting;
    const analysis = tok.analyses.find((id) => morphByAnalysis.has(id));
    hits.push({
      readerId: ed.readerId,
      workSlug: work.slug,
      workTitle: work.meta.title,
      workAbbr: work.meta.abbr,
      workLevels: work.meta.levels,
      rowCite: row.cite,
      tokIdx,
      morph: analysis === undefined ? morph : morphByAnalysis.get(analysis)!,
      excerpt: excerptAt(row, tok, 64),
      probable,
    });
  }
}

export function lemmaConcordance(
  editions: ReferenceEdition[],
  { readerId, collection, concOffset, concLimit }: Parameters<WorkerMethods["getLemmaDetail"]>[0],
  lemma: Pick<LemmaDetailData["lemma"], "id" | "lemma" | "homograph" | "morph">,
): Pick<LemmaDetailData, "byWork" | "totalPostings" | "concordance"> {
  const byWork: LemmaDetailData["byWork"] = [];
  const concordance: ConcordanceHit[] = [];
  let totalPostings = 0;
  for (const ed of editions) {
    const local = ed.readerId === readerId ? lemma : ed.sql.queryAll<{ id: number; morph: string }>(
      "SELECT l.id, m.ud AS morph FROM lemmas l JOIN morphs m ON m.id = l.morph_id WHERE l.lemma = ? AND l.homograph = ?",
      [lemma.lemma, lemma.homograph],
    )[0];
    if (!local) continue;
    const postings: LocalPosting[] = [];
    for (const pr of ed.sql.queryAll<{ work_id: number; count: number }>(
      "SELECT work_id, count FROM lemma_postings WHERE lemma_id = ? ORDER BY work_id", [local.id],
    )) {
      const work = ed.worksById.get(pr.work_id)!;
      if (collection !== "all" && work.meta.collection !== collection) continue;
      byWork.push({ readerId: ed.readerId, slug: work.slug, title: work.meta.title, count: pr.count });
      const start = totalPostings;
      totalPostings += pr.count;
      if (totalPostings <= concOffset || start >= concOffset + concLimit) continue;
      const bucket = ed.sql.queryAll<{ postings: Uint8Array }>(
        "SELECT postings FROM lemma_postings WHERE lemma_id = ? AND work_id = ?", [local.id, pr.work_id],
      )[0]!;
      const decoded = decodePostings(bucket.postings, concOffset + concLimit - start);
      for (let i = Math.max(0, concOffset - start); i < decoded.length; i++) postings.push({ ...decoded[i]!, work });
    }
    if (postings.length) appendHits(ed, local.id, local.morph, postings, concordance);
  }
  return { byWork, totalPostings, concordance };
}
