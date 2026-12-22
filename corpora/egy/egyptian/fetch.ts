// Downloads the pinned AED-TEI texts (sources.ts) into .cache/sources/egyptian and checks the dictionary extract kept in
// data/aed.jsonl; with --aed, rewrites the extract from the AED's pages of the lemmas the texts use.
import { join } from "node:path";
import { load } from "cheerio";
import { cacheDir, fetchPinned } from "../../../scripts/core/fetch";
import { readPinned } from "../../../scripts/core/pins";
import { parseAedTei, type TeiSentence } from "./lib/tei";
import { AED, AED_SHA, SOURCES, TEXT_IDS } from "./sources";

export const CACHE = cacheDir("egyptian");
export const AED_EXTRACT = join(import.meta.dir, "data", "aed.jsonl");

/** An AED entry: its headword, the German and English senses, the part of speech and the Wörterbuch reference. */
export interface AedEntry {
  id: string;
  head: string;
  de: string;
  en: string;
  pos: string;
  ref: string;
}

export type WorkSlug = keyof typeof TEXT_IDS;

/** The sentences of one of the pinned texts. */
export async function readText(slug: WorkSlug): Promise<TeiSentence[]> {
  const read = (suffix: string) => Bun.file(join(CACHE, "tei", `${TEXT_IDS[slug]}${suffix}.xml`)).text();
  return parseAedTei({ text: await read(""), sentences: await read("_st"), words: await read("_wt"), hiero: await read("_hiero") });
}

/** What the AED's page of a lemma says of it; each line of the main information is labelled by its tooltip. */
function parseEntry(id: string, html: string): AedEntry {
  const $ = load(html);
  const info: Record<string, string> = {};
  $("div.tooltip").each((_, el) => {
    const label = $(el).children(".tooltiptext").text().trim();
    info[label] ??= $(el).clone().children(".tooltiptext").remove().end().text().replace(/^\s*•\s*/u, "").trim();
  });
  const head = $("h1.main_title").text().replace(/\u00a0/gu, " ").trim();
  if (!head || info["lemma id"] !== id) throw new Error(`AED entry ${id}: unexpected page`);
  return {
    id,
    head,
    de: info["german translation"] ?? "",
    en: info["english translation"] ?? "",
    pos: info["part of speech"] ?? "",
    ref: info["bibliographical information"] ?? "",
  };
}

if (import.meta.main) {
  const force = process.argv.includes("--force");
  await fetchPinned({ reader: "egyptian", sources: SOURCES, concurrency: 4 }, force);
  if (!process.argv.includes("--aed")) {
    await readPinned(AED_EXTRACT, AED_SHA, "corpora/egy/egyptian/data/aed.jsonl");
    console.log("checked corpora/egy/egyptian/data/aed.jsonl");
  } else {
    const ids = new Set<string>();
    for (const slug of Object.keys(TEXT_IDS) as WorkSlug[]) {
      for (const sentence of await readText(slug)) {
        for (const item of sentence.items) if (item.kind === "word") ids.add(item.word.lemma);
      }
    }
    // "0" marks a word the database left unlemmatized; it has no entry.
    ids.delete("0");
    const sorted = [...ids].sort((a, b) => Number(a) - Number(b));
    const pages = Object.fromEntries(sorted.map((id) => [`aed/${id}.html`, `${AED}/${id}.html`]));
    await fetchPinned({ reader: "egyptian", sources: pages, concurrency: 8, attempts: 3 }, force);
    const lines = await Promise.all(sorted.map(async (id) => JSON.stringify(parseEntry(id, await Bun.file(join(CACHE, "aed", `${id}.html`)).text()))));
    await Bun.write(AED_EXTRACT, `${lines.join("\n")}\n`);
    const sha = new Bun.CryptoHasher("sha256").update(await Bun.file(AED_EXTRACT).bytes()).digest("hex");
    console.log(`wrote ${lines.length} entries to corpora/egy/egyptian/data/aed.jsonl; set AED_SHA in sources.ts to ${sha}`);
  }
}
