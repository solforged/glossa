// Tags the Marx reader's German source TSVs (corpora/deu/marx/data/de/<work>.tsv) with UDPipe 2
// (packs/deu/build/udpipe.ts) and writes CoNLL-U to pin into data/conllu/, verifying character-for-character round-trip
// per paragraph.
// Usage: bun corpora/deu/marx/tools/tag.ts [work...]
import { join } from "node:path";
import { UDPIPE } from "../../../../packs/deu/build/udpipe";
import { tagSourceTsvs } from "../../../../scripts/core/udpipe";
import { WORK_SLUGS } from "../sources";

const requested = process.argv.slice(2);
await tagSourceTsvs(join(import.meta.dir, "..", "data"), requested.length ? requested : WORK_SLUGS, UDPIPE);
