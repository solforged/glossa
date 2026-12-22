// Builds books of Tibullus' Elegies from Postgate's Latin (Perseus) and LASLA beside the reader's own English
// (lib/translated.ts), each poem a passage aligned to LASLA's tokens of the same poem. LASLA cites the poems as
// "Liber_1,Poema_3,Versus_12", read here as Carmen_ (packs/lat/build/lasla.ts reads numbers). Perseus ends book 3 with
// Domitius Marsus' epitaph on Tibullus ("dm"), which is not Tibullus' and LASLA does not annotate; it is left out. LASLA's
// lines with a letter (2.3.14a–c, and 3.7.112a, which Perseus numbers 112b) are read with the line before them, as
// Catullus' are: each poem is aligned as a whole, so only the poem's lines must match.
import { join } from "node:path";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { laslaWords, readLasla, repairLasla, type LaslaWord } from "../../../../packs/lat/build/lasla";
import { cached, type CollectionBuild } from "../common";
import { buildTranslated, fixMisprints, perseusDivisions, type Passage } from "../lib/translated";
import { tibullus } from "./site";
import { LATIN_FILE, laslaFile, type TibullusBook } from "./sources";

const read = cached("tibullus");

/** Perseus's misprints of Postgate's text, by "book.poem.line": [as printed, as Postgate has it]. */
const TEXT_FIXES: Readonly<Record<string, readonly [string, string]>> = {
  "2.1.85": ["rurba", "turba"],
  // Perseus's tildes are Postgate's daggers about words he holds corrupt.
  "1.6.42": ["~stet procul~", "†stet procul†"],
  "2.4.35": ["fomlam", "formam"],
  "3.4.18": ["cacruleo", "caeruleo"],
  "3.4.58": ["mauultl", "mauult"],
};
const bookOf = (slug: string): TibullusBook => Number(slug.replace("tibullus-", "")) as TibullusBook;

const laslaSource = async (book: TibullusBook): Promise<string> =>
  repairLasla((await read(laslaFile(book))).replace(/,Poema_(\d+),/gu, ",Carmen_$1,")
    .replace(/Versus_(\d+)[a-z]+(?=[|\t])/gu, "Versus_$1")).source;

export async function words(): Promise<LaslaWord[]> {
  return (await Promise.all(tibullus.works.map((info) => laslaSource(bookOf(info.slug))))).flatMap(laslaWords);
}

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const xml = await read(LATIN_FILE);
  const out: CollectionBuild = { works: [], summary: [] };
  const fixed = new Set<string>();
  for (const info of tibullus.works) {
    const book = bookOf(info.slug);
    const source = await laslaSource(book);
    const lasla = readLasla(source);
    const start = xml.indexOf(`<div type="textpart" subtype="book" n="${book}">`);
    const next = xml.indexOf(`<div type="textpart" subtype="book" n="${book + 1}">`);
    if (start < 0) throw new Error(`Tibullus: Perseus has no book ${book}`);
    let used = 0;
    const poems = perseusDivisions(xml.slice(start, next < 0 ? undefined : next), "poem").filter(({ n }) => n !== "dm");
    const passages = poems.map(({ n, lines }): Passage => {
      const numbers = new Set(lines.map((line) => line.n));
      const own = lasla.filter((line) => line.poem === Number.parseInt(n, 10) && numbers.has(line.line));
      if (!own.length) throw new Error(`Tibullus ${book}.${n}: LASLA has no lines of the poem`);
      used += own.length;
      return { prefix: `${book}.${n}`, lines: fixMisprints(`${book}.${n}`, lines, TEXT_FIXES, fixed), tokens: own.flatMap((line) => line.tokens) };
    });
    if (used !== lasla.length) throw new Error(`Tibullus ${book}: ${lasla.length - used} of LASLA's lines are in no poem of Postgate's`);
    const { work, summary } = await buildTranslated({
      info, passages, laslaSource: source, english: join(import.meta.dir, `${info.slug}.en.md`), noteKey: "tr",
    }, annotator);
    out.works.push(work);
    out.summary.push(summary);
  }
  const unfixed = Object.keys(TEXT_FIXES).filter((key) => !fixed.has(key));
  if (unfixed.length) throw new Error(`Tibullus: TEXT_FIXES not used: ${unfixed.join(", ")}`);
  return out;
}
