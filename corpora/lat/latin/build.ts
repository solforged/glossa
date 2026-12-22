// Builds the Latin collections with one annotator, lexicon, set of inflection tables and concordance.
import { pack as latin } from "../../../packs/lat";
import { LatinAnnotator } from "../../../packs/lat/build/annotate";
import { laslaWords, type LaslaWord } from "../../../packs/lat/build/lasla";
import { LatinLemmas } from "../../../packs/lat/build/lemma";
import { ParadigmBuilder } from "../../../packs/lat/build/paradigms";
import { readWiktionary } from "../../../packs/lat/build/wiktionary";
import type { LatinParadigm } from "../../../packs/lat/paradigm";
import { parseMorph } from "../../../src/lib/morph";
import { identification, nameTally } from "../../../scripts/core/names";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import { sourceUnits, type Analysis } from "../../../scripts/core/types";
import { Wiktionary } from "../../../scripts/core/wiktionary";
import { WIKTIONARY } from "../vulgate/fetch";
import { COLLECTIONS } from "./collections";
import { cached } from "./common";
import { contentsOf } from "./headings";
import { NAMES } from "./names";
import { site } from "./site";
import { AENEID_BOOKS, aeneidFile } from "./sources";

/** Every name used this often has a line in names.ts. */
const MIN_NAME_TOKENS = 8;

const read = cached();
const aeneid: LaslaWord[] = [];
for (let book = 1; book <= AENEID_BOOKS; book++) aeneid.push(...laslaWords(await read(aeneidFile(book))));
const corpus = [...aeneid];
const lemmas = new Set<string>();
for (const { id, words, shareCandidates } of COLLECTIONS) {
  const annotated = await words();
  // Vergil gives the Aeneid's lemmas for Wiktionary; the candidate corpus already has the whole poem.
  if (id !== "vergil" && shareCandidates !== false) corpus.push(...annotated);
  for (const { lemma } of annotated) lemmas.add(lemma);
}
const annotator = new LatinAnnotator({
  aeneid, corpus,
  lemmas: new LatinLemmas([...lemmas, ...aeneid.map(({ lemma }) => lemma)],
    { frieze: await read("frieze.xml"), lewisShort: await read("lewis-short.xml") }),
  // The Vulgate's extract, whose entries the app already shows beside these (lang-lat merges both readers).
  wiktionary: new Wiktionary(await Bun.file(WIKTIONARY).text(), { fold: latin.fold, lemmasOnly: true }),
});
// The annotator has what it needs of LASLA's million words.
aeneid.length = 0;
corpus.length = 0;

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
const paradigms = new ParadigmBuilder();
const names = nameTally("la");
/** The works that use each lemma. */
const worksOf = new Map<string, Set<string>>();
const summaries: string[] = [];
const used: Analysis[] = [];
/** Printed words by the lemma keys of their readings, to count those with a dictionary entry once the records exist. */
const printedByKeys = new Map<string, number>();
let written = 0;
// Each collection's works are written as it is built, so that the rows of all of them are never held at once.
for (const { id, build } of COLLECTIONS) {
  const built = await build(annotator);
  summaries.push(`${id}:`, ...built.summary);
  for (const work of built.works) {
    if (site.works[written++]?.slug !== work.slug) throw new Error("The site lists other works than those built");
    const { analyses } = work;
    used.push(...analyses);
    names.add(work);
    for (const analysis of analyses) {
      paradigms.use(analysis);
      worksOf.set(analysis[0], (worksOf.get(analysis[0]) ?? new Set()).add(work.slug));
    }
    // The parts of a word split across two lines share the same array of analysis ids.
    let surface = "";
    let previous: readonly number[] | undefined;
    for (const row of work.rows) {
      for (const unit of sourceUnits(row, "la")) {
        for (const line of unit.lines) {
          for (const piece of line) {
            if (typeof piece === "string") continue;
            const [part, ids] = piece;
            const keys = ids.map((id) => latin.fold(analyses[id]![0])).join("\t");
            printedByKeys.set(keys, (printedByKeys.get(keys) ?? 0) + 1);
            if (previous === ids) {
              surface += part;
            } else {
              if (previous) paradigms.attest(surface, previous.map((id) => analyses[id]!));
              surface = part;
              previous = ids;
            }
          }
        }
      }
    }
    if (previous) paradigms.attest(surface, previous.map((id) => analyses[id]!));
    const outline = contentsOf(work);
    await outputs.writeWork(outline ? { ...work, outline } : work);
    console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, analyses)));
  }
}
if (written !== site.works.length) throw new Error("The site lists other works than those built");

const records = annotator.records(used, worksOf);
for (const [key, articles] of names.articles(NAMES, latin.fold, MIN_NAME_TOKENS)) {
  records.set(key, { ...records.get(key), entries: { names: articles, ...records.get(key)?.entries } });
}
let printed = 0;
let glossed = 0;
for (const [keys, count] of printedByKeys) {
  printed += count;
  if (keys.split("\t").some((key) => records.has(key))) glossed += count;
}

const tables = new Map<string, LatinParadigm[]>();
let wiktionary = 0;
let edition = 0;
for (const paradigm of paradigms.build(await readWiktionary(lemmas))) {
  const key = latin.fold(paradigm.lemma);
  const list = tables.get(key);
  if (list) list.push(paradigm);
  else tables.set(key, [paradigm]);
  if (paradigm.source === "wiktionary") wiktionary++;
  else edition++;
}
await outputs.writeShards("lex", records);
await outputs.writeShards("para", tables);
await concordance.write(outputs, (lemma, morph) =>
  (parseMorph(morph).upos === "PROPN" && Object.hasOwn(NAMES, lemma) ? identification(NAMES[lemma]!) : "") ||
  annotator.glossFor(lemma, morph));
for (const line of summaries) console.log(line);
const { counts } = annotator;
console.log(`words with a dictionary entry: ${(100 * glossed / printed).toFixed(1)}% of ${printed}`);
console.log(`printed words: ${counts.same} as annotated, ${counts.spelling} spelled differently, ${counts.reading} other readings ` +
  `(${counts.candidates} with candidates, ${counts.unanalysed} without); annotation tokens: ${counts.words}`);
console.log(`labelled morphologies: ${annotator.labelled.size}; lemmas: ${annotator.displayLemmas.size}, ${annotator.unmarkedLemmas} ` +
  `without a Frieze headword form; with a dictionary entry: ${records.size} (Lewis and Short ${annotator.lewisShort.found}, ` +
  `${annotator.lewisShort.variant} under another headword); concordance lemmas: ${concordance.size}`);
console.log(`inflection tables: ${wiktionary} from Wiktionary, ${edition} of attested forms only`);
