// The transport of every reader's fetch.ts: downloads (User-Agent, retries with backoff, mirrors, rate limits, SHA-256
// check) and the cache of a reader's pinned sources in .cache/sources/<reader>; and the reader's Wiktionary extract
// (data/wiktionary.jsonl in the reader's directory), checked against its pin or, with --kaikki, rewritten from
// kaikki.org's current dump. What a reader derives from a download stays in the reader's fetch.ts.
import { exists, mkdir, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { READERS } from "../../src/sites/registry";
import { formatEntries, scanKaikki, sortEntries } from "./kaikki";
import { corpusDir, ROOT, writeFileAtomic } from "./outputs";
import { sha256 } from "./pins";
import { zipMember } from "./zip";

/**
 * The keys of a language pack's shared Wiktionary extract (packs/<pack>/data/): the union of what each reader the
 * registry lists for the pack needs, as the `wiktionaryKeys()` its corpora/<pack>/<id>/fetch.ts exports gives them. Every
 * reader of the pack rewrites the extract for all of them, so no reader's entries are lost to another's --kaikki.
 */
export async function sharedWiktionaryKeys(pack: string): Promise<Set<string>> {
  const keys = new Set<string>();
  for (const [id, reader] of Object.entries(READERS)) {
    if (reader.pack !== pack) continue;
    // The registry names the readers at run time (as scripts/pack.ts loads their sites), so the import is dynamic.
    const fetcher = (await import(join(corpusDir(id), "fetch.ts"))) as { wiktionaryKeys?: () => Promise<Iterable<string>> };
    if (!fetcher.wiktionaryKeys) throw new Error(`${corpusDir(id)}/fetch.ts exports no wiktionaryKeys() for the shared ${pack} extract`);
    for (const key of await fetcher.wiktionaryKeys()) keys.add(key);
  }
  return keys;
}

/** What a request needs beyond its address: the transport policy every download shares. */
export interface RequestOptions {
  /** The reader's id, for the User-Agent and the messages. */
  reader: string;
  /** Tries per address before the next one (default 1); a failed request and a hash mismatch both count. */
  attempts?: number;
  /** Wait before try k + 1 is backoffMs × k milliseconds (default 1000). */
  backoffMs?: number;
  /** Host → least milliseconds between the starts of requests to it, for a host that limits its rate. */
  spacing?: Readonly<Record<string, number>>;
  /** Per-request timeout in milliseconds (default 60s for buffered downloads, 30m for streams). */
  timeoutMs?: number;
  /** Upper bound in milliseconds on an HTTP 429 Retry-After pause (default 60s). */
  maxRetryAfterMs?: number;
}

export interface DownloadOptions extends RequestOptions {
  /** SHA-256 the downloaded bytes (the member's, with `member`) must have. Without it the bytes are taken as they come. */
  sha?: string;
  /** The URL is a zip archive and the file is this member: a host that regenerates its archives cannot have them pinned. */
  member?: string;
  /** Other addresses of the same file, tried in turn when the first fails. */
  mirrors?: readonly string[];
  /** The part of the bytes the pin covers, when the pin leaves something out (a page's HTML comments). */
  pinnedPart?: (bytes: Uint8Array) => Uint8Array;
}

export interface PinnedSources {
  /** The reader's id: its cache directory and the name in messages. */
  reader: string;
  /**
   * Cache path → [URL, SHA-256], or [URL of a zip archive, SHA-256 of its member, member]: a host that regenerates its
   * archives (eBible) cannot have the archive itself pinned. A bare URL is a file addressed by a commit or revision of
   * its own, which is kept as it comes. One archive serves all its members with a single download.
   */
  sources: Readonly<Record<string, string | readonly [url: string, sha: string, member?: string]>>;
  /** Fallback addresses tried when the primary host is down: by cache path, or from a source's URL. */
  mirrors?: Readonly<Record<string, readonly string[]>> | ((url: string) => readonly string[]);
  /** The cache directory, when the files are not under .cache/sources/<reader>. */
  dir?: string;
  /** Tries per address and wait between tries, as in `RequestOptions`. */
  attempts?: number;
  backoffMs?: number;
  /** Host → least milliseconds between requests to it, as in `RequestOptions`. */
  spacing?: Readonly<Record<string, number>>;
  /** Per-request timeout and Retry-After cap in milliseconds, as in `RequestOptions`. */
  timeoutMs?: number;
  maxRetryAfterMs?: number;
  /** Downloads running at once (default 1). Above one, the log gives a summary instead of a line per file. */
  concurrency?: number;
  /** Check each cached file against its pin, so that a file that has gone stale stops the fetch (default true). */
  verify?: boolean;
  /** A file the cache lacks is an error rather than a download. */
  offline?: boolean;
  /** The part of a file the pin covers, as in `DownloadOptions`. */
  pinnedPart?: (rel: string, bytes: Uint8Array) => Uint8Array;
}

export const cacheDir = (reader: string): string => join(ROOT, ".cache", "sources", reader);

/**
 * Where kaikki.org's dump of a language's entries is kept (.cache/sources/kaikki/latin.jsonl): one copy per language,
 * whichever readers rewrite their extracts from it. Not pinned: kaikki republishes the dumps weekly.
 */
export const kaikkiDump = (language: string): string =>
  join(ROOT, ".cache", "sources", "kaikki", `${language.toLowerCase().replaceAll(" ", "-")}.jsonl`);

/** Where Project Gutenberg's files also are while its main site is down (gutenberg.pglaf.org keeps the old layout). */
export function gutenbergMirrors(url: string): string[] {
  const old = /^https:\/\/www\.gutenberg\.org\/files\/(\d+)\/(.*)$/u.exec(url);
  if (old) {
    const [, id, rest] = old;
    return [`https://gutenberg.pglaf.org/${id!.length > 1 ? id!.slice(0, -1).split("").join("/") : "0"}/${id}/${rest}`];
  }
  return url.startsWith("https://www.gutenberg.org/") ? [url.replace("https://www.gutenberg.org/", "https://gutenberg.pglaf.org/")] : [];
}

const userAgent = (reader: string) => `ClassicsReader/1.0 (${reader}; static parallel-text reader; build-time fetch)`;

/** A rate-limited response is waited out this many times before it counts as the answer. */
const RATE_LIMIT_RETRIES = 7;
const DEFAULT_TIMEOUT_MS = 60_000;
const STREAM_TIMEOUT_MS = 30 * 60_000;
const MAX_RETRY_AFTER_MS = 60_000;

/** Parses an HTTP `Retry-After` header (delta-seconds or HTTP-date) into milliseconds, bounded to `[0, maxMs]`. */
export function retryAfterMs(header: string | null, defaultMs = 10_000, maxMs = MAX_RETRY_AFTER_MS): number {
  const cap = Math.max(0, maxMs);
  const fallback = Math.min(cap, Math.max(0, defaultMs));
  const trimmed = header?.trim();
  if (!trimmed) return fallback;
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds)) return Math.min(cap, Math.max(0, Math.round(seconds * 1000)));
  const at = Date.parse(trimmed);
  if (Number.isFinite(at)) return Math.min(cap, Math.max(0, at - Date.now()));
  return fallback;
}

