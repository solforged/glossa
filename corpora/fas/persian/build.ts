// Builds the Persian reader (Shahnameh and House of Wisdom) into generated/persian/.
// Run `READER=persian bun run fetch` first.
import { join } from "node:path";
import { fold } from "../../../packs/fas/spelling";
import { identification, nameArticles } from "../../../scripts/core/names";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import { parseMorph } from "../../../src/lib/morph";
import { addGlossary } from "../../wisdom/glossary";
import { closeStops } from "../../wisdom/print";
import { build as buildShahnameh } from "./shahnameh/build";
import { Annotator } from "./shahnameh/lib/annotate";
import { NAMES } from "./names";
import { site } from "./site";
import { build as buildPersianWisdom } from "./wisdom/build";

const annotator = new Annotator();
const shah = await buildShahnameh(annotator);
const wisdom = await buildPersianWisdom(annotator);
const lexicon = await annotator.dictionary();
const works = [...shah.works, ...wisdom.works];
closeStops(works, "fa");
if (site.works.map((w) => w.slug).join() !== works.map((w) => w.slug).join()) {
  throw new Error("The site lists other works than those built");
}

const checked = addGlossary(join(import.meta.dir, "data", "glossary.jsonl"), lexicon.records, fold, works.flatMap((work) => work.analyses));

for (const [key, articles] of nameArticles(NAMES, works, "fa", fold)) {
  const hit = lexicon.records.get(key) ?? { entries: {} };
  hit.entries.names = articles;
  lexicon.records.set(key, hit);
}

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
for (const work of works) {
  await outputs.writeWork(work);
  console.log(statsLine(work.slug, work.rows.length, concordance.addWork(work.slug, work.rows, work.analyses)));
}
await outputs.writeShards("lex", lexicon.records);
await concordance.write(outputs, (lemma, morph) =>
  (parseMorph(morph).upos === "PROPN" && Object.hasOwn(NAMES, lemma) ? identification(NAMES[lemma]!) : "") || checked(lemma, morph) || lexicon.glossFor(lemma, morph) || wisdom.glosses.get(lemma) || "");
for (const line of [...shah.summary, ...wisdom.summary, ...lexicon.summary]) console.log(line);
console.log(`concordance lemmas: ${concordance.size}`);
