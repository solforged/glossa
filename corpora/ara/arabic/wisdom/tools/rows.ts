// Writes the source lines of the Arabic House of Wisdom works as rows for the Arabic shelf's tagger
// (../../muqaddimah/tools), a unit per work and a row per line:
//
//   bun corpora/ara/arabic/wisdom/tools/rows.ts > /tmp/wisdom-rows.json
//   CAMELTOOLS_DATA=.cache/camel/data .cache/camel/venv/bin/python corpora/ara/arabic/muqaddimah/tools/camel_run.py \
//     --rows /tmp/wisdom-rows.json --raw /tmp/wisdom-raw.json
//   python3 corpora/ara/arabic/muqaddimah/tools/annotate.py --raw /tmp/wisdom-raw.json --out /tmp/wisdom-conllu
//
// annotate.py then reports the shelf's patch entries as unused, which belong to the full run; the files are written all
// the same, under /tmp/wisdom-conllu/wisdom/. The files in ../data/conllu are that output corrected by hand: copy a
// reviewed file over and put its SHA-256 in ../sources.ts.
import { join } from "node:path";
import { loadEditions, sourceLines } from "../../../../wisdom/build";
import { site } from "../site";
import { PINS } from "../sources";

const editions = await loadEditions(join(import.meta.dir, ".."), PINS);
const units = await Promise.all(site.works.map(async ({ slug }) => ({
  text: "wisdom", id: slug, work: slug,
  rows: (await sourceLines(slug, "ar", editions)).map((text, i) => ({ pid: `${slug}-${i + 1}`, kind: "prose", text })),
})));
console.log(JSON.stringify({ units }));
