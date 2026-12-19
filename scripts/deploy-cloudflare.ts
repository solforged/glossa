// Deploys the offline-first Glossa reader entirely to Cloudflare:
// 1. Validates CLI flags, Cloudflare credentials, and (for prod deploys) live D1 + R2 credentials before mutating state.
// 2. Builds the PWA shell (dist/app/) pointed at PACKS_URL and stages Cloudflare Pages `_headers` into dist/cloudflare/.
// 3. For prod deploys: builds zstd wire packs (dist/packs/), syncs them incrementally to Cloudflare R2 (packs.solforged.io),
//    and applies the sync database's D1 migrations (server/migrations/).
// 4. Deploys dist/cloudflare/ with its Functions (functions/) to Cloudflare Pages.
//
// Usage:
//   bun run deploy:cloudflare              build shell, pack, publish packs to R2, migrate D1, deploy to Pages (prod)
//   bun run deploy:cloudflare --no-pack    publish existing dist/packs/ to R2 and deploy shell
//   bun run deploy:cloudflare --no-build   reuse existing dist/app/ (built for PACKS_URL)
//   bun run deploy:cloudflare --prune-r2   prune obsolete pack files from R2 after uploading catalog.json
//   bun run deploy:cloudflare --preview    deploy a preview branch to Pages without packing, D1 migration, or R2 writes
//   bun run deploy:cloudflare --stage-only stage dist/cloudflare/ without publishing to R2 or calling wrangler
//   bun run deploy:cloudflare --allow-catalog-removals   allow intentional removal of live readers or works
//
// Environment:
//   CLOUDFLARE_API_TOKEN  Cloudflare API token with Account -> Cloudflare Pages: Edit and D1: Edit
//   CLOUDFLARE_ACCOUNT_ID Cloudflare account ID (falls back to R2_ACCOUNT_ID)
//   CF_PAGES_PROJECT      Cloudflare Pages project name (default: "classics-reader")
//   PACKS_URL             public URL of the pack prefix (default: https://packs.solforged.io/glossa/)
//   R2_BUCKET             R2 bucket name (default: "classics-reader-packs")
//   R2_ACCOUNT_ID         Cloudflare account ID for R2 (falls back to CLOUDFLARE_ACCOUNT_ID)
//   R2_ENDPOINT           optional explicit S3 endpoint (overrides R2_ACCOUNT_ID)
//   R2_ACCESS_KEY_ID      R2 S3 API access key ID
//   R2_SECRET_ACCESS_KEY  R2 S3 API secret access key
//   R2_PREFIX             pack prefix (default: glossa; source blobs have a separate namespace)
import { existsSync } from "node:fs";
import { cp, mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import type { PackCatalog } from "../src/lib/pack-codec";
import { ROOT } from "./core/outputs";
import type { Work } from "./core/types";
import { packPrefix, publishPacksToR2, r2ConfigFromEnv } from "./publish-r2";

/** Parses `scripts/deploy-cloudflare.ts` CLI flags, failing fast on unknown flags or stray arguments. */
export function parseDeployArgs(argv: readonly string[]) {
  const { values } = parseArgs({
    args: [...argv],
    strict: true,
    allowPositionals: false,
    options: {
      "no-pack": { type: "boolean", default: false },
      "no-build": { type: "boolean", default: false },
      preview: { type: "boolean", default: false },
      "stage-only": { type: "boolean", default: false },
      "prune-r2": { type: "boolean", default: false },
      "allow-catalog-removals": { type: "boolean", default: false },
    },
  });
  return {
    skipPack: values["no-pack"],
    skipBuild: values["no-build"],
    preview: values.preview,
    stageOnly: values["stage-only"],
    pruneR2: values["prune-r2"],
    allowCatalogRemovals: values["allow-catalog-removals"],
  };
}

/** Validates Cloudflare credentials, live D1 config, and R2 settings before building or mutating R2. */
export function resolveDeployConfig(
  { preview, stageOnly }: { preview: boolean; stageOnly: boolean },
  env: Record<string, string | undefined>,
  wranglerToml: string,
) {
  const project = env.CF_PAGES_PROJECT?.trim() || "classics-reader";
  const prefix = packPrefix(env.R2_PREFIX);
  const packsUrl = env.PACKS_URL?.trim() || `https://packs.solforged.io/${prefix}/`;
  const accountId = env.CLOUDFLARE_ACCOUNT_ID?.trim() || env.R2_ACCOUNT_ID?.trim() || "";
  const apiToken = env.CLOUDFLARE_API_TOKEN?.trim() || env.CF_API_TOKEN?.trim() || "";

  if (!stageOnly && (!apiToken || !accountId)) {
    throw new Error("CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID (or R2_ACCOUNT_ID) are required to deploy to Cloudflare Pages.");
  }

  let r2: ReturnType<typeof r2ConfigFromEnv> = null;
  if (!preview && !stageOnly) {
    if (/^database_id = "local-only"$/m.test(wranglerToml)) {
      throw new Error('Create the sync database first: see docs/deploy.md (wrangler.toml still has database_id = "local-only").');
    }
    r2 = r2ConfigFromEnv({
      ...env,
      R2_BUCKET: env.R2_BUCKET ?? "classics-reader-packs",
      R2_PREFIX: prefix,
      R2_ACCOUNT_ID: env.R2_ACCOUNT_ID?.trim() || accountId,
    });
    if (!r2) {
      throw new Error("R2 credentials are required (R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_ACCOUNT_ID).");
    }
  }

  return { project, packsUrl, accountId, apiToken, r2 };
}

// Pages serves assets/404.html, with `no-store`, for any missing /assets/ path. Without it Pages answers a missing hashed
// chunk with the SPA's index.html, 200 and immutable: a request racing a fresh deployment's upload got that page cached
// for a year at the edge and stored by the service worker in place of the chunk. The service worker never stores a 404
// (it caches only ok responses, and a failing precache retries on the next load).
const ASSETS_404 = "<!doctype html><title>Not found</title><p>Not found.</p>\n";

const MEYER_FACSIMILE_DIR = "assets/facsimiles/meyer";
const MEYER_REBUILD_HINT =
  "Run `READER=altertum bun run fetch && READER=altertum bun run data`, then rebuild the app shell (drop `--no-build`).";

/** True when a pack catalog includes `altertum/meyer`, whose on-demand facsimiles are gitignored under `app/public/`. */
export function catalogIncludesMeyer(catalog: Pick<PackCatalog, "readers">): boolean {
  return Boolean(
    catalog.readers.find((r) => r.id === "altertum")?.collections?.some((c) => c.id === "meyer"),
  );
}

/**
 * Ensures Meyer's on-demand facsimiles are staged before publishing a catalog that includes `altertum/meyer`.
 * Verifies every exact `referenced` path when all Meyer work files were inspected locally, and otherwise requires
 * at least one `.webp` file under `assets/facsimiles/meyer/`.
 */
export function assertStagedFacsimiles(opts: {
  requiresMeyer: boolean;
  stagedFiles: ReadonlySet<string>;
  referenced?: readonly string[];
}): void {
  if (!opts.requiresMeyer) return;
  if (opts.referenced?.length) {
    const unique = [...new Set(opts.referenced)].sort();
    const missing = unique.filter((path) => !opts.stagedFiles.has(path));
    if (missing.length) {
      const sample = missing.slice(0, 5).join(", ");
      const more = missing.length > 5 ? ` (+${missing.length - 5} more)` : "";
      throw new Error(
        `Missing ${missing.length} of ${unique.length} Meyer facsimile file(s) in dist/cloudflare/: ${sample}${more}. ${MEYER_REBUILD_HINT}`,
      );
    }
    return;
  }
  const hasMeyerWebp = [...opts.stagedFiles].some(
    (path) => path.startsWith(`${MEYER_FACSIMILE_DIR}/`) && path.endsWith(".webp"),
  );
  if (!hasMeyerWebp) {
    throw new Error(
      `Catalog includes altertum/meyer, but dist/cloudflare/${MEYER_FACSIMILE_DIR}/ is missing or contains no .webp files. ${MEYER_REBUILD_HINT}`,
    );
  }
}

async function verifyStagedFacsimiles(stageDir: string, packsDir: string, generatedDir: string): Promise<void> {
  const catalogPath = join(packsDir, "catalog.json");
  if (!existsSync(catalogPath)) return;
  const catalog = (await Bun.file(catalogPath).json()) as PackCatalog;
  if (!catalogIncludesMeyer(catalog)) return;

  const stagedFiles = new Set<string>();
  const meyerDir = join(stageDir, MEYER_FACSIMILE_DIR);
  if (existsSync(meyerDir)) {
    for (const entry of await readdir(meyerDir, { withFileTypes: true })) {
      if (entry.isFile()) stagedFiles.add(`${MEYER_FACSIMILE_DIR}/${entry.name}`);
    }
  }

  const meyer = catalog.readers.find((r) => r.id === "altertum")!.collections!.find((c) => c.id === "meyer")!;
  const worksDir = join(generatedDir, "altertum", "data", "works");
  const referenced: string[] = [];
  let allWorksRead = meyer.works.length > 0;
  for (const { slug } of meyer.works) {
    const workPath = join(worksDir, `${slug}.json`);
    if (!existsSync(workPath)) {
      allWorksRead = false;
      break;
    }
    const work = (await Bun.file(workPath).json()) as Work;
    for (const row of work.rows) {
      for (const units of Object.values(row.sides)) {
        for (const unit of units) {
          if (unit.figure?.src.startsWith(`${MEYER_FACSIMILE_DIR}/`)) referenced.push(unit.figure.src);
        }
      }
    }
  }

  assertStagedFacsimiles({ requiresMeyer: true, stagedFiles, referenced: allWorksRead ? referenced : undefined });
}

const HEADERS_FILE = [
  "/assets/*",
  "  Cache-Control: public, max-age=31536000, immutable",
  "",
  "/sw.js",
  "  Cache-Control: public, max-age=0, must-revalidate",
  "",
].join("\n");

async function run(command: string[], extraEnv?: Record<string, string>): Promise<void> {
  const child = Bun.spawn(command, {
    cwd: ROOT,
    env: { ...process.env, ...extraEnv },
    stdio: ["inherit", "inherit", "inherit"],
  });
  if ((await child.exited) !== 0) throw new Error(`${command.join(" ")} failed`);
}

async function dirSize(dir: string): Promise<{ files: number; bytes: number }> {
  let files = 0;
  let bytes = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = await dirSize(full);
      files += sub.files;
      bytes += sub.bytes;
    } else {
      files++;
      bytes += Bun.file(full).size;
    }
  }
  return { files, bytes };
}

