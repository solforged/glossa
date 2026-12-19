// bun corpora/deu/altertum/tools/tag.ts [work...]. Meyer is one unit, numbered by block in the page inventory.
import { join } from "node:path";
import { UDPIPE } from "../../../../packs/deu/build/udpipe";
import { tagSourceTsvs, tagToFile } from "../../../../scripts/core/udpipe";
import { DATA } from "../fetch";
import { loadVolume, tagText } from "../meyer/volume";
import { CONLLU_SHA } from "../sources";

const requested = process.argv.slice(2);
const units = requested.length ? requested : Object.keys(CONLLU_SHA);
await tagSourceTsvs(DATA, units.filter((unit) => unit !== "meyer"), UDPIPE);
if (units.includes("meyer")) {
  const paragraphs = loadVolume().rows.map(({ de }, i) => ({ n: i + 1, text: tagText(de) }));
  await tagToFile(join(DATA, "conllu", "meyer.conllu.zst"), "meyer", paragraphs, UDPIPE);
}