/** When the next request to a host may start. */
const nextStart = new Map<string, number>();

/** One request, after the host's pause, with a rate limit (HTTP 429) waited out as the response's Retry-After says. */
async function request(
  address: string,
  { reader, spacing, timeoutMs = DEFAULT_TIMEOUT_MS, maxRetryAfterMs = MAX_RETRY_AFTER_MS }: RequestOptions,
): Promise<Response> {
  const host = new URL(address).host;
  for (let limited = 0; ; limited++) {
    const interval = spacing?.[host];
    if (interval) {
      const start = Math.max(Date.now(), nextStart.get(host) ?? 0);
      nextStart.set(host, start + interval);
      if (start > Date.now()) await Bun.sleep(start - Date.now());
    }
    const response = await fetch(address, {
      headers: { "User-Agent": userAgent(reader) },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status !== 429 || limited === RATE_LIMIT_RETRIES) return response;
    await response.body?.cancel();
    await Bun.sleep(retryAfterMs(response.headers.get("retry-after"), 10_000, maxRetryAfterMs));
  }
}

/** `run` on each address in turn, `attempts` times on each; the last failure is thrown when none succeeds. */
async function tryAddresses<T>(
  addresses: readonly string[],
  { reader, attempts = 1, backoffMs = 1000 }: RequestOptions,
  run: (address: string) => Promise<T>,
): Promise<T> {
  let failure: unknown;
  for (const [index, address] of addresses.entries()) {
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        return await run(address);
      } catch (error) {
        failure = error;
        const last = attempt === attempts && index === addresses.length - 1;
        if (!last) console.log(`retry   ${reader}: ${error instanceof Error ? error.message : error}`);
        if (attempt < attempts) await Bun.sleep(backoffMs * attempt);
      }
    }
  }
  throw failure;
}

/** The archives downloaded or being downloaded, by address, so that their members share one download. */
type Archives = Map<string, Promise<Uint8Array>>;

