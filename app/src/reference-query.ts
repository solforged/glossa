// A language can span several independent SQLite databases. Row, lemma, analysis and work IDs are local to one.
import {
  decodePostings, decodeRowTranslations, decodeTokenStream, extractTokenExcerpt,
  type PackedSiteMeta, type PackedWorkMeta, type Posting, type TokenExcerpt, type TokenSpan,
} from "../../src/lib/pack-codec";
import type { HydrationSpelling, PackSqlQueryTarget } from "../../src/lib/pack-wire";
import {
  findTerm, foldTranslation, queryTerm, searchFold, textWords, type QueryTerm, type SearchFold, type TextWord,
} from "../../src/lib/search-highlight";
import type {
  ConcordanceHit, LemmaDetailData, LexiconPage, LexiconRow, SearchArgs, SearchNoteHit, SearchPassageHit, SearchWork,
  SearchWorkHits, WorkerMethods,
} from "./protocol";
import { searchSql, type SearchSql } from "./search-sql";
import {
  buildFtsQuery, foldGloss, VOCAB_KNOWN, VOCAB_LEARNING, VOCAB_NEW, type ParsedSearchQuery, type TypedTerm,
  type VocabStatus,
} from "./study";

type Work = { slug: string; meta: Pick<PackedWorkMeta, "collection" | "title" | "abbr" | "levels" | "sources"> };
export interface ReferenceEdition {
  readerId: string;
  sql: Pick<PackSqlQueryTarget, "queryAll">;
  worksById: ReadonlyMap<number, Work>;
  sides: PackedSiteMeta["sides"];
  hasFts: boolean;
  hasSearchKey: boolean;
  /** The language's search folding, which the query's source terms go through. */
  spelling: Pick<HydrationSpelling, "searchKey" | "searchContext">;
  /** Kept with the open database: its footnotes, read and folded at the first search that looks in them. */
  cache: { searchNotes: SearchNote[] | null };
}

/** A footnote that can be opened: the passage that calls it, and its words, also folded to rule it out quickly. */
export interface SearchNote {
  workId: number;
  key: string;
  rowId: number;
  cite: string;
  text: string;
  folded: string;
}

function workIds(edition: ReferenceEdition, collection: string): number[] | null {
  if (collection === "all") return null;
  const ids: number[] = [];
  for (const [id, w] of edition.worksById) if (w.meta.collection === collection) ids.push(id);
  return ids;
}

type SearchRow = {
  id: number; work_id: number; cite: string; src_text: string; tr_text: string | null; tok_blob: Uint8Array;
  layout_json: string | null;
};

/** A query's words as an edition folds its original, and as translations are folded; one of each per word typed. */
interface SearchTerms {
  src: QueryTerm[];
  tr: QueryTerm[];
}

const searchTerms = (srcFold: SearchFold, typed: readonly TypedTerm[]): SearchTerms => ({
  src: typed.map((t) => queryTerm(t.raw, t.prefix, srcFold)),
  tr: typed.map((t) => queryTerm(t.raw, t.prefix, foldTranslation)),
});

/** A word of a row's original, as one of its tokens prints it or as an editor segmented it. */
type SourceWord = TextWord & { tok: TokenSpan };

