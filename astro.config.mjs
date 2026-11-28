import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import { READERS, readerId } from "./src/sites/registry.ts";

// READER picks the site (src/sites/registry.ts); its data build writes generated/<reader>/ first. BASE, set by
// scripts/site.ts, builds the reader into the combined site instead: BASE=/edda/ serves it at /edda/ beside the
// library, which lives at the base's parent (the library root, "/"). On a host that serves the site under a path,
// BASE carries that prefix too (/classics-reader/edda/); the files still go to dist/site/<reader>/. SITE is the
// origin for canonical URLs.
const reader = readerId(process.env.READER);
const file = (path) => fileURLToPath(new URL(path, import.meta.url));
const base = process.env.BASE;
if (base !== undefined && !base.endsWith(`/${reader}/`)) throw new Error(`BASE must end with /${reader}/, got "${base}"`);
const library = base === undefined ? "" : base.slice(0, -reader.length - 1);

// Private build data, inlined in the reader bundle so a cold lookup never fetches an index first.
const shardRoutes = (kind) => {
  const path = file(`./generated/${reader}/data/${kind}-routes.json`);
  return existsSync(path) ? readFileSync(path, "utf8") : "undefined";
};

export default defineConfig({
  site: process.env.SITE ?? "https://classics-reader.solforged.io",
  base,
  trailingSlash: "always",
  publicDir: `generated/${reader}/public`,
  outDir: base === undefined ? `dist/${reader}` : `dist/site/${reader}`,
  cacheDir: `.cache/astro/${reader}`,
  // Stylesheets are linked, not inlined: inlined, the shared page styles were repeated in every one of the lexicon's
  // thousands of pages (about 30–60% of each), while a linked file is fetched once and cached.
  build: { format: "directory", inlineStylesheets: "never" },
  vite: {
    define: {
      "import.meta.env.PUBLIC_READER": JSON.stringify(reader),
      "import.meta.env.PUBLIC_LIBRARY": JSON.stringify(library),
      "import.meta.env.LEX_SHARD_ROUTES": shardRoutes("lex"),
      "import.meta.env.PARA_SHARD_ROUTES": shardRoutes("para"),
    },
    resolve: {
      alias: {
        "@reader/site": file(`./corpora/${reader}/site.ts`),
        "@reader/pack": file(`./packs/${READERS[reader].pack}/index.ts`),
        "@reader/sources": file(`./corpora/${reader}/Sources.astro`),
      },
    },
  },
});
