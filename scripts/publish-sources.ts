// Uploads content-addressed, zstd-compressed pinned source blobs (UDPipe CoNLL-U and Greek/Latin Wiktionary extracts)
// to Cloudflare R2 under `sources/sha256/<uncompressed-sha256>.zst`. Existing blobs are skipped (even if absent
// locally), and blobs are never pruned so older commits and branches stay buildable. `scripts/publish-r2.ts --prune`
// ignores nested paths and never touches `sources/`.
//
// Usage:
//   bun run publish:sources [group...]              upload missing pinned blobs (default: all groups)
//   bun run publish:sources --dry-run [group...]    verify local blobs and report the upload plan without writing
//   bun run publish:sources --check [group...]      fail if any pinned blob is missing from R2
//
// With fnox (configured in gitignored fnox.local.toml):
//   fnox exec --only 'CLOUDFLARE_ACCOUNT_ID,R2_*' -- bun run publish:sources
//
// Environment: same as scripts/publish-r2.ts, defaulting R2_BUCKET to "classics-reader-packs" and falling back from
// R2_ACCOUNT_ID to CLOUDFLARE_ACCOUNT_ID.
import { existsSync } from "node:fs";
import { join, relative } from "node:path";
import { CONLLU_SHA as ALTERTUM_CONLLU } from "../corpora/deu/altertum/sources";
import { CONLLU_SHA as FUSTEL_CONLLU } from "../corpora/fra/french-scholarship/fustel/sources";
import { CONLLU_SHA as MICHELET_CONLLU } from "../corpora/fra/french-history/sources";
import { CONLLU_SHA as SOREL_CONLLU } from "../corpora/fra/french-scholarship/sorel/sources";
import { CONLLU_SHA as GCR_CONLLU } from "../corpora/deu/gcr/sources";
import { FAUST1_CONLLU_SHA } from "../corpora/deu/german/goethe/sources";
import { CONLLU_SHA as MARX_CONLLU } from "../corpora/deu/marx/sources";
import { CONLLU_SHA as KLYUCHEVSKY_CONLLU } from "../corpora/rus/klyuchevsky/sources";
import { CONLLU_SHA as BOGDANOV_CONLLU, TEKTOLOGY_CONLLU_SHA } from "../corpora/rus/russian-radicals/bogdanov/sources";
import { CONLLU_SHA as MIKHAILOVSKY_CONLLU } from "../corpora/rus/russian-radicals/mikhailovsky/sources";
import { CONLLU_SHA as TKACHEV_CONLLU } from "../corpora/rus/russian-radicals/tkachev/sources";
import { WIKTIONARY as GRC_WIKTIONARY, WIKTIONARY_SHA as GRC_WIKTIONARY_SHA } from "../packs/grc/build/wiktionary";
import { WIKTIONARY as LAT_WIKTIONARY, WIKTIONARY_SHA as LAT_WIKTIONARY_SHA } from "../packs/lat/build/wiktionary";
import { r2BlobKey } from "./core/fetch";
import { ROOT } from "./core/outputs";
import { sha256 } from "./core/pins";
import { r2ConfigFromEnv, signS3Put } from "./publish-r2";

const DEFAULT_BUCKET = "classics-reader-packs";
const BLOB_CACHE_CONTROL = "public, max-age=31536000, immutable";

export interface PinnedSource {
  group: string;
  /** Absolute path to the `.zst` file on disk. */
  path: string;
  /** Pinned SHA-256 of the uncompressed bytes. */
  sha: string;
}

const conlluEntries = (group: string, relDir: string, shas: Readonly<Record<string, string>>): PinnedSource[] =>
  Object.entries(shas).map(([unit, sha]) => ({
    group,
    path: join(ROOT, relDir, `${unit}.conllu.zst`),
    sha,
  }));

/** Every pinned source blob managed outside git, collected directly from each pack's and corpus's pin exports. */
export const PINNED_SOURCES: readonly PinnedSource[] = [
  { group: "grc", path: GRC_WIKTIONARY, sha: GRC_WIKTIONARY_SHA },
  { group: "lat", path: LAT_WIKTIONARY, sha: LAT_WIKTIONARY_SHA },
  ...conlluEntries("altertum", "corpora/deu/altertum/data/conllu", ALTERTUM_CONLLU),
  ...conlluEntries("french-history", "corpora/fra/french-history/data/conllu", MICHELET_CONLLU),
  ...conlluEntries("french-scholarship", "corpora/fra/french-scholarship/fustel/data/conllu", FUSTEL_CONLLU),
  ...conlluEntries("french-scholarship", "corpora/fra/french-scholarship/sorel/data/conllu", SOREL_CONLLU),
  ...conlluEntries("gcr", "corpora/deu/gcr/data/conllu", GCR_CONLLU),
  { group: "german", path: join(ROOT, "corpora", "deu", "german", "goethe", "data", "conllu", "faust-1.conllu.zst"), sha: FAUST1_CONLLU_SHA },
  ...conlluEntries("klyuchevsky", "corpora/rus/klyuchevsky/data/conllu", KLYUCHEVSKY_CONLLU),
  ...conlluEntries("marx", "corpora/deu/marx/data/conllu", MARX_CONLLU),
  ...conlluEntries("russian-radicals", "corpora/rus/russian-radicals/bogdanov/data/conllu", BOGDANOV_CONLLU),
  ...conlluEntries("russian-radicals", "corpora/rus/russian-radicals/bogdanov/data/tektology/conllu", TEKTOLOGY_CONLLU_SHA),
  ...conlluEntries("russian-radicals", "corpora/rus/russian-radicals/mikhailovsky/data/conllu", MIKHAILOVSKY_CONLLU),
  ...conlluEntries("russian-radicals", "corpora/rus/russian-radicals/tkachev/data/conllu", TKACHEV_CONLLU),
];

