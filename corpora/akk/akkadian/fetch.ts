// Checks the ORACC extracts and the Wiktionary extract kept in data/; with --oracc, rewrites the former from ORACC's
// current archives (cached in .cache/sources/akkadian), and with --kaikki the latter from kaikki.org's current dump.
import { rootCertificates } from "node:tls";
import { join } from "node:path";
import { pack } from "../../../packs/akk";
import { cacheDir, keepWiktionary } from "../../../scripts/core/fetch";
import { writeFileAtomic } from "../../../scripts/core/outputs";
import { readPinned, sha256 } from "../../../scripts/core/pins";
import { zipMember } from "../../../scripts/core/zip";
import { sentences, type OraccNode, type Sentence, type Word } from "./lib/oracc";
import { GLOSSARY_SHA, KAIKKI_URL, ORACC, TEXTS, TEXTS_SHA, WIKTIONARY_SHA, type WorkSlug } from "./sources";

export const CACHE = cacheDir("akkadian");
export const DATA = join(import.meta.dir, "data");
export const WIKTIONARY = join(DATA, "wiktionary.jsonl");

/** An ORACC glossary entry, of the senses the three projects give a lemma, the commonest first. */
export interface OraccEntry {
  cf: string;
  pos: string;
  gw: string;
  senses: string[];
}

const jsonl = async <T>(name: string, sha: string): Promise<T[]> =>
  (await readPinned(join(DATA, name), sha, `corpora/akk/akkadian/data/${name}`))
    .split("\n").filter(Boolean).map((line) => JSON.parse(line) as T);

export const readSentences = (): Promise<Sentence[]> => jsonl<Sentence>("texts.jsonl", TEXTS_SHA);
export const readOraccGlossary = (): Promise<OraccEntry[]> => jsonl<OraccEntry>("oracc-glossary.jsonl", GLOSSARY_SHA);

/** ORACC writes ḫ as h, and Akkadian has no other h. */
export const letters = (text: string): string => text.replaceAll("h", "ḫ").replaceAll("H", "Ḫ").normalize("NFC");

/** Wiktionary heads a noun or verb with its older ending in -m ("šarrum"), ORACC without it ("šarru"). */
export const wiktionaryFold = (word: string): string => pack.fold(word).replace(/(?<=[aāâiīîuūûeēê])m$/u, "");

export async function wiktionaryKeys(): Promise<Set<string>> {
  const keys = new Set<string>();
  for (const { items } of await readSentences()) {
    for (const item of items) if (typeof item !== "string" && item[2]) keys.add(wiktionaryFold(letters(item[2])));
  }
  return keys;
}

async function archive(project: string): Promise<Uint8Array> {
  const name = `${project.replace("/", "-")}.zip`;
  const path = join(CACHE, name);
  if (await Bun.file(path).exists()) return Bun.file(path).bytes();
  const ca = await Bun.file(join(DATA, "incommon-intermediate.pem")).text();
  const response = await fetch(`${ORACC}/${name}`, { tls: { ca: [...rootCertificates, ca] } } as RequestInit);
  if (!response.ok) throw new Error(`${ORACC}/${name}: HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  await writeFileAtomic(path, bytes);
  console.log(`fetched akkadian/${name} (${bytes.length.toLocaleString()} bytes)`);
  return bytes;
}

interface GlossaryFile {
  entries: { cf: string; pos: string; gw: string; senses?: { mng?: string; icount: string }[] }[];
}

async function rewrite(): Promise<void> {
  const decoder = new TextDecoder();
  const out: Sentence[] = [];
  const used = new Set<string>();
  /** (cf, pos) → guide word and how often each sense occurs in the three projects. */
  const entries = new Map<string, { cf: string; pos: string; gw: string; senses: Map<string, number> }>();
  for (const [work, { project, id, ...rest }] of Object.entries(TEXTS) as [WorkSlug, (typeof TEXTS)[WorkSlug]][]) {
    const zip = await archive(project);
    const text = JSON.parse(decoder.decode(zipMember(zip, `${project}/corpusjson/${id}.json`))) as OraccNode;
    for (const sentence of sentences(work, text, "before" in rest ? rest.before : undefined)) {
      out.push(sentence);
      for (const item of sentence.items) if (typeof item !== "string") used.add(`${(item as Word)[2]} ${item[3]}`);
    }
    const glossary = JSON.parse(decoder.decode(zipMember(zip, `${project}/gloss-akk.json`))) as GlossaryFile;
    for (const { cf, pos, gw, senses = [] } of glossary.entries) {
      const key = `${cf} ${pos}`;
      let entry = entries.get(key);
      if (!entry) entries.set(key, entry = { cf, pos, gw, senses: new Map() });
      for (const { mng, icount } of senses) if (mng) entry.senses.set(mng, (entry.senses.get(mng) ?? 0) + Number(icount));
    }
  }
  const glossary: OraccEntry[] = [...entries].filter(([key]) => used.has(key)).sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([, { senses, ...entry }]) => ({ ...entry, senses: [...senses].sort((a, b) => b[1] - a[1]).map(([mng]) => mng) }));
  for (const [name, rows] of [["texts.jsonl", out], ["oracc-glossary.jsonl", glossary]] as const) {
    const body = rows.map((row) => `${JSON.stringify(row)}\n`).join("");
    await Bun.write(join(DATA, name), body);
    console.log(`wrote corpora/akk/akkadian/data/${name} (${rows.length} lines); its SHA-256 in sources.ts is ${sha256(body)}`);
  }
}

async function main(): Promise<void> {
  if (process.argv.includes("--oracc")) await rewrite();
  else {
    await readSentences();
    await readOraccGlossary();
    console.log("checked corpora/akk/akkadian/data/texts.jsonl and oracc-glossary.jsonl");
  }
  await keepWiktionary({
    reader: "akkadian", path: WIKTIONARY, sha: WIKTIONARY_SHA, url: KAIKKI_URL, language: "Akkadian",
    fold: wiktionaryFold, keys: wiktionaryKeys,
  }, process.argv.includes("--kaikki"), process.argv.includes("--force"));
}

if (import.meta.main) void main();
