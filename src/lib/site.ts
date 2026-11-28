// Build-time access to the active site's works, lexicon and shards (generated/<site>/, scripts/core/outputs.ts).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { LemmaStat, Work } from "../../scripts/core/types";
import { lang, shardOf } from "../lang";
import { site } from "../sites";
import type { WorkInfo } from "../sites/types";
import type { DictHit } from "./dict";
import { parseMorph } from "./morph";
import type { Paradigm } from "./paradigm";

export { site, type LemmaStat, type WorkInfo };
export const WORKS = site.works;
export const GROUPS = site.groups;
export const COLLECTIONS = site.collections;
export const collectionById = new Map(COLLECTIONS.map((c) => [c.id, c]));
/** Collections get pages of their own only when a site has several; otherwise the home page lists the works. */
export const COLLECTION_PAGES = COLLECTIONS.length > 1;

for (const w of WORKS) {
  if (!collectionById.has(w.collection)) throw new Error(`${w.slug}: unknown collection ${w.collection}`);
  if (collectionById.has(w.slug)) throw new Error(`collection id ${w.slug} is also a work slug`);
}

/** Works in a collection, in site order. */
export const worksIn = (collection: string): WorkInfo[] => WORKS.filter((w) => w.collection === collection);

/** Home-page groups in the collections before this one: group numbering runs on from one collection to the next. */
export function groupsBefore(collection: string): number {
  const earlier = COLLECTIONS.slice(0, COLLECTIONS.findIndex((c) => c.id === collection));
  return earlier.reduce((n, c) => n + GROUPS.filter((g) => worksIn(c.id).some((w) => w.group === g)).length, 0);
}

const DATA = join(process.cwd(), "generated", site.id, "data");
const PUBLIC = join(process.cwd(), "generated", site.id, "public");
const readJson = <T,>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

const works = new Map<string, Work>();
export function loadWork(slug: string): Work {
  let w = works.get(slug);
  if (!w) {
    try {
      w = readJson<Work>(join(DATA, "works", `${slug}.json`));
    } catch {
      throw new Error(`no data for ${slug}; run the ${site.id} data build`);
    }
    works.set(slug, w);
  }
  return w;
}

export const workBySlug = new Map(WORKS.map((w) => [w.slug, w]));

export const LEXICON = readJson<LemmaStat[]>(join(DATA, "lexicon.json"));

/** URL slugs for lemma pages: lowercase, unique even on case-insensitive file systems. */
export const lemmaSlugs = (() => {
  const map = new Map<LemmaStat, string>();
  const taken = new Set<string>();
  // Reserve every existing lemma URL before assigning class-suffixed homographs.
  const ordered = [...LEXICON.filter((l) => !l.homograph), ...LEXICON.filter((l) => l.homograph)];
  for (const stat of ordered) {
    // Unassigned and control characters (a stray U+FFDE in one DCS lemma) cannot be file names.
    const base = stat.lemma.normalize("NFC").toLowerCase().replace(/[\p{Cn}\p{Cc}\p{Co}\p{Cs}]/gu, "")
      .replace(/[\s/?#%\\]+/g, "-") + (stat.homograph ? `-${stat.homograph.toLowerCase()}` : "");
    let slug = base;
    for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
    taken.add(slug);
    map.set(stat, slug);
  }
  return map;
})();

const lemmaPages = new Map<string, { slug: string; count: number }>();
for (const stat of LEXICON) {
  for (const upos of stat.classes ?? [""]) {
    lemmaPages.set(`${stat.lemma}\t${upos}`, { slug: lemmaSlugs.get(stat)!, count: stat.count });
  }
}

/** The reading's homograph page, or the unchanged lemma page when it is not split. */
export function lemmaPage(lemma: string, morph: string): { slug: string; count: number } | undefined {
  return lemmaPages.get(`${lemma}\t${parseMorph(morph).upos}`) ?? lemmaPages.get(`${lemma}\t`);
}

export const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");

const shards = new Map<string, Record<string, DictHit>>();
/** Dictionary entries for a lemma, read from the shards the word panel fetches. */
export function dictionaryEntry(lemma: string): DictHit | undefined {
  const key = lang.fold(lemma);
  const shard = shardOf(key, "lex");
  let data = shards.get(shard);
  if (!data) {
    try {
      data = readJson<Record<string, DictHit>>(join(PUBLIC, "lex", `${shard}.json`));
    } catch {
      data = {}; // no corpus lemma with a dictionary entry starts with this letter
    }
    shards.set(shard, data);
  }
  return Object.hasOwn(data, key) ? data[key] : undefined;
}

const paradigmShards = new Map<string, Record<string, Paradigm[]>>();
/** Inflection tables from the same shards fetched by the word panel. */
export function paradigms(lemma: string): Paradigm[] {
  const key = lang.fold(lemma);
  const shard = shardOf(key, "para");
  let data = paradigmShards.get(shard);
  if (!data) {
    try {
      data = readJson<Record<string, Paradigm[]>>(join(PUBLIC, "para", `${shard}.json`));
    } catch {
      data = {};
    }
    paradigmShards.set(shard, data);
  }
  const records = Object.hasOwn(data, key) ? data[key]! : [];
  const exact = records.filter((record) => record.lemma === lemma);
  return exact.length ? exact : records;
}
