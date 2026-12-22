// Downloads the pinned sources of the Old French reader (sources.ts) into .cache/sources/oldfrench and checks the text
// and the Wiktionary extracts kept in data/; with --kaikki, rewrites the extracts from kaikki.org's current dumps: the
// Old French entries under the glossary's headwords, with the forms of nouns and verbs, and for the words that have no
// Old French entry, the French entries of their modern lemmas that descend from Old French.
import { join } from "node:path";
import { pack } from "../../../packs/fro";
import { cacheDir, downloadToFile, fetchPinned, kaikkiDump } from "../../../scripts/core/fetch";
import { formatEntries, scanKaikki, sortEntries } from "../../../scripts/core/kaikki";
import { sha256 } from "../../../scripts/core/pins";
import { dictionaryKeys } from "./lib/dictionary";
import { readGlossary } from "./lib/glossary";
import { AUCASSIN_SHA, KAIKKI_FR_URL, KAIKKI_URL, MOIGNET_SHA, SOURCES, WIKTIONARY_FR_SHA, WIKTIONARY_SHA } from "./sources";

export const CACHE = cacheDir("oldfrench");
export const DATA = join(import.meta.dir, "data");
export const MOIGNET = join(DATA, "moignet.txt");
export const AUCASSIN = join(DATA, "aucassin.txt");
export const WIKTIONARY = join(DATA, "wiktionary.jsonl");
export const WIKTIONARY_FR = join(DATA, "wiktionary-fr.jsonl");

interface RawEntry {
  word: string;
  pos: string;
  head_templates?: { expansion?: string }[];
  etymology_templates?: { name: string; args?: Record<string, string> }[];
  senses?: { glosses?: string[]; tags?: string[] }[];
  forms?: { form: string; tags?: string[]; source?: string }[];
}

/** Entries for what is not a word. */
const NOT_WORDS: ReadonlySet<string> = new Set(["character", "romanization", "punct", "symbol"]);

/** The entries of a dump whose word is wanted, cut down to what the build reads. */
async function extract(url: string, language: string, keys: ReadonlySet<string>,
  wanted: (raw: RawEntry) => boolean, force: boolean): Promise<RawEntry[]> {
  const dump = kaikkiDump(language);
  if (force || !await Bun.file(dump).exists()) await downloadToFile(dump, url, { reader: "oldfrench" });
  const entries: RawEntry[] = [];
  for await (const raw of scanKaikki<RawEntry>(dump, language, pack.fold, keys)) {
    if (NOT_WORDS.has(raw.pos) || !wanted(raw)) continue;
    const table = language === "Old French" && (raw.pos === "noun" || raw.pos === "verb") && raw.forms?.length;
    entries.push({
      word: raw.word, pos: raw.pos,
      ...(raw.head_templates?.length ? { head_templates: raw.head_templates.slice(0, 1).map(({ expansion }) => ({ expansion })) } : {}),
      senses: (raw.senses ?? []).map(({ glosses, tags }) => ({ ...(glosses ? { glosses } : {}), ...(tags ? { tags } : {}) })),
      // The compound tenses ("avoir porté") are no cell of a table.
      ...(table ? { forms: raw.forms!.flatMap(({ form, tags, source }) => (form.includes(" ") ? [] : [{ form, tags, source }])) } : {}),
    });
  }
  return entries;
}

async function keep(path: string, sha: string, entries: (() => Promise<RawEntry[]>) | undefined): Promise<void> {
  const name = path.slice(DATA.length - "corpora/fro/oldfrench/data".length);
  if (!entries) {
    const actual = sha256(await Bun.file(path).bytes());
    if (actual !== sha) throw new Error(`${name}: SHA-256 ${actual}, expected ${sha}`);
    console.log(`checked ${name}`);
    return;
  }
  const kept = await entries();
  const text = formatEntries(sortEntries(kept));
  await Bun.write(path, text);
  console.log(`wrote ${name}: ${kept.length} entries, ${Buffer.byteLength(text).toLocaleString()} bytes, SHA-256 ${sha256(text)}`);
}

async function main(): Promise<void> {
  const force = process.argv.includes("--force");
  const rewrite = process.argv.includes("--kaikki");
  await fetchPinned({ reader: "oldfrench", sources: SOURCES }, force);
  await keep(MOIGNET, MOIGNET_SHA, undefined);
  await keep(AUCASSIN, AUCASSIN_SHA, undefined);
  const glossary = rewrite ? await readGlossary(DATA) : undefined;
  await keep(WIKTIONARY, WIKTIONARY_SHA, glossary && (() =>
    extract(KAIKKI_URL, "Old French", dictionaryKeys(glossary).old, () => true, force)));
  await keep(WIKTIONARY_FR, WIKTIONARY_FR_SHA, glossary && (async () => {
    const old = new Set((await Bun.file(WIKTIONARY).text()).split("\n").filter(Boolean)
      .map((line) => pack.fold((JSON.parse(line) as RawEntry).word)));
    const { modern } = dictionaryKeys(glossary, old);
    // A French entry is the same word only where its etymology derives it from Old French.
    return extract(KAIKKI_FR_URL, "French", new Set([...modern].map(pack.fold)), (raw) => modern.has(raw.word) &&
      Boolean(raw.etymology_templates?.some((t) => (t.name === "inh" || t.name === "der") && t.args?.["2"] === "fro")), force);
  }));
}

if (import.meta.main) void main();