if (import.meta.main) {
  const options = parseDeployArgs(process.argv.slice(2));
  const wranglerToml = !options.preview && !options.stageOnly
    ? await Bun.file(join(ROOT, "wrangler.toml")).text()
    : "";
  const { project, packsUrl, accountId, apiToken, r2 } = resolveDeployConfig(options, process.env, wranglerToml);

  // Build and stage the app shell BEFORE mutating production R2 so build/stage failures leave R2 untouched.
  if (!options.skipBuild) {
    await run([process.execPath, "run", "build"], { APP_BASE: "/", VITE_PACKS_URL: packsUrl });
  }

  const appDir = join(ROOT, "dist", "app");
  const stageDir = join(ROOT, "dist", "cloudflare");
  if (!existsSync(join(appDir, "index.html"))) {
    throw new Error("dist/app/index.html not found; run `bun run build` first.");
  }

  // A shell built without VITE_PACKS_URL fetches same-origin /packs/, which Pages answers with index.html:
  // the catalog fails to parse and every pack download fails its integrity check.
  let builtForPacksUrl = false;
  for (const name of await readdir(join(appDir, "assets"))) {
    if (name.endsWith(".js") && (await Bun.file(join(appDir, "assets", name)).text()).includes(packsUrl)) {
      builtForPacksUrl = true;
      break;
    }
  }
  if (!builtForPacksUrl) {
    throw new Error(`dist/app/ was not built for ${packsUrl}; drop --no-build or rebuild with VITE_PACKS_URL=${packsUrl}.`);
  }

  await rm(stageDir, { recursive: true, force: true });
  await mkdir(stageDir, { recursive: true });
  await cp(appDir, stageDir, { recursive: true });
  await Bun.write(join(stageDir, "_headers"), HEADERS_FILE);
  await Bun.write(join(stageDir, "assets", "404.html"), ASSETS_404);

  const staged = await dirSize(stageDir);
  console.log(`staged dist/cloudflare/: ${staged.files} files, ${(staged.bytes / 1e6).toFixed(2)} MB (packs from ${packsUrl})`);
  if (options.stageOnly) process.exit(0);

  const cfEnv = { CLOUDFLARE_API_TOKEN: apiToken, CLOUDFLARE_ACCOUNT_ID: accountId };
  if (!options.preview) {
    if (!options.skipPack) await run([process.execPath, join(ROOT, "scripts", "pack.ts")]);
    const packsDir = join(ROOT, "dist", "packs");
    // Fail before mutating R2 or D1 if the staged Pages bundle dropped gitignored Meyer facsimiles.
    await verifyStagedFacsimiles(stageDir, packsDir, join(ROOT, "generated"));
    await publishPacksToR2({
      packsDir,
      ...r2!,
      prune: options.pruneR2,
      allowCatalogRemovals: options.allowCatalogRemovals,
    });
    console.log(`published packs to Cloudflare R2 (${packsUrl})`);
    await run(["wrangler", "d1", "migrations", "apply", "glossa-sync", "--remote"], cfEnv);
  }

  await run([
    "wrangler", "pages", "deploy", stageDir,
    "--project-name", project,
    "--branch", options.preview ? "preview" : "main",
    "--commit-dirty=true",
  ], cfEnv);
}
