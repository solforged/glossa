// Tags Klyuchevsky's lectures with UDPipe 2 and writes data/conllu/<slug>.conllu; pin the printed SHA-256 in sources.ts.
// Usage: bun corpora/rus/klyuchevsky/tools/tag.ts [slug...]
import { tagWikisourceReader } from "../../../../scripts/core/wikisource-reader";
import { KLYUCHEVSKY } from "../corpus";

await tagWikisourceReader(KLYUCHEVSKY, process.argv.slice(2));
