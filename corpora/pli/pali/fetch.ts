// Downloads the pinned sources of the Pali reader (sources.ts) into .cache/sources/pali and checks the Wiktionary extract
// kept in data/; with --kaikki, rewrites it from kaikki.org's current dump: the entries under the lemmas the texts have.
// With --dpd, rewrites data/dpd.jsonl from the pinned release of the Digital Pāḷi Dictionary (a 170 MB download), and
// data/sanskrit.txt, the dictionary's Sanskrit cognates that the built Sanskrit reader has a lemma for.
import { exists } from "node:fs/promises";
import { join } from "node:path";
import { $, Glob } from "bun";
import { pack } from "../../../packs/pli";
import { cacheDir, downloadToFile, fetchPinned, keepWiktionary, verifyFile } from "../../../scripts/core/fetch";
import { ROOT, writeFileAtomic } from "../../../scripts/core/outputs";
import { parseAnnotation, type AnnToken } from "./lib/ann";
import { cognate, extractDpd } from "./lib/dpd";
import { DPD, KAIKKI_URL, SOURCES, WIKTIONARY_SHA } from "./sources";

export const CACHE = cacheDir("pali");
export const DATA = join(import.meta.dir, "data");
export const WIKTIONARY = join(DATA, "wiktionary.jsonl");
export const DPD_EXTRACT = join(DATA, "dpd.jsonl");
export const SANSKRIT = join(DATA, "sanskrit.txt");

/** The annotated passages of every data/*.ann file, by file name without its number ("dhp", "titles"). */
export async function annotations(): Promise<Map<string, Map<string, AnnToken[][]>>> {
  const out = new Map<string, Map<string, AnnToken[][]>>();
  for (const name of [...new Glob("*.ann").scanSync(DATA)].sort()) {
    const text = name.replace(/(?:-\d+)?\.ann$/u, "");
    let passages = out.get(text);
    if (!passages) out.set(text, passages = new Map());
    for (const [id, lines] of parseAnnotation(await Bun.file(join(DATA, name)).text(), name)) {
      if (passages.has(id)) throw new Error(`${name}: ${id} is annotated in two files`);
      passages.set(id, lines);
    }
  }
  return out;
}

/** The keys of every lemma of the texts. */
export async function wiktionaryKeys(): Promise<Set<string>> {
  const keys = new Set<string>();
  for (const passages of (await annotations()).values()) {
    for (const lines of passages.values()) {
      for (const line of lines) for (const token of line) for (const part of token.parts) keys.add(pack.fold(part.lemma));
    }
  }
  return keys;
}

async function keepDpd(force: boolean): Promise<void> {
  const db = join(CACHE, "dpd.db");
  if (force || !await exists(db)) {
    const archive = join(CACHE, "dpd.db.tar.xz");
    if (force || !await exists(archive)) await downloadToFile(archive, DPD.url, { reader: "pali", sha: DPD.sha });
    await verifyFile(archive, DPD.sha);
    await $`tar -xJf ${archive} -C ${CACHE} dpd.db`;
  }
  const entries = extractDpd(db, await wiktionaryKeys(), pack.fold);
  await writeFileAtomic(DPD_EXTRACT, entries.map((e) => `${JSON.stringify(e)}\n`).join(""));
  const lexicon = Bun.file(join(ROOT, "generated", "sanskrit", "data", "lexicon.json"));
  if (!await lexicon.exists()) throw new Error("data/sanskrit.txt needs the Sanskrit reader built (READER=sanskrit bun run data)");
  const sanskrit = new Set((await lexicon.json() as { lemma: string }[]).map((entry) => entry.lemma));
  const linked = new Set(entries.flatMap((e) => cognate(e.sanskrit ?? "") ?? []).filter((w) => w !== undefined && sanskrit.has(w)));
  await writeFileAtomic(SANSKRIT, [...linked].sort().map((w) => `${w}\n`).join(""));
  console.log(`dpd     ${entries.length} headwords, ${linked.size} Sanskrit cognates linked`);
}

async function main(): Promise<void> {
  const force = process.argv.includes("--force");
  await fetchPinned({ reader: "pali", sources: SOURCES }, force);
  if (process.argv.includes("--dpd")) await keepDpd(force);
  await keepWiktionary({
    reader: "pali", path: WIKTIONARY, sha: WIKTIONARY_SHA, url: KAIKKI_URL, language: "Pali", fold: pack.fold,
    keys: wiktionaryKeys,
  }, process.argv.includes("--kaikki"), force);
}

if (import.meta.main) void main();
