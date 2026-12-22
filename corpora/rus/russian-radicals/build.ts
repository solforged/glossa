// Builds the Russian Radical Thought reader into generated/russian-radicals/. Run `READER=russian-radicals bun run fetch`
// first.
//
// Each collection (corpora/rus/russian-radicals/collections.ts) makes its own works, repairing UDPipe's lemmas as its texts
// need; the reader then looks every lemma up once in Wiktionary's Russian extract and the collections' glossaries,
// and writes one set of dictionary shards and one lexicon.
import { join } from "node:path";
import { RUSSIAN } from "../../../packs/rus/build/reader";
import { readGlossaryJsonl } from "../../../scripts/core/glossary";
import type { Work } from "../../../scripts/core/types";
import { buildUdpipeReader } from "../../../scripts/core/udpipe-reader";
import { COLLECTIONS } from "./collections";
import { site } from "./site";

await buildUdpipeReader({
  site,
  language: RUSSIAN,
  glossary: [
    ...COLLECTIONS.flatMap((c) => c.glossary),
    // The names and the words of all three collections that Wiktionary does not gloss.
    ...readGlossaryJsonl(join(import.meta.dir, "glossary.jsonl")),
  ],
  minCoverage: 0.94,
  works: async (words) => {
    const works: Work[] = [];
    for (const collection of COLLECTIONS) works.push(...await collection.works(words));
    if (site.works.map((w) => w.slug).join() !== works.map((w) => w.slug).join()) throw new Error("The site lists other works than those built");
    return works;
  },
});
