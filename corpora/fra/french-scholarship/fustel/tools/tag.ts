// Tags data/fr/<slug>.tsv with UDPipe 2 (french-gsd-ud-2.17-251125) into data/conllu/<slug>.conllu
// and prints the SHA-256 pins for sources.ts. Usage: bun corpora/fustel/tools/tag.ts [slug ...]
import { join } from "node:path";
import { FRENCH } from "../../../../../packs/fra/build/reader";
import { tagSourceTsvs } from "../../../../../scripts/core/udpipe";
import { WORK_SLUGS } from "../sources";

const DATA = join(import.meta.dir, "..", "data");
const chosen = process.argv.slice(2);
const slugs = chosen.length ? chosen : [...WORK_SLUGS];
await tagSourceTsvs(DATA, slugs, FRENCH.model, "fr");