/** A row's original word by word: as printed, and as any editor's segmented readings have it, read only when asked. */
function sourceWords(ed: ReferenceEdition, row: SearchRow) {
  const fold = searchFold(ed.spelling);
  const tokens = decodeTokenStream(row.tok_blob);
  const printed: SourceWord[] = tokens.flatMap((tok) =>
    textWords(row.src_text.slice(tok.start, tok.start + tok.length), fold).map((word) => ({ ...word, tok })));
  const segmented = (): SourceWord[] => {
    const ids = tokens.flatMap((tok) => tok.analyses);
    const segs = new Map(ed.sql.queryAll<{ id: number; seg: string }>(
      `SELECT id, seg FROM analyses WHERE src = 'e' AND seg IS NOT NULL AND id IN (${ids.map(() => "?").join(",")})`, ids,
    ).map((a) => [a.id, a.seg]));
    if (!segs.size) return [];
    return tokens.flatMap((tok) => tok.analyses.flatMap((id) => textWords(segs.get(id) ?? "", fold)).map((word) => ({ ...word, tok })));
  };
  return { printed, segmented };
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

/** Whether every word of a query stands in the row, each in either column the search looks in. */
function rowHolds(ed: ReferenceEdition, row: SearchRow, side: SearchArgs["side"], { src, tr }: SearchTerms): boolean {
  const facing = side !== "src" && row.tr_text ? textWords(row.tr_text, foldTranslation) : [];
  let missing = src.filter((_, i) => findTerm(facing, tr[i]!) < 0);
  if (!missing.length) return true;
  if (side === "tr") return false;
  const { printed, segmented } = sourceWords(ed, row);
  missing = missing.filter((term) => findTerm(printed, term) < 0);
  if (!missing.length) return true;
  const split = segmented();
  return missing.every((term) => findTerm(split, term) >= 0);
}

/**
 * The matching rows whose text bears the query out, where the index cannot say alone: it ignores accents, and a
 * database without one matches inside words. Null where the index's answer stands.
 */
function heldRows(
  ed: ReferenceEdition,
  sql: SearchSql,
  side: SearchArgs["side"],
  terms: SearchTerms,
): SearchRow[] | null {
  const accented = [...terms.src, ...terms.tr].some((term) => term.words.some((word) => word.accents.length));
  return ed.hasFts && !accented
    ? null
    : ed.sql.queryAll<SearchRow>(sql.texts, sql.bind).filter((row) => rowHolds(ed, row, side, terms));
}

/** The first of `words` that one of the terms finds. */
function firstFound<W extends TextWord>(words: readonly W[], terms: readonly QueryTerm[]): W | undefined {
  const at = terms.map((term) => findTerm(words, term)).filter((i) => i >= 0);
  return at.length ? words[Math.min(...at)] : undefined;
}

/** A passage's result: cited at the word it was found by, in the original if it is there, else in the translation. */
function passageHit(ed: ReferenceEdition, row: SearchRow, side: SearchArgs["side"], { src, tr }: SearchTerms): SearchPassageHit {
  const marks = new Set<string>();
  let source: SourceWord | undefined;
  if (side !== "tr") {
    const { printed, segmented } = sourceWords(ed, row);
    const split = segmented();
    const fold = searchFold(ed.spelling);
    // A word found only as segmented does not read as typed, so the view is told its printed form.
    for (const term of src) {
      for (let at = findTerm(split, term); at >= 0; at = findTerm(split, term, at + term.words.length)) {
        for (const { tok } of split.slice(at, at + term.words.length)) {
          const surface = row.src_text.slice(tok.start, tok.start + tok.length);
          for (const word of textWords(surface, fold)) marks.add(word.text);
        }
      }
    }
    source = firstFound(printed, src) ?? firstFound(split, src);
  }
  const text = { srcText: row.src_text, trText: row.tr_text, marks: [...marks] };
  if (source) {
    const excerpt = excerptAt(row, source.tok);
    return { ...text, cite: excerpt.cite, word: excerpt.match };
  }
  const facing = side !== "src" && row.tr_text ? firstFound(textWords(row.tr_text, foldTranslation), tr) : undefined;
  return { ...text, cite: row.cite, word: facing?.text };
}

/** The query as one edition's language folds it, confined to a column if the reader chose one. */
function parseSearch(ed: ReferenceEdition, query: string, side: SearchArgs["side"]): ParsedSearchQuery {
  return buildFtsQuery(query, ed.spelling.searchKey, ed.spelling.searchContext, side === "all" ? undefined : side);
}

/** Whether a text holds every word of a query, folded as its original or as a translation. */
function holds(text: string, folded: string, { src, tr }: SearchTerms): boolean {
  const forms = tr.map((term, i) => [term, src[i]!]);
  // Cheap first: most texts lack one of the words altogether.
  if (!forms.every((either) => either.some((term) => term.words.every((word) => folded.includes(word.key))))) return false;
  const words = textWords(text, foldTranslation);
  return forms.every((either) => either.some((term) => findTerm(words, term) >= 0));
}

/**
 * Whether a text holds a query's words, whole and with the accents typed; every text does for a query without words.
 * While the reader is still `typing`, the last word need only be begun.
 */
export function textMatcher(query: string, typing = true): (text: string) => boolean {
  const { typed } = buildFtsQuery(query, foldTranslation);
  if (!typed.length) return () => true;
  if (typing) typed.at(-1)!.prefix = true;
  const terms = searchTerms(foldTranslation, typed);
  return (text) => holds(text, foldTranslation(text), terms);
}

const ENTITIES: Readonly<Record<string, string>> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": "\"", "&#39;": "'" };

/** A footnote's words without its markup. */
function noteText(html: string): string {
  return html.replace(/<br\b[^>]*>|<\/(?:p|div|section|tr|td|th)>/g, " ").replace(/<[^>]*>/g, "")
    .replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity]!).replace(/\s+/g, " ").trim();
}

/** The words of a footnote to show: of one printed in two languages, the paragraph that was matched. */
function noteQuote(html: string, terms: SearchTerms): { text: string; lang?: string } {
  for (const block of html.split("</p>")) {
    const text = noteText(block);
    if (holds(text, foldTranslation(text), terms)) return { text, lang: /\blang="([^"]+)"/.exec(block)?.[1] };
  }
  return { text: noteText(html) };
}

