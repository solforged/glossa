// Builds the Persian reader (Shahnameh and House of Wisdom) into generated/persian/.
// Run `READER=persian bun run fetch` first.
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import { mergeDictRecords } from "../../../scripts/core/pack";
import { build as buildShahnameh } from "./shahnameh/build";
import { site } from "./site";
import { build as buildPersianWisdom } from "./wisdom/build";

const [shah, wisdom] = [await buildShahnameh(), await buildPersianWisdom()];
const works = [...shah.works, ...wisdom.works];
if (site.works.map((w) => w.slug).join() !== works.map((w) => w.slug).join()) {
  throw new Error("The site lists other works than those built");
}
mergeDictRecords(shah.records, wisdom.dict);

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const work of works) {
  await outputs.writeWork(work);
  console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
}
await outputs.writeShards("lex", shah.records);
await concordance.write(outputs, (lemma, morph) => shah.glossFor(lemma, morph) || wisdom.glosses.get(lemma) || "");
for (const line of [...shah.summary, ...wisdom.summary]) console.log(line);
console.log(`dictionary records: ${shah.records.size}; concordance lemmas: ${concordance.size}`);
