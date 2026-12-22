// Builds Michelet's Histoire de France into generated/french-history/: the French of the pinned transcriptions, its words
// tagged by UDPipe 2 (tools/tag.ts), beside the draft English and the bilingual notes.
// Run `READER=french-history bun run fetch` first.
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { GLOSSARY } from "../../../packs/fra/build/glossary";
import { FRENCH } from "../../../packs/fra/build/reader";
import type { Work } from "../../../scripts/core/types";
import { buildUdpipeReader, readConllu } from "../../../scripts/core/udpipe-reader";
import { correctPrint, type PrintFixes } from "../print";
import { align, extractNoteCalls } from "./align";
import { extractEndnotes } from "./endnotes";
import { modernKey, repairWord } from "./lemmas";
import { NAMES } from "./names";
import { englishHeadings, site } from "./site";
import { CONLLU_SHA, tomeNumbers } from "./sources";
import { extractVolume, layouts, loadTome } from "./volume";
import { linePieces } from "./words";

const data = join(import.meta.dir, "data");

/** Misprints of the transcriptions, by division and note. */
const PRINT_FIXES: PrintFixes = {
  "michelet-t4-l5-c5 michelet-145": ["Monarchia,II", "Monarchia, II"],
};

await buildUdpipeReader({
  site,
  language: FRENCH,
  glossary: GLOSSARY,
  names: NAMES,
  minCoverage: 0.99,
  repair: repairWord,
  lookupKeys: (key) => [modernKey(key), key].filter((k): k is string => k !== undefined),
  works: async (words) => {
    const dataFiles = (await readdir(data)).filter(file => file.endsWith(".json"));
    const works: Work[] = [];
    for (const tome of tomeNumbers) {
      const $ = await loadTome(tome);
      const volume = extractVolume($, tome);
      const frenchNotes = extractEndnotes($, tome);
      const noteCount = layouts[tome].notes;
      if (frenchNotes.size !== noteCount) throw new Error(`Tome ${tome}: expected ${noteCount} French endnotes, found ${frenchNotes.size}`);
      for (let n = 1; n <= noteCount; n++) {
        if (!frenchNotes.has(String(n))) throw new Error(`Tome ${tome}: missing French endnote ${n}`);
      }

      const unit = `michelet-t${tome}` as const;
      const paragraphs = await readConllu(FRENCH, unit, join(data, "conllu", `${unit}.conllu`), CONLLU_SHA[unit]);
      const tagged = new Map(paragraphs.map(p => [p.text, p.sentences]));

      // Each tome's slugs, draft files and note file share the prefix michelet-tN-.
      const prefix = `${unit}-`;
      const noteFile = `${prefix}notes.json`;
      const drafts = new Map<string, unknown>(await Promise.all(dataFiles
        .filter(f => f.startsWith(prefix) && f !== noteFile)
        .map(async f => [f.slice(0, -5), await Bun.file(join(data, f)).json()] as const)));
      works.push(...align({
        tome, volume, drafts,
        siteSlugs: site.works.filter(w => w.slug.startsWith(prefix)).map(w => w.slug),
        frenchHeadings: layouts[tome].headings,
        englishHeadings: Object.fromEntries(Object.entries(englishHeadings).filter(([slug]) => slug.startsWith(prefix))),
        noteCalls: extractNoteCalls($, layouts[tome].legacy?.notePrefix), uncalledNotes: layouts[tome].uncalledNotes, frenchNotes,
        englishNotes: dataFiles.includes(noteFile) ? await Bun.file(join(data, noteFile)).text() : "{}",
        pieces: (line, table, annotated) => linePieces(line, tagged, words, table, annotated),
      }));
    }
    if (works.length !== site.works.length) throw new Error(`Site lists ${site.works.length} divisions; built ${works.length}`);
    return correctPrint(works, PRINT_FIXES);
  },
});
