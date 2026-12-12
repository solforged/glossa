// Builds the Latin collections with one annotator, lexicon, set of inflection tables and concordance.
import { pack as latin } from "../../../packs/lat";
import { LatinAnnotator } from "../../../packs/lat/build/annotate";
import { parseFrieze } from "../../../packs/lat/build/frieze";
import { laslaWords, type LaslaWord } from "../../../packs/lat/build/lasla";
import { ParadigmBuilder } from "../../../packs/lat/build/paradigms";
import { readWiktionary } from "../../../packs/lat/build/wiktionary";
import type { LatinParadigm } from "../../../packs/lat/paradigm";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import { sourceUnits, type Work } from "../../../scripts/core/types";
import { COLLECTIONS } from "./collections";
import { cached } from "./common";
import { site } from "./site";
import { AENEID_BOOKS, aeneidFile } from "./sources";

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
const annotator = new LatinAnnotator({ aeneid, corpus, frieze: parseFrieze(await read("frieze.xml")) });

const works: Work[] = [];
const summaries: string[] = [];
for (const { id, build } of COLLECTIONS) {
  const built = await build(annotator);
  works.push(...built.works);
  summaries.push(`${id}:`, ...built.summary);
}
if (site.works.length !== works.length || site.works.some((w, i) => w.slug !== works[i]!.slug)) {
  throw new Error("The site lists other works than those built");
}

const records = annotator.records(works.flatMap((work) => work.analyses), await read("lewis-short.xml"));
const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
const paradigms = new ParadigmBuilder();
let printed = 0;
let glossed = 0;
for (const work of works) {
  const { analyses } = work;
  for (const analysis of analyses) paradigms.use(analysis);
  // The parts of a word split across two lines share the same array of analysis ids.
  let surface = "";
  let previous: readonly number[] | undefined;
  for (const row of work.rows) {
    for (const unit of sourceUnits(row, "la")) {
      for (const line of unit.lines) {
        for (const piece of line) {
          if (typeof piece === "string") continue;
          const [part, ids] = piece;
          printed++;
          if (ids.some((id) => records.has(latin.fold(analyses[id]![0])))) glossed++;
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
  await outputs.writeWork(work);
  console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, analyses)));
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
await concordance.write(outputs, annotator.glossFor);
for (const line of summaries) console.log(line);
const { counts } = annotator;
console.log(`words with a dictionary entry: ${(100 * glossed / printed).toFixed(1)}% of ${printed}`);
console.log(`printed words: ${counts.same} as annotated, ${counts.spelling} spelled differently, ${counts.reading} other readings ` +
  `(${counts.candidates} with candidates, ${counts.unanalysed} without); annotation tokens: ${counts.words}`);
console.log(`labelled morphologies: ${annotator.labelled.size}; lemmas: ${annotator.displayLemmas.size}, ${annotator.unmarkedLemmas} ` +
  `without a Frieze headword form; with a dictionary entry: ${records.size} (Lewis and Short ${annotator.lewisShort.found}, ` +
  `${annotator.lewisShort.variant} under another headword); concordance lemmas: ${concordance.size}`);
console.log(`inflection tables: ${wiktionary} from Wiktionary, ${edition} of attested forms only`);
