export type ShardKind = "lex" | "para";
/** Number of parts per oversized first-codepoint shard. Absent groups keep their original filename. */
export type ShardRoutes = Record<string, number>;

/** Shard file name for a folded lemma key. The writer and both readers use the same routing. */
export function shardFile(key: string, routes?: ShardRoutes): string {
  const first = key.codePointAt(0)?.toString(16) ?? "0";
  const count = routes?.[first];
  if (!count) return first;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
  return `${first}-${(hash >>> 0) % count}`;
}
