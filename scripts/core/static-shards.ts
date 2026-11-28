import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { shardFile, type ShardKind, type ShardRoutes } from "../../src/lib/shard";

const TARGET_BYTES = 64 * 1024; // gzip level 6 proxy for HTTP transfer
const MAX_PARTS = 8;

/** The output directories must be fresh (Outputs.reset). Only actual record files go in public/ for the pack builder. */
export async function writeStaticShards(root: string, kind: ShardKind, records: ReadonlyMap<string, unknown>): Promise<void> {
  const groups = new Map<string, Record<string, unknown>>();
  for (const [key, value] of records) {
    const first = shardFile(key);
    let group = groups.get(first);
    if (!group) groups.set(first, group = Object.create(null) as Record<string, unknown>);
    group[key] = value;
  }
  const routes: ShardRoutes = {};
  const write = (name: string, json: string) => Bun.write(join(root, "public", kind, `${name}.json`), json);
  for (const [first, group] of groups) {
    const json = JSON.stringify(group);
    // Skip compression for small groups. A very large single record stays indivisible.
    const count = json.length >= TARGET_BYTES / 4 && Object.keys(group).length > 1
      ? Math.min(MAX_PARTS, Math.ceil(gzipSync(json, { level: 6 }).length / TARGET_BYTES))
      : 1;
    if (count <= 1) {
      await write(first, json);
      continue;
    }
    routes[first] = count;
    // Write empty parts too, so a missing key in a split group is still a normal lookup, not a 404.
    const parts = new Map<string, Record<string, unknown>>();
    for (let i = 0; i < count; i++) parts.set(`${first}-${i}`, Object.create(null) as Record<string, unknown>);
    for (const [key, value] of Object.entries(group)) parts.get(shardFile(key, routes))![key] = value;
    for (const [name, part] of parts) await write(name, JSON.stringify(part));
  }
  if (Object.keys(routes).length) await Bun.write(join(root, "data", `${kind}-routes.json`), JSON.stringify(routes));
}
