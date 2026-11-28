// The language pack of the reader being built: astro.config.mjs aliases @reader/pack to packs/<pack>/index.ts
// (src/sites/registry.ts). Shared code (src/lib, src/pages, src/scripts) reaches language-specific behaviour only
// through `lang`, and each site's bundles contain only its own pack.
import { pack } from "@reader/pack";
import { shardFile, type ShardKind, type ShardRoutes } from "../lib/shard";
import type { LanguagePack } from "./types";

export const lang: LanguagePack = pack;

/** Shard file name for an already folded lemma in the active static reader. */
export const shardOf = (key: string, kind: ShardKind) => shardFile(key, (kind === "lex"
  ? import.meta.env.LEX_SHARD_ROUTES
  : import.meta.env.PARA_SHARD_ROUTES) as ShardRoutes | undefined);