export interface PublishSourcesOptions {
  sources: readonly PinnedSource[];
  bucket: string;
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  prefix?: string;
  region?: string;
  dryRun?: boolean;
  check?: boolean;
  concurrency?: number;
  log?: (line: string) => void;
}

export interface PublishSourcesResult {
  uploaded: string[];
  skipped: string[];
  uploadedBytes: number;
}

const labelOf = (path: string): string => (path.startsWith(`${ROOT}/`) ? relative(ROOT, path) : path);
const fmtMB = (bytes: number): string => `${(bytes / 1e6).toFixed(2)} MB`;

function formatList(items: readonly string[]): string {
  const head = items.slice(0, 20).map((item) => `  ${item}`);
  if (items.length > 20) head.push(`  … and ${items.length - 20} more`);
  return head.join("\n");
}

function groupBySha(sources: readonly PinnedSource[]): Map<string, PinnedSource[]> {
  const bySha = new Map<string, PinnedSource[]>();
  for (const entry of sources) {
    const list = bySha.get(entry.sha);
    if (list) list.push(entry);
    else bySha.set(entry.sha, [entry]);
  }
  return bySha;
}

async function verifyLocalZst(path: string, expectedSha: string): Promise<number> {
  const raw = await Bun.file(path).bytes();
  const actual = sha256(Bun.zstdDecompressSync(raw));
  if (actual !== expectedSha) throw new Error(`${labelOf(path)}: SHA-256 ${actual}, expected ${expectedSha}`);
  return raw.byteLength;
}

/** Verifies every present `.zst` blob in `sources` against its uncompressed SHA-256 and returns missing paths and total size. */
export async function verifyLocalSources(sources: readonly PinnedSource[]): Promise<{
  verified: number;
  missing: string[];
  bytes: number;
}> {
  let verified = 0;
  let bytes = 0;
  const missing: string[] = [];
  for (const entry of sources) {
    if (!existsSync(entry.path)) {
      missing.push(labelOf(entry.path));
      continue;
    }
    bytes += await verifyLocalZst(entry.path, entry.sha);
    verified++;
  }
  return { verified, missing, bytes };
}

