// Tags the French of each tome with UDPipe 2 (french-gsd-ud-2.17-251125) into data/conllu/michelet-t<N>.conllu.zst, one
// paragraph per printed line, and prints the SHA-256 pins for sources.ts. Run the reader's fetch first.
// Usage: bun corpora/fra/french-history/tools/tag.ts [tome ...]
import { join } from "node:path";
import { FRENCH } from "../../../../packs/fra/build/reader";
import { tagToFile } from "../../../../scripts/core/udpipe";
import { type Tome, tomeNumbers } from "../sources";
import { loadTome, extractVolume } from "../volume";
import { taggerParagraphs } from "../words";

const chosen = process.argv.slice(2).map(Number) as Tome[];
for (const tome of chosen.length ? chosen : tomeNumbers) {
  const unit = `michelet-t${tome}`;
  const paragraphs = taggerParagraphs(extractVolume(await loadTome(tome), tome));
  await tagToFile(join(import.meta.dir, "..", "data", "conllu", `${unit}.conllu.zst`), unit, paragraphs, FRENCH.model, 4);
}
