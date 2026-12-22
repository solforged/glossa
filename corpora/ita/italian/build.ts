// Builds the Italian Classics reader into generated/italian/. Run `READER=italian bun run fetch` first.
//
// Each collection's build (corpora/ita/italian/<collection>/build.ts) reads its own texts and annotation, gives its works,
// and looks its lemmas up in Wiktionary (the Commedia's names also in Toynbee) under its own extract and coverage
// floor. The collections then share one set of inflection tables, which attest the forms of both and read the
// Wiktionary entries of both, one dictionary record for each lemma both have (common.ts), one concordance and one
// lexicon. glossary.jsonl glosses the words neither dictionary explains: quoted Latin and Provençal, rare forms, numbers.
import { join } from "node:path";
import { parseMorph } from "../../../src/lib/morph";
import { readerTables } from "../../../packs/ita/build/paradigms";
import { Wiktionary } from "../../../packs/ita/build/wiktionary";
import { fold } from "../../../packs/ita/spelling";
import { buildGlossary, glossFor as glossaryGloss, readGlossaryJsonl } from "../../../scripts/core/glossary";
import { identification, nameArticles } from "../../../scripts/core/names";
import { Concordance, Outputs, statsLine } from "../../../scripts/core/outputs";
import { mergeLookups } from "./common";
import * as dante from "./dante/build";
import * as machiavelli from "./machiavelli/build";
import { NAMES } from "./names";
import { site } from "./site";

const parts = [await dante.build(), await machiavelli.build()];
const works = parts.flatMap((part) => part.works);
if (site.works.map((w) => w.slug).join() !== works.map((w) => w.slug).join()) throw new Error("The site lists other works than those built");
const { records, glosses } = mergeLookups(parts.map((part) => part.lookups));

// Who Machiavelli's names are (names.ts). The word class keeps each entry to a name's reading.
for (const [key, articles] of nameArticles(NAMES, parts[1]!.works, "it", fold)) {
  for (const article of articles) article.sections[0]!.classes = ["PROPN"];
  const record = records.get(key) ?? { entries: {} };
  record.entries.names = articles;
  records.set(key, record);
}

const glossary = buildGlossary(readGlossaryJsonl(join(import.meta.dir, "glossary.jsonl")), fold, `${site.id} glossary`);
for (const [key, entry] of glossary) {
  const record = records.get(key) ?? { entries: {} };
  record.entries.glossary = [entry.article];
  records.set(key, record);
}

// A lemma's lexicon gloss follows the word class it mostly has. The Commedia's gloss (Toynbee's for a name he lists)
// comes before Machiavelli's, which fills what it lacks, and the glossary's after both; a name with a line in names.ts
// is identified by it.
const glossFor = (lemma: string, morph: string): string => {
  const { upos } = parseMorph(morph);
  if (upos === "PROPN" && Object.hasOwn(NAMES, lemma)) return identification(NAMES[lemma]!);
  const own = glosses.get(`${lemma} ${upos}`);
  if (own) return own;
  const entry = glossary.get(fold(lemma));
  return entry ? glossaryGloss(entry, upos) : "";
};

// Inflection tables: Wiktionary's entries of both collections' extracts, with the forms the annotation attests in the texts.
const paradigms = readerTables(works, new Wiktionary(parts.map((part) => part.extract).join("\n")));

const outputs = new Outputs(site.id);
await outputs.reset();
const concordance = new Concordance(site.sides);
const reported = new Set(parts.flatMap((part) => [...part.reported]));
for (const work of works) {
  await outputs.writeWork(work);
  const stats = concordance.addWork(work.slug, work.rows, work.analyses);
  if (reported.has(work.slug)) console.log(statsLine(work.slug, work.rows.length, stats));
}
await outputs.writeShards("lex", records);
await outputs.writeShards("para", paradigms.tables);
await concordance.write(outputs, glossFor);
for (const [id, { summary }] of [["dante", parts[0]!], ["machiavelli", parts[1]!]] as const) {
  for (const line of summary) console.log(`${id}: ${line}`);
}
console.log(`dictionary records: ${records.size}; concordance lemmas: ${concordance.size}`);
console.log(`inflection tables: ${paradigms.counts.wiktionary} from Wiktionary, ${paradigms.counts.edition} of attested forms only`);
