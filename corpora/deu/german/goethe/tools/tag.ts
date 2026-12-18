// Tags Goethe's Faust I German paragraphs (aligned from GerDraCor TEI XML) with UDPipe 2 (packs/deu/build/udpipe.ts)
// and writes pinned CoNLL-U into corpora/deu/german/goethe/data/conllu/faust-1.conllu, verifying character-for-character
// round-trip per paragraph.
// Usage: bun corpora/deu/german/goethe/tools/tag.ts
import { join } from "node:path";
import { UDPIPE } from "../../../../../packs/deu/build/udpipe";
import { cacheDir } from "../../../../../scripts/core/fetch";
import { tagToFile } from "../../../../../scripts/core/udpipe";
import { alignFaust1 } from "../lib/faust1";

const CONCURRENCY = 6;

const cache = cacheDir("german");
const deXml = await Bun.file(join(cache, "goethe-faust-1-de.xml")).text();
const enTxt = await Bun.file(join(cache, "goethe-faust-1-taylor.txt")).text();
const plan = alignFaust1(deXml, enTxt);

console.log(`Tagging ${plan.paragraphs.length} German paragraphs of faust-1 with UDPipe 2 (${UDPIPE.name})...`);
await tagToFile(
  join(import.meta.dir, "..", "data", "conllu", "faust-1.conllu.zst"),
  "faust-1",
  plan.paragraphs.map((p) => ({ n: p.par, text: p.text })),
  UDPIPE,
  CONCURRENCY,
);
