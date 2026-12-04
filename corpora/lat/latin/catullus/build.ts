// Builds Catullus's Carmina from Merrill's Latin (Perseus) and LASLA beside the reader's own English
// (lib/translated.ts), each poem a passage aligned to LASLA's tokens of the same poem.
//
// LASLA divides some poems otherwise than Merrill: it numbers 2.11–13 as poem 2b, Merrill's 14a as 14b, and 78.7–10
// as 78b; it keeps 68 whole where Merrill prints 68.1–40 and 68a (LASLA's 68.41–160); and it ends with a fragment
// Merrill does not print (117, "hunc lucum tibi dedico"). LASLA_POEMS pairs them.
import { join } from "node:path";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { laslaWords, readLasla, repairLasla, type LaslaWord } from "../../../../packs/lat/build/lasla";
import { cached, type CollectionBuild } from "../common";
import { buildTranslated, fixMisprints, perseusDivisions, type Passage } from "../lib/translated";
import { catullus } from "./site";
import { LASLA_FILE, LATIN_FILE } from "./sources";

const read = cached("catullus");

/** LASLA numbers its second parts of poems "2b"; they are read as poem 1000 + n ("2b" as 1002). */
const SECOND_PART = 1000;

/**
 * LASLA's source with its second parts of poems numbered (Liber_2b as Liber_1002) and its added lines (Versus_58b)
 * read as the line before them, as packs/lat/build/lasla.ts reads only numbers.
 */
const laslaSource = async (): Promise<string> => repairLasla((await read(LASLA_FILE))
  .replace(/Liber_(\d+)b,/gu, (_, n: string) => `Liber_${SECOND_PART + Number(n)},`)
  .replace(/Versus_(\d+)[a-z]+(?=[|\t])/gu, "Versus_$1")).source;

/** Merrill's poems that LASLA numbers otherwise: LASLA's poems and, for 68, its lines [from, to]. */
const LASLA_POEMS: Readonly<Record<string, readonly (readonly [number, number?, number?])[]>> = {
  "2": [[2], [SECOND_PART + 2]],
  "14a": [[SECOND_PART + 14]],
  "58b": [[SECOND_PART + 58]],
  "68": [[68, 1, 40]],
  "68a": [[68, 41, 160]],
  "78": [[78], [SECOND_PART + 78]],
};
/** LASLA's poems Merrill does not print. */
const UNPRINTED: ReadonlySet<number> = new Set([117]);

/** Misprints in Perseus's transcription of Merrill, by "poem.line": [as Perseus has it, as Merrill prints it]. */
const TEXT_FIXES: Readonly<Record<string, readonly [string, string]>> = {
  "45.17": ["Arnor", "Amor"],
  "61.117": ["quac", "quae"],
  "62.27": ["flammma", "flamma"],
  "64.28": ["pulcherrirma", "pulcherrima"],
  "64.135": ["immernor", "immemor"],
  "64.163": ["constemens", "consternens"],
  "64.253": ["arnore", "amore"],
  "66.63": ["temple", "templa"],
  "98.1": ["pose", "pote"],
  "103.3": ["deIectant", "delectant"],
  "110.4": ["facts", "facis"],
};

export async function words(): Promise<LaslaWord[]> {
  return laslaWords(await laslaSource());
}

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const source = await laslaSource();
  const lasla = readLasla(source);
  const used = new Set<number>();
  const fixed = new Set<string>();
  const passages = perseusDivisions(await read(LATIN_FILE), "poem").map(({ n, lines }): Passage => {
    const parts = LASLA_POEMS[n] ?? [[Number(n)]];
    const tokens = parts.flatMap(([poem, from = 1, to = Infinity]) => {
      used.add(poem);
      const poemLines = lasla.filter((line) => line.book === poem && Number(line.line) >= from && Number(line.line) <= to);
      if (!poemLines.length) throw new Error(`Catullus ${n}: LASLA has no poem ${poem}`);
      return poemLines.flatMap((line) => line.tokens);
    });
    return { prefix: n, tokens, lines: fixMisprints(n, lines, TEXT_FIXES, fixed) };
  });
  const unfixed = Object.keys(TEXT_FIXES).filter((key) => !fixed.has(key));
  if (unfixed.length) throw new Error(`Catullus: TEXT_FIXES not used: ${unfixed.join(", ")}`);
  const unused = [...new Set(lasla.map((line) => line.book))].filter((poem) => !used.has(poem) && !UNPRINTED.has(poem));
  if (unused.length) throw new Error(`Catullus: LASLA's poems ${unused.join(", ")} are in no poem of Merrill's`);
  const { work, summary } = await buildTranslated({
    info: catullus.works[0]!, passages, laslaSource: source, english: join(import.meta.dir, "carmina.en.md"), noteKey: "tr",
  }, annotator);
  return { works: [work], summary: [summary] };
}
