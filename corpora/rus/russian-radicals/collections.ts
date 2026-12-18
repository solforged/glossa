// The build side of the Russian Radical Thought reader's collections, in reading order: each one's pinned sources,
// glossary, vendored CoNLL-U, the lemmas it needs of Wiktionary, and its works. corpora/rus/russian-radicals/site.ts lists the
// same collections' works.
import { join } from "node:path";
import { RUSSIAN } from "../../../packs/rus/build/reader";
import { fetchR2Conllu } from "../../../scripts/core/fetch";
import type { GlossaryItem } from "../../../scripts/core/glossary";
import type { Work } from "../../../scripts/core/types";
import { conlluKeys, type Words } from "../../../scripts/core/udpipe-reader";
import { checkWikisource, wikisourceKeys, wikisourceWorks } from "../../../scripts/core/wikisource-reader";
import { READER } from "./common";
import { LEMMA_ALIASES as MIKHAILOVSKY_ALIASES, works as mikhailovskyWorks } from "./mikhailovsky/build";
import { GLOSSARY as MIKHAILOVSKY_GLOSSARY } from "./mikhailovsky/lib/glossary";
import { CONLLU_SHA as MIKHAILOVSKY_CONLLU, DATA as MIKHAILOVSKY_DATA, SOURCES as MIKHAILOVSKY_SOURCES } from "./mikhailovsky/sources";
import { GLOSSARY as TKACHEV_GLOSSARY, TKACHEV } from "./tkachev/corpus";
import { SOURCES as TKACHEV_SOURCES } from "./tkachev/sources";

export interface CollectionSource {
  /** The collection's id, and its directory under corpora/rus/russian-radicals/ and the cache. */
  id: string;
  /** Cache path (under the collection's directory) → [URL, SHA-256]. */
  sources: Readonly<Record<string, readonly [url: string, sha: string]>>;
  /** Fallback addresses of the sources, by cache path. */
  mirrors?: Readonly<Record<string, readonly string[]>>;
  /** The collection's own terms, which Wiktionary lacks or glosses too narrowly. */
  glossary: readonly GlossaryItem[];
  /** Checks the cached pages and ensures pinned CoNLL-U blobs are present (fetching missing ones from R2). */
  check: (force?: boolean) => Promise<void>;
  /** The folded lemmas of the collection's words and of its lemma aliases: what the reader needs of Wiktionary. */
  keys: () => Promise<Set<string>>;
  /** The collection's works, made with the collection's own repairs of UDPipe's lemmas. */
  works: (words: Words) => Promise<Work[]>;
}

type Unit = readonly [unit: string, path: string, sha: string];

/** The vendored CoNLL-U units of the pins `shas`, under `<dir>/conllu/`. */
const unitsIn = (dir: string, shas: Readonly<Record<string, string>>): Unit[] =>
  Object.entries(shas).map(([unit, sha]) => [unit, join(dir, "conllu", `${unit}.conllu`), sha]);

async function unitKeys(units: readonly Unit[], aliases: Readonly<Record<string, string>>): Promise<Set<string>> {
  const { fold } = RUSSIAN.pack;
  const keys = await conlluKeys(RUSSIAN, units, (w) => [fold(w.lemma)]);
  for (const lemma of Object.values(aliases)) keys.add(fold(lemma));
  return keys;
}

const mikhailovskyUnits = unitsIn(MIKHAILOVSKY_DATA, MIKHAILOVSKY_CONLLU);

export const COLLECTIONS: readonly CollectionSource[] = [
  {
    id: "tkachev",
    sources: TKACHEV_SOURCES,
    glossary: TKACHEV_GLOSSARY,
    check: (force) => checkWikisource(TKACHEV, force),
    keys: () => wikisourceKeys(TKACHEV),
    works: (words) => wikisourceWorks(TKACHEV, words),
  },
  {
    id: "mikhailovsky",
    sources: MIKHAILOVSKY_SOURCES,
    glossary: MIKHAILOVSKY_GLOSSARY,
    check: (force) => fetchR2Conllu(`${READER}/mikhailovsky`, join(MIKHAILOVSKY_DATA, "conllu"), MIKHAILOVSKY_CONLLU, force),
    keys: () => unitKeys(mikhailovskyUnits, MIKHAILOVSKY_ALIASES),
    works: mikhailovskyWorks,
  },
];