/** Every footnote some passage calls, in reading order. One that none calls has no place to open at. */
function readNotes(ed: ReferenceEdition): SearchNote[] {
  const uncalled = new Map(ed.sql.queryAll<{ work_id: number; key: string; html: string }>("SELECT work_id, key, html FROM notes")
    .map((n) => [`${n.work_id}\0${n.key}`, n.html]));
  const notes: SearchNote[] = [];
  if (!uncalled.size) return notes;
  const sideCount = ed.sides.filter((side) => side.role === "translation").length;
  // Only a translation's units name notes, as lists of strings in the row's layout.
  const rows = ed.sql.queryAll<{ id: number; work_id: number; cite: string; tr_text: string | null; tr_layout_json: string }>(
    "SELECT id, work_id, cite, tr_text, tr_layout_json FROM rows "
    + `WHERE work_id IN (SELECT work_id FROM notes) AND tr_layout_json LIKE '%["%' ORDER BY id`,
  );
  for (const row of rows) {
    for (const units of decodeRowTranslations(row.tr_text, row.tr_layout_json, sideCount)) {
      for (const key of units.flatMap((unit) => unit.notes ?? [])) {
        const id = `${row.work_id}\0${key}`;
        const html = uncalled.get(id);
        if (html === undefined) continue;
        uncalled.delete(id);
        const text = noteText(html);
        notes.push({ workId: row.work_id, key, rowId: row.id, cite: row.cite, text, folded: foldTranslation(text) });
      }
    }
  }
  return notes;
}

/** The footnotes of an edition that hold a query. */
function noteMatches(ed: ReferenceEdition, terms: SearchTerms): SearchNote[] {
  ed.cache.searchNotes ??= readNotes(ed);
  return ed.cache.searchNotes.filter((note) => holds(note.text, note.folded, terms));
}

/** The works of one edition a search finds something in: in their text and, across both columns, their footnotes. */
export function searchWorks(ed: ReferenceEdition, { query, side, collection }: SearchArgs): SearchWork[] {
  const parsed = parseSearch(ed, query, side);
  const ids = workIds(ed, collection);
  const sql = searchSql(parsed, side, ed.hasFts, ids);
  if (!sql) return [];
  const terms = searchTerms(searchFold(ed.spelling), parsed.typed);
  const held = heldRows(ed, sql, side, terms);
  const passages = new Map<number, number>();
  if (held) for (const row of held) passages.set(row.work_id, (passages.get(row.work_id) ?? 0) + 1);
  else for (const w of ed.sql.queryAll<{ work_id: number; n: number }>(sql.works, sql.bind)) passages.set(w.work_id, w.n);
  const notes = new Map<number, number>();
  if (side === "all") {
    const within = ids && new Set(ids);
    for (const note of noteMatches(ed, terms)) {
      if (!within || within.has(note.workId)) notes.set(note.workId, (notes.get(note.workId) ?? 0) + 1);
    }
  }
  return [...new Set([...passages.keys(), ...notes.keys()])].sort((a, b) => a - b).map((id) => {
    const { slug, meta } = ed.worksById.get(id)!;
    return { slug, title: meta.title, collection: meta.collection, passages: passages.get(id) ?? 0, notes: notes.get(id) ?? 0 };
  });
}

/** A page of one work's matches, passages and footnotes together in reading order. */
export function searchWorkHits(
  ed: ReferenceEdition,
  { workSlug, query, side, offset, limit }: Parameters<WorkerMethods["searchWork"]>[0],
): SearchWorkHits {
  const [workId, work] = [...ed.worksById].find(([, w]) => w.slug === workSlug)!;
  const parsed = parseSearch(ed, query, side);
  const sql = searchSql(parsed, side, ed.hasFts, [workId])!;
  const terms = searchTerms(searchFold(ed.spelling), parsed.typed);
  const found: { rowId: number; note?: SearchNote }[] = (heldRows(ed, sql, side, terms)
    ?? ed.sql.queryAll<{ id: number }>(sql.rows, sql.bind)).map(({ id }) => ({ rowId: id }));
  if (side === "all") {
    for (const note of noteMatches(ed, terms)) if (note.workId === workId) found.push({ rowId: note.rowId, note });
  }
  // The sort is stable: a passage stays ahead of the footnotes it calls.
  const page = found.sort((a, b) => a.rowId - b.rowId).slice(offset, offset + limit);
  const rowIds = page.flatMap((hit) => hit.note ? [] : [hit.rowId]);
  const rows = new Map(rowIds.length ? ed.sql.queryAll<SearchRow>(
    `SELECT id, work_id, cite, src_text, tr_text, tok_blob, layout_json FROM rows WHERE id IN (${rowIds.map(() => "?").join(",")})`,
    rowIds,
  ).map((row) => [row.id, row]) : []);
  const translations = ed.sides.filter((s) => s.role === "translation");
  return {
    workAbbr: work.meta.abbr,
    workLevels: work.meta.levels,
    srcLabel: ed.sides.find((s) => s.role === "source")?.label,
    trSide: translations.find((s) => work.meta.sources[s.id]) ?? translations[0],
    typed: parsed.typed,
    hits: page.map(({ rowId, note }): SearchPassageHit | SearchNoteHit => {
      if (note) {
        const { html } = ed.sql.queryAll<{ html: string }>(
          "SELECT html FROM notes WHERE work_id = ? AND key = ?", [workId, note.key],
        )[0]!;
        return { cite: note.cite, note: { key: note.key, ...noteQuote(html, terms) } };
      }
      return passageHit(ed, rows.get(rowId)!, side, terms);
    }),
  };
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
  { readerId, collection, concOffset, concLimit, work: chosen }: Parameters<WorkerMethods["getLemmaDetail"]>[0],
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
      if (chosen && (chosen.readerId !== ed.readerId || chosen.slug !== work.slug)) continue;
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
