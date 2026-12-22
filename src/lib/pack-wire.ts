// Browser-safe columnar wire pack container (`CRPK`), compact lossless paradigm codec,
// and local SQLite hydrators shared by the pack builder (scripts/core/pack.ts) and the PWA worker (app/src/db.worker.ts).
// Zero Node/Bun dependencies.
import type { Analysis } from "../../scripts/core/types";
import type { DictHit } from "./dict";
import { parseMorph } from "./morph";
import {
  chunkSortedBlocks,
  compareCodePoints,
  CORPUS_DB_SCHEMA,
  decodeTokenStream,
  encodeIdList,
  encodePostings,
  encodeTokenStream,
  LANG_DB_SCHEMA,
  PACK_SCHEMA_VERSION,
  type TokenSpan,
  pushVarint,
  readVarint,
  rowSearchSourceFromSpans,
  SIDE_SEP,
  UNIT_SEP,
  type PackedSiteMeta,
  type PackedWorkMeta,
  type Posting,
} from "./pack-codec";
import type { Paradigm } from "./paradigm";

const textEncoder = new TextEncoder();
/** A leading U+FEFF is part of a wire string, not a mark to drop: token offsets count it. */
const textDecoder = new TextDecoder("utf-8", { ignoreBOM: true });

/** 4-byte ASCII magic header ("CRPK") for columnar wire packs. */
export const WIRE_MAGIC = new Uint8Array([0x43, 0x52, 0x50, 0x4b]);
export const WIRE_KIND_CORPUS = 1;
export const WIRE_KIND_LANG = 2;
/**
 * Container version per kind. Corpus v4 writes token positions against the words of the text, token analyses as
 * places in per-form lists, and lemmas, analyses and paradigms as columns. Language v3 codes paradigm forms as strings.
 */
const WIRE_VERSION_BY_KIND: Readonly<Record<number, number>> = { [WIRE_KIND_CORPUS]: 4, [WIRE_KIND_LANG]: 3 };

const SRC_TO_CODE: Readonly<Record<Analysis[2], number>> = { e: 0, a: 1, w: 2, n: 3 };
const CODE_TO_SRC: readonly Analysis[2][] = ["e", "a", "w", "n"];

/** Returns true when `bytes` begins with a `CRPK` header. */
export function isWirePack(bytes: Uint8Array): boolean {
  return bytes.length >= 6
    && bytes[0] === WIRE_MAGIC[0]
    && bytes[1] === WIRE_MAGIC[1]
    && bytes[2] === WIRE_MAGIC[2]
    && bytes[3] === WIRE_MAGIC[3];
}

// ---------------------------------------------------------------------------------------------------------------
// Named-section binary container (`CRPK`)

export interface WireSection {
  name: string;
  body: Uint8Array;
}

export interface DecodedWireContainer {
  version: number;
  kind: number;
  sections: Map<string, Uint8Array>;
}

/** Encodes named raw byte sections into a self-describing `CRPK` binary container (for outer zstd compression). */
export function encodeWireContainer(kind: number, sections: readonly WireSection[]): Uint8Array {
  const version = WIRE_VERSION_BY_KIND[kind];
  if (version === undefined) throw new Error(`Unknown wire pack kind ${kind}`);
  const header: number[] = [...WIRE_MAGIC, version, kind];
  pushVarint(header, sections.length);
  const encodedNames = sections.map((s) => textEncoder.encode(s.name));
  let total = header.length;
  const metaChunks: Uint8Array[] = [];
  for (let i = 0; i < sections.length; i++) {
    const nameBytes = encodedNames[i]!;
    const body = sections[i]!.body;
    const prefix: number[] = [];
    pushVarint(prefix, nameBytes.byteLength);
    const suffix: number[] = [];
    pushVarint(suffix, body.byteLength);
    const entry = new Uint8Array(prefix.length + nameBytes.byteLength + suffix.length);
    entry.set(prefix, 0);
    entry.set(nameBytes, prefix.length);
    entry.set(suffix, prefix.length + nameBytes.byteLength);
    metaChunks.push(entry);
    total += entry.byteLength + body.byteLength;
  }

  const out = new Uint8Array(total);
  out.set(header, 0);
  let pos = header.length;
  for (let i = 0; i < sections.length; i++) {
    const meta = metaChunks[i]!;
    const body = sections[i]!.body;
    out.set(meta, pos);
    pos += meta.byteLength;
    out.set(body, pos);
    pos += body.byteLength;
  }
  return out;
}

/** Zero-copy view over a `CRPK` container's named sections. */
export function decodeWireContainer(bytes: Uint8Array): DecodedWireContainer {
  if (!isWirePack(bytes)) throw new Error("Invalid wire pack magic (expected CRPK)");
  const version = bytes[4]!;
  const kind = bytes[5]!;
  const expected = WIRE_VERSION_BY_KIND[kind];
  if (version !== expected) {
    throw new Error(`Unsupported wire pack version ${version} for kind ${kind} (expected ${expected ?? "a known kind"})`);
  }
  let [count, pos] = readVarint(bytes, 6);
  const sections = new Map<string, Uint8Array>();
  for (let i = 0; i < count; i++) {
    let nameLen: number;
    [nameLen, pos] = readVarint(bytes, pos);
    if (nameLen > bytes.length - pos) throw new RangeError("Truncated wire section name");
    const name = textDecoder.decode(bytes.subarray(pos, pos + nameLen));
    pos += nameLen;
    let bodyLen: number;
    [bodyLen, pos] = readVarint(bytes, pos);
    if (bodyLen > bytes.length - pos) throw new RangeError(`Truncated wire section "${name}"`);
    sections.set(name, bytes.subarray(pos, pos + bodyLen));
    pos += bodyLen;
  }
  return { version, kind, sections };
}

