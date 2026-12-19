// Checks the German Wiktionary extract (packs/deu/build/wiktionary.ts); with --kaikki, rewrites it from kaikki.org's
// dump for the lemmas of every German reader, these works' among them, in the authors' spelling and the modern one
// (wiktionaryKeys).
import { join } from "node:path";
import { GERMAN } from "../../../packs/deu/build/reader";
import { fetchR2Conllu } from "../../../scripts/core/fetch";
import { conlluKeys } from "../../../scripts/core/udpipe-reader";
import { modernKey, normalizeLemma } from "./lib/lemmas";
import { scans } from "./meyer/volume";
import { CONLLU_SHA } from "./sources";

export const DATA = join(import.meta.dir, "data");

/** The folded lemmas of the works in the authors' spelling and the modern one: what the reader needs of Wiktionary. */
export const wiktionaryKeys = (): Promise<Set<string>> =>
  conlluKeys(GERMAN, Object.keys(CONLLU_SHA).map((unit) => [unit, join(DATA, "conllu", `${unit}.conllu`)] as const), (w) => {
    const key = GERMAN.pack.fold(normalizeLemma(w.lemma, w.form));
    const modern = modernKey(key);
    return modern ? [key, modern] : [key];
  });

async function main(): Promise<void> {
  const force = process.argv.includes("--force");
  await fetchR2Conllu("altertum", join(DATA, "conllu"), CONLLU_SHA, force);
  await GERMAN.keepExtract(process.argv.includes("--kaikki"), force);
  scans(false);
}

if (import.meta.main) void main();
