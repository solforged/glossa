// bun scripts/eval-parser.ts FIXTURE.json [--generated PATH]
import { resolve } from "node:path";
import { parseMorph } from "../src/lib/morph";
import type { Analysis } from "./core/types";

interface ExpectedPart {
  lemmas: string[];
  upos?: string;
  features?: Record<string, string>;
}
interface ExpectedWord { surface: string; parts: ExpectedPart[] }
interface Passage {
  reader: string;
  work: string;
  cite: string; // Row.id, not the display number of a line inside a row
  side: string;
  unit: number;
  line: number;
  prefix?: boolean;
  words: ExpectedWord[];
}

const record = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const text = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0;
const index = (x: unknown): x is number => typeof x === "number" && Number.isSafeInteger(x) && x >= 0;
const component = (x: unknown): x is string => text(x) && !/[/\\:\0]/u.test(x) && x !== "." && x !== "..";
const nfc = (s: string) => s.normalize("NFC");
const quote = (x: unknown) => JSON.stringify(x);

function requireInput(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function checkFixture(data: unknown): asserts data is Passage[] {
  requireInput(Array.isArray(data) && data.length > 0, "expected a nonempty array of passages");
  for (const [i, p] of data.entries()) {
    const at = `passage ${i}`;
    requireInput(record(p) && component(p.reader) && component(p.work) && text(p.cite) && text(p.side)
      && index(p.unit) && index(p.line), `${at}: expected reader/work path components, cite, side, and zero-based unit/line`);
    requireInput(p.prefix === undefined || typeof p.prefix === "boolean", `${at}: prefix must be a boolean`);
    requireInput(Array.isArray(p.words) && (p.prefix !== true || p.words.length > 0), `${at}: expected words (nonempty for a prefix)`);
    for (const [j, w] of p.words.entries()) {
      const atWord = `${at} word ${j}`;
      requireInput(record(w) && text(w.surface) && Array.isArray(w.parts) && w.parts.length > 0,
        `${atWord}: expected a surface and nonempty parts`);
      for (const [k, part] of w.parts.entries()) {
        requireInput(record(part) && Array.isArray(part.lemmas) && part.lemmas.length > 0 && part.lemmas.every(text)
          && (part.upos === undefined || text(part.upos))
          && (part.features === undefined || (record(part.features) && Object.values(part.features).every(text))),
        `${atWord} part ${k}: expected nonempty lemmas, optional upos and feature strings`);
      }
    }
  }
}

interface WorkIndex { rows: Map<string, Record<string, unknown>>; analyses: unknown[] }
interface ObservedWord { surface: string; analyses: Analysis[] }

async function loadWork(path: string, slug: string): Promise<WorkIndex> {
  const data: unknown = await Bun.file(path).json();
  requireInput(record(data) && data.slug === slug && Array.isArray(data.rows) && Array.isArray(data.analyses),
    `expected Work ${quote(slug)} with rows and analyses`);
  const rows: WorkIndex["rows"] = new Map();
  for (const row of data.rows) {
    requireInput(record(row) && text(row.id) && record(row.sides), "invalid Work row (expected id and sides)");
    requireInput(!rows.has(row.id), `duplicate row citation ${quote(row.id)}`);
    rows.set(row.id, row.sides);
  }
  return { rows, analyses: data.analyses };
}

function isAnalysis(a: unknown): a is Analysis {
  return Array.isArray(a) && text(a[0]) && typeof a[1] === "string" && ["e", "a", "w", "n"].includes(a[2])
    && (a.length === 3 || (a.length === 4 && typeof a[3] === "string"));
}

function lineWords(work: WorkIndex, p: Passage): ObservedWord[] {
  const row = work.rows.get(p.cite);
  requireInput(row, "row citation not found");
  const units = row[p.side];
  requireInput(Array.isArray(units), "side not found or malformed");
  const unit: unknown = units[p.unit];
  requireInput(record(unit) && Array.isArray(unit.lines), "unit not found or malformed");
  const line: unknown = unit.lines[p.line];
  requireInput(Array.isArray(line), "source line not found or malformed (translation lines are plain strings)");
  const words: ObservedWord[] = [];
  for (const piece of line) {
    if (typeof piece === "string") continue; // spaces, punctuation, other non-clickable text
    requireInput(
      Array.isArray(piece) && text(piece[0]) && Array.isArray(piece[1])
      && (
        piece.length === 2
        || (piece.length === 3 && index(piece[2]))
        || (piece.length === 4 && (index(piece[2]) || piece[2] === null) && typeof piece[3] === "string")
      ),
      `invalid word piece at word ${words.length}`,
    );
    const analyses = piece[1].map((id: unknown) => {
      const a = index(id) ? work.analyses[id] : undefined;
      requireInput(isAnalysis(a), `invalid analysis id or entry ${quote(id)} at word ${words.length}`);
      return a;
    });
    words.push({ surface: piece[0], analyses });
  }
  return words;
}

const preview = (values: string[]) => values.slice(0, 5).map(quote).join(", ") + (values.length > 5 ? ", …" : "");

function spanDrift(p: Passage, actual: ObservedWord[]): string | undefined {
  const want = p.words.map((w) => nfc(w.surface));
  const got = actual.map((w) => nfc(w.surface));
  let start = 0;
  while (start < want.length && want[start] === got[start]) start++;
  if (start === want.length && (p.prefix || got.length === start)) return;

  let endWant = want.length;
  let endGot = p.prefix ? Math.min(want.length, got.length) : got.length;
  // In a full line, trim the shared suffix as well, so internal insertions/deletions show the changed span.
  while (!p.prefix && endWant > start && endGot > start && want[endWant - 1] === got[endGot - 1]) {
    endWant--;
    endGot--;
  }
  const kind = got.length < want.length ? "missing word span"
    : !p.prefix && got.length > want.length ? "extra word span" : "surface mismatch";
  return `${kind} at word ${start}: expected [${preview(want.slice(start, endWant))}], `
    + `found [${preview(got.slice(start, endGot))}] (${want.length} fixture ${p.prefix ? "prefix" : "line"} words, ${got.length} generated line words)`;
}

function predictedParts(analyses: Analysis[]): Analysis[][] {
  // A fourth field (even "") marks a segmented form; this also covers non-edition Latin clitic splits.
  // When marked parts exist, unmarked candidates cannot stand in for any part of the sequence.
  const marked = analyses.filter((a) => a[3] !== undefined);
  if (marked.length) return marked.map((a) => [a]);
  const edition = analyses.filter((a) => a[2] === "e");
  // With no explicit segments the panel infers separate words only from distinct edition lemmas.
  const groups = new Map<string, Analysis[]>();
  for (const a of edition) {
    if (!groups.has(a[0])) groups.set(a[0], []);
    groups.get(a[0])!.push(a);
  }
  if (groups.size > 1) return [...groups.values()];
  return analyses.length ? [analyses] : [];
}

const tally = () => ({ total: 0, addressed: 0, correct: 0 });
const scorecard = () => ({
  passages: 0, aligned: 0, words: 0, segments: 0, splitWords: 0, splits: 0, abstentions: 0,
  parts: 0, first: 0, any: 0, exactSequence: 0, pos: tally(), features: tally(),
  issues: new Map<string, { count: number; examples: string[] }>(),
});
type Scorecard = ReturnType<typeof scorecard>;

function issue(s: Scorecard, kind: string, at: string, detail: string) {
  const bucket = s.issues.get(kind) ?? { count: 0, examples: [] };
  bucket.count++;
  if (bucket.examples.length < 3) bucket.examples.push(`${at}: ${detail}`);
  s.issues.set(kind, bucket);
}

function scoreWord(s: Scorecard, word: ExpectedWord, actual: ObservedWord, at: string) {
  const predicted = predictedParts(actual.analyses);
  const split = word.parts.length > 1;
  s.words++;
  s.splitWords += +split;
  // Denominators include abstentions and mis-segmented words, even though those get no part-level credit.
  for (const part of word.parts) {
    s.parts++;
    s.pos.total += +(part.upos !== undefined);
    s.features.total += Object.keys(part.features ?? {}).length;
  }
  if (!predicted.length) {
    s.abstentions++;
    issue(s, "abstention", at, "no analyses");
  }
  if (predicted.length !== word.parts.length) {
    issue(s, "segmentation", at, `expected ${word.parts.length} parts; found ${predicted.length}`);
    return;
  }
  s.segments++;
  s.splits += +split;
  let exact = true;
  for (const [i, part] of word.parts.entries()) {
    const candidates = predicted[i]!;
    const lemmas = part.lemmas.map(nfc);
    const match = candidates.findIndex((a) => lemmas.includes(nfc(a[0])));
    const where = `${at} part ${i}`;
    if (match !== 0) exact = false;
    s.first += +(match === 0);
    s.any += +(match >= 0);
    if (match !== 0) issue(s, match < 0 ? "lemma (no match)" : "lemma (first misses)", where,
      `expected [${preview(part.lemmas)}]; found [${preview(candidates.map((a) => a[0]))}] in order`);

    // Use one reading for morphology: the first that has an accepted lemma, not a mix of candidates.
    const { upos, feats } = parseMorph(candidates[match]?.[1] ?? "");
    if (part.upos !== undefined) {
      s.pos.addressed += +Boolean(upos);
      if (upos === part.upos) s.pos.correct++;
      else issue(s, "POS", where, `expected ${part.upos}; found ${upos || "no POS on an accepted lemma"}`);
    }
    for (const [key, value] of Object.entries(part.features ?? {})) {
      const values = Object.hasOwn(feats, key) ? feats[key] : undefined;
      s.features.addressed += +(values !== undefined);
      if (values?.includes(value)) s.features.correct++;
      else issue(s, "feature", where, `expected ${key}=${value}; found ${values?.join(",") || "no such feature on an accepted lemma"}`);
    }
  }
  s.exactSequence += +exact;
}

async function evaluate(fixture: string, generated: string): Promise<number> {
  const passages: unknown = await Bun.file(fixture).json();
  checkFixture(passages);
  const bySide = new Map<string, Scorecard>();
  const works = new Map<string, Promise<WorkIndex>>();
  let broken = false;
  for (const p of passages) {
    const s = bySide.get(p.side) ?? scorecard();
    bySide.set(p.side, s);
    s.passages++;
    const path = resolve(generated, p.reader, "data", "works", `${p.work}.json`);
    const at = `${p.reader}/${p.work} cite ${quote(p.cite)} ${p.side} unit ${p.unit} line ${p.line}`;
    let words: ObservedWord[];
    try {
      if (!works.has(path)) works.set(path, loadWork(path, p.work));
      words = lineWords(await works.get(path)!, p);
    } catch (e) {
      issue(s, "input/coordinate error", at, `${e instanceof Error ? e.message : String(e)} (${path})`);
      broken = true;
      continue;
    }
    const drift = spanDrift(p, words);
    if (drift) {
      issue(s, "surface drift", at, drift);
      broken = true;
      continue;
    }
    s.aligned++;
    p.words.forEach((word, i) => scoreWord(s, word, words[i]!, `${at} word ${i} ${quote(word.surface)}`));
  }

  console.log("Parser starter scorecard — agreement with fixture expectations (aligned passages only)");
  for (const [side, s] of bySide) {
    console.log(`[${side}] passages aligned: ${s.aligned}/${s.passages}`);
    console.log(`  Segmentation (part count): ${s.segments}/${s.words}; split words: ${s.splits}/${s.splitWords}; abstentions: ${s.abstentions}/${s.words}`);
    console.log(`  Lemma first: ${s.first}/${s.parts}; any: ${s.any}/${s.parts}`);
    console.log(`  Whole words with correct ordered first lemmas: ${s.exactSequence}/${s.words}`);
    for (const [label, score] of [["POS", s.pos], ["Features", s.features]] as const) {
      console.log(`  ${label}: ${score.correct}/${score.total} correct; ${score.addressed}/${score.total} addressed`);
    }
    for (const [kind, { count, examples }] of s.issues) {
      console.log(`  ${kind}: ${count}`);
      for (const example of examples) console.log(`    ${example}`);
    }
  }
  return broken ? 1 : 0;
}

const usage = "Usage: bun scripts/eval-parser.ts FIXTURE.json [--generated PATH] (default: generated/)";
async function main(args: string[]): Promise<number> {
  if (args.length === 1 && (args[0] === "--help" || args[0] === "-h")) {
    console.log(usage);
    return 0;
  }
  let fixture: string | undefined;
  let generated: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === "--generated" && generated === undefined) {
      generated = args[++i];
      if (generated && !generated.startsWith("-")) continue;
    } else if (!arg.startsWith("-") && fixture === undefined) {
      fixture = arg;
      continue;
    }
    console.error(usage);
    return 2;
  }
  if (!fixture) {
    console.error(usage);
    return 2;
  }
  try {
    return await evaluate(fixture, generated ?? "generated");
  } catch (e) {
    console.error(`${fixture}: ${e instanceof Error ? e.message : String(e)}`);
    return 1;
  }
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
