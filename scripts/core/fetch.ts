// Downloads a reader's pinned sources into .cache/sources/<reader> and checks each file's SHA-256, and keeps the
// reader's Wiktionary extract (data/wiktionary.jsonl in the reader's directory): checked against its pin, or, with
// --kaikki, rewritten from kaikki.org's current dump. Used by the Bible readers' and the Bogdanov edition's fetch.ts.
import { exists, mkdir, rename } from "node:fs/promises";
import { dirname, join } from "node:path";
import { formatEntries, scanKaikki, sortEntries } from "./kaikki";
import { ROOT } from "./outputs";
import { zipMember } from "./zip";

const sha256 = (bytes: Uint8Array | string): string => new Bun.CryptoHasher("sha256").update(bytes).digest("hex");

export interface PinnedSources {
  /** The reader's id: its cache directory and the name in messages. */
  reader: string;
  /**
   * Cache path → [URL, SHA-256], or [URL of a zip archive, SHA-256 of its member, member]: a host that regenerates its
   * archives (eBible) cannot have the archive itself pinned.
   */
  sources: Readonly<Record<string, readonly [url: string, sha: string, member?: string]>>;
  /** Fallback addresses tried when the primary host is down. */
  mirrors?: Readonly<Record<string, readonly string[]>>;
}

export const cacheDir = (reader: string): string => join(ROOT, ".cache", "sources", reader);

const userAgent = (reader: string) => `ClassicsReader/1.0 (${reader}; static parallel-text reader; build-time fetch)`;

/** Downloads every pinned source the cache lacks (all of them with `force`). */
export async function fetchPinned({ reader, sources, mirrors = {} }: PinnedSources, force: boolean): Promise<void> {
  for (const [rel, [url, sha, member]] of Object.entries(sources)) {
    const dest = join(cacheDir(reader), rel);
    if (!force && await exists(dest)) {
      console.log(`cached  ${reader}/${rel}`);
      continue;
    }
    let lastError: unknown;
    for (const address of [url, ...mirrors[rel] ?? []]) {
      try {
        const response = await fetch(address, { headers: { "User-Agent": userAgent(reader) } });
        if (!response.ok) throw new Error(`${address}: HTTP ${response.status}`);
        const download = new Uint8Array(await response.arrayBuffer());
        const bytes = member ? zipMember(download, member) : download;
        const actual = sha256(bytes);
        if (actual !== sha) {
          throw new Error(`${address}${member ? ` (${member})` : ""}: SHA-256 ${actual}, expected ${sha}; the source changed upstream`);
        }
        await mkdir(dirname(dest), { recursive: true });
        await Bun.write(dest, bytes);
        console.log(`fetched ${reader}/${rel} (${bytes.length.toLocaleString()} bytes)`);
        lastError = undefined;
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (lastError) throw lastError;
  }
}

export interface WiktionaryExtract {
  reader: string;
  /** The extract kept in the repository. */
  path: string;
  /** Its pinned SHA-256. */
  sha: string;
  /** kaikki.org's dump of the language, and the language's name in it ("Gothic"). */
  url: string;
  language: string;
  /** The dump's name in the reader's cache, for a reader that keeps extracts of two languages (default kaikki.jsonl). */
  dump?: string;
  fold: (word: string) => string;
  /** The keys (fold) of the words to keep: the text's lemmas. */
  keys: () => Promise<ReadonlySet<string>>;
}

/** Entries for what is not a word: the alphabet's letters (и is also a letter), romanizations, punctuation. */
const NOT_WORDS: ReadonlySet<string> = new Set(["character", "romanization", "punct", "symbol"]);

interface RawEntry {
  word: string;
  pos: string;
  head_templates?: { expansion?: string }[];
  senses?: { glosses?: string[]; tags?: string[] }[];
}

/**
 * With `rewrite`, streams kaikki's current dump into the cache (it is not pinned: kaikki republishes it weekly) and
 * rewrites the extract from it: the entries of words whose word folds to a lemma of the text, with the fields
 * scripts/core/wiktionary.ts reads. Otherwise checks the extract against its pin.
 */
export async function keepWiktionary(extract: WiktionaryExtract, rewrite: boolean, force: boolean): Promise<void> {
  const name = extract.path.slice(ROOT.length + 1);
  if (!rewrite) {
    const actual = sha256(await Bun.file(extract.path).bytes());
    if (actual !== extract.sha) throw new Error(`${name}: SHA-256 ${actual}, expected ${extract.sha}`);
    console.log(`checked ${name}`);
    return;
  }
  const dump = join(cacheDir(extract.reader), extract.dump ?? "kaikki.jsonl");
  if (force || !await exists(dump)) {
    const response = await fetch(extract.url, { headers: { "User-Agent": userAgent(extract.reader) } });
    if (!response.ok || !response.body) throw new Error(`${extract.url}: HTTP ${response.status}`);
    await mkdir(dirname(dump), { recursive: true });
    await Bun.write(`${dump}.part`, response);
    await rename(`${dump}.part`, dump);
    console.log(`fetched ${extract.reader}/${extract.dump ?? "kaikki.jsonl"} (${Bun.file(dump).size.toLocaleString()} bytes)`);
  }
  const entries: RawEntry[] = [];
  for await (const raw of scanKaikki<RawEntry>(dump, extract.language, extract.fold, await extract.keys())) {
    if (NOT_WORDS.has(raw.pos)) continue;
    entries.push({
      word: raw.word, pos: raw.pos,
      ...(raw.head_templates?.length ? { head_templates: raw.head_templates.slice(0, 1).map(({ expansion }) => ({ expansion })) } : {}),
      senses: (raw.senses ?? []).map(({ glosses, tags }) => ({ ...(glosses ? { glosses } : {}), ...(tags ? { tags } : {}) })),
    });
  }
  const text = formatEntries(sortEntries(entries));
  await Bun.write(extract.path, text);
  const sha = sha256(text);
  console.log(`wrote ${name} (${entries.length} entries, ${Buffer.byteLength(text).toLocaleString()} bytes), SHA-256 ${sha}`);
  if (sha !== extract.sha) console.log(`the extract changed: update its pin in corpora/${extract.reader}/sources.ts`);
}
