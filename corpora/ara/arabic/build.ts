// Builds the Arabic reader (Muqaddimah, Ifāda, Futūḥ Miṣr, and House of Wisdom) into generated/arabic/.
// Run `READER=arabic bun run fetch` first.
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import { build as buildMuqaddimah, dictionary, loadAnnotator } from "./muqaddimah/build";
import { site } from "./site";
import { build as buildArabicWisdom } from "./wisdom/build";

const annotator = await loadAnnotator();
const muq = await buildMuqaddimah(annotator);
const wisdom = await buildArabicWisdom(annotator);
const lexicon = dictionary(annotator);
const works = [...muq.works, ...wisdom.works];
if (site.works.map((w) => w.slug).join() !== works.map((w) => w.slug).join()) {
  throw new Error("The site lists other works than those built");
}

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const work of works) {
  await outputs.writeWork(work);
  console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
}
await outputs.writeShards("lex", lexicon.records);
await concordance.write(outputs, (lemma, morph) => lexicon.glossFor(lemma, morph) || wisdom.glosses.get(lemma) || "");
for (const line of [...muq.summary, ...wisdom.summary, ...lexicon.summary]) console.log(line);
console.log(`concordance lemmas: ${concordance.size}`);