async function obtain(url: string, options: DownloadOptions, archives?: Archives): Promise<Uint8Array> {
  const { member, sha, pinnedPart } = options;
  return tryAddresses([url, ...options.mirrors ?? []], options, async (address) => {
    const shared = member ? archives?.get(address) : undefined;
    const pending = shared ?? (async () => {
      const response = await request(address, options);
      if (!response.ok) throw new Error(`${address}: HTTP ${response.status}`);
      return new Uint8Array(await response.arrayBuffer());
    })();
    if (member && archives && !shared) archives.set(address, pending);
    try {
      const download = await pending;
      const bytes = member ? zipMember(download, member) : download;
      const actual = sha === undefined ? undefined : sha256(pinnedPart ? pinnedPart(bytes) : bytes);
      if (actual !== undefined && actual !== sha) {
        throw new Error(`${address}${member ? ` (${member})` : ""}: SHA-256 ${actual}, expected ${sha}; the source changed upstream`);
      }
      return bytes;
    } catch (error) {
      if (archives?.get(address) === pending) archives.delete(address);
      throw error;
    }
  });
}

/** The bytes at `url`, checked against `sha` when it is given, after retries, mirrors and rate limits as `options` say. */
export const download = (url: string, options: DownloadOptions): Promise<Uint8Array> => obtain(url, options);

/** The chunks of a large download, hashed on the way: when `sha` is given the stream fails at its end if it does not match. */
export async function* stream(url: string, options: RequestOptions & { sha?: string }): AsyncGenerator<Uint8Array> {
  const response = await request(url, { ...options, timeoutMs: options.timeoutMs ?? STREAM_TIMEOUT_MS });
  if (!response.ok || !response.body) throw new Error(`${url}: HTTP ${response.status}`);
  const hash = options.sha === undefined ? undefined : new Bun.CryptoHasher("sha256");
  for await (const chunk of response.body) {
    hash?.update(chunk);
    yield chunk;
  }
  const actual = hash?.digest("hex");
  if (actual !== undefined && actual !== options.sha) throw new Error(`${url}: SHA-256 ${actual}, expected ${options.sha}`);
}

/**
 * Streams a large download to `dest` (beside it as a .part file until it is complete, and not at all if `sha` is given
 * and does not match). Returns the size.
 */
export async function downloadToFile(dest: string, url: string, options: RequestOptions & { sha?: string }): Promise<number> {
  const part = `${dest}.${process.pid}.${crypto.randomUUID()}.part`;
  await mkdir(dirname(dest), { recursive: true });
  const out = Bun.file(part).writer();
  let size = 0;
  try {
    try {
      for await (const chunk of stream(url, options)) {
        out.write(chunk);
        size += chunk.length;
      }
    } finally {
      await out.end();
    }
  } catch (error) {
    await rm(part, { force: true });
    throw error;
  }
  await rename(part, dest);
  return size;
}

/** The file at `path` against `sha`, streamed through the hash. */
export async function verifyFile(path: string, sha: string): Promise<void> {
  const hash = new Bun.CryptoHasher("sha256");
  for await (const chunk of Bun.file(path).stream()) hash.update(chunk);
  const actual = hash.digest("hex");
  if (actual !== sha) throw new Error(`${path}: SHA-256 ${actual}, expected ${sha}; fetch with --force to replace it`);
}

/** Downloads every pinned source the cache lacks (all of them with `force`). */
export async function fetchPinned(spec: PinnedSources, force: boolean): Promise<void> {
  const { reader, sources, mirrors, concurrency = 1 } = spec;
  const dir = spec.dir ?? cacheDir(reader);
  const files = Object.entries(sources);
  const archives: Archives = new Map();
  const quiet = concurrency > 1;
  const done = { cached: 0, fetched: 0 };

  const one = async (rel: string, source: string | readonly [string, string, string?]): Promise<void> => {
    const [url, sha, member] = typeof source === "string" ? ([source, undefined, undefined] as const) : source;
    const dest = join(dir, rel);
    if (!force && await exists(dest)) {
      const checked = (spec.verify ?? true) && sha !== undefined;
      if (checked) {
        const bytes = await Bun.file(dest).bytes();
        const actual = sha256(spec.pinnedPart ? spec.pinnedPart(rel, bytes) : bytes);
        if (actual !== sha) throw new Error(`${reader}/${rel}: SHA-256 ${actual}, expected ${sha}; fetch with --force to replace it`);
      }
      done.cached++;
      if (!quiet) console.log(`${checked ? "checked" : "cached "} ${reader}/${rel}`);
      return;
    }
    if (spec.offline) throw new Error(`${reader}/${rel}: missing cached source`);
    const bytes = await obtain(url, {
      ...spec,
      sha,
      member,
      mirrors: typeof mirrors === "function" ? mirrors(url) : mirrors?.[rel],
      pinnedPart: spec.pinnedPart && ((part) => spec.pinnedPart!(rel, part)),
    }, archives);
    await writeFileAtomic(dest, bytes);
    done.fetched++;
    if (!quiet) console.log(`fetched ${reader}/${rel} (${bytes.length.toLocaleString()} bytes)`);
  };

  let next = 0;
  let failed = false;
  const worker = async () => {
    while (!failed && next < files.length) {
      const [rel, source] = files[next++]!;
      try {
        await one(rel, source);
      } catch (error) {
        failed = true;
        throw error;
      }
      const finished = done.cached + done.fetched;
      if (quiet && done.fetched > 0 && finished % 200 === 0) {
        console.log(`        ${reader} ${finished}/${files.length} files (${done.fetched} fetched, ${done.cached} cached)`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, files.length) }, worker));
  if (quiet) console.log(`ready   ${reader} (${files.length} files: ${done.fetched} fetched, ${done.cached} cached)`);
}

