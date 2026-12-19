// Publishes content-addressed wire packs (dist/packs/) to Cloudflare R2 (or any S3-compatible object store).
// Unchanged `<name>.<hash>.pack.zst` files are skipped, missing packs upload in parallel with immutable caching,
// and `catalog.json` uploads LAST with `must-revalidate` so clients never observe a partial deploy.
//
// Usage:
//   bun run publish:r2                       sync dist/packs/ to R2 (skipping unchanged content-addressed packs)
//   bun run publish:r2 --dry-run             print upload/skip/prune plan without writing to R2
//   bun run publish:r2 --prune               delete obsolete `.pack.zst` / `.db.zst` / `.db` objects not in catalog.json
//   bun run publish:r2 --dir path/to/packs   publish from a custom directory (default: dist/packs)
//   bun run publish:r2 --allow-catalog-removals   allow intentional removal of live readers or works
//
// Environment:
//   R2_BUCKET             target R2 bucket name
//   R2_ACCOUNT_ID         Cloudflare account ID (derives https://<id>.r2.cloudflarestorage.com if R2_ENDPOINT is unset)
//   R2_ENDPOINT           explicit S3-compatible endpoint URL (overrides R2_ACCOUNT_ID)
//   R2_ACCESS_KEY_ID      R2 S3 API access key ID
//   R2_SECRET_ACCESS_KEY  R2 S3 API secret access key
//   R2_PREFIX             pack namespace (default: "glossa")
//   PACKS_URL             optional public base URL printed on completion
import { existsSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import type { CatalogReader, PackCatalog } from "../src/lib/pack-codec";
import { retryAfterMs } from "./core/fetch";
import { ROOT } from "./core/outputs";
import { sha256 } from "./core/pins";

const PACK_CACHE_CONTROL = "public, max-age=31536000, immutable";
const CATALOG_CACHE_CONTROL = "public, max-age=0, must-revalidate";
const DEFAULT_PUT_TIMEOUT_MS = 120_000;
const DEFAULT_PUT_ATTEMPTS = 3;
const DEFAULT_RETRY_BACKOFF_MS = 500;

/** Normalizes an R2 key prefix to `""` or `"path/"` (never `"/"` or leading slashes). */
export function normalizeR2Prefix(raw = ""): string {
  const trimmed = raw.trim().replace(/^\/+|\/+$/g, "");
  return trimmed ? `${trimmed}/` : "";
}

/** Returns every `.pack.zst` / `.db.zst` pack file referenced by `catalog.json` (languages + monolithic & collection readers). */
export function collectCatalogPackFiles(catalog: PackCatalog): string[] {
  const files = new Set<string>();
  for (const lang of Object.values(catalog.languages)) {
    if (lang.zstFile) files.add(lang.zstFile);
  }
  for (const reader of catalog.readers) {
    if (reader.collections?.length) {
      for (const col of reader.collections) {
        if (col.zstFile) files.add(col.zstFile);
      }
    } else if (reader.zstFile) {
      files.add(reader.zstFile);
    }
    if (reader.siteFile) files.add(reader.siteFile);
  }
  return [...files].sort();
}

const hmacBytes = (key: string | Uint8Array, msg: string): Uint8Array => {
  const h = new Bun.CryptoHasher("sha256", key);
  h.update(msg);
  return new Uint8Array(h.digest());
};

const hmacHex = (key: Uint8Array, msg: string): string => {
  const h = new Bun.CryptoHasher("sha256", key);
  h.update(msg);
  return h.digest("hex");
};

const encodeUriSegment = (seg: string): string =>
  encodeURIComponent(seg).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

export interface SignPutOptions {
  endpoint: string;
  bucket: string;
  key: string;
  body: Uint8Array;
  contentType: string;
  cacheControl: string;
  accessKeyId: string;
  secretAccessKey: string;
  region?: string;
  now?: Date;
}

/** Produces an AWS SigV4-signed S3/R2 `PUT` URL + headers (preserving explicit `Cache-Control` and `Content-Type`). */
export function signS3Put(opts: SignPutOptions): { url: string; headers: Record<string, string> } {
  const region = opts.region ?? "auto";
  const base = new URL(opts.endpoint.replace(/\/+$/, ""));
  const basePath = base.pathname.replace(/\/+$/, "");
  const encodedKey = opts.key.replace(/^\/+/, "").split("/").map(encodeUriSegment).join("/");
  const canonicalUri = `${basePath}/${encodeUriSegment(opts.bucket)}/${encodedKey}`;
  const url = `${base.origin}${canonicalUri}`;

  const now = opts.now ?? new Date();
  const iso = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const amzDate = iso;
  const dateStamp = iso.slice(0, 8);
  const payloadHash = sha256(opts.body);

  const canonicalHeaders = [
    `cache-control:${opts.cacheControl}`,
    `content-type:${opts.contentType}`,
    `host:${base.host}`,
    `x-amz-content-sha256:${payloadHash}`,
    `x-amz-date:${amzDate}`,
  ].join("\n") + "\n";
  const signedHeaders = "cache-control;content-type;host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest = [
    "PUT",
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const scope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonicalRequest)].join("\n");
  const kDate = hmacBytes(`AWS4${opts.secretAccessKey}`, dateStamp);
  const kRegion = hmacBytes(kDate, region);
  const kService = hmacBytes(kRegion, "s3");
  const kSigning = hmacBytes(kService, "aws4_request");
  const signature = hmacHex(kSigning, stringToSign);

  return {
    url,
    headers: {
      "Cache-Control": opts.cacheControl,
      "Content-Type": opts.contentType,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      Authorization: `AWS4-HMAC-SHA256 Credential=${opts.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
  };
}

export interface PublishR2Options {
  packsDir: string;
  bucket: string;
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  prefix?: string;
  region?: string;
  dryRun?: boolean;
  prune?: boolean;
  allowCatalogRemovals?: boolean;
  concurrency?: number;
  putTimeoutMs?: number;
  putAttempts?: number;
  retryBackoffMs?: number;
  log?: (line: string) => void;
}

export interface PublishR2Result {
  uploaded: string[];
  skipped: string[];
  pruned: string[];
  uploadedBytes: number;
  skippedBytes: number;
}

function isPackArtifactKey(name: string): boolean {
  return name.endsWith(".pack.zst") || name.endsWith(".db.zst") || name.endsWith(".db") || (name.startsWith("site-") && name.endsWith(".json"));
}

function* workSlugs(reader: CatalogReader): Iterable<string> {
  for (const { works } of reader.collections?.length ? reader.collections : [reader]) {
    for (const { slug } of works) yield slug;
  }
}

/** Syncs `packsDir` to Cloudflare R2 (or any S3-compatible bucket) with content-addressed deduplication and atomic catalog cutover. */
export async function publishPacksToR2(opts: PublishR2Options): Promise<PublishR2Result> {
  const log = opts.log ?? console.log;
  const catalogPath = join(opts.packsDir, "catalog.json");
  if (!existsSync(catalogPath)) {
    throw new Error(`${catalogPath} not found; run \`bun run pack\` first.`);
  }
  const catalogBytes = await Bun.file(catalogPath).bytes();
  const catalog = JSON.parse(new TextDecoder().decode(catalogBytes)) as PackCatalog;
  const packFiles = collectCatalogPackFiles(catalog);
  for (const f of packFiles) {
    if (!existsSync(join(opts.packsDir, f))) {
      throw new Error(`Missing pack file listed in catalog.json: ${join(opts.packsDir, f)}`);
    }
  }

  const prefix = normalizeR2Prefix(opts.prefix);
  const keyOf = (name: string) => `${prefix}${name}`;
  const region = opts.region ?? "auto";
  const s3 = new Bun.S3Client({
    accessKeyId: opts.accessKeyId,
    secretAccessKey: opts.secretAccessKey,
    bucket: opts.bucket,
    endpoint: opts.endpoint,
    region,
  });

  // List existing objects under prefix to skip unchanged immutable packs (and find stale packs if --prune).
  const existingSizes = new Map<string, number>();
  if (!opts.dryRun || (opts.accessKeyId && opts.secretAccessKey && opts.endpoint && opts.bucket)) {
    let continuationToken: string | undefined;
    do {
      const res = await s3.list({ prefix: prefix || undefined, continuationToken });
      for (const obj of res.contents ?? []) {
        existingSizes.set(obj.key, obj.size ?? -1);
      }
      continuationToken = res.isTruncated ? res.nextContinuationToken : undefined;
    } while (continuationToken);
  }

  const catalogKey = keyOf("catalog.json");
  if (existingSizes.has(catalogKey)) {
    const live = (await s3.file(catalogKey).json()) as PackCatalog;
    if (typeof live.schemaVersion === "number" && catalog.schemaVersion < live.schemaVersion) {
      const message = `R2 catalog ${opts.bucket}/${catalogKey} would downgrade schemaVersion from ${live.schemaVersion} to ${catalog.schemaVersion}`;
      if (!opts.allowCatalogRemovals) {
        throw new Error(`${message}\nRefusing schemaVersion downgrade; pass --allow-catalog-removals if intentional.`);
      }
      log(`Warning: ${message}`);
    }
    const nextReaders = new Map(catalog.readers.map((reader) => [reader.id, reader]));
    const removed: string[] = [];
    for (const reader of live.readers ?? []) {
      const next = nextReaders.get(reader.id);
      if (!next) {
        removed.push(`reader ${reader.id}`);
        continue;
      }
      const nextWorks = new Set(workSlugs(next));
      for (const slug of workSlugs(reader)) {
        if (!nextWorks.has(slug)) removed.push(`work ${reader.id}/${slug}`);
      }
    }
    for (const langId of Object.keys(live.languages ?? {}).sort()) {
      if (!Object.hasOwn(catalog.languages, langId)) {
        removed.push(`language ${langId}`);
      }
    }
    if (removed.length) {
      const message = `R2 catalog ${opts.bucket}/${catalogKey} would remove:\n  ${removed.join("\n  ")}`;
      if (!opts.allowCatalogRemovals) {
        throw new Error(`${message}\nRebuild the missing data or pass --allow-catalog-removals if intentional.`);
      }
      log(`Warning: ${message}`);
    }
  }

  const toUpload: { name: string; bytes: number }[] = [];
  const skipped: string[] = [];
  let skippedBytes = 0;
  for (const name of packFiles) {
    const size = Bun.file(join(opts.packsDir, name)).size;
    const remoteSize = existingSizes.get(keyOf(name));
    if (remoteSize === size) {
      skipped.push(name);
      skippedBytes += size;
    } else {
      toUpload.push({ name, bytes: size });
    }
  }

  const putTimeoutMs = opts.putTimeoutMs ?? DEFAULT_PUT_TIMEOUT_MS;
  const putAttempts = Math.max(1, opts.putAttempts ?? DEFAULT_PUT_ATTEMPTS);
  const retryBackoffMs = opts.retryBackoffMs ?? DEFAULT_RETRY_BACKOFF_MS;

  const putObject = async (name: string, body: Uint8Array, contentType: string, cacheControl: string): Promise<void> => {
    let failure: unknown;
    for (let attempt = 1; attempt <= putAttempts; attempt++) {
      const { url, headers } = signS3Put({
        endpoint: opts.endpoint,
        bucket: opts.bucket,
        key: keyOf(name),
        body,
        contentType,
        cacheControl,
        accessKeyId: opts.accessKeyId,
        secretAccessKey: opts.secretAccessKey,
        region,
      });
      let res: Response;
      try {
        res = await fetch(url, {
          method: "PUT",
          headers,
          body: body as BodyInit,
          signal: AbortSignal.timeout(putTimeoutMs),
        });
      } catch (error) {
        failure = error;
        if (attempt === putAttempts) throw error;
        await Bun.sleep(retryBackoffMs * attempt);
        continue;
      }
      if (res.ok) return;
      const detail = (await res.text().catch(() => "")).slice(0, 300);
      const err = new Error(`R2 PUT ${keyOf(name)} failed with HTTP ${res.status}${detail ? `: ${detail}` : ""}`);
      const retryable = res.status === 408 || res.status === 429 || res.status >= 500;
      if (!retryable || attempt === putAttempts) throw err;
      failure = err;
      const delayMs = res.headers.has("retry-after")
        ? retryAfterMs(res.headers.get("retry-after"), retryBackoffMs * attempt)
        : retryBackoffMs * attempt;
      await Bun.sleep(delayMs);
    }
    throw failure;
  };

  // Upload new/missing packs in parallel before touching catalog.json.
  const uploaded: string[] = [];
  let uploadedBytes = 0;
  const concurrency = Math.max(1, opts.concurrency ?? 8);
  let cursor = 0;
  const worker = async () => {
    while (cursor < toUpload.length) {
      const item = toUpload[cursor++]!;
      if (!opts.dryRun) {
        const bytes = new Uint8Array(await Bun.file(join(opts.packsDir, item.name)).arrayBuffer());
        const contentType = item.name.endsWith(".json") ? "application/json; charset=utf-8" : "application/zstd";
        await putObject(item.name, bytes, contentType, PACK_CACHE_CONTROL);
      }
      uploaded.push(item.name);
      uploadedBytes += item.bytes;
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, toUpload.length) }, worker));

  // Upload catalog.json LAST so clients never observe a manifest referencing an absent pack.
  if (!opts.dryRun) {
    await putObject("catalog.json", catalogBytes, "application/json; charset=utf-8", CATALOG_CACHE_CONTROL);
  }
  uploaded.push("catalog.json");
  uploadedBytes += catalogBytes.byteLength;

  // Optional prune of unreferenced pack artifacts (never deletes catalog.json or non-pack files).
  const pruned: string[] = [];
  if (opts.prune) {
    const liveKeys = new Set<string>([keyOf("catalog.json"), ...packFiles.map(keyOf)]);
    for (const remoteKey of existingSizes.keys()) {
      if (liveKeys.has(remoteKey)) continue;
      const rel = prefix && remoteKey.startsWith(prefix) ? remoteKey.slice(prefix.length) : remoteKey;
      if (rel.includes("/") || !isPackArtifactKey(rel)) continue;
      if (!opts.dryRun) await s3.delete(remoteKey);
      pruned.push(rel);
    }
  }

  const fmtMB = (b: number) => `${(b / 1e6).toFixed(2)} MB`;
  log(
    `${opts.dryRun ? "[dry-run] " : ""}R2 sync (${opts.bucket}${prefix ? `/${prefix}` : ""}): `
    + `uploaded ${uploaded.length} (${fmtMB(uploadedBytes)}), `
    + `skipped ${skipped.length} unchanged (${fmtMB(skippedBytes)})`
    + (opts.prune ? `, pruned ${pruned.length}` : ""),
  );

  return { uploaded, skipped, pruned, uploadedBytes, skippedBytes };
}