/** Uploads every pinned blob absent from R2 under `<prefix>sources/sha256/<sha>.zst`, verifying uncompressed SHA-256 first. */
export async function publishSourcesToR2(opts: PublishSourcesOptions): Promise<PublishSourcesResult> {
  const log = opts.log ?? console.log;
  const prefix = opts.prefix ? `${opts.prefix.replace(/^\/+|\/+$/g, "")}/` : "";
  const keyOf = (sha: string) => `${prefix}${r2BlobKey(sha)}`;
  const region = opts.region ?? "auto";
  const s3 = new Bun.S3Client({
    accessKeyId: opts.accessKeyId,
    secretAccessKey: opts.secretAccessKey,
    bucket: opts.bucket,
    endpoint: opts.endpoint,
    region,
  });

  const remoteKeys = new Set<string>();
  let continuationToken: string | undefined;
  do {
    const res = await s3.list({ prefix: `${prefix}sources/sha256/`, continuationToken });
    for (const obj of res.contents ?? []) remoteKeys.add(obj.key);
    continuationToken = res.isTruncated ? res.nextContinuationToken : undefined;
  } while (continuationToken);

  const bySha = groupBySha(opts.sources);
  const skipped: string[] = [];
  const missingRemote: string[] = [];
  const missingLocal: string[] = [];
  const pending: { sha: string; path: string }[] = [];

  for (const [sha, entries] of bySha) {
    if (remoteKeys.has(keyOf(sha))) {
      skipped.push(sha);
      continue;
    }
    if (opts.check) {
      missingRemote.push(`${entries.map((e) => labelOf(e.path)).join(", ")} (${sha})`);
      continue;
    }
    const local = entries.find((e) => existsSync(e.path));
    if (!local) {
      for (const e of entries) missingLocal.push(labelOf(e.path));
      continue;
    }
    pending.push({ sha, path: local.path });
  }

  if (opts.check) {
    if (missingRemote.length) {
      throw new Error(`R2 bucket ${opts.bucket} is missing ${missingRemote.length} pinned source blob(s):\n${formatList(missingRemote)}`);
    }
    log(`R2 sources check (${opts.bucket}): all ${skipped.length} unique pinned blob(s) present`);
    return { uploaded: [], skipped, uploadedBytes: 0 };
  }

  if (missingLocal.length) {
    throw new Error(`Missing ${missingLocal.length} pinned source blob(s) locally (and absent from R2):\n${formatList(missingLocal)}`);
  }

  // Verify every local blob to be uploaded one at a time before issuing any PUT, keeping peak memory bounded.
  const toUpload: { sha: string; path: string; bytes: number }[] = [];
  for (const item of pending) {
    toUpload.push({ ...item, bytes: await verifyLocalZst(item.path, item.sha) });
  }

  const uploaded: string[] = [];
  let uploadedBytes = 0;
  const concurrency = Math.max(1, opts.concurrency ?? 8);
  let cursor = 0;
  let failed = false;
  const worker = async () => {
    while (!failed && cursor < toUpload.length) {
      const item = toUpload[cursor++]!;
      try {
        if (!opts.dryRun) {
          const body = new Uint8Array(await Bun.file(item.path).arrayBuffer());
          const key = keyOf(item.sha);
          const { url, headers } = signS3Put({
            endpoint: opts.endpoint,
            bucket: opts.bucket,
            key,
            body,
            contentType: "application/zstd",
            cacheControl: BLOB_CACHE_CONTROL,
            accessKeyId: opts.accessKeyId,
            secretAccessKey: opts.secretAccessKey,
            region,
          });
          const res = await fetch(url, { method: "PUT", headers, body: body as BodyInit });
          if (!res.ok) {
            const detail = (await res.text().catch(() => "")).slice(0, 300);
            throw new Error(`R2 PUT ${key} failed with HTTP ${res.status}${detail ? `: ${detail}` : ""}`);
          }
        }
        uploaded.push(item.sha);
        uploadedBytes += item.bytes;
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, toUpload.length) }, worker));

  log(
    `${opts.dryRun ? "[dry-run] " : ""}R2 sources (${opts.bucket}${prefix ? `/${prefix}` : ""}): `
    + `uploaded ${uploaded.length} (${fmtMB(uploadedBytes)}), `
    + `skipped ${skipped.length} unchanged`,
  );
  return { uploaded, skipped, uploadedBytes };
}

function selectSources(groups: readonly string[]): readonly PinnedSource[] {
  if (!groups.length) return PINNED_SOURCES;
  const valid = new Set(PINNED_SOURCES.map((s) => s.group));
  const unknown = groups.filter((g) => !valid.has(g));
  if (unknown.length) {
    throw new Error(`Unknown source group(s): ${unknown.join(", ")}. Expected one of: ${[...valid].sort().join(", ")}`);
  }
  const wanted = new Set(groups);
  return PINNED_SOURCES.filter((s) => wanted.has(s.group));
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  let dryRun = false;
  let check = false;
  const groups: string[] = [];
  for (const arg of args) {
    if (arg === "--dry-run") dryRun = true;
    else if (arg === "--check") check = true;
    else if (arg.startsWith("-")) throw new Error(`Unknown flag ${arg}. Usage: bun run publish:sources [--dry-run|--check] [group...]`);
    else groups.push(arg);
  }
  const sources = selectSources(groups);
  const hasR2Env = Boolean(
    process.env.R2_BUCKET || process.env.R2_ENDPOINT || process.env.R2_ACCOUNT_ID
    || process.env.CLOUDFLARE_ACCOUNT_ID || process.env.R2_ACCESS_KEY_ID || process.env.R2_SECRET_ACCESS_KEY,
  );
  if (!hasR2Env) {
    if (dryRun && !check) {
      const local = await verifyLocalSources(sources);
      console.log(
        `[dry-run] R2 credentials not set; verified ${local.verified}/${sources.length} local pinned blobs `
        + `(${fmtMB(local.bytes)}), ${local.missing.length} missing`,
      );
      if (local.missing.length) {
        console.error(formatList(local.missing));
        process.exit(1);
      }
      process.exit(0);
    }
    throw new Error(
      "Set R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and CLOUDFLARE_ACCOUNT_ID (or R2_ACCOUNT_ID), "
      + "or run: fnox exec --only 'CLOUDFLARE_ACCOUNT_ID,R2_*' -- bun run publish:sources",
    );
  }
  const cfg = r2ConfigFromEnv({
    ...process.env,
    R2_BUCKET: process.env.R2_BUCKET ?? DEFAULT_BUCKET,
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID ?? process.env.CLOUDFLARE_ACCOUNT_ID,
  })!;
  await publishSourcesToR2({ sources, ...cfg, prefix: "", dryRun, check });
}
