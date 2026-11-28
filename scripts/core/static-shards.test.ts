import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { shardFile, type ShardRoutes } from "../../src/lib/shard";
import { writeStaticShards } from "./static-shards";

test("routes only large multi-key groups; the reader and packer can recover every record", async () => {
  const root = await mkdtemp(join(tmpdir(), "reader-shards-"));
  try {
    // Distinct hash strings model text that actually occupies space after gzip.
    const text = Array.from({ length: 8192 }, (_, i) => createHash("sha256").update(`${i}`).digest("hex")).join("");
    const records = new Map([["字", text], ["𠀀", "small"], ["", "empty key"], ["__proto__", "headword"]]);
    for (let i = 0; i < 32; i++) records.set(`𐌰${i}`, text.slice(i * 16384, (i + 1) * 16384));
    await writeStaticShards(root, "lex", records);
    const routes = await Bun.file(join(root, "data", "lex-routes.json")).json() as ShardRoutes;
    expect(Object.keys(routes)).toEqual(["10330"]);
    expect(routes["10330"]).toBeGreaterThan(1);
    const publicDir = join(root, "public", "lex");
    const recovered = new Map();
    for (const name of await readdir(publicDir)) {
      for (const [key, value] of Object.entries(await Bun.file(join(publicDir, name)).json())) {
        expect(name).toBe(`${shardFile(key, routes)}.json`);
        expect(recovered.has(key)).toBe(false);
        recovered.set(key, value);
      }
    }
    expect(recovered).toEqual(records);
    await writeStaticShards(root, "para", new Map([["𐌰0", "small table"]]));
    expect(await Bun.file(join(root, "data", "para-routes.json")).exists()).toBe(false);
    expect(await readdir(join(root, "public", "para"))).toEqual(["10330.json"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