/** Default public base URL for content-addressed R2 source blobs (`<url>sha256/<sha256>.zst`). */
export const DEFAULT_SOURCES_URL = "https://packs.solforged.io/sources/";

/** Object key (relative to the R2 bucket/prefix) for a zstd-compressed blob keyed by uncompressed SHA-256. */
export const r2BlobKey = (sha: string): string => `sources/sha256/${sha}.zst`;

/** Source blobs live outside the versioned pack namespace. */
export function sourcesUrlFromEnv(env: Record<string, string | undefined> = process.env): string {
  const explicit = env.SOURCES_URL?.trim();
  if (explicit) return `${explicit.replace(/\/+$/, "")}/`;
  return DEFAULT_SOURCES_URL;
}

export interface R2BlobSpec {
  reader: string;
  /** Local directory receiving the `.zst` files. */
  dir: string;
  /** Relative `.zst` filename → uncompressed SHA-256 pin. */
  files: Readonly<Record<string, string>>;
  force?: boolean;
  offline?: boolean;
  attempts?: number;
  concurrency?: number;
  /** Overrides `sourcesUrlFromEnv()` (e.g. in tests or against a staging mirror). */
  baseUrl?: string;
}

const decompressZst = (_rel: string, bytes: Uint8Array): Uint8Array => Bun.zstdDecompressSync(bytes);

/** Ensures zstd-compressed pinned blobs exist under `dir`, verifying uncompressed SHA-256 and fetching missing ones from R2. */
export async function fetchR2Blobs(spec: R2BlobSpec): Promise<void> {
  const base = spec.baseUrl ? `${spec.baseUrl.replace(/\/+$/, "")}/` : sourcesUrlFromEnv();
  const entries = Object.entries(spec.files);
  const sources = Object.fromEntries(entries.map(([rel, sha]) => [rel, [`${base}sha256/${sha}.zst`, sha] as const]));
  await fetchPinned({
    reader: spec.reader,
    dir: spec.dir,
    sources,
    verify: true,
    offline: spec.offline,
    attempts: spec.attempts ?? 3,
    concurrency: spec.concurrency ?? (entries.length > 1 ? 8 : 1),
    pinnedPart: decompressZst,
  }, Boolean(spec.force));
}

/** Ensures `<unit>.conllu.zst` files for `shas` (unit → uncompressed SHA-256) exist under `conlluDir`. */
export function fetchR2Conllu(
  reader: string,
  conlluDir: string,
  shas: Readonly<Record<string, string>>,
  force = false,
): Promise<void> {
  const files = Object.fromEntries(Object.entries(shas).map(([unit, sha]) => [`${unit}.conllu.zst`, sha]));
  return fetchR2Blobs({ reader, dir: conlluDir, files, force });
}

export interface WiktionaryExtract {
  reader: string;
  /** The extract kept in the repository. */
  path: string;
  /** Its pinned SHA-256. */
  sha: string;
  /** kaikki.org's dump of the language, and the language's name in it ("Gothic"), which also names its cache file. */
  url: string;
  language: string;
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
 * With `rewrite`, streams kaikki's current dump into the cache (`kaikkiDump`) and rewrites the extract from it: the
 * entries of words whose word folds to a lemma of the text, with the fields scripts/core/wiktionary.ts reads.
 * Otherwise checks the extract against its pin.
 */
export async function keepWiktionary(extract: WiktionaryExtract, rewrite: boolean, force: boolean): Promise<void> {
  const name = extract.path.slice(ROOT.length + 1);
  if (!rewrite) {
    const actual = sha256(await Bun.file(extract.path).bytes());
    if (actual !== extract.sha) throw new Error(`${name}: SHA-256 ${actual}, expected ${extract.sha}`);
    console.log(`checked ${name}`);
    return;
  }
  const dump = kaikkiDump(extract.language);
  if (force || !await exists(dump)) {
    const size = await downloadToFile(dump, extract.url, { reader: extract.reader });
    console.log(`fetched ${dump.slice(ROOT.length + 1)} (${size.toLocaleString()} bytes)`);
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
  if (sha !== extract.sha) console.log(`the extract changed: update the SHA-256 pin of its path (${name})`);
}
