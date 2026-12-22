// Derives data/wiktionary.json, the vendored Wiktionary extract: the entries of kaikki.org's Arabic dump (sources.ts
// KAIKKI) whose spelling, without vowel signs, or whose vocalized head word matches a lemma of the shelf, plus the
// entries their form-of / alt-of senses point to. The filter is packs/ara/build/wiktionary.ts (extractWiktionary); this
// file only collects the lemmas of every data/<text>/conllu and of the House of Wisdom's and hands them over.
//
//   bun corpora/muqaddimah/tools/extract.ts [--kaikki FILE]     writes data/wiktionary.json
//
// kaikki.org has deprecated its Arabic file, so the extract is checked into data/ and pinned (WIKTIONARY_SHA); fetch.ts
// --kaikki calls deriveWiktionary() to prove that the pinned file is what the dump gives, when the dump can still be had.
import { join } from "node:path";
import { extractWiktionary, formatExtract } from "../../../../../packs/ara/build/wiktionary";
import { CONLLU_SHA as WISDOM_CONLLU } from "../../wisdom/sources";
import { CACHE, DATA, textData } from "../lib/texts";
import { DERIVED, TEXT_IDS, UNITS } from "../sources";

/** Every distinct LEMMA of the syntactic words (not the multiword-token lines) of the shelf's CoNLL-U, punctuation left out. */
export async function corpusLemmas(): Promise<string[]> {
  const files = [
    ...TEXT_IDS.flatMap((text) => UNITS[text].map((unit) => join(textData(text), "conllu", `${unit}.conllu`))),
    ...Object.keys(WISDOM_CONLLU).map((slug) => join(import.meta.dir, "..", "..", "wisdom", "data", "conllu", `${slug}.conllu`)),
  ];
  const lemmas = new Set<string>();
  for (const file of files) {
    for (const line of (await Bun.file(file).text()).split("\n")) {
      if (!line || line.startsWith("#")) continue;
      const cols = line.split("\t");
      if (cols.length !== 10 || cols[0]!.includes("-")) continue;
      if (cols[3] === "PUNCT" || cols[3] === "SYM" || cols[3] === "X" || cols[2] === "_") continue;
      lemmas.add(cols[2]!);
    }
  }
  return [...lemmas].sort();
}

/** The text of data/wiktionary.json that the kaikki.org dump at `kaikkiPath` gives for the shelf's lemmas. */
export async function deriveWiktionary(kaikkiPath: string): Promise<string> {
  return formatExtract(await extractWiktionary(kaikkiPath, await corpusLemmas()));
}

if (import.meta.main) {
  const at = process.argv.indexOf("--kaikki");
  const kaikki = at > 0 ? process.argv[at + 1]! : join(CACHE, DERIVED.kaikki);
  const text = await deriveWiktionary(kaikki);
  await Bun.write(join(DATA, "wiktionary.json"), text);
  console.log(`wrote data/wiktionary.json (${text.split("\n").length - 3} entries, ${text.length} bytes)`);
}
