// Writes the source lines of the Persian House of Wisdom works for the Persian tagger (../../shahnameh/tools/tag.py),
// one line of the TSV per source line: its number in the work, "<slug>.<number>" and its text.
//
//   bun corpora/fas/persian/wisdom/tools/lines.ts > /tmp/wisdom-fa.tsv
//   ~/.cache/shahnameh-tools/.venv/bin/python corpora/fas/persian/shahnameh/tools/tag.py /tmp/wisdom-fa.tsv <out dir>
//
// The files in ../data/conllu are that draft corrected by hand (../../shahnameh/data/ANNOTATION.md, with a source line in
// the place of a couplet); copy a reviewed file over and put its SHA-256 in ../sources.ts.
import { sourceLines } from "../../../../wisdom/build";
import { editions } from "../build";
import { site } from "../site";

const all = await editions();
for (const { slug } of site.works) {
  (await sourceLines(slug, "fa", all)).forEach((text, i) => console.log(`${i + 1}\t${slug}.${i + 1}\t${text}`));
}