function concatBytes(chunks: readonly Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.byteLength;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.byteLength;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Compact lossless paradigm codec (cell-key interning + stem front-coding)

/**
 * A form coded against the one before it, the first against the lemma: the form itself, or one string of the number of
 * characters to drop from the end of that one (a single digit) and what to append. So a form beginning with a digit is
 * never written by itself. `[prefixLen, suffix]` is how it is written then, and what installed databases also hold.
 */
export type CompactForm = string | [prefixLen: number, suffix: string];

/** Compact lossless tuple encoding of `Paradigm`: [lemma, kind, source, cellsFlat, attestedFlat, label?, note?]. */
export type CompactParadigm = [
  lemma: string,
  kind: string,
  source: 0 | 1 | 2 | string,
  cells: (number | CompactForm | CompactForm[])[],
  attested: (number | Record<string, number>)[],
  label?: string | null,
  note?: string | null,
];

export interface CompactParadigmTable {
  cellKeys: string[];
  entries: [fold: string, paradigms: CompactParadigm[]][];
}

/** UTF-16 length of the prefix `a` and `b` share, ending between code points so that either rest is valid text. */
function commonPrefixLen(a: string, b: string): number {
  const lim = Math.min(a.length, b.length);
  let i = 0;
  while (i < lim && a.charCodeAt(i) === b.charCodeAt(i)) i++;
  // A high surrogate stays with its low one.
  return i > 0 && (a.charCodeAt(i - 1) & 0xfc00) === 0xd800 ? i - 1 : i;
}

/** Encodes a sorted map of `fold -> Paradigm[]` using frequency-ordered cell-key IDs and stem front-coding. */
export function encodeCompactParadigms(records: Iterable<readonly [string, Paradigm[]]>): CompactParadigmTable {
  const sorted = [...records].sort(([a], [b]) => compareCodePoints(a, b));
  const freq = new Map<string, number>();
  for (const [, list] of sorted) {
    for (const p of list) {
      for (const ck of Object.keys(p.cells)) freq.set(ck, (freq.get(ck) ?? 0) + 1);
      for (const ck of Object.keys(p.attested)) freq.set(ck, (freq.get(ck) ?? 0) + 1);
    }
  }
  const cellKeys = [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([k]) => k);
  const keyId = new Map(cellKeys.map((k, i) => [k, i]));

  const entries: [string, CompactParadigm[]][] = sorted.map(([fold, list]) => [
    fold,
    list.map((p): CompactParadigm => {
      const cellsFlat: (number | CompactForm | CompactForm[])[] = [];
      let prev = p.lemma;
      for (const [ck, forms] of Object.entries(p.cells)) {
        const encForms: CompactForm[] = forms.map((form) => {
          const shared = commonPrefixLen(prev, form);
          const drop = prev.length - shared;
          prev = form;
          if (shared >= 2 && drop <= 9) return `${drop}${form.slice(shared)}`;
          return /^[0-9]/.test(form) ? [0, form] : form;
        });
        cellsFlat.push(keyId.get(ck)!, encForms.length === 1 ? encForms[0]! : encForms);
      }
      const attestedFlat: (number | Record<string, number>)[] = [];
      for (const [ck, counts] of Object.entries(p.attested)) {
        attestedFlat.push(keyId.get(ck)!, counts);
      }
      const src: 0 | 1 | 2 | string =
        p.source === "wiktionary" ? 0 : p.source === "edition" ? 1 : p.source === "attested" ? 2 : p.source;
      if (p.note !== undefined) return [p.lemma, p.kind, src, cellsFlat, attestedFlat, p.label ?? null, p.note];
      if (p.label !== undefined) return [p.lemma, p.kind, src, cellsFlat, attestedFlat, p.label];
      return [p.lemma, p.kind, src, cellsFlat, attestedFlat];
    }),
  ]);

  return { cellKeys, entries };
}

/** Losslessly decodes one lemma's `CompactParadigm[]` back into `Paradigm[]`. */
export function decodeCompactParadigmList(
  compact: readonly CompactParadigm[],
  cellKeys: readonly string[],
): Paradigm[] {
  return compact.map((t) => {
    const [lemma, kind, src, cellsFlat, attestedFlat, label, note] = t;
    const cells: Record<string, string[]> = {};
    let prev = lemma;
    for (let i = 0; i < cellsFlat.length; i += 2) {
      const ck = cellKeys[cellsFlat[i] as number]!;
      const rawVal = cellsFlat[i + 1] as CompactForm | CompactForm[];
      const decodeOne = (item: CompactForm): string => {
        if (typeof item !== "string") {
          prev = prev.slice(0, item[0]) + item[1];
        } else {
          const drop = item.charCodeAt(0) - 48;
          prev = drop >= 0 && drop <= 9 ? prev.slice(0, prev.length - drop) + item.slice(1) : item;
        }
        return prev;
      };
      if (typeof rawVal === "string") {
        cells[ck] = [decodeOne(rawVal)];
      } else if (rawVal.length === 2 && typeof rawVal[0] === "number" && typeof rawVal[1] === "string") {
        cells[ck] = [decodeOne(rawVal as [number, string])];
      } else {
        cells[ck] = (rawVal as CompactForm[]).map(decodeOne);
      }
    }
    const attested: Record<string, Record<string, number>> = {};
    for (let i = 0; i < (attestedFlat?.length ?? 0); i += 2) {
      attested[cellKeys[attestedFlat[i] as number]!] = attestedFlat[i + 1] as Record<string, number>;
    }
    const source = src === 0 ? "wiktionary" : src === 1 ? "edition" : src === 2 ? "attested" : src;
    const out: Paradigm = { lemma, kind, cells, attested, source };
    if (label != null) out.label = label;
    if (note != null) out.note = note;
    return out;
  });
}

/**
 * Merges canonical language paradigms (from `lang-*.db`) with corpus-local attestations and
 * edition-only paradigms (from `corpus-*.db`). Preserves legacy v1/v2 `lang` records unchanged
 * when `corpusList` is empty.
 */
export function mergeParadigmLists(
  langList: readonly Paradigm[],
  corpusList: readonly Paradigm[],
): Paradigm[] {
  if (!corpusList.length) return [...langList];
  const out: Paradigm[] = langList.map((p) => ({
    ...p,
    attested: Object.fromEntries(Object.entries(p.attested).map(([k, v]) => [k, { ...v }])),
  }));
  for (const cp of corpusList) {
    const match = out.find((p) => p.lemma === cp.lemma && p.kind === cp.kind);
    if (match) {
      for (const [cell, forms] of Object.entries(cp.attested)) {
        const dst = Object.hasOwn(match.attested, cell) ? match.attested[cell]! : (match.attested[cell] = {});
        for (const [form, count] of Object.entries(forms)) {
          dst[form] = (Object.hasOwn(dst, form) ? dst[form]! : 0) + count;
        }
      }
    } else if (cp.source === "edition" && Object.keys(cp.attested).length >= 2) {
      out.push({
        ...cp,
        cells: { ...cp.cells },
        attested: Object.fromEntries(Object.entries(cp.attested).map(([k, v]) => [k, { ...v }])),
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// SQLite target adapter & language spelling contract for local hydration

export interface PackSqlStatement {
  run: (...params: unknown[]) => void;
  finalize?: () => void;
}

export interface PackSqlTarget {
  exec: (sql: string) => void;
  prepare: (sql: string) => PackSqlStatement;
}

export interface PackSqlQueryTarget extends PackSqlTarget {
  queryAll: <T extends Record<string, unknown>>(sql: string, bind?: unknown[]) => T[];
}

export interface HydrationSpelling {
  fold: (text: string) => string;
  searchKey: (text: string) => string;
  searchContext?: (key: string) => string;
}

export type BlockCompressor = (raw: Uint8Array) => Uint8Array | Promise<Uint8Array>;
export type BlockDecompressor = (compressed: Uint8Array) => Uint8Array | Promise<Uint8Array>;

// ---------------------------------------------------------------------------------------------------------------
// Corpus wire pack encoder & local SQLite hydrator

export interface CorpusWireMeta {
  readerId: string;
  packId: string;
  /** Set when this wire pack represents a single collection of a multi-collection reader. */
  collectionId?: string;
  langCode: string;
  langName: string;
  langDir?: "rtl";
  site: PackedSiteMeta;
}

export type CorpusWireLemmaTuple = [
  lemma: string,
  homograph: string,
  classes: string,
  morphId: number,
  gloss: string,
];

export interface CorpusWireAnalysis {
  lemmaId: number;
  morphId: number;
  src: Analysis[2];
  seg: string | null;
}

export interface CorpusWireRow {
  workId: number;
  cite: string;
  continues: number;
  srcText: string;
  trText: string | null;
  layoutJson: string | null;
  trLayoutJson: string | null;
  tokens: readonly TokenSpan[];
}

export interface CorpusWireInput {
  meta: CorpusWireMeta;
  works: readonly PackedWorkMeta[];
  /** 1-based list (`morphs[0]` -> `morph_id = 1`). */
  morphs: readonly string[];
  /** 1-based list (`lemmas[0]` -> `lemma_id = 1`). */
  lemmas: readonly CorpusWireLemmaTuple[];
  /** 1-based list (`analyses[0]` -> `analysis_id = 1`). */
  analyses: readonly CorpusWireAnalysis[];
  rows: readonly CorpusWireRow[];
  notes: readonly [workId: number, key: string, html: string][];
  corpusDict?: ReadonlyMap<string, DictHit>;
  /** Corpus-local paradigm attestations & edition-only paradigms, keyed by `fold(lemma)`. */
  corpusPara?: ReadonlyMap<string, Paradigm[]>;
  /** The language's fold. A `corpusPara` key it gives is not written, so hydration must be given the same one. */
  fold: HydrationSpelling["fold"];
}

/** Terminates each cite / source / translation in its stream; 0xFF never occurs in UTF-8. */
const TEXT_END = 0xff;
/** Stands in for a null translation in `tr_text` (0xFE never occurs in UTF-8 either). */
const TEXT_NULL = 0xfe;

function pushTerminated(chunks: Uint8Array[], text: string): void {
  chunks.push(textEncoder.encode(text), TERMINATOR);
}
const TERMINATOR = Uint8Array.of(TEXT_END);
const NULL_MARK = Uint8Array.of(TEXT_NULL);

function readTerminated(buf: Uint8Array, pos: number): [text: string, next: number] {
  const end = buf.indexOf(TEXT_END, pos);
  if (end < 0) throw new RangeError("unterminated wire text");
  return [textDecoder.decode(buf.subarray(pos, end)), end + 1];
}

// ---------------------------------------------------------------------------------------------------------------
// Columns: varints, and strings each ended by a NUL

function varintBytes(values: readonly number[]): Uint8Array {
  const out: number[] = [];
  for (const v of values) pushVarint(out, v);
  return Uint8Array.from(out);
}

/** Reads a column of varints, one per call. */
function varintColumn(buf: Uint8Array): () => number {
  let pos = 0;
  return () => {
    const byte = buf[pos];
    if (byte !== undefined && byte < 0x80) {
      pos++;
      return byte;
    }
    const [value, next] = readVarint(buf, pos);
    pos = next;
    return value;
  };
}

function stringBytes(values: readonly string[]): Uint8Array {
  for (const v of values) {
    if (v.includes("\0")) throw new Error(`Wire strings cannot hold a NUL: ${JSON.stringify(v)}`);
  }
  return textEncoder.encode(values.length ? `${values.join("\0")}\0` : "");
}

function readStrings(buf: Uint8Array): string[] {
  const out = textDecoder.decode(buf).split("\0");
  out.pop();
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Corpus token columns
//
// Where a token is follows from the text: `tok_gap` and `tok_len` hold only how far its start and length are from
// those of the next word (`nextWord`). What it reads as follows from its surface form: each form has a list of the
// readings (flags and analysis ids) it has had, most recently used first, which encoder and decoder build alike.
// `tok_tag` is 1 + the reading's place in that list, or 0 for a reading new to the form, spelled out in `tok_extra`:
// flags * 2 (+ 1 and the number of analyses, unless there is one), then the ids, 0 for the lowest id not yet seen.

// The character ranges are explicit, never `\p{…}`: the builder and the browser may ship different Unicode versions,
// and a guess they disagreed on would shift every later token.
const HAN = String.raw`\u3400-\u9FFF\uF900-\uFAFF\u{20000}-\u{3FFFF}`;
/** Spaces and punctuation marks, among them the maqaf and the dandas, but not the joiners (U+200C, U+200D). */
const BREAKS = String.raw`\x00-\x2F\x3A-\x40\x5B-\x60\x7B-\xBF\u037E\u0387\u0589\u058A\u05BE\u05C0\u05C3\u060C\u061B\u061F`
  + String.raw`\u06D4\u0964\u0965\u2000-\u200B\u200E-\u206F\u2E00-\u2E7F\u3000-\u303F\uFF00-\uFF0F\uFF1A-\uFF20`;
/** A word as the encoder guesses it: one Han character, or a run up to the next break with the apostrophe closing it. */
const NEXT_WORD = new RegExp(`[${HAN}]|[^${BREAKS}${HAN}]+['’]?`, "uy");
const BETWEEN_WORDS = new RegExp(`[${BREAKS}]*`, "uy");

/** Start and length of the next word at or after `from`; `[from, 0]` when none follows. */
function nextWord(text: string, from: number): [start: number, length: number] {
  BETWEEN_WORDS.lastIndex = from;
  BETWEEN_WORDS.test(text);
  const start = BETWEEN_WORDS.lastIndex;
  NEXT_WORD.lastIndex = start;
  return NEXT_WORD.test(text) ? [start, NEXT_WORD.lastIndex - start] : [from, 0];
}

const zigzag = (n: number) => (n >= 0 ? n * 2 : -n * 2 - 1);
const unzigzag = (n: number) => (n % 2 ? -(n + 1) / 2 : n / 2);

/** One reading a surface form has had. */
interface Reading {
  flags: number;
  analyses: readonly number[];
}

/** Moves `list[i]` to the front, where naming it again costs least, and returns it. */
function moveToFront<T>(list: T[], i: number): T {
  const item = list[i]!;
  for (; i > 0; i--) list[i] = list[i - 1]!;
  list[0] = item;
  return item;
}

function sameIds(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function tokenSections(rows: readonly CorpusWireRow[]): WireSection[] {
  const counts: number[] = [];
  const gaps: number[] = [];
  const lengths: number[] = [];
  const tags: number[] = [];
  const extras: number[] = [];
  const readings = new Map<string, Reading[]>();
  let nextAnalysis = 1;
  for (const { srcText, tokens } of rows) {
    pushVarint(counts, tokens.length);
    let prevEnd = 0;
    for (const tok of tokens) {
      if (tok.start < prevEnd) throw new RangeError(`overlapping token at ${tok.start} < ${prevEnd}`);
      const [start, length] = nextWord(srcText, prevEnd);
      pushVarint(gaps, zigzag(tok.start - start));
      pushVarint(lengths, zigzag(tok.length - length));
      prevEnd = tok.start + tok.length;

      const form = srcText.slice(tok.start, prevEnd);
      let list = readings.get(form);
      if (!list) readings.set(form, list = []);
      const seen = list.findIndex((r) => r.flags === tok.flags && sameIds(r.analyses, tok.analyses));
      pushVarint(tags, seen + 1);
      if (seen >= 0) {
        moveToFront(list, seen);
        continue;
      }
      list.unshift({ flags: tok.flags, analyses: tok.analyses });
      pushVarint(extras, tok.flags * 2 + (tok.analyses.length === 1 ? 0 : 1));
      if (tok.analyses.length !== 1) pushVarint(extras, tok.analyses.length);
      for (const id of tok.analyses) {
        if (id === nextAnalysis) {
          pushVarint(extras, 0);
          nextAnalysis++;
        } else {
          pushVarint(extras, id);
        }
      }
    }
  }
  return [
    { name: "tok_count", body: Uint8Array.from(counts) },
    { name: "tok_gap", body: Uint8Array.from(gaps) },
    { name: "tok_len", body: Uint8Array.from(lengths) },
    { name: "tok_tag", body: Uint8Array.from(tags) },
    { name: "tok_extra", body: Uint8Array.from(extras) },
  ];
}

interface TokenColumns {
  count: Uint8Array;
  gap: Uint8Array;
  length: Uint8Array;
  tag: Uint8Array;
  extra: Uint8Array;
}

/** Reads the token columns back: each call takes the next row's source text, in wire order. */
function tokenReader(columns: TokenColumns): (srcText: string) => TokenSpan[] {
  const count = varintColumn(columns.count);
  const gap = varintColumn(columns.gap);
  const length = varintColumn(columns.length);
  const tag = varintColumn(columns.tag);
  const extra = varintColumn(columns.extra);
  const readings = new Map<string, Reading[]>();
  let nextAnalysis = 1;
  return (srcText) => {
    const tokens: TokenSpan[] = new Array(count());
    let prevEnd = 0;
    for (let i = 0; i < tokens.length; i++) {
      const [wordStart, wordLength] = nextWord(srcText, prevEnd);
      const start = wordStart + unzigzag(gap());
      const tokLength = wordLength + unzigzag(length());
      prevEnd = start + tokLength;

      const form = srcText.slice(start, prevEnd);
      let list = readings.get(form);
      if (!list) readings.set(form, list = []);
      const seen = tag() - 1;
      let reading: Reading;
      if (seen >= 0) {
        if (seen >= list.length) throw new RangeError(`"${form}" has no reading ${seen}`);
        reading = moveToFront(list, seen);
      } else {
        const head = extra();
        const analyses: number[] = new Array(head % 2 ? extra() : 1);
        for (let j = 0; j < analyses.length; j++) analyses[j] = extra() || nextAnalysis++;
        reading = { flags: head >> 1, analyses };
        list.unshift(reading);
      }
      tokens[i] = { start, length: tokLength, analyses: reading.analyses.slice(), flags: reading.flags };
    }
    return tokens;
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Corpus paradigm columns
//
// A `CompactParadigmTable` taken apart. `para_entries` lists, per fold key, how many paradigms it has, with the key
// only where the fold of the first one's lemma is not it. `para_lemmas`, `para_kinds`, `para_rest` (source, cells and
// what follows them) and `para_cells` (how many cells are attested) have one value per paradigm; `para_cell_ids` and
// `para_form_counts` one per attested cell; the last three one per attested form, each front-coded against the form
// before it, the first against the lemma.

type ParadigmRest = [source: CompactParadigm[2], cells: CompactParadigm[3], label?: string | null, note?: string | null];

function paradigmSections(
  paradigms: ReadonlyMap<string, Paradigm[]>,
  fold: HydrationSpelling["fold"],
): WireSection[] {
  const { cellKeys, entries } = encodeCompactParadigms(paradigms.entries());
  const heads: (number | [fold: string, count: number])[] = [];
  const lemmas: string[] = [];
  const kinds: string[] = [];
  const rest: ParadigmRest[] = [];
  const cellCounts: number[] = [];
  const cellIds: number[] = [];
  const formCounts: number[] = [];
  const prefixes: number[] = [];
  const suffixes: string[] = [];
  const counts: number[] = [];
  for (const [key, list] of entries) {
    heads.push(fold(list[0]![0]) === key ? list.length : [key, list.length]);
    for (const [lemma, kind, source, cells, attested, ...tail] of list) {
      lemmas.push(lemma);
      kinds.push(kind);
      rest.push([source, cells, ...tail]);
      cellCounts.push(attested.length / 2);
      let prev = lemma;
      for (let i = 0; i < attested.length; i += 2) {
        const forms = Object.entries(attested[i + 1] as Record<string, number>);
        cellIds.push(attested[i] as number);
        formCounts.push(forms.length);
        for (const [form, count] of forms) {
          const shared = commonPrefixLen(prev, form);
          prefixes.push(shared);
          suffixes.push(form.slice(shared));
          counts.push(count);
          prev = form;
        }
      }
    }
  }
  return [
    { name: "para_keys", body: textEncoder.encode(JSON.stringify(cellKeys)) },
    { name: "para_entries", body: textEncoder.encode(JSON.stringify(heads)) },
    { name: "para_lemmas", body: stringBytes(lemmas) },
    { name: "para_kinds", body: stringBytes(kinds) },
    { name: "para_rest", body: textEncoder.encode(JSON.stringify(rest)) },
    { name: "para_cells", body: varintBytes(cellCounts) },
    { name: "para_cell_ids", body: varintBytes(cellIds) },
    { name: "para_form_counts", body: varintBytes(formCounts) },
    { name: "para_prefixes", body: varintBytes(prefixes) },
    { name: "para_suffixes", body: stringBytes(suffixes) },
    { name: "para_counts", body: varintBytes(counts) },
  ];
}

function readParadigmSections(
  section: (name: string) => Uint8Array,
  fold: HydrationSpelling["fold"],
): [fold: string, paradigms: CompactParadigm[]][] {
  const heads = JSON.parse(textDecoder.decode(section("para_entries"))) as (number | [string, number])[];
  const lemmas = readStrings(section("para_lemmas"));
  const kinds = readStrings(section("para_kinds"));
  const rest = JSON.parse(textDecoder.decode(section("para_rest"))) as ParadigmRest[];
  const cellCount = varintColumn(section("para_cells"));
  const cellId = varintColumn(section("para_cell_ids"));
  const formCount = varintColumn(section("para_form_counts"));
  const prefix = varintColumn(section("para_prefixes"));
  const suffixes = readStrings(section("para_suffixes"));
  const count = varintColumn(section("para_counts"));
  let p = 0;
  let f = 0;
  return heads.map((head) => {
    const size = typeof head === "number" ? head : head[1];
    const list: CompactParadigm[] = new Array(size);
    for (let i = 0; i < size; i++, p++) {
      const lemma = lemmas[p]!;
      const attested: CompactParadigm[4] = [];
      let prev = lemma;
      for (let c = cellCount(); c > 0; c--) {
        const forms: Record<string, number> = {};
        attested.push(cellId(), forms);
        for (let n = formCount(); n > 0; n--) {
          prev = prev.slice(0, prefix()) + suffixes[f++]!;
          forms[prev] = count();
        }
      }
      const [source, cells, ...tail] = rest[p]!;
      list[i] = [lemma, kinds[p]!, source, cells, attested, ...tail];
    }
    return [typeof head === "number" ? fold(list[0]![0]) : head[0], list];
  });
}

/** Encodes a corpus's irreducible data as a columnar `CRPK` v4 wire payload (ready for outer `zstd`). */
export function encodeCorpusWirePack(input: CorpusWireInput): Uint8Array {
  const { meta, works, morphs, lemmas, analyses, rows, notes, corpusDict, corpusPara, fold } = input;

  // Row text streams: UTF-8 terminated by 0xFF, null translations as a lone 0xFE.
  const workRowCounts = new Array<number>(works.length).fill(0);
  const citeChunks: Uint8Array[] = [];
  const srcChunks: Uint8Array[] = [];
  const trChunks: Uint8Array[] = [];
  const contBits = new Uint8Array(Math.ceil(rows.length / 8));
  const sparseLayouts: [delta: number, json: string][] = [];
  const sparseTrLayouts: [delta: number, json: string][] = [];
  let prevLayoutIdx = 0;
  let prevTrLayoutIdx = 0;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]!;
    workRowCounts[r.workId - 1]!++;
    pushTerminated(citeChunks, r.cite);
    pushTerminated(srcChunks, r.srcText);
    if (r.trText === null) trChunks.push(NULL_MARK);
    else pushTerminated(trChunks, r.trText);
    if (r.continues) contBits[i >> 3]! |= 1 << (i & 7);
    if (r.layoutJson !== null) {
      sparseLayouts.push([i - prevLayoutIdx, r.layoutJson]);
      prevLayoutIdx = i;
    }
    if (r.trLayoutJson !== null) {
      sparseTrLayouts.push([i - prevTrLayoutIdx, r.trLayoutJson]);
      prevTrLayoutIdx = i;
    }
  }

  const sections: WireSection[] = [
    { name: "meta", body: textEncoder.encode(JSON.stringify(meta)) },
    { name: "works", body: textEncoder.encode(JSON.stringify(works)) },
    { name: "morphs", body: textEncoder.encode(morphs.join("\n")) },
    { name: "lemmas", body: stringBytes(lemmas.map((l) => l[0])) },
    { name: "lemma_homographs", body: stringBytes(lemmas.map((l) => l[1])) },
    { name: "lemma_classes", body: stringBytes(lemmas.map((l) => l[2])) },
    { name: "lemma_morphs", body: varintBytes(lemmas.map((l) => l[3])) },
    { name: "lemma_glosses", body: stringBytes(lemmas.map((l) => l[4])) },
    { name: "analysis_lemmas", body: varintBytes(analyses.map((a) => a.lemmaId)) },
    { name: "analysis_morphs", body: varintBytes(analyses.map((a) => a.morphId)) },
    { name: "analysis_srcs", body: Uint8Array.from(analyses, (a) => SRC_TO_CODE[a.src]) },
    { name: "analysis_segs", body: stringBytes(analyses.map((a) => a.seg ?? "")) },
    {
      name: "rows_meta",
      body: textEncoder.encode(JSON.stringify({
        workRowCounts,
        layouts: sparseLayouts,
        trLayouts: sparseTrLayouts,
      })),
    },
    { name: "continues", body: contBits },
    { name: "cites", body: concatBytes(citeChunks) },
    { name: "src_text", body: concatBytes(srcChunks) },
    { name: "tr_text", body: concatBytes(trChunks) },
    ...tokenSections(rows),
  ];

  if (notes.length) {
    sections.push({ name: "notes", body: textEncoder.encode(JSON.stringify(notes)) });
  }
  if (corpusDict?.size) {
    const sorted = [...corpusDict.entries()].sort(([a], [b]) => compareCodePoints(a, b));
    sections.push({ name: "corpus_dict", body: textEncoder.encode(JSON.stringify(sorted)) });
  }
  if (corpusPara?.size) sections.push(...paradigmSections(corpusPara, fold));

  return encodeWireContainer(WIRE_KIND_CORPUS, sections);
}

export interface HydrateCorpusOptions {
  /** Build FTS5 index locally during hydration (default true). */
  includeFts?: boolean;
  /** Target uncompressed block size for corpus `dict_blocks` / `para_blocks` (default 65_536). */
  targetBlockBytes?: number;
  /** SQLite page size (default 16_384 for >= 2000 rows, else 4096). */
  pageSize?: number;
  /** Uncompressed wire SHA-256 recorded under `meta['installed_collections']` when hydrating a collection pack. */
  collectionSha256?: string;
}

export interface HydrateCorpusStats {
  works: number;
  rows: number;
  tokens: number;
  morphs: number;
  lemmas: number;
  analyses: number;
  postings: number;
  dictBlocks: number;
  paraBlocks?: number;
}

/** Compresses sorted `[fold, value]` entries into blocks using an async or sync compressor (e.g. deflate-raw). */
async function buildBlocksAsync<T>(
  sorted: readonly (readonly [string, T])[],
  compress: BlockCompressor,
  targetRawBytes: number,
  concurrency = 8,
): Promise<{ firstFold: string; body: Uint8Array }[]> {
  if (!sorted.length) return [];
  const rawBlocks = chunkSortedBlocks(sorted, targetRawBytes);
  const out = new Array<{ firstFold: string; body: Uint8Array }>(rawBlocks.length);
  for (let i = 0; i < rawBlocks.length; i += concurrency) {
    const slice = rawBlocks.slice(i, i + concurrency);
    const compressed = await Promise.all(slice.map((b) => compress(b.raw)));
    for (let j = 0; j < slice.length; j++) {
      out[i + j] = { firstFold: slice[j]!.firstFold, body: compressed[j]! };
    }
  }
  return out;
}

interface DecodedCorpusWire {
  meta: CorpusWireMeta;
  works: PackedWorkMeta[];
  morphs: string[];
  lemmaTuples: CorpusWireLemmaTuple[];
  rowsMeta: {
    workRowCounts: number[];
    layouts: [number, string][];
    trLayouts: [number, string][];
  };
  notes: [number, string, string][];
  corpusDictEntries: [string, DictHit][];
  paraKeysJson: string | null;
  sortedPara: [string, CompactParadigm[]][];
  analysisCount: number;
  aLemmaId: Int32Array;
  aMorphId: Int32Array;
  aSrc: string[];
  aSeg: (string | null)[];
  rowCount: number;
  tokColumns: TokenColumns;
  contBits: Uint8Array;
  citesBuf: Uint8Array;
  srcBuf: Uint8Array;
  trBuf: Uint8Array;
  layoutMap: Map<number, string>;
  trLayoutMap: Map<number, string>;
}

function decodeCorpusWire(wireBytes: Uint8Array, fold: HydrationSpelling["fold"]): DecodedCorpusWire {
  const container = decodeWireContainer(wireBytes);
  if (container.kind !== WIRE_KIND_CORPUS) {
    throw new Error(`Expected corpus wire pack (kind=${WIRE_KIND_CORPUS}), got ${container.kind}`);
  }
  const req = (name: string): Uint8Array => {
    const s = container.sections.get(name);
    if (!s) throw new Error(`Missing required corpus wire section "${name}"`);
    return s;
  };

  const meta = JSON.parse(textDecoder.decode(req("meta"))) as CorpusWireMeta;
  const works = JSON.parse(textDecoder.decode(req("works"))) as PackedWorkMeta[];
  const morphsRaw = textDecoder.decode(req("morphs"));
  const morphs = morphsRaw ? morphsRaw.split("\n") : [];
  const homographs = readStrings(req("lemma_homographs"));
  const classes = readStrings(req("lemma_classes"));
  const lemmaMorph = varintColumn(req("lemma_morphs"));
  const glosses = readStrings(req("lemma_glosses"));
  const lemmaTuples = readStrings(req("lemmas")).map(
    (lemma, i): CorpusWireLemmaTuple => [lemma, homographs[i]!, classes[i]!, lemmaMorph(), glosses[i]!],
  );
  const rowsMeta = JSON.parse(textDecoder.decode(req("rows_meta"))) as DecodedCorpusWire["rowsMeta"];
  const notesBuf = container.sections.get("notes");
  const notes = notesBuf ? (JSON.parse(textDecoder.decode(notesBuf)) as [number, string, string][]) : [];
  const dictBuf = container.sections.get("corpus_dict");
  const corpusDictEntries = dictBuf ? (JSON.parse(textDecoder.decode(dictBuf)) as [string, DictHit][]) : [];
  const paraKeysBuf = container.sections.get("para_keys");
  const paraKeysJson = paraKeysBuf ? textDecoder.decode(paraKeysBuf) : null;
  const sortedPara = paraKeysBuf ? readParadigmSections(req, fold) : [];

  const srcCodes = req("analysis_srcs");
  const segs = readStrings(req("analysis_segs"));
  const lemmaOf = varintColumn(req("analysis_lemmas"));
  const morphOf = varintColumn(req("analysis_morphs"));
  const analysisCount = srcCodes.length;
  const aLemmaId = new Int32Array(analysisCount + 1);
  const aMorphId = new Int32Array(analysisCount + 1);
  const aSrc: string[] = new Array(analysisCount + 1);
  const aSeg: (string | null)[] = new Array(analysisCount + 1);
  for (let id = 1; id <= analysisCount; id++) {
    aLemmaId[id] = lemmaOf();
    aMorphId[id] = morphOf();
    aSrc[id] = CODE_TO_SRC[srcCodes[id - 1]!]!;
    aSeg[id] = segs[id - 1] || null;
  }

  const layoutMap = new Map<number, string>();
  let accIdx = 0;
  for (const [delta, json] of rowsMeta.layouts) {
    accIdx += delta;
    layoutMap.set(accIdx, json);
  }
  const trLayoutMap = new Map<number, string>();
  accIdx = 0;
  for (const [delta, json] of rowsMeta.trLayouts) {
    accIdx += delta;
    trLayoutMap.set(accIdx, json);
  }

  let rowCount = 0;
  for (const n of rowsMeta.workRowCounts) rowCount += n;
  return {
    meta,
    works,
    morphs,
    lemmaTuples,
    rowsMeta,
    notes,
    corpusDictEntries,
    paraKeysJson,
    sortedPara,
    analysisCount,
    aLemmaId,
    aMorphId,
    aSrc,
    aSeg,
    rowCount,
    tokColumns: {
      count: req("tok_count"),
      gap: req("tok_gap"),
      length: req("tok_len"),
      tag: req("tok_tag"),
      extra: req("tok_extra"),
    },
    contBits: req("continues"),
    citesBuf: req("cites"),
    srcBuf: req("src_text"),
    trBuf: req("tr_text"),
    layoutMap,
    trLayoutMap,
  };
}

interface LemmaLookup {
  id: number;
  classes: string[];
}

function makeConcordanceResolver(
  lemmasByText: ReadonlyMap<string, LemmaLookup[]>,
  uposOfAnalysis: (aid: number) => string,
): (lemma: string, readingAids: readonly number[]) => number {
  return (lemma, readingAids) => {
    const list = lemmasByText.get(lemma);
    if (!list?.length) return 0;
    if (list.length === 1 && !list[0]!.classes.length) return list[0]!.id;
    let matchedId = 0;
    for (let i = 0; i < readingAids.length; i++) {
      const upos = uposOfAnalysis(readingAids[i]!);
      let foundId = 0;
      for (let j = 0; j < list.length; j++) {
        if (list[j]!.classes.includes(upos)) {
          foundId = list[j]!.id;
          break;
        }
      }
      if (!foundId) return 0;
      if (matchedId === 0) matchedId = foundId;
      else if (matchedId !== foundId) return 0;
    }
    return matchedId;
  };
}

function asBlobBytes(value: unknown): Uint8Array {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  return new Uint8Array(0);
}

/** Shared row-streaming core used by both fresh hydration and incremental collection ingest. */
function streamRowsIntoDb(
  wire: DecodedCorpusWire,
  insertRow: PackSqlStatement,
  insertFts: PackSqlStatement | null,
  spelling: HydrationSpelling,
  workIdOffset: number,
  rowIdOffset: number,
  analysisIdMap: Int32Array | null,
  lemmaTextByLocalId: readonly string[],
  resolveConcordanceLemmaId: (lemma: string, localMatchingAids: readonly number[]) => number,
  onLemmaHit: (globalLemmaId: number) => void,
): { totalTokens: number; totalPostings: number; postingsByKey: Map<string, { lemmaId: number; workId: number; list: Posting[] }> } {
  const { rowCount, tokColumns, contBits, citesBuf, srcBuf, trBuf, rowsMeta, layoutMap, trLayoutMap, aLemmaId, aSrc, aSeg } = wire;
  const readTokens = tokenReader(tokColumns);
  let citePos = 0;
  let srcPos = 0;
  let trPos = 0;
  let workIdx = 0;
  let ordInWork = 0;
  while (workIdx < rowsMeta.workRowCounts.length && rowsMeta.workRowCounts[workIdx] === 0) workIdx++;

  let totalTokens = 0;
  let totalPostings = 0;
  const postingsByKey = new Map<string, { lemmaId: number; workId: number; list: Posting[] }>();

  for (let i = 0; i < rowCount; i++) {
    let cite: string;
    let srcText: string;
    let trText: string | null = null;
    [cite, citePos] = readTerminated(citesBuf, citePos);
    [srcText, srcPos] = readTerminated(srcBuf, srcPos);
    if (trBuf[trPos] === TEXT_NULL) trPos++;
    else [trText, trPos] = readTerminated(trBuf, trPos);
    const tokens = readTokens(srcText);

    const rowId = rowIdOffset + i + 1;
    const workId = workIdOffset + workIdx + 1;
    const ord = ordInWork++;
    if (ordInWork >= rowsMeta.workRowCounts[workIdx]!) {
      workIdx++;
      ordInWork = 0;
      while (workIdx < rowsMeta.workRowCounts.length && rowsMeta.workRowCounts[workIdx] === 0) workIdx++;
    }

    const continues = (contBits[i >> 3]! & (1 << (i & 7))) !== 0 ? 1 : 0;
    const layoutJson = layoutMap.get(i) ?? null;
    const trLayoutJson = trLayoutMap.get(i) ?? null;

    totalTokens += tokens.length;

    const rowLemmaIds = new Set<number>();
    for (let tokIdx = 0; tokIdx < tokens.length; tokIdx++) {
      const aids = tokens[tokIdx]!.analyses;
      if (!aids.length) continue;

      let hasEdition = false;
      for (let j = 0; j < aids.length; j++) {
        if (aSrc[aids[j]!] === "e") {
          hasEdition = true;
          break;
        }
      }

      const lemmaNames = new Set<string>();
      let probable = false;
      if (hasEdition) {
        for (let j = 0; j < aids.length; j++) {
          const aid = aids[j]!;
          if (aSrc[aid] === "e") lemmaNames.add(lemmaTextByLocalId[aLemmaId[aid]!]!);
        }
      } else {
        for (let j = 0; j < aids.length; j++) lemmaNames.add(lemmaTextByLocalId[aLemmaId[aids[j]!]!]!);
        if (lemmaNames.size === 1) probable = true;
        else lemmaNames.clear();
      }

      for (const lname of lemmaNames) {
        const matchingAids: number[] = [];
        for (let j = 0; j < aids.length; j++) {
          const aid = aids[j]!;
          if (lemmaTextByLocalId[aLemmaId[aid]!] === lname && (!hasEdition || aSrc[aid] === "e")) {
            matchingAids.push(aid);
          }
        }
        const resolvedId = resolveConcordanceLemmaId(lname, matchingAids);
        if (!resolvedId) continue;
        onLemmaHit(resolvedId);
        rowLemmaIds.add(resolvedId);
        const pKey = `${resolvedId}:${workId}`;
        let bucket = postingsByKey.get(pKey);
        if (!bucket) {
          bucket = { lemmaId: resolvedId, workId, list: [] };
          postingsByKey.set(pKey, bucket);
        }
        bucket.list.push({ rowId, tokIdx, probable });
        totalPostings++;
      }
    }

    if (insertFts) {
      const ftsSrc = rowSearchSourceFromSpans(srcText, tokens, aSrc, aSeg, spelling.searchKey, spelling.searchContext);
      const ftsTr = trText
        ? trText.replaceAll(SIDE_SEP, " ").replaceAll(UNIT_SEP, " ").replace(/\n+/g, " ")
        : "";
      insertFts.run(rowId, ftsSrc, ftsTr);
    }

    if (analysisIdMap) {
      for (let t = 0; t < tokens.length; t++) {
        const aids = tokens[t]!.analyses;
        for (let j = 0; j < aids.length; j++) aids[j] = analysisIdMap[aids[j]!]!;
      }
    }
    const storedTokBlob = encodeTokenStream(tokens);

    const lemmasBlob = encodeIdList([...rowLemmaIds].sort((a, b) => a - b));
    insertRow.run(rowId, workId, ord, cite, continues, srcText, trText, layoutJson, trLayoutJson, storedTokBlob, lemmasBlob);
  }

  return { totalTokens, totalPostings, postingsByKey };
}

/** Merges multiple sorted `[fold, DictHit][]` tables (e.g. from installed collections). */
function mergeDictEntryLists(lists: readonly (readonly [string, DictHit][])[]): [string, DictHit][] {
  const merged = new Map<string, DictHit>();
  for (const list of lists) {
    for (const [key, hit] of list) {
      const existing = merged.get(key);
      if (!existing) {
        merged.set(key, {
          entries: Object.fromEntries(Object.entries(hit.entries).map(([id, arts]) => [id, [...arts]])),
          ...(hit.via ? { via: hit.via } : {}),
          ...(hit.parts?.length ? { parts: [...hit.parts] } : {}),
          ...(hit.reading ? { reading: hit.reading } : {}),
          ...(hit.notes ? { notes: { ...hit.notes } } : {}),
        });
        continue;
      }
      for (const [dictId, arts] of Object.entries(hit.entries)) {
        const cur = existing.entries[dictId];
        if (!cur) {
          existing.entries[dictId] = [...arts];
          continue;
        }
        const seen = new Set(cur.map((a) => JSON.stringify(a)));
        for (const a of arts) {
          const s = JSON.stringify(a);
          if (!seen.has(s)) {
            seen.add(s);
            cur.push(a);
          }
        }
      }
      if (!existing.via && hit.via) existing.via = hit.via;
      if (!existing.parts && hit.parts?.length) existing.parts = [...hit.parts];
      if (!existing.reading && hit.reading) existing.reading = hit.reading;
      if (hit.notes) existing.notes = { ...hit.notes, ...existing.notes };
    }
  }
  return [...merged.entries()].sort(([a], [b]) => compareCodePoints(a, b));
}

/** Merges multiple compact corpus-paradigm tables, summing attested counts across collections. */
function mergeCompactCorpusParas(
  tables: readonly { cellKeys: string[]; entries: [string, CompactParadigm[]][] }[],
): CompactParadigmTable | null {
  const merged = new Map<string, Paradigm[]>();
  for (const tbl of tables) {
    for (const [fold, compactList] of tbl.entries) {
      const expanded = decodeCompactParadigmList(compactList, tbl.cellKeys);
      let dstList = merged.get(fold);
      if (!dstList) {
        dstList = [];
        merged.set(fold, dstList);
      }
      for (const p of expanded) {
        const match = dstList.find((x) => x.lemma === p.lemma && x.kind === p.kind);
        if (!match) {
          dstList.push({
            ...p,
            cells: { ...p.cells },
            attested: Object.fromEntries(Object.entries(p.attested).map(([k, v]) => [k, { ...v }])),
          });
        } else {
          if (match.source !== "edition" && p.source === "edition") match.source = "edition";
          if (!match.label && p.label) match.label = p.label;
          if (!match.note && p.note) match.note = p.note;
          for (const [cell, forms] of Object.entries(p.attested)) {
            const dst = Object.hasOwn(match.attested, cell) ? match.attested[cell]! : (match.attested[cell] = {});
            for (const [form, count] of Object.entries(forms)) {
              dst[form] = (Object.hasOwn(dst, form) ? dst[form]! : 0) + count;
            }
          }
        }
      }
    }
  }
  return merged.size ? encodeCompactParadigms(merged.entries()) : null;
}

/**
 * Hydrates a local SQLite corpus DB from an uncompressed `CRPK` v4 wire payload, rebuilding
 * `lemmas.count`, `lemmas.fold`, `lemmas.search_key`, `rows.lemmas_blob`, `lemma_postings`,
 * `rows_fts` (`columnsize=0`), `dict_blocks`, `para_blocks`, and indexes locally.
 */
export async function hydrateCorpusPack(
  db: PackSqlTarget,
  wireBytes: Uint8Array,
  spelling: HydrationSpelling,
  compressBlock: BlockCompressor,
  options: HydrateCorpusOptions = {},
): Promise<HydrateCorpusStats> {
  const { includeFts = true, targetBlockBytes = 65_536, collectionSha256 } = options;
  const wire = decodeCorpusWire(wireBytes, spelling.fold);
  const { meta, works, morphs, lemmaTuples, notes, corpusDictEntries, paraKeysJson, sortedPara, analysisCount, aLemmaId, aMorphId, aSrc, aSeg, rowCount } = wire;

  const morphUpos: string[] = new Array(morphs.length + 1);
  for (let i = 0; i < morphs.length; i++) morphUpos[i + 1] = parseMorph(morphs[i]!).upos;

  const lemmaCount = lemmaTuples.length;
  const lemmaText: string[] = new Array(lemmaCount + 1);
  const lemmaCounts = new Int32Array(lemmaCount + 1);
  const lemmasByText = new Map<string, LemmaLookup[]>();
  for (let i = 0; i < lemmaCount; i++) {
    const id = i + 1;
    const [text, , classesStr] = lemmaTuples[i]!;
    lemmaText[id] = text;
    const classes = classesStr ? classesStr.split(",") : [];
    const list = lemmasByText.get(text);
    if (list) list.push({ id, classes });
    else lemmasByText.set(text, [{ id, classes }]);
  }
  const resolveConcordanceLemmaId = makeConcordanceResolver(lemmasByText, (aid) => morphUpos[aMorphId[aid]!]!);

  // Pre-compress dict/para blocks & optional collection_extras before opening the SQLite transaction.
  const [dictBlocks, paraBlocks, extraDictBlob, extraParaBlob] = await Promise.all([
    corpusDictEntries.length ? buildBlocksAsync(corpusDictEntries, compressBlock, targetBlockBytes) : Promise.resolve([]),
    sortedPara.length ? buildBlocksAsync(sortedPara, compressBlock, targetBlockBytes) : Promise.resolve([]),
    meta.collectionId && corpusDictEntries.length
      ? compressBlock(textEncoder.encode(JSON.stringify(corpusDictEntries)))
      : Promise.resolve(null),
    meta.collectionId && sortedPara.length && paraKeysJson
      ? compressBlock(textEncoder.encode(JSON.stringify({ cellKeys: JSON.parse(paraKeysJson), entries: sortedPara })))
      : Promise.resolve(null),
  ]);

  const pageSize = options.pageSize ?? (rowCount >= 2000 ? 16_384 : 4096);

  db.exec(`PRAGMA page_size = ${pageSize}`);
  if (meta.collectionId) db.exec("PRAGMA auto_vacuum = INCREMENTAL");
  db.exec("PRAGMA journal_mode = OFF");
  db.exec("PRAGMA synchronous = OFF");
  db.exec("PRAGMA temp_store = MEMORY");
  db.exec(CORPUS_DB_SCHEMA);
  if (includeFts) {
    db.exec("CREATE VIRTUAL TABLE rows_fts USING fts5(src, tr, content='', columnsize=0, tokenize='unicode61')");
  }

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
  const insertParaBlock = db.prepare("INSERT INTO para_blocks (first_fold, body) VALUES (?, ?)");
  const insertExtra = db.prepare("INSERT INTO collection_extras (collection_id, kind, body) VALUES (?, ?, ?)");
  const insertFts = includeFts ? db.prepare("INSERT INTO rows_fts(rowid, src, tr) VALUES (?, ?, ?)") : null;

  let totalTokens = 0;
  let totalPostings = 0;

  db.exec("BEGIN");
  try {
    insertMeta.run("schema_version", String(PACK_SCHEMA_VERSION));
    insertMeta.run("kind", "corpus");
    insertMeta.run("reader_id", meta.readerId);
    insertMeta.run("lang_code", meta.langCode);
    insertMeta.run("lang_name", meta.langName);
    if (meta.langDir) insertMeta.run("lang_dir", meta.langDir);
    insertMeta.run("fts_included", includeFts ? "1" : "0");
    insertMeta.run("dict_compression", "deflate-raw");
    insertMeta.run("site_json", JSON.stringify(meta.site));
    if (meta.collectionId) {
      insertMeta.run("installed_collections", JSON.stringify({ [meta.collectionId]: collectionSha256 ?? "" }));
    }
    if (paraKeysJson !== null && paraBlocks.length) {
      insertMeta.run("para_codec", "compact-v1");
      insertMeta.run("para_cell_keys", paraKeysJson);
    }

    for (let i = 0; i < works.length; i++) {
      const w = works[i]!;
      insertWork.run(i + 1, w.slug, JSON.stringify(w));
    }
    for (let i = 0; i < morphs.length; i++) insertMorph.run(i + 1, morphs[i]!);
    for (let id = 1; id <= analysisCount; id++) {
      insertAnalysis.run(id, aLemmaId[id]!, aMorphId[id]!, aSrc[id]!, aSeg[id]!);
    }
    for (const [workId, key, html] of notes) insertNote.run(workId, key, html);
    for (const b of dictBlocks) insertDictBlock.run(b.firstFold, b.body);
    for (const b of paraBlocks) insertParaBlock.run(b.firstFold, b.body);
    if (meta.collectionId && extraDictBlob) insertExtra.run(meta.collectionId, "dict", extraDictBlob);
    if (meta.collectionId && extraParaBlob) insertExtra.run(meta.collectionId, "para", extraParaBlob);

    const streamed = streamRowsIntoDb(
      wire,
      insertRow,
      insertFts,
      spelling,
      0,
      0,
      null,
      lemmaText,
      resolveConcordanceLemmaId,
      (gid) => { lemmaCounts[gid]!++; },
    );
    totalTokens = streamed.totalTokens;
    totalPostings = streamed.totalPostings;

    for (let i = 0; i < lemmaCount; i++) {
      const id = i + 1;
      const [lemma, homograph, classes, morphId, gloss] = lemmaTuples[i]!;
      insertLemma.run(
        id,
        lemma,
        spelling.fold(lemma),
        spelling.searchKey(lemma),
        homograph,
        classes,
        morphUpos[morphId]!,
        morphId,
        gloss,
        lemmaCounts[id]!,
      );
    }

    for (const bucket of streamed.postingsByKey.values()) {
      insertPosting.run(bucket.lemmaId, bucket.workId, bucket.list.length, encodePostings(bucket.list));
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  } finally {
    insertMeta.finalize?.();
    insertWork.finalize?.();
    insertMorph.finalize?.();
    insertLemma.finalize?.();
    insertAnalysis.finalize?.();
    insertRow.finalize?.();
    insertPosting.finalize?.();
    insertNote.finalize?.();
    insertDictBlock.finalize?.();
    insertParaBlock.finalize?.();
    insertExtra.finalize?.();
    insertFts?.finalize?.();
  }

  db.exec("CREATE INDEX idx_rows_work ON rows(work_id, ord)");
  db.exec("CREATE INDEX idx_rows_work_cite ON rows(work_id, cite)");
  db.exec("CREATE INDEX idx_lemmas_fold ON lemmas(fold)");
  db.exec("CREATE INDEX idx_lemmas_lemma ON lemmas(lemma, homograph)");
  db.exec("PRAGMA journal_mode = DELETE");
  db.exec("PRAGMA synchronous = NORMAL");
  db.exec("PRAGMA optimize");

  return {
    works: works.length,
    rows: rowCount,
    tokens: totalTokens,
    morphs: morphs.length,
    lemmas: lemmaCount,
    analyses: analysisCount,
    postings: totalPostings,
    dictBlocks: dictBlocks.length,
    paraBlocks: paraBlocks.length,
  };
}

/** Deletes all rows, FTS5 entries, postings, notes, and works for `workIds` inside an active transaction. */
function deleteWorkRowsInTx(
  db: PackSqlQueryTarget,
  workIds: readonly number[],
  includeFts: boolean,
  spelling: HydrationSpelling,
): void {
  if (!workIds.length) return;
  const placeholders = workIds.map(() => "?").join(",");

  if (includeFts) {
    const aRows = db.queryAll<{ id: number; src: string; seg: string | null }>("SELECT id, src, seg FROM analyses");
    let maxAid = 0;
    for (const a of aRows) if (a.id > maxAid) maxAid = a.id;
    const aSrc: string[] = new Array(maxAid + 1);
    const aSeg: (string | null)[] = new Array(maxAid + 1);
    for (const a of aRows) {
      aSrc[a.id] = a.src;
      aSeg[a.id] = a.seg;
    }
    const oldRows = db.queryAll<{ id: number; src_text: string; tr_text: string | null; tok_blob: Uint8Array }>(
      `SELECT id, src_text, tr_text, tok_blob FROM rows WHERE work_id IN (${placeholders})`,
      [...workIds],
    );
    const delFts = db.prepare("INSERT INTO rows_fts(rows_fts, rowid, src, tr) VALUES ('delete', ?, ?, ?)");
    try {
      for (const r of oldRows) {
        const tokens = decodeTokenStream(asBlobBytes(r.tok_blob));
        const ftsSrc = rowSearchSourceFromSpans(r.src_text, tokens, aSrc, aSeg, spelling.searchKey, spelling.searchContext);
        const ftsTr = r.tr_text
          ? r.tr_text.replaceAll(SIDE_SEP, " ").replaceAll(UNIT_SEP, " ").replace(/\n+/g, " ")
          : "";
        delFts.run(r.id, ftsSrc, ftsTr);
      }
    } finally {
      delFts.finalize?.();
    }
  }

  for (const sql of [
    `DELETE FROM rows WHERE work_id IN (${placeholders})`,
    `DELETE FROM lemma_postings WHERE work_id IN (${placeholders})`,
    `DELETE FROM notes WHERE work_id IN (${placeholders})`,
    `DELETE FROM works WHERE id IN (${placeholders})`,
  ]) {
    const stmt = db.prepare(sql);
    try {
      stmt.run(...workIds);
    } finally {
      stmt.finalize?.();
    }
  }
  db.exec("UPDATE lemmas SET count = COALESCE((SELECT SUM(count) FROM lemma_postings WHERE lemma_id = lemmas.id), 0)");
}

async function prepareMergedExtras(
  db: PackSqlQueryTarget,
  excludeCollectionId: string,
  incomingDict: readonly [string, DictHit][],
  incomingPara: { cellKeys: string[]; entries: [string, CompactParadigm[]][] } | null,
  compressBlock: BlockCompressor,
  decompressBlock: BlockDecompressor,
  targetBlockBytes: number,
): Promise<{
  dictBlocks: { firstFold: string; body: Uint8Array }[];
  paraKeysJson: string | null;
  paraBlocks: { firstFold: string; body: Uint8Array }[];
  extraDictBlob: Uint8Array | null;
  extraParaBlob: Uint8Array | null;
}> {
  const existingExtras = db.queryAll<{ collection_id: string; kind: string; body: Uint8Array }>(
    "SELECT collection_id, kind, body FROM collection_extras WHERE collection_id != ?",
    [excludeCollectionId],
  );
  const dictLists: [string, DictHit][][] = [];
  const paraTables: { cellKeys: string[]; entries: [string, CompactParadigm[]][] }[] = [];
  for (const row of existingExtras) {
    const raw = await decompressBlock(asBlobBytes(row.body));
    const parsed = JSON.parse(textDecoder.decode(raw));
    if (row.kind === "dict") dictLists.push(parsed as [string, DictHit][]);
    else if (row.kind === "para") paraTables.push(parsed as { cellKeys: string[]; entries: [string, CompactParadigm[]][] });
  }
  if (incomingDict.length) dictLists.push([...incomingDict]);
  if (incomingPara && incomingPara.entries.length) paraTables.push(incomingPara);

  const mergedDict = dictLists.length ? mergeDictEntryLists(dictLists) : [];
  const mergedPara = paraTables.length ? mergeCompactCorpusParas(paraTables) : null;

  const [dictBlocks, paraBlocks, extraDictBlob, extraParaBlob] = await Promise.all([
    mergedDict.length ? buildBlocksAsync(mergedDict, compressBlock, targetBlockBytes) : Promise.resolve([]),
    mergedPara ? buildBlocksAsync(mergedPara.entries, compressBlock, targetBlockBytes) : Promise.resolve([]),
    incomingDict.length ? compressBlock(textEncoder.encode(JSON.stringify(incomingDict))) : Promise.resolve(null),
    incomingPara && incomingPara.entries.length
      ? compressBlock(textEncoder.encode(JSON.stringify(incomingPara)))
      : Promise.resolve(null),
  ]);

  return {
    dictBlocks,
    paraKeysJson: mergedPara ? JSON.stringify(mergedPara.cellKeys) : null,
    paraBlocks,
    extraDictBlob,
    extraParaBlob,
  };
}

function readInstalledCollections(db: PackSqlQueryTarget): Record<string, string> {
  const row = db.queryAll<{ v: string }>("SELECT v FROM meta WHERE k = 'installed_collections'")[0];
  if (row?.v) return JSON.parse(row.v) as Record<string, string>;
  // Legacy monolithic corpus DB without installed_collections: infer present collections from works.
  const inferred: Record<string, string> = {};
  for (const w of db.queryAll<{ meta_json: string }>("SELECT meta_json FROM works")) {
    const col = (JSON.parse(w.meta_json) as PackedWorkMeta).collection;
    if (col) inferred[col] = "";
  }
  return inferred;
}

/**
 * Ingests (installs or replaces) a single collection `CRPK` v4 wire pack inside a reader's local
 * SQLite DB (`corpus-<reader>.db`). If the DB is empty, hydrates it fresh; otherwise atomically
 * replaces any prior copy of that collection and merges morphs, lemmas, analyses, rows, FTS5,
 * postings, notes, and `dict_blocks`/`para_blocks`.
 */
export async function ingestCorpusCollection(
  db: PackSqlQueryTarget,
  wireBytes: Uint8Array,
  collectionSha256: string,
  spelling: HydrationSpelling,
  compressBlock: BlockCompressor,
  decompressBlock: BlockDecompressor,
  options: HydrateCorpusOptions = {},
): Promise<{ stats: HydrateCorpusStats; installedCollections: Record<string, string> }> {
  const hasMeta = db.queryAll<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'meta'",
  ).length > 0;
  if (!hasMeta) {
    const stats = await hydrateCorpusPack(db, wireBytes, spelling, compressBlock, {
      ...options,
      collectionSha256,
    });
    return { stats, installedCollections: readInstalledCollections(db) };
  }

  const { targetBlockBytes = 65_536 } = options;
  const wire = decodeCorpusWire(wireBytes, spelling.fold);
  const { meta, works, morphs, lemmaTuples, notes, corpusDictEntries, paraKeysJson, sortedPara, analysisCount, aLemmaId, aMorphId, aSrc, aSeg, rowCount } = wire;
  const collectionId = meta.collectionId ?? works[0]?.collection;
  if (!collectionId) throw new Error("Collection wire pack is missing collectionId");

  // Ensure upgrade tables exist on legacy v1/v2 corpus DBs.
  db.exec("CREATE TABLE IF NOT EXISTS para_blocks (first_fold TEXT PRIMARY KEY, body BLOB NOT NULL)");
  db.exec(
    "CREATE TABLE IF NOT EXISTS collection_extras ("
    + "collection_id TEXT NOT NULL, kind TEXT NOT NULL, body BLOB NOT NULL, PRIMARY KEY (collection_id, kind)) WITHOUT ROWID",
  );

  const includeFts = (db.queryAll<{ v: string }>("SELECT v FROM meta WHERE k = 'fts_included'")[0]?.v ?? "1") === "1";
  const incomingPara = sortedPara.length && paraKeysJson
    ? { cellKeys: JSON.parse(paraKeysJson) as string[], entries: sortedPara }
    : null;
  const prepared = await prepareMergedExtras(
    db,
    collectionId,
    corpusDictEntries,
    incomingPara,
    compressBlock,
    decompressBlock,
    targetBlockBytes,
  );

  // Identify existing works belonging to this collection (or colliding slugs) to replace cleanly.
  const incomingSlugs = new Set(works.map((w) => w.slug));
  const replaceWorkIds = db.queryAll<{ id: number; slug: string; meta_json: string }>("SELECT id, slug, meta_json FROM works")
    .filter((w) => incomingSlugs.has(w.slug) || (JSON.parse(w.meta_json) as PackedWorkMeta).collection === collectionId)
    .map((w) => w.id);

  const prevCollections = readInstalledCollections(db);
  const nextCollections: Record<string, string> = { ...prevCollections, [collectionId]: collectionSha256 };

  const upsertMeta = db.prepare("INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v");
  const deleteMeta = db.prepare("DELETE FROM meta WHERE k = ?");
  const insertWork = db.prepare("INSERT INTO works (id, slug, meta_json) VALUES (?, ?, ?)");
  const insertMorph = db.prepare("INSERT INTO morphs (id, ud) VALUES (?, ?)");
  const insertLemma = db.prepare(
    "INSERT INTO lemmas (id, lemma, fold, search_key, homograph, classes, upos, morph_id, gloss, count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)",
  );
  const updateLemma = db.prepare("UPDATE lemmas SET gloss = ?, morph_id = ?, upos = ?, classes = ? WHERE id = ?");
  const updateLemmaCount = db.prepare("UPDATE lemmas SET count = count + ? WHERE id = ?");
  const insertAnalysis = db.prepare("INSERT INTO analyses (id, lemma_id, morph_id, src, seg) VALUES (?, ?, ?, ?, ?)");
  const insertRow = db.prepare(
    "INSERT INTO rows (id, work_id, ord, cite, continues, src_text, tr_text, layout_json, tr_layout_json, tok_blob, lemmas_blob) "
    + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertPosting = db.prepare("INSERT INTO lemma_postings (lemma_id, work_id, count, postings) VALUES (?, ?, ?, ?)");
  const insertNote = db.prepare("INSERT INTO notes (work_id, key, html) VALUES (?, ?, ?)");
  const insertDictBlock = db.prepare("INSERT INTO dict_blocks (first_fold, body) VALUES (?, ?)");
  const insertParaBlock = db.prepare("INSERT INTO para_blocks (first_fold, body) VALUES (?, ?)");
  const delExtra = db.prepare("DELETE FROM collection_extras WHERE collection_id = ?");
  const insertExtra = db.prepare("INSERT INTO collection_extras (collection_id, kind, body) VALUES (?, ?, ?)");
  const insertFts = includeFts ? db.prepare("INSERT INTO rows_fts(rowid, src, tr) VALUES (?, ?, ?)") : null;

  let totalTokens = 0;
  let totalPostings = 0;

  db.exec("BEGIN");
  try {
    if (replaceWorkIds.length) deleteWorkRowsInTx(db, replaceWorkIds, includeFts, spelling);

    const maxWorkId = Number(db.queryAll<{ m: number }>("SELECT COALESCE(MAX(id), 0) AS m FROM works")[0]?.m ?? 0);
    const maxRowId = Number(db.queryAll<{ m: number }>("SELECT COALESCE(MAX(id), 0) AS m FROM rows")[0]?.m ?? 0);

    // 1. Merge morphs
    const morphByUd = new Map<string, number>();
    const morphUposByGlobalId = new Map<number, string>();
    let maxMorphId = 0;
    for (const m of db.queryAll<{ id: number; ud: string }>("SELECT id, ud FROM morphs")) {
      morphByUd.set(m.ud, m.id);
      morphUposByGlobalId.set(m.id, parseMorph(m.ud).upos);
      if (m.id > maxMorphId) maxMorphId = m.id;
    }
    const morphIdMap = new Int32Array(morphs.length + 1);
    for (let i = 0; i < morphs.length; i++) {
      const ud = morphs[i]!;
      let gid = morphByUd.get(ud);
      if (gid === undefined) {
        gid = ++maxMorphId;
        insertMorph.run(gid, ud);
        morphByUd.set(ud, gid);
        morphUposByGlobalId.set(gid, parseMorph(ud).upos);
      }
      morphIdMap[i + 1] = gid;
    }

    // 2. Merge lemmas by stable (lemma, homograph) natural key
    const lemmaByKey = new Map<string, { id: number; gloss: string; morphId: number; upos: string; classes: string[] }>();
    const lemmasByText = new Map<string, LemmaLookup[]>();
    let maxLemmaId = 0;
    for (const l of db.queryAll<{
      id: number; lemma: string; homograph: string; classes: string; upos: string; morph_id: number; gloss: string;
    }>("SELECT id, lemma, homograph, classes, upos, morph_id, gloss FROM lemmas")) {
      const classes = l.classes ? l.classes.split(",").filter(Boolean) : [];
      lemmaByKey.set(`${l.lemma}\0${l.homograph}`, { id: l.id, gloss: l.gloss, morphId: l.morph_id, upos: l.upos, classes });
      const list = lemmasByText.get(l.lemma);
      if (list) list.push({ id: l.id, classes });
      else lemmasByText.set(l.lemma, [{ id: l.id, classes }]);
      if (l.id > maxLemmaId) maxLemmaId = l.id;
    }
    const lemmaIdMap = new Int32Array(lemmaTuples.length + 1);
    const lemmaTextByLocalId: string[] = new Array(lemmaTuples.length + 1);
    for (let i = 0; i < lemmaTuples.length; i++) {
      const [lemma, homograph, classesStr, localMorphId, gloss] = lemmaTuples[i]!;
      lemmaTextByLocalId[i + 1] = lemma;
      const key = `${lemma}\0${homograph}`;
      const existing = lemmaByKey.get(key);
      const globalMorphId = morphIdMap[localMorphId]!;
      const upos = morphUposByGlobalId.get(globalMorphId)!;
      if (existing) {
        lemmaIdMap[i + 1] = existing.id;
        // The incoming pack wins, so a corrected lemma reaches readers who update. An empty gloss does not erase one
        // that another collection supplies, and classes only grow because other installed collections may rely on them.
        const nextGloss = gloss || existing.gloss;
        let changed = nextGloss !== existing.gloss || globalMorphId !== existing.morphId || upos !== existing.upos;
        if (classesStr) {
          for (const cls of classesStr.split(",")) {
            if (cls && !existing.classes.includes(cls)) {
              existing.classes.push(cls);
              changed = true;
            }
          }
        }
        if (changed) {
          updateLemma.run(nextGloss, globalMorphId, upos, existing.classes.join(","), existing.id);
          existing.gloss = nextGloss;
          existing.morphId = globalMorphId;
          existing.upos = upos;
        }
      } else {
        const gid = ++maxLemmaId;
        const classes = classesStr ? [...new Set(classesStr.split(",").filter(Boolean))] : [];
        insertLemma.run(
          gid,
          lemma,
          spelling.fold(lemma),
          spelling.searchKey(lemma),
          homograph,
          classes.join(","),
          upos,
          globalMorphId,
          gloss,
        );
        lemmaIdMap[i + 1] = gid;
        lemmaByKey.set(key, { id: gid, gloss, morphId: globalMorphId, upos, classes });
        const list = lemmasByText.get(lemma);
        if (list) list.push({ id: gid, classes });
        else lemmasByText.set(lemma, [{ id: gid, classes }]);
      }
    }

    // 3. Merge analyses by (globalLemmaId, globalMorphId, src, seg)
    const analysisByKey = new Map<string, number>();
    let maxAnalysisId = 0;
    for (const a of db.queryAll<{ id: number; lemma_id: number; morph_id: number; src: string; seg: string | null }>(
      "SELECT id, lemma_id, morph_id, src, seg FROM analyses",
    )) {
      analysisByKey.set(`${a.lemma_id}\t${a.morph_id}\t${a.src}\t${a.seg ?? ""}`, a.id);
      if (a.id > maxAnalysisId) maxAnalysisId = a.id;
    }
    const analysisIdMap = new Int32Array(analysisCount + 1);
    for (let localAid = 1; localAid <= analysisCount; localAid++) {
      const glid = lemmaIdMap[aLemmaId[localAid]!]!;
      const gmid = morphIdMap[aMorphId[localAid]!]!;
      const src = aSrc[localAid]!;
      const seg = aSeg[localAid]!;
      const key = `${glid}\t${gmid}\t${src}\t${seg ?? ""}`;
      let gaid = analysisByKey.get(key);
      if (gaid === undefined) {
        gaid = ++maxAnalysisId;
        insertAnalysis.run(gaid, glid, gmid, src, seg);
        analysisByKey.set(key, gaid);
      }
      analysisIdMap[localAid] = gaid;
    }

    // 4. Insert works and notes
    for (let i = 0; i < works.length; i++) {
      const w = works[i]!;
      insertWork.run(maxWorkId + i + 1, w.slug, JSON.stringify(w));
    }
    for (const [localWorkId, key, html] of notes) {
      insertNote.run(maxWorkId + localWorkId, key, html);
    }

    // 5. Stream rows, remap tok_blob analysis IDs, derive lemmas_blob + postings + FTS5
    const resolveConcordanceLemmaId = makeConcordanceResolver(
      lemmasByText,
      (localAid) => morphUposByGlobalId.get(morphIdMap[aMorphId[localAid]!]!)!,
    );
    const lemmaDeltas = new Map<number, number>();
    const streamed = streamRowsIntoDb(
      wire,
      insertRow,
      insertFts,
      spelling,
      maxWorkId,
      maxRowId,
      analysisIdMap,
      lemmaTextByLocalId,
      resolveConcordanceLemmaId,
      (gid) => { lemmaDeltas.set(gid, (lemmaDeltas.get(gid) ?? 0) + 1); },
    );
    totalTokens = streamed.totalTokens;
    totalPostings = streamed.totalPostings;

    for (const [gid, delta] of lemmaDeltas) updateLemmaCount.run(delta, gid);
    for (const bucket of streamed.postingsByKey.values()) {
      insertPosting.run(bucket.lemmaId, bucket.workId, bucket.list.length, encodePostings(bucket.list));
    }

    // 6. Update collection_extras + merged dict_blocks / para_blocks + meta
    delExtra.run(collectionId);
    if (prepared.extraDictBlob) insertExtra.run(collectionId, "dict", prepared.extraDictBlob);
    if (prepared.extraParaBlob) insertExtra.run(collectionId, "para", prepared.extraParaBlob);
    db.exec("DELETE FROM dict_blocks");
    for (const b of prepared.dictBlocks) insertDictBlock.run(b.firstFold, b.body);
    db.exec("DELETE FROM para_blocks");
    for (const b of prepared.paraBlocks) insertParaBlock.run(b.firstFold, b.body);
    if (prepared.paraKeysJson !== null) {
      upsertMeta.run("para_codec", "compact-v1");
      upsertMeta.run("para_cell_keys", prepared.paraKeysJson);
    } else {
      deleteMeta.run("para_codec");
      deleteMeta.run("para_cell_keys");
    }
    const prevSiteRow = db.queryAll<{ v: string }>("SELECT v FROM meta WHERE k = 'site_json'")[0];
    const prevSite = prevSiteRow ? (JSON.parse(prevSiteRow.v) as PackedSiteMeta) : null;
    const mergedSite: PackedSiteMeta = prevSite && meta.collectionId
      ? {
          ...prevSite,
          ...meta.site,
          eyebrow: meta.site.eyebrow || prevSite.eyebrow,
          lede: meta.site.lede || prevSite.lede,
          credits: meta.site.credits || prevSite.credits,
          searchHint: meta.site.searchHint || prevSite.searchHint,
          searchPlaceholder: meta.site.searchPlaceholder || prevSite.searchPlaceholder,
          countNote: meta.site.countNote || prevSite.countNote,
          collections: [
            ...prevSite.collections.filter((c) => c.id !== meta.collectionId),
            ...meta.site.collections,
          ],
          groups: [...new Set([...prevSite.groups, ...meta.site.groups])],
        }
      : meta.site;
    upsertMeta.run("site_json", JSON.stringify(mergedSite));
    upsertMeta.run("installed_collections", JSON.stringify(nextCollections));

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  } finally {
    upsertMeta.finalize?.();
    deleteMeta.finalize?.();
    insertWork.finalize?.();
    insertMorph.finalize?.();
    insertLemma.finalize?.();
    updateLemma.finalize?.();
    updateLemmaCount.finalize?.();
    insertAnalysis.finalize?.();
    insertRow.finalize?.();
    insertPosting.finalize?.();
    insertNote.finalize?.();
    insertDictBlock.finalize?.();
    insertParaBlock.finalize?.();
    delExtra.finalize?.();
    insertExtra.finalize?.();
    insertFts?.finalize?.();
  }

  if (replaceWorkIds.length) db.exec("PRAGMA incremental_vacuum");
  db.exec("PRAGMA optimize");
  return {
    stats: {
      works: works.length,
      rows: rowCount,
      tokens: totalTokens,
      morphs: morphs.length,
      lemmas: lemmaTuples.length,
      analyses: analysisCount,
      postings: totalPostings,
      dictBlocks: prepared.dictBlocks.length,
      paraBlocks: prepared.paraBlocks.length,
    },
    installedCollections: nextCollections,
  };
}

/**
 * Atomically removes one collection's works, rows, FTS5 entries, postings, notes, and extras from a
 * reader's local SQLite DB, returning remaining work count and `installed_collections` map.
 */
export async function removeCorpusCollection(
  db: PackSqlQueryTarget,
  collectionId: string,
  spelling: HydrationSpelling,
  compressBlock: BlockCompressor,
  decompressBlock: BlockDecompressor,
  options: { targetBlockBytes?: number } = {},
): Promise<{ remainingWorks: number; installedCollections: Record<string, string> }> {
  const { targetBlockBytes = 65_536 } = options;
  const includeFts = (db.queryAll<{ v: string }>("SELECT v FROM meta WHERE k = 'fts_included'")[0]?.v ?? "1") === "1";
  const hasExtras = db.queryAll<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'collection_extras'",
  ).length > 0;
  const hasParaBlocks = db.queryAll<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'para_blocks'",
  ).length > 0;

  const removeWorkIds = db.queryAll<{ id: number; meta_json: string }>("SELECT id, meta_json FROM works")
    .filter((w) => (JSON.parse(w.meta_json) as PackedWorkMeta).collection === collectionId)
    .map((w) => w.id);

  const prepared = hasExtras
    ? await prepareMergedExtras(db, collectionId, [], null, compressBlock, decompressBlock, targetBlockBytes)
    : null;

  const nextCollections = { ...readInstalledCollections(db) };
  delete nextCollections[collectionId];

  const upsertMeta = db.prepare("INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v");
  const deleteMeta = db.prepare("DELETE FROM meta WHERE k = ?");
  const delExtra = hasExtras ? db.prepare("DELETE FROM collection_extras WHERE collection_id = ?") : null;
  const insertDictBlock = db.prepare("INSERT INTO dict_blocks (first_fold, body) VALUES (?, ?)");
  const insertParaBlock = hasParaBlocks ? db.prepare("INSERT INTO para_blocks (first_fold, body) VALUES (?, ?)") : null;

  db.exec("BEGIN");
  try {
    if (removeWorkIds.length) deleteWorkRowsInTx(db, removeWorkIds, includeFts, spelling);
    if (hasExtras && prepared) {
      delExtra!.run(collectionId);
      db.exec("DELETE FROM dict_blocks");
      for (const b of prepared.dictBlocks) insertDictBlock.run(b.firstFold, b.body);
      if (hasParaBlocks && insertParaBlock) {
        db.exec("DELETE FROM para_blocks");
        for (const b of prepared.paraBlocks) insertParaBlock.run(b.firstFold, b.body);
        if (prepared.paraKeysJson !== null) {
          upsertMeta.run("para_codec", "compact-v1");
          upsertMeta.run("para_cell_keys", prepared.paraKeysJson);
        } else {
          deleteMeta.run("para_codec");
          deleteMeta.run("para_cell_keys");
        }
      }
    }
    upsertMeta.run("installed_collections", JSON.stringify(nextCollections));
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  } finally {
    upsertMeta.finalize?.();
    deleteMeta.finalize?.();
    delExtra?.finalize?.();
    insertDictBlock.finalize?.();
    insertParaBlock?.finalize?.();
  }

  const remainingWorks = Number(db.queryAll<{ n: number }>("SELECT COUNT(*) AS n FROM works")[0]?.n ?? 0);
  if (remainingWorks > 0) {
    db.exec("PRAGMA incremental_vacuum");
    db.exec("PRAGMA optimize");
  }
  return { remainingWorks, installedCollections: nextCollections };
}

// ---------------------------------------------------------------------------------------------------------------
// Language wire pack encoder & local SQLite hydrator

export interface LangWireDictionaryMeta {
  id: string;
  title: string;
  fullTitle: string;
  style?: string;
  collapsed?: boolean;
  fallbackFor?: string;
}

export interface LangWireMeta {
  packId: string;
  code: string;
  name: string;
  dir?: "rtl";
  dictionaries: readonly LangWireDictionaryMeta[];
  dictEntries: number;
  paradigmKeys: number;
}

export interface LangWireInput {
  meta: LangWireMeta;
  dictRecords: ReadonlyMap<string, DictHit>;
  paradigms?: ReadonlyMap<string, Paradigm[]>;
}

/**
 * Encodes a language's dictionaries and compact lossless paradigms into a single-stream `CRPK` v3 wire payload
 * (no inner deflate blocks, so the outer `zstd` deduplicates across all entries).
 */
export function encodeLangWirePack(input: LangWireInput): Uint8Array {
  const { meta, dictRecords, paradigms } = input;
  const sortedDict = [...dictRecords.entries()].sort(([a], [b]) => compareCodePoints(a, b));
  const sections: WireSection[] = [
    { name: "meta", body: textEncoder.encode(JSON.stringify(meta)) },
    { name: "dict", body: textEncoder.encode(JSON.stringify(sortedDict)) },
  ];
  if (paradigms?.size) {
    const compact = encodeCompactParadigms(paradigms.entries());
    sections.push({ name: "para_keys", body: textEncoder.encode(JSON.stringify(compact.cellKeys)) });
    sections.push({ name: "para", body: textEncoder.encode(JSON.stringify(compact.entries)) });
  }
  return encodeWireContainer(WIRE_KIND_LANG, sections);
}

export interface HydrateLangOptions {
  /**
   * Target uncompressed block size for local `dict_blocks` / `para_blocks` (default 262_144).
   * Larger blocks deflate better and waste less of their last overflow page.
   */
  targetBlockBytes?: number;
  /** SQLite page size (default 4096; blocks live in overflow pages, so small pages waste least). */
  pageSize?: number;
}

export interface HydrateLangStats {
  dictEntries: number;
  dictBlocks: number;
  paradigmKeys: number;
  paradigmBlocks: number;
}

/**
 * Hydrates a local SQLite language DB from an uncompressed `CRPK` v3 wire payload into compact,
 * rowid-table 256 KB deflated blocks (with compact interned paradigm blocks decoded lazily on lookup).
 */
export async function hydrateLangPack(
  db: PackSqlTarget,
  wireBytes: Uint8Array,
  compressBlock: BlockCompressor,
  options: HydrateLangOptions = {},
): Promise<HydrateLangStats> {
  const { targetBlockBytes = 262_144, pageSize = 4096 } = options;
  const container = decodeWireContainer(wireBytes);
  if (container.kind !== WIRE_KIND_LANG) {
    throw new Error(`Expected lang wire pack (kind=${WIRE_KIND_LANG}), got ${container.kind}`);
  }
  const metaBuf = container.sections.get("meta");
  const dictBuf = container.sections.get("dict");
  if (!metaBuf || !dictBuf) throw new Error("Missing required lang wire sections (meta/dict)");

  const meta = JSON.parse(textDecoder.decode(metaBuf)) as LangWireMeta;
  const sortedDict = JSON.parse(textDecoder.decode(dictBuf)) as [string, DictHit][];
  const paraKeysBuf = container.sections.get("para_keys");
  const paraBuf = container.sections.get("para");
  const paraKeysJson = paraKeysBuf ? textDecoder.decode(paraKeysBuf) : null;
  const sortedPara = paraBuf ? (JSON.parse(textDecoder.decode(paraBuf)) as [string, CompactParadigm[]][]) : [];

  const [dictBlocks, paraBlocks] = await Promise.all([
    buildBlocksAsync(sortedDict, compressBlock, targetBlockBytes),
    sortedPara.length ? buildBlocksAsync(sortedPara, compressBlock, targetBlockBytes) : Promise.resolve([]),
  ]);

  db.exec(`PRAGMA page_size = ${pageSize}`);
  db.exec("PRAGMA journal_mode = OFF");
  db.exec("PRAGMA synchronous = OFF");
  db.exec("PRAGMA temp_store = MEMORY");
  db.exec(LANG_DB_SCHEMA);

  const insertMeta = db.prepare("INSERT INTO meta (k, v) VALUES (?, ?)");
  const insertDict = db.prepare("INSERT INTO dict_blocks (first_fold, body) VALUES (?, ?)");
  const insertPara = db.prepare("INSERT INTO para_blocks (first_fold, body) VALUES (?, ?)");

  db.exec("BEGIN");
  try {
    insertMeta.run("schema_version", String(PACK_SCHEMA_VERSION));
    insertMeta.run("kind", "lang");
    insertMeta.run("pack_id", meta.packId);
    insertMeta.run("code", meta.code);
    insertMeta.run("name", meta.name);
    if (meta.dir) insertMeta.run("dir", meta.dir);
    insertMeta.run("dict_compression", "deflate-raw");
    insertMeta.run("dict_entries", String(sortedDict.length));
    insertMeta.run("paradigm_keys", String(sortedPara.length));
    insertMeta.run("dictionaries_json", JSON.stringify(meta.dictionaries));
    if (paraKeysJson !== null) {
      insertMeta.run("para_codec", "compact-v1");
      insertMeta.run("para_cell_keys", paraKeysJson);
    }
    for (const b of dictBlocks) insertDict.run(b.firstFold, b.body);
    for (const b of paraBlocks) insertPara.run(b.firstFold, b.body);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  } finally {
    insertMeta.finalize?.();
    insertDict.finalize?.();
    insertPara.finalize?.();
  }

  db.exec("PRAGMA journal_mode = DELETE");
  db.exec("PRAGMA synchronous = NORMAL");
  db.exec("PRAGMA optimize");

  return {
    dictEntries: sortedDict.length,
    dictBlocks: dictBlocks.length,
    paradigmKeys: sortedPara.length,
    paradigmBlocks: paraBlocks.length,
  };
}
