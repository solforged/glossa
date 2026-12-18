// Cuts a parsed text of the shelf (lib/texts.ts) into review units and writes what the later steps start from:
//
//   data/<text>/units.json   the works, their units, each unit's paragraph ids, word count, headings and `continues`
//                            (the ids of the rows that carry on the edition paragraph of the row before)
//   <--rows file>            the rows by unit, as JSON, which tools/annotate.py reads
//   <--scratch dir>/<unit>.tsv  "<pid>\t<Arabic>" per row for translators (headings start with "### ", verse lines and
//                            the prose before them are separated by " / ")
//
// A unit is at most MAX_WORDS words and lies inside one work; it is cut between rows, never right after a heading and
// never inside an edition paragraph that the parser cut into several rows (a unit never opens with a `continues` row).
// A work that fits is one unit named after it ("preface"); a longer one is cut into the fewest units that fit, as even
// as the rows allow ("introduction-1", "introduction-2").
//
//   bun corpora/muqaddimah/tools/units.ts --text ifada [--works ifada-preface,ifada-1-1] [--source FILE]
//       [--rows /tmp/muq-build/rows.json] [--scratch /tmp/muq-build/ar]
//
// --source defaults to the file fetch.ts leaves in the cache; its hash is checked against sources.ts. --works keeps
// only those works in units.json (a text lands chapter by chapter); the rows and scratch files cover every work.
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { countWords, type OitiRow, type OitiWork } from "../lib/openiti";
import { CACHE, EXTENT, readText, textData } from "../lib/texts";
import { TEXT_IDS, TEXTS, type TextId } from "../sources";

export const MAX_WORDS = 4500;

export interface UnitPlan {
  id: string;
  work: string;
  rows: OitiRow[];
  words: number;
}

/** Cuts a work's rows into k consecutive groups, minimising the largest, then the sum of squares. */
function cut(rows: readonly OitiRow[], k: number): number[] | null {
  const n = rows.length;
  const size = rows.map((row) => countWords(row.text));
  const prefix = [0];
  for (const s of size) prefix.push(prefix.at(-1)! + s);
  const valid = (at: number): boolean => at === 0 || at === n || (rows[at - 1]!.kind !== "head" && !rows[at]!.continues);
  type Cost = { max: number; square: number; from: number };
  const best: (Cost | undefined)[][] = Array.from({ length: k + 1 }, () => new Array<Cost | undefined>(n + 1));
  best[0]![0] = { max: 0, square: 0, from: -1 };
  for (let j = 1; j <= k; j++) {
    for (let i = 1; i <= n; i++) {
      if (!valid(i)) continue;
      for (let p = 0; p < i; p++) {
        const before = best[j - 1]![p];
        if (!before || !valid(p)) continue;
        const words = prefix[i]! - prefix[p]!;
        const max = Math.max(before.max, words);
        const square = before.square + words * words;
        const now = best[j]![i];
        if (!now || max < now.max || (max === now.max && square < now.square)) best[j]![i] = { max, square, from: p };
      }
    }
  }
  const end = best[k]![n];
  if (!end || end.max > MAX_WORDS) return null;
  const cuts: number[] = [];
  let at = n;
  for (let j = k; j > 0; j--) {
    cuts.unshift(at);
    at = best[j]![at]!.from;
  }
  return cuts;
}

export function planUnits(works: readonly OitiWork[]): UnitPlan[] {
  const plans: UnitPlan[] = [];
  for (const work of works) {
    const total = work.rows.reduce((sum, row) => sum + countWords(row.text), 0);
    let cuts: number[] | null = null;
    for (let k = Math.max(1, Math.ceil(total / MAX_WORDS)); k <= work.rows.length && !cuts; k++) cuts = cut(work.rows, k);
    if (!cuts) throw new Error(`${work.slug}: no way to cut ${total} words into units of at most ${MAX_WORDS}`);
    let from = 0;
    cuts.forEach((to, index) => {
      const rows = work.rows.slice(from, to);
      plans.push({
        id: cuts!.length === 1 ? work.slug : `${work.slug}-${index + 1}`, work: work.slug, rows,
        words: rows.reduce((sum, row) => sum + countWords(row.text), 0),
      });
      from = to;
    });
  }
  return plans;
}

