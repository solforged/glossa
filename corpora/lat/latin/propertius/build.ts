// Builds the first book of Propertius' Elegies from Mueller's Latin (Perseus) and LASLA beside the reader's own English
// (lib/translated.ts), each poem a passage aligned to LASLA's tokens of the same poem. LASLA cites the poems as
// "Liber_1,Poema_8a,Versus_12", read here as Carmen_ (packs/lat/build/lasla.ts reads numbers): Mueller and LASLA both
// divide the eighth poem into 8a (lines 1–26) and 8b (27–46), so each takes LASLA's lines of poem 8 within its own.
import { join } from "node:path";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { laslaWords, readLasla, repairLasla, type LaslaWord } from "../../../../packs/lat/build/lasla";
import { cached, type CollectionBuild } from "../common";
import { buildTranslated, fixMisprints, perseusDivisions, type Passage } from "../lib/translated";
import { propertius } from "./site";
import { LASLA_FILE, LATIN_FILE } from "./sources";

const read = cached("propertius");
const BOOK = "1";
/**
 * Perseus's transcription (from the Latin Library) drops "sol" from solum and solus, leaving "m" and "s": by
 * "book.poem.line", its text and Mueller's.
 */
const TEXT_FIXES: Readonly<Record<string, readonly [string, string]>> = {
  "1.7.11": [" m placuisse", " solum placuisse"],
  "1.10.13": ["non m vestros", "non solum vestros"],
  "1.12.13": ["longas s cognoscere", "longas solus cognoscere"],
  "1.13.2": ["abrepto s amore", "abrepto solus amore"],
  "1.18.24": ["quae m tacitis", "quae solum tacitis"],
  "1.18.30": ["dicere s aves", "dicere solus aves"],
};
/** LASLA's lines that Perseus's transcription omits, by "poem.line": the last line of 1.2. */
const UNPRINTED: ReadonlySet<string> = new Set(["2.32"]);

const laslaSource = async (): Promise<string> =>
  repairLasla((await read(LASLA_FILE)).replace(/,Poema_(\d+)[ab]?,/gu, ",Carmen_$1,")).source;

export async function words(): Promise<LaslaWord[]> {
  return laslaWords(await laslaSource());
}

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const source = await laslaSource();
  const lasla = readLasla(source);
  const xml = await read(LATIN_FILE);
  const start = xml.indexOf(`<div type="textpart" subtype="book" n="${BOOK}">`);
  const end = xml.indexOf(`<div type="textpart" subtype="book" n="${Number(BOOK) + 1}">`);
  if (start < 0 || end < start) throw new Error(`Propertius: Perseus has no book ${BOOK}`);
  let used = 0;
  const fixed = new Set<string>();
  const passages = perseusDivisions(xml.slice(start, end), "poem").map(({ n, lines }): Passage => {
    const numbers = new Set(lines.map((line) => line.n));
    const own = lasla.filter((line) => line.poem === Number.parseInt(n, 10) && numbers.has(line.line));
    if (!own.length) throw new Error(`Propertius ${BOOK}.${n}: LASLA has no lines of the poem`);
    used += own.length;
    return { prefix: `${BOOK}.${n}`, lines: fixMisprints(`${BOOK}.${n}`, lines, TEXT_FIXES, fixed), tokens: own.flatMap((line) => line.tokens) };
  });
  const unfixed = Object.keys(TEXT_FIXES).filter((key) => !fixed.has(key));
  if (unfixed.length) throw new Error(`Propertius: TEXT_FIXES not used: ${unfixed.join(", ")}`);
  const unprinted = lasla.filter((line) => UNPRINTED.has(`${line.poem}.${line.line}`)).length;
  if (unprinted !== UNPRINTED.size || used + unprinted !== lasla.length) {
    throw new Error(`Propertius: ${lasla.length - used - unprinted} of LASLA's lines are in no poem of Mueller's`);
  }
  const { work, summary } = await buildTranslated({
    info: propertius.works[0]!, passages, laslaSource: source, english: join(import.meta.dir, "elegies-1.en.md"), noteKey: "tr",
  }, annotator);
  return { works: [work], summary: [summary] };
}
