// Tags sections of Mikhailovsky's «Герои и толпа» with UDPipe 2 (packs/rus/build/udpipe.ts) and writes
// pinned CoNLL-U into corpora/rus/russian-radicals/mikhailovsky/data/conllu/<unit>.conllu.
// Usage: bun corpora/rus/russian-radicals/mikhailovsky/tools/tag.ts s1
import { join } from "node:path";
import { UDPIPE } from "../../../../../packs/rus/build/udpipe";
import { tagToFile } from "../../../../../scripts/core/udpipe";
import { parseWikiEssay } from "../lib/wiki";
import { CACHE } from "../sources";

const UNIT_TO_SECTION: Readonly<Record<string, string>> = {
  s1: "1",
  s2: "2",
  s3: "3",
  s4: "4",
  s5: "5",
  s6: "6",
  s7: "7",
  s8: "8",
  s9: "9",
  s10: "10",
};

const requested = process.argv.slice(2);
if (!requested.length) {
  console.error(`Usage: bun corpora/rus/russian-radicals/mikhailovsky/tools/tag.ts <unit...> (${Object.keys(UNIT_TO_SECTION).join(", ")})`);
  process.exit(1);
}

const wikiPath = join(CACHE, "geroi-i-tolpa.wiki");
const essay = parseWikiEssay(await Bun.file(wikiPath).text());
const outDir = join(import.meta.dir, "..", "data", "conllu");

for (const unit of requested) {
  const sectionKey = UNIT_TO_SECTION[unit];
  if (!sectionKey) throw new Error(`Unknown unit "${unit}"`);
  const section = essay.sections.find((s) => s.key === sectionKey);
  if (!section) throw new Error(`Essay has no section "${sectionKey}"`);
  await tagToFile(join(outDir, `${unit}.conllu.zst`), unit, section.paragraphs, UDPIPE);
}