const strings = (values: readonly string[]): string => `[${values.map((v) => JSON.stringify(v)).join(", ")}]`;

/** data/<text>/units.json, with the pids of a unit on one line. */
export function unitsJson(text: TextId, works: readonly OitiWork[], plans: readonly UnitPlan[]): string {
  const out: string[] = ["{"];
  const extent = EXTENT[text];
  out.push(`  "source": { "url": ${JSON.stringify(TEXTS[text].url)}, "sha256": ${JSON.stringify(TEXTS[text].sha256)}${extent ? `, "lines": [${extent[0]}, ${extent[1]}]` : ""} },`);
  out.push('  "works": [');
  out.push(works.map((work) => `    { "slug": ${JSON.stringify(work.slug)}, "title_ar": ${JSON.stringify(work.titleAr)}, "title_en": ${JSON.stringify(work.titleEn)}, "units": ${strings(plans.filter((p) => p.work === work.slug).map((p) => p.id))} }`).join(",\n"));
  out.push("  ],");
  out.push('  "units": [');
  out.push(plans.filter((plan) => works.some((work) => work.slug === plan.work)).map((plan) => {
    const headings = plan.rows.filter((row) => row.kind === "head").map((row) => `${JSON.stringify(row.pid)}: ${row.level}`).join(", ");
    const continues = plan.rows.filter((row) => row.continues).map((row) => row.pid);
    return `    { "id": ${JSON.stringify(plan.id)}, "work": ${JSON.stringify(plan.work)}, "words": ${plan.words},\n      "headings": { ${headings} },\n      "continues": ${strings(continues)},\n      "pids": ${strings(plan.rows.map((row) => row.pid))} }`;
  }).join(",\n"));
  out.push("  ]", "}");
  return out.join("\n") + "\n";
}

/**
 * The scratch line of a row: heading marker, and " / " between the lines of verse (after the prose, for a prose row that
 * ends in verse).
 */
export function scratchLine(row: OitiRow): string {
  if (row.kind === "head") return `${row.pid}\t### ${row.text}`;
  if (!row.lines) return `${row.pid}\t${row.text}`;
  if (row.kind === "verse") return `${row.pid}\t${row.lines.join(" / ")}`;
  const verse = row.lines.join(" ");
  if (!row.text.endsWith(` ${verse}`)) throw new Error(`${row.pid}: the row's text does not end in its verse lines`);
  return `${row.pid}\t${[row.text.slice(0, -verse.length - 1), ...row.lines].join(" / ")}`;
}

if (import.meta.main) {
  const arg = (name: string, fallback?: string): string | undefined => {
    const at = process.argv.indexOf(name);
    return at >= 0 ? process.argv[at + 1]! : fallback;
  };
  const id = TEXT_IDS.find((candidate) => candidate === arg("--text"));
  if (!id) throw new Error(`--text must be one of ${TEXT_IDS.join(", ")}`);
  const works = await readText(id, arg("--source", join(CACHE, TEXTS[id].file)));
  const plans = planUnits(works);
  const only = arg("--works")?.split(",");
  const listed = only ? works.filter((work) => only.includes(work.slug)) : works;
  if (only && listed.length !== only.length) throw new Error(`--works names works ${id} does not have: ${only.join(" ")}`);

  await mkdir(textData(id), { recursive: true });
  await Bun.write(join(textData(id), "units.json"), unitsJson(id, listed, plans));
  const rowsFile = arg("--rows", `/tmp/muq-build/${id}-rows.json`)!;
  await mkdir(join(rowsFile, ".."), { recursive: true });
  await Bun.write(rowsFile, JSON.stringify({ units: plans.map((p) => ({ text: id, id: p.id, work: p.work, rows: p.rows })) }));
  const scratch = arg("--scratch", `/tmp/muq-build/${id}-ar`)!;
  await mkdir(scratch, { recursive: true });
  for (const plan of plans) await Bun.write(join(scratch, `${plan.id}.tsv`), plan.rows.map(scratchLine).join("\n") + "\n");
  for (const plan of plans) console.log(plan.id.padEnd(16), String(plan.rows.length).padStart(3), "rows", String(plan.words).padStart(5), "words");
  console.log("total", plans.reduce((sum, p) => sum + p.words, 0), "words in", plans.length, "units");
}