export function packPrefix(value?: string): string {
  const prefix = value?.trim().replace(/^\/+|\/+$/g, "") || "glossa";
  const parts = prefix.split("/");
  if (parts.some((part) => !/^[\w-]+$/.test(part)) || parts[0] === "sources") {
    throw new Error("Invalid pack prefix; sources/ is reserved for pinned build inputs.");
  }
  return prefix;
}

/** Resolves Cloudflare R2 settings from environment variables, or returns null if R2 is not configured. */
export function r2ConfigFromEnv(env: Record<string, string | undefined> = process.env): {
  bucket: string;
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  prefix: string;
} | null {
  const bucket = env.R2_BUCKET?.trim();
  if (!bucket) return null;
  const endpoint = env.R2_ENDPOINT?.trim()
    || (env.R2_ACCOUNT_ID?.trim() ? `https://${env.R2_ACCOUNT_ID.trim()}.r2.cloudflarestorage.com` : "");
  const accessKeyId = env.R2_ACCESS_KEY_ID?.trim() ?? "";
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY?.trim() ?? "";
  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "R2_BUCKET is set, but R2_ENDPOINT (or R2_ACCOUNT_ID), R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY are also required.",
    );
  }
  return { bucket, endpoint, accessKeyId, secretAccessKey, prefix: packPrefix(env.R2_PREFIX) };
}

