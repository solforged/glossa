// The build side of the Classical Chinese reader's collections, in reading order: each one's pinned sources, the
// treebank documents it takes from UD_Classical_Chinese-Kyoto, the CoNLL-U files whose words its Wiktionary entries
// are kept for, and its build. corpora/lzh/chinese/site.ts lists the same collections' works.
import { join } from "node:path";
import type { Collection } from "../../../src/sites/types";
import type { LemmaState } from "../../../packs/lzh/build/state";
import * as analects from "./analects/build";
import { KYOTO as ANALECTS_KYOTO, SOURCES as ANALECTS } from "./analects/sources";
import { CACHE, type CollectionBuild, KYOTO_FILE } from "./common";
import * as daodejing from "./daodejing/build";
import { daodejing as daodejingSite } from "./daodejing/site";
import { SOURCES as DAODEJING } from "./daodejing/sources";
import * as daxue from "./daxue/build";
import { KYOTO as DAXUE_KYOTO, SOURCES as DAXUE } from "./daxue/sources";
import * as hanfeizi from "./hanfeizi/build";
import { hanfeizi as hanfeiziSite } from "./hanfeizi/site";
import { SOURCES as HANFEIZI } from "./hanfeizi/sources";
import * as mencius from "./mencius/build";
import { KYOTO as MENCIUS_KYOTO, SOURCES as MENCIUS } from "./mencius/sources";
import * as zhanguoce from "./zhanguoce/build";
import { KYOTO as ZHANGUOCE_KYOTO } from "./zhanguoce/sources";
import * as zhongyong from "./zhongyong/build";
import { KYOTO as ZHONGYONG_KYOTO, SOURCES as ZHONGYONG } from "./zhongyong/sources";
import * as zhuangzi from "./zhuangzi/build";
import { zhuangzi as zhuangziSite } from "./zhuangzi/site";
import { SOURCES as ZHUANGZI } from "./zhuangzi/sources";

export interface CollectionSource {
  /** The collection's id, and its directory under corpora/lzh/chinese/ and the cache. */
  id: string;
  /** Cache path (under the collection's directory) → [URL, SHA-256]. */
  sources: Readonly<Record<string, readonly [url: string, sha: string]>>;
  /** Its documents in the treebank, which fetch.ts leaves in the cache as KYOTO_FILE. */
  kyoto?: { matchDoc: (id: string) => boolean; count: number };
  /** The CoNLL-U files of its words: the treebank documents, or Stanza's tagging kept with the collection. */
  conllu: readonly string[];
  build: (state: LemmaState) => Promise<CollectionBuild>;
}

const treebank = (id: string): readonly string[] => [join(CACHE, id, KYOTO_FILE)];
const tagged = (id: string, site: Collection): readonly string[] =>
  site.works.map((work) => join(import.meta.dir, id, "data", "conllu", `${work.slug}.conllu`));

export const COLLECTIONS: readonly CollectionSource[] = [
  { id: "analects", sources: ANALECTS, kyoto: ANALECTS_KYOTO, conllu: treebank("analects"), build: analects.build },
  { id: "daxue", sources: DAXUE, kyoto: DAXUE_KYOTO, conllu: treebank("daxue"), build: daxue.build },
  { id: "zhongyong", sources: ZHONGYONG, kyoto: ZHONGYONG_KYOTO, conllu: treebank("zhongyong"), build: zhongyong.build },
  { id: "mencius", sources: MENCIUS, kyoto: MENCIUS_KYOTO, conllu: treebank("mencius"), build: mencius.build },
  { id: "daodejing", sources: DAODEJING, conllu: tagged("daodejing", daodejingSite), build: daodejing.build },
  { id: "zhuangzi", sources: ZHUANGZI, conllu: tagged("zhuangzi", zhuangziSite), build: zhuangzi.build },
  { id: "hanfeizi", sources: HANFEIZI, conllu: tagged("hanfeizi", hanfeiziSite), build: hanfeizi.build },
  { id: "zhanguoce", sources: {}, kyoto: ZHANGUOCE_KYOTO, conllu: treebank("zhanguoce"), build: zhanguoce.build },
];
