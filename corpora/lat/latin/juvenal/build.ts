// Builds Juvenal's tenth Satire from Ramsay's Latin (Perseus) and LASLA beside the reader's own English
// (lib/translated.ts): the satire is one passage, aligned to LASLA's tokens of the same satire. LASLA cites the satires
// as "Satura_10,Versus_356", read here as book 10 (packs/lat/build/lasla.ts reads Liber_ and Versus_).
import { join } from "node:path";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { laslaWords, readLasla, repairLasla, type LaslaWord } from "../../../../packs/lat/build/lasla";
import { cached, type CollectionBuild } from "../common";
import { buildTranslated, fixMisprints, perseusDivisions } from "../lib/translated";
import { juvenal } from "./site";
import { LASLA_FILE, LATIN_FILE } from "./sources";

const read = cached("juvenal");
const SATIRE = "10";
/** Perseus's misprints in the satire, by "satire.line": its text and Ramsay's. */
const TEXT_FIXES: Readonly<Record<string, readonly [string, string]>> = {
  "10.20": ["centumque", "contumque"],
  "10.124": ["videnda", "ridenda"],
};

/**
 * LASLA's sentences of the satire, each word cited by "Liber_<satire>,Versus_<line>". Its damaged ranges are repaired
 * from the readings of all sixteen satires, as the tenth never has quando of quandoquidem alone.
 */
async function laslaSource(): Promise<string> {
  const all = await read(LASLA_FILE);
  const own = all.split(/\n(?=# sent_id)/u)
    .filter((block) => !block.startsWith("# sent_id") || block.includes(`CitationHierarchy=Satura_${SATIRE},`));
  return repairLasla(own.join("\n").replace(/CitationHierarchy=Satura_(\d+),/gu, "CitationHierarchy=Liber_$1,"), all).source;
}

export async function words(): Promise<LaslaWord[]> {
  return laslaWords(await laslaSource());
}

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const source = await laslaSource();
  const tokens = readLasla(source).filter((line) => line.book === Number(SATIRE)).flatMap((line) => line.tokens);
  // Perseus writes its <div> tags over several lines; perseusDivisions reads them on one.
  const xml = (await read(LATIN_FILE)).replace(/<div\s[^>]*>/gu, (tag) => tag.replace(/\s+/gu, " "));
  const satire = perseusDivisions(xml, "poem").find((poem) => poem.n === SATIRE);
  if (!satire) throw new Error(`Juvenal: Perseus has no satire ${SATIRE}`);
  const fixed = new Set<string>();
  const lines = fixMisprints(SATIRE, satire.lines, TEXT_FIXES, fixed);
  if (fixed.size !== Object.keys(TEXT_FIXES).length) throw new Error("Juvenal: a TEXT_FIXES entry was not used");
  const { work, summary } = await buildTranslated({
    info: juvenal.works[0]!, passages: [{ prefix: SATIRE, lines, tokens }], laslaSource: source,
    english: join(import.meta.dir, "satire-10.en.md"), noteKey: "tr",
  }, annotator);
  return { works: [work], summary: [summary] };
}
