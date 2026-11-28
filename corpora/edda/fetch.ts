// Downloads every pinned Edda source (sources.ts) into .cache/sources/ and checks each file's SHA-256.
// Run: READER=edda bun run fetch [--force] [--check]
import { exists, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { ROOT as REPO } from "../../scripts/core/outputs";
import { checkedSource, SOURCES } from "./sources";

export { SOURCES };

const ROOT = join(REPO, ".cache", "sources");
const force = process.argv.includes("--force");
const check = process.argv.includes("--check");
const UA = "EddaReader/1.0 (static parallel-text reader; build-time fetch)";

const mirrorsOf = (url: string): string[] => {
  const m = /^https:\/\/www\.gutenberg\.org\/files\/(\d+)\/(.*)$/u.exec(url);
  if (m) {
    const [, id, rest] = m;
    const dirs = id!.length > 1 ? id!.slice(0, -1).split("").join("/") : "0";
    return [url, `https://gutenberg.pglaf.org/${dirs}/${id}/${rest}`];
  }
  return url.startsWith("https://www.gutenberg.org/")
    ? [url, url.replace("https://www.gutenberg.org/", "https://gutenberg.pglaf.org/")]
    : [url];
};

async function get(rel: string, url: string) {
  const dest = join(ROOT, rel);
  if (!force && (await exists(dest))) {
    checkedSource(rel, await Bun.file(dest).bytes());
    return console.log(`checked ${rel}`);
  }
  if (check && !force) throw new Error(`${rel}: missing cached source`);
  await mkdir(dirname(dest), { recursive: true });
  let lastError: unknown;
  for (const address of mirrorsOf(url)) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(address, { headers: { "User-Agent": UA } });
        if (!res.ok) throw new Error(`${address} → HTTP ${res.status}`);
        const buf = new Uint8Array(await res.arrayBuffer());
        checkedSource(rel, buf);
        await Bun.write(dest, buf);
        return console.log(`fetched ${rel} (${buf.length.toLocaleString()} bytes)`);
      } catch (err) {
        lastError = err;
        if (attempt < 3) await Bun.sleep(1500 * attempt);
      }
    }
  }
  throw lastError;
}

if (import.meta.main) {
  for (const [rel, [url]] of Object.entries(SOURCES)) await get(rel, url);
}
