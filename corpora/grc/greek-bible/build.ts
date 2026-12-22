// Builds the Greek Bible reader into generated/greek-bible/. Run `READER=greek-bible bun run fetch` first.
//
// Each collection's build (corpora/grc/greek-bible/<collection>/build.ts) reads its own texts and annotation, gives its
// works, and looks its lemmas up in the dictionaries under its own policy. The collections then share one set of
// inflection tables, which attest the forms of both Testaments (packs/grc/build/paradigms.ts), one dictionary record
// for each lemma both have (packs/grc/build/lookup.ts), one concordance and one lexicon.
import { pack as greek } from "../../../packs/grc";
import { mergeLookups } from "../../../packs/grc/build/lookup";
import { ParadigmBuilder } from "../../../packs/grc/build/paradigms";
import { parseExtract, readWiktionary } from "../../../packs/grc/build/wiktionary";
import type { GreekParadigm } from "../../../packs/grc/paradigm";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import type { BibleState } from "./common";
import * as newTestament from "./new-testament/build";
import * as septuagint from "./septuagint/build";
import { site } from "./site";

const state: BibleState = { labelled: new Set(), paradigms: new ParadigmBuilder() };
// The New Testament first: its names, accented, are how the Septuagint's are spelled.
const nt = await newTestament.build(state);
const lxx = await septuagint.build(state, nt.names);
const works = [...lxx.works, ...nt.works];
if (site.works.map((w) => w.slug).join() !== works.map((w) => w.slug).join()) throw new Error("The site lists other works than those built");
// Where both Testaments have a lemma, the New Testament's Dodson entries and gloss come first (mergeLookups).
const { records, glosses } = mergeLookups(nt.lookups, lxx.lookups);

const tables = new Map<string, GreekParadigm[]>();
for (const paradigm of state.paradigms.build(parseExtract(await readWiktionary()))) {
  const key = greek.fold(paradigm.lemma);
  tables.set(key, [...tables.get(key) ?? [], paradigm]);
}
const tableCount = (source: GreekParadigm["source"]) => [...tables.values()].flat().filter((p) => p.source === source).length;

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const work of works) {
  await outputs.writeWork(work);
  console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
}
await outputs.writeShards("lex", records);
await outputs.writeShards("para", tables);
await concordance.write(outputs, (lemma) => glosses.get(lemma) ?? "");
for (const [id, { lookups, summary }] of [["septuagint", lxx], ["new-testament", nt]] as const) {
  for (const line of [...lookups.summary, ...summary]) console.log(`${id}: ${line}`);
}
console.log(`inflection tables: ${tableCount("wiktionary")} from Wiktionary, ${tableCount("edition")} of attested forms only; ` +
  `labelled morphologies: ${state.labelled.size}; concordance lemmas: ${concordance.size}`);
