// Tags Tkachev's works with UDPipe 2 and writes data/conllu/<slug>.conllu; pin the printed SHA-256 in sources.ts.
// Usage: bun corpora/rus/russian-radicals/tkachev/tools/tag.ts [slug...]
import { tagWikisourceReader } from "../../../../../scripts/core/wikisource-reader";
import { TKACHEV } from "../corpus";

await tagWikisourceReader(TKACHEV, process.argv.slice(2));
