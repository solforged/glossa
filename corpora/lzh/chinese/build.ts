// Builds the Classical Chinese reader into generated/chinese/. Run `READER=chinese bun run fetch` first.
//
// Each collection's build (corpora/lzh/chinese/<collection>/build.ts) reads its own texts and annotation and gives its
// works, telling the reader-wide lemma state (packs/lzh/build/state.ts) every token. The collections then share one
// dictionary lookup (the treebank's glosses with their counts over all the texts, Wiktionary, Unihan), one concordance
// and one lexicon.
import { parseMorph } from "../../../src/lib/morph";
import { fold, VARIANTS } from "../../../packs/lzh/spelling";
import { LemmaState } from "../../../packs/lzh/build/state";
import { parseUnihanReadings, parseUnihanVariants, variantField } from "../../../packs/lzh/build/unihan";
import { readWiktionary } from "../../../packs/lzh/build/wiktionary";
import { identification, nameArticles } from "../../../scripts/core/names";
import { Concordance, Outputs, statsLine, type WorkCounts } from "../../../scripts/core/outputs";
import type { Work } from "../../../scripts/core/types";
import { COLLECTIONS } from "./collections";
import { cached } from "./common";
import { NAMES } from "./names";
import { SENSE_WORKS } from "./senses";
import { site } from "./site";
import { UNIHAN_FILES } from "./sources";

/** Variant pairs of spelling.ts that Unihan does not relate (the build checks that it still does not). */
const NOT_IN_UNIHAN = ["尙", "顚", "喩"];

const unihanVariants = parseUnihanVariants(await cached()(UNIHAN_FILES.variants));
for (const [from, to] of Object.entries(VARIANTS)) {
  const related = variantField(unihanVariants, from, to) !== undefined;
  if (NOT_IN_UNIHAN.includes(from) === related) {
    throw new Error(`${from} → ${to}: ${related ? "Unihan now relates these variants; remove it from NOT_IN_UNIHAN" : "Unihan does not relate these variants"}`);
  }
}

const state = new LemmaState();
const works: Work[] = [];
const summaries: string[] = [];
for (const { id, build } of COLLECTIONS) {
  const built = await build(state);
  works.push(...built.works);
  if (built.summary.length) summaries.push(`${id}: ${built.summary.join("; ")}`);
}
if (site.works.map((w) => w.slug).join() !== works.map((w) => w.slug).join()) throw new Error("The site lists other works than those built");
const unbuilt = SENSE_WORKS.filter((slug) => !works.some((w) => w.slug === slug));
if (unbuilt.length) throw new Error(`Senses are listed for works not built: ${unbuilt.join(", ")}`);

const lookups = {
  wiktionary: await readWiktionary(),
  unihan: parseUnihanReadings(await cached()(UNIHAN_FILES.readings), state.characters()),
};
const { records, coverage } = state.buildDictionary(lookups);
for (const [key, articles] of nameArticles(NAMES, works, "lzh", fold)) records.get(key)!.entries.names = articles;

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
const total: WorkCounts = { words: 0, parsed: 0, annotated: 0 };
let rowCount = 0;
for (const work of works) {
  await outputs.writeWork(work);
  const counts = concordance.addWork(work.slug, work.rows, work.analyses);
  console.log(statsLine(work.slug, work.rows.length, counts));
  rowCount += work.rows.length;
  for (const key of Object.keys(total) as (keyof WorkCounts)[]) total[key] += counts[key];
}
await outputs.writeShards("lex", records);
// A lemma has one lexicon entry for each word class it is used as: 子 the noun and 子 the pronoun are different words.
await concordance.write(
  outputs,
  (lemma, morph) => parseMorph(morph).upos === "PROPN" && Object.hasOwn(NAMES, lemma)
    ? identification(NAMES[lemma]!)
    : state.glossFor(lemma, morph, records, lookups),
  (_lemma, morph) => parseMorph(morph).upos.toLowerCase(),
);
console.log(statsLine("TOTAL", rowCount, total));
for (const line of summaries) console.log(line);
console.log(`labelled morphologies: ${state.labelled.size}; lemmas: ${state.uses.size}, with Wiktionary ${coverage.wiktionary}, ` +
  `Unihan ${coverage.unihan}, a reading ${coverage.reading}; lexicon entries: ${concordance.size} lemmas`);
