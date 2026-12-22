import { strict as assert } from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { GERMAN } from "../../../../packs/deu/build/reader";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { ROOT } from "../../../../scripts/core/outputs";
import { sha256 } from "../../../../scripts/core/pins";
import type { Piece, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { mergeStrings, readConllu, type Words } from "../../../../scripts/core/udpipe-reader";
import { DATA } from "../fetch";
import { CONLLU_SHA } from "../sources";
import { loadVolume, tagText } from "./volume";

/** The leader dots that lead a line of the contents pages to its page number. */
const dropLeaders = (text: string): string => text.replace(/(?:\s*\.){3,}\s*|\s\.\s+(?=\d)/gu, " ");

// The shell caches opened scans like other historical plates. Embedding the entire
// set in the text pack would add 178 MiB to every reader's first passage.
async function facsimile(page: string, path: string): Promise<SourceUnit> {
  const image = readFileSync(path);
  const src = `assets/facsimiles/meyer/${page}.${sha256(image).slice(0, 12)}.webp`;
  const dest = join(ROOT, "app/public", src);
  if (!existsSync(dest)) await Bun.write(dest, image);
  return { key: `scan-${page}`, kind: "figure", label: "Facsimile", lines: [], figure: { src, alt: `Facsimile · ${page}` } };
}

/** One annotated paragraph per block, including the printed notes, running titles and captions. */
export async function meyerWorks(words: Words): Promise<Work[]> {
  const { rows } = loadVolume();
  const tagged = await readConllu(GERMAN, "meyer", join(DATA, "conllu/meyer.conllu"), CONLLU_SHA.meyer);
  assert.equal(tagged.length, rows.length, "Meyer: annotation count differs from page inventory");
  const works: Work[] = [];
  let table: AnalysisTable;
  for (const [i, { slug, id, de, en, type, page, picture }] of rows.entries()) {
    const par = tagged[i]!;
    assert.equal(par.par, i + 1, `Meyer ${id}: wrong paragraph`);
    assert.equal(par.text, tagText(de), `Meyer ${id}: annotation differs from German`);
    let work = works.at(-1);
    if (work?.slug !== slug) {
      table = new AnalysisTable();
      work = { slug, rows: [], notes: {}, analyses: table.list };
      works.push(work);
    }
    const kind = type === "H" ? "head" : "prose";
    const label = type === "N" ? "Note" : type === "F" ? "Fig." : undefined;
    // Restore the original spacing even where the note mark starts a new sentence.
    const line: Piece[] = [];
    let offset = 0;
    for (const { surfaces } of par.sentences) {
      for (const surface of surfaces) {
        if (de[offset] === " ") {
          line.push(" ");
          offset++;
        }
        assert(de.startsWith(surface.form, offset), `Meyer ${id}: token mismatch at ${offset}`);
        line.push(words.surface(surface, table!));
        offset += surface.form.length;
      }
    }
    const contents = slug === "meyer-contents";
    const pieces = mergeStrings(line);
    const source: SourceUnit[] = [{ key: `de-${id}`, kind, label, lines: [contents ? pieces.map((piece) => (typeof piece === "string" ? dropLeaders(piece) : piece)) : pieces] }];
    const translation: TextUnit[] = [{ key: `en-${id}`, kind, label, lines: [contents ? dropLeaders(en) : en] }];
    if (picture) source.push(await facsimile(page, picture));
    work.rows.push({ id, sides: { de: source, en: translation }, ...(type === "C" ? { continues: true } : {}) });
  }
  return works;
}
