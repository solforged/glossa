// Tags a section of Empiriomonism or a part of a Tektology chapter with UDPipe 2 (packs/rus/build/udpipe.ts) and
// writes CoNLL-U into corpora/rus/russian-radicals/bogdanov/data/conllu/<unit>.conllu or data/tektology/conllu/<unit>.conllu; pin the
// printed SHA-256 in sources.ts.
// Usage: bun corpora/rus/russian-radicals/bogdanov/tools/tag.ts 1-1-s2 1-2-a-s1 t1-1 (unit ids: empiriomonism.ts, tektology.ts)
import { join } from "node:path";
import { UDPIPE } from "../../../../../packs/rus/build/udpipe";
import { tagToFile } from "../../../../../scripts/core/udpipe";
import { EMPIRIOMONISM_WORKS, loadEssay, unitId as essayUnitId } from "../empiriomonism";
import { DATA } from "../sources";
import { loadChapter, TEKTOLOGY_DATA, TEKTOLOGY_WORKS, unitId } from "../tektology";

const requested = process.argv.slice(2);
if (!requested.length) {
  console.error("Usage: bun corpora/rus/russian-radicals/bogdanov/tools/tag.ts <unit...> (1-1-s2, 1-2-a-s1, t<chapter>-<part>)");
  process.exit(1);
}

/** The unit's numbered paragraphs and the directory its CoNLL-U belongs in. */
async function resolveUnit(unit: string): Promise<{ paragraphs: { n: number; text: string }[]; outDir: string }> {
  for (const work of EMPIRIOMONISM_WORKS) {
    if (!unit.startsWith(`${work.key}-`)) continue;
    const section = (await loadEssay(work)).sections.find((s) => essayUnitId(work, s) === unit);
    if (section) return { paragraphs: section.paragraphs, outDir: join(DATA, "conllu") };
  }
  for (const work of TEKTOLOGY_WORKS) {
    const chapter = await loadChapter(work);
    const part = chapter.parts.findIndex((_, i) => unitId(work, i) === unit);
    if (part < 0) continue;
    const paragraphs = chapter.parts[part]!.flatMap((b) => (b.kind === "par" ? [b] : []));
    return { paragraphs, outDir: join(TEKTOLOGY_DATA, "conllu") };
  }
  throw new Error(`Unknown unit "${unit}"`);
}

for (const unit of requested) {
  const { paragraphs, outDir } = await resolveUnit(unit);
  await tagToFile(join(outDir, `${unit}.conllu.zst`), unit, paragraphs, UDPIPE);
}