/** Parses `scripts/publish-r2.ts` CLI flags, failing fast on unknown flags or valueless `--dir`. */
export function parsePublishR2Args(argv: readonly string[], defaultDir = join(ROOT, "dist", "packs")) {
  const { values } = parseArgs({
    args: [...argv],
    strict: true,
    allowPositionals: false,
    options: {
      "dry-run": { type: "boolean", default: false },
      prune: { type: "boolean", default: false },
      "allow-catalog-removals": { type: "boolean", default: false },
      dir: { type: "string", multiple: true },
    },
  });
  if (values.dir && values.dir.length > 1) throw new Error("Duplicate --dir flag.");
  const packsDir = values.dir?.[0];
  if (packsDir !== undefined && (!packsDir || packsDir.startsWith("-"))) {
    throw new Error("--dir requires a directory path.");
  }
  return {
    packsDir: packsDir ?? defaultDir,
    dryRun: values["dry-run"],
    prune: values.prune,
    allowCatalogRemovals: values["allow-catalog-removals"],
  };
}

if (import.meta.main) {
  const { packsDir, dryRun, prune, allowCatalogRemovals } = parsePublishR2Args(process.argv.slice(2));
  const cfg = r2ConfigFromEnv();
  if (!cfg) {
    if (dryRun) {
      const catalog = (await Bun.file(join(packsDir, "catalog.json")).json()) as PackCatalog;
      const files = collectCatalogPackFiles(catalog);
      const total = files.reduce((n, f) => n + (existsSync(join(packsDir, f)) ? Bun.file(join(packsDir, f)).size : 0), 0);
      console.log(`[dry-run] R2_BUCKET not set; catalog lists ${files.length} packs (${(total / 1e6).toFixed(2)} MB) + catalog.json`);
      process.exit(0);
    }
    throw new Error("Set R2_BUCKET, R2_ACCOUNT_ID (or R2_ENDPOINT), R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY to publish to Cloudflare R2.");
  }
  await publishPacksToR2({ packsDir, ...cfg, dryRun, prune, allowCatalogRemovals });
  if (process.env.PACKS_URL) console.log(`live packs URL: ${process.env.PACKS_URL}`);
}
