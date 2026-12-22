// Builds the Ancient Greek reader into generated/greek/. Run `READER=greek bun run fetch` first.
//
// Each collection's build (corpora/grc/greek/<collection>/build.ts) reads its own texts and annotation and gives its works
// and the tokens of each lemma. The collections then share one dictionary lookup (Autenrieth's Homeric Dictionary for
// Homer's words, the Middle Liddell, the LSJ), one set of inflection tables (Wiktionary's, from the extract kept in
// data/, with the forms the texts attest), one concordance and one search index.
import { pack as greek } from "../../../packs/grc";
import { lookUpLemmas } from "../../../packs/grc/build/lookup";
import { lxxHeadwords } from "../../../packs/grc/build/lxxmorph";
import { ParadigmBuilder } from "../../../packs/grc/build/paradigms";
import { LSJ_PARTS, lsjFile } from "../../../packs/grc/build/sources";
import { identification, nameArticles } from "../../../scripts/core/names";
import { parseMorph } from "../../../src/lib/morph";
import { parseExtract, readWiktionary } from "../../../packs/grc/build/wiktionary";
import type { GreekParadigm } from "../../../packs/grc/paradigm";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import { sourceUnits, type Work } from "../../../scripts/core/types";
import { COLLECTIONS } from "./collections";
import { cached, labelled, mended } from "./common";
import { ENGLISH_SLIPS } from "./english-slips";
import { NAMES } from "./names";
import { site } from "./site";

/**
 * Share of tokens whose lemma must have a dictionary entry. Names may have none: most of Pindar's victors, their kin
 * and cities are in no dictionary.
 */
const MIN_COVERAGE = 0.99;
/** Every name used this often has a line in names.ts. */
const MIN_NAME_TOKENS = 15;

const works: Work[] = [];
const lemmaTokens = new Map<string, number>();
const noEntry: Record<string, string> = {};
const summaries: string[] = [];
let homeric: ReadonlyMap<string, number> = new Map();
for (const { id, build } of COLLECTIONS) {
  const built = await build();
  works.push(...built.works);
  for (const [lemma, n] of built.lemmaTokens) lemmaTokens.set(lemma, (lemmaTokens.get(lemma) ?? 0) + n);
  Object.assign(noEntry, built.noEntry);
  if (id === "homer") homeric = built.lemmaTokens;
  summaries.push(`${id}:`, ...built.summary);
}
const unread = Object.keys(ENGLISH_SLIPS).filter((path) => !mended.has(path));
if (unread.length) throw new Error(`ENGLISH_SLIPS of files no build reads: ${unread.join(", ")}`);
if (site.works.map((w) => w.slug).join() !== works.map((w) => w.slug).join()) throw new Error("The site lists other works than those built");

const { records, glosses, summary: lookupSummary } = await lookUpLemmas({
  lemmaTokens, read: cached(), noEntry, minCoverage: MIN_COVERAGE, names: true, homeric,
  // GLAUx gives a substantive or an adverb as its own lemma where the dictionaries have it under the adjective (ποτόν,
  // οἷον, ὀρεινή), and keeps Ionic -η where they head the word in -α (σμύρνη).
  related: (lemma) => /^\p{Ll}/u.test(lemma)
    ? [...lxxHeadwords(lemma), ...lemma.endsWith("η") ? [`${lemma.slice(0, -1)}α`] : []]
    : [],
  files: { autenrieth: "autenrieth.xml", liddell: "middle-liddell.xml", lsj: lsjFile, lsjParts: LSJ_PARTS },
});
for (const [key, articles] of nameArticles(NAMES, works, "grc", greek.fold, MIN_NAME_TOKENS)) {
  const hit = records.get(key) ?? { entries: {} };
  hit.entries.names = articles;
  records.set(key, hit);
}

const concordance = new Concordance(site.sides);
const outputs = new Outputs(site.id);
await outputs.reset();
const paradigms = new ParadigmBuilder();
for (const work of works) {
  for (const analysis of work.analyses) paradigms.use(analysis);
  for (const row of work.rows) {
    for (const unit of sourceUnits(row, "grc")) {
      for (const line of unit.lines) {
        for (const piece of line) if (typeof piece !== "string") paradigms.attest(piece[0], piece[1].map((id) => work.analyses[id]!));
      }
    }
  }
  await outputs.writeWork(work);
  summaries.push(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
}

const tables = new Map<string, GreekParadigm[]>();
for (const paradigm of paradigms.build(parseExtract(await readWiktionary()))) {
  const key = greek.fold(paradigm.lemma);
  tables.set(key, [...tables.get(key) ?? [], paradigm]);
}
const tableCount = (source: GreekParadigm["source"]) => [...tables.values()].flat().filter((p) => p.source === source).length;

await outputs.writeShards("lex", records);
await outputs.writeShards("para", tables);
await concordance.write(outputs, (lemma, morph) =>
  (parseMorph(morph).upos === "PROPN" && Object.hasOwn(NAMES, lemma) ? identification(NAMES[lemma]!) : "") || glosses.get(lemma) || "");
for (const line of summaries) console.log(line);
console.log(`inflection tables: ${tableCount("wiktionary")} from Wiktionary, ${tableCount("edition")} of attested forms only`);
console.log(`labelled morphologies: ${labelled.size}; concordance lemmas: ${concordance.size}`);
for (const line of lookupSummary) console.log(line);
