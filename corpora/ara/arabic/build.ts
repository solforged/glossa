// Builds the Arabic reader (Muqaddimah, Ifāda, Futūḥ Miṣr, and House of Wisdom) into generated/arabic/.
// Run `READER=arabic bun run fetch` first.
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import { mergeDictRecords } from "../../../scripts/core/pack";
import { build as buildMuqaddimah } from "./muqaddimah/build";
import { site } from "./site";
import { build as buildArabicWisdom } from "./wisdom/build";

const [muq, wisdom] = [await buildMuqaddimah(), await buildArabicWisdom()];
const works = [...muq.works, ...wisdom.works];
if (site.works.map((w) => w.slug).join() !== works.map((w) => w.slug).join()) {
  throw new Error("The site lists other works than those built");
}
mergeDictRecords(muq.records, wisdom.dict);

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const work of works) {
  await outputs.writeWork(work);
  console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
}
await outputs.writeShards("lex", muq.records);
await concordance.write(outputs, (lemma, morph) => muq.glossFor(lemma, morph) || wisdom.glosses.get(lemma) || "");
for (const line of [...muq.summary, ...wisdom.summary]) console.log(line);
console.log(`dictionary records: ${muq.records.size}; concordance lemmas: ${concordance.size}`);
