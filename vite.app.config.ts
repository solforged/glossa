// Vite configuration for the offline-first Glossa web shell (app/).
// Serves dist/packs/ at /packs/ during `vite dev` and `vite preview` so local packs built with `bun run pack`
// can be installed directly into browser OPFS without duplicating binary files.
import { createHash } from "node:crypto";
import { createReadStream, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";

const PACKS_DIR = resolve(import.meta.dirname, "dist", "packs");
const APP_OUT_DIR = resolve(import.meta.dirname, "dist", "app");

function walkRelativeFiles(root: string, rel = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(join(root, rel), { withFileTypes: true })) {
    const next = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walkRelativeFiles(root, next));
    else out.push(next);
  }
  return out;
}

/** Excluded from eager SW install precache (still served & cached on first use via SW cache-first `/assets/`).
 *  Skips unused sqlite-wasm worker stubs, the Libertinus fallback and script-specific fonts.
 *  The vendored Alegreya Latin/Cyrillic faces and the 14 KB Porson Greek stay precached. */
const SKIP_PRECACHE_RE = new RegExp([
  "(?:^|/)sqlite3-(?:worker1|opfs-async-proxy)-",
  "(?:^|/)(?:tiro-devanagari-sanskrit|amiri|Junicode|Monomakh|NotoSansCoptic|NotoSansGothic|NotoSansEgyptianHieroglyphs|CuneiformNA|Egyptological|EzraSIL|Libertinus)-",
].join("|"), "i");

/** Stamps a build-unique CACHE_NAME and precache asset list into dist/app/sw.js so offline relaunch
 *  always has sqlite3.wasm and every lazy language pack chunk cached, and old caches evict cleanly. */
function stampServiceWorker(): Plugin {
  return {
    name: "stamp-service-worker",
    closeBundle() {
      const swPath = join(APP_OUT_DIR, "sw.js");
      if (!existsSync(swPath)) return;
      const files = walkRelativeFiles(APP_OUT_DIR)
        .filter((f) =>
          f !== "sw.js"
          && !f.endsWith(".map")
          && !f.endsWith(".woff")
          && !f.endsWith(".webp")
          && !SKIP_PRECACHE_RE.test(f))
        .sort();
      const precache = ["./", ...files.map((f) => `./${f}`)];
      const hash = createHash("sha256");
      for (const f of files) {
        hash.update(f);
        hash.update(readFileSync(join(APP_OUT_DIR, f)));
      }
      const version = hash.digest("hex").slice(0, 10);
      const src = readFileSync(swPath, "utf8")
        .replace('const CACHE_NAME = "glossa-shell-dev";', `const CACHE_NAME = "glossa-shell-${version}";`)
        .replace("const PRECACHE_URLS = [];", `const PRECACHE_URLS = ${JSON.stringify(precache)};`);
      writeFileSync(swPath, src);
    },
  };
}

function serveLocalPacks(): Plugin {
  const middleware = (req: { url?: string }, res: { statusCode: number; setHeader: (k: string, v: string | number) => void; end: (s?: string) => void }, next: () => void) => {
    const rawUrl = req.url ?? "";
    if (!rawUrl.startsWith("/packs/")) return next();
    const rel = decodeURIComponent(rawUrl.slice("/packs/".length).split("?")[0] ?? "");
    if (!rel || rel.includes("..") || rel.includes("/")) {
      res.statusCode = 400;
      res.end("Bad pack path");
      return;
    }
    const filePath = join(PACKS_DIR, rel);
    if (!existsSync(filePath)) {
      res.statusCode = 404;
      res.end("Not found");
      return;
    }
    const stat = statSync(filePath);
    const ext = extname(filePath);
    res.setHeader("Content-Type", ext === ".json" ? "application/json; charset=utf-8" : "application/octet-stream");
    res.setHeader("Content-Length", stat.size);
    res.setHeader(
      "Cache-Control",
      rel.endsWith(".pack.zst") || (rel.startsWith("site-") && rel.endsWith(".json"))
        ? "public, max-age=31536000, immutable"
        : ext === ".json"
          ? "no-cache"
          : "public, max-age=3600",
    );
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Expose-Headers", "Content-Length");
    createReadStream(filePath).pipe(res as unknown as NodeJS.WritableStream);
  };
  return {
    name: "serve-local-packs",
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig({
  root: resolve(import.meta.dirname, "app"),
  publicDir: resolve(import.meta.dirname, "app", "public"),
  base: process.env.APP_BASE ?? "./",
  plugins: [serveLocalPacks(), stampServiceWorker()],
  optimizeDeps: {
    exclude: ["@sqlite.org/sqlite-wasm"],
  },
  worker: {
    format: "es",
  },
  server: {
    port: 4322,
    fs: {
      allow: [resolve(import.meta.dirname)],
    },
  },
  preview: {
    port: 4323,
  },
  build: {
    outDir: resolve(import.meta.dirname, "dist", "app"),
    emptyOutDir: true,
    target: "es2024",
    rolldownOptions: {
      // Moved off the default base64 hashes on 2026-12-19: the edge, browsers and service workers had cached index.html
      // for seven chunk URLs under year-long immutable headers. Going back to base64 would bring those names back.
      output: { hashCharacters: "base36" },
    },
  },
});
