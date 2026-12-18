// The rows of Mikhailovsky's «Герои и толпа» (1882, Sections I–X), from the pinned Russian Wikisource wikitext: each
// section's paragraphs are checked character for character against the vendored UDPipe 2 CoNLL-U under data/conllu/,
// long paragraphs (>140 Russian words) are cut at sentence ends into balanced reader rows (marked `continues` so WorkPage
// opens only original paragraph starts with ¶), and the rows are paired with data/en/<unit>.tsv and data/notes.tsv.
import { join } from "node:path";
import { RUSSIAN } from "../../../../../packs/rus/build/reader";
import { AnalysisTable } from "../../../../../scripts/core/analyses";
import { chunkSection } from "../../../../../scripts/core/chunks";
import { parseConlluUnit } from "../../../../../scripts/core/conllu";
import { esc } from "../../../../../scripts/core/html";
import { readPinned } from "../../../../../scripts/core/pins";
import { parseTsvMap } from "../../../../../scripts/core/source-tsv";
import type { Row, SourceUnit, TextUnit, Work } from "../../../../../scripts/core/types";
import type { Words } from "../../../../../scripts/core/udpipe-reader";
import { CACHE, CONLLU_SHA, DATA, SOURCES } from "../sources";
import { parseWikiEssay } from "./wiki";

const WORK_PLANS: readonly { slug: string; unit: string; sectionKey: string }[] = Array.from({ length: 10 }, (_, i) => ({
  slug: `geroi-i-tolpa-${i + 1}`,
  unit: `s${i + 1}`,
  sectionKey: String(i + 1),
}));

export async function mikhailovskyWorks(words: Words): Promise<Work[]> {
  const essay = parseWikiEssay(await readPinned(join(CACHE, "geroi-i-tolpa.wiki"), SOURCES["geroi-i-tolpa.wiki"]![1], "geroi-i-tolpa.wiki"));
  const noteTranslations = parseTsvMap(await Bun.file(join(DATA, "notes.tsv")).text(), "data/notes.tsv");
  const usedNotes = new Set<string>();

  const works: Work[] = [];
  for (const plan of WORK_PLANS) {
    const section = essay.sections.find((s) => s.key === plan.sectionKey);
    if (!section) throw new Error(`${plan.slug}: missing Wikisource section "${plan.sectionKey}"`);
    const conlluText = await readPinned(join(DATA, "conllu", `${plan.unit}.conllu`), CONLLU_SHA[plan.unit]!, `data/conllu/${plan.unit}.conllu`);
    const conlluPars = parseConlluUnit(conlluText, plan.unit, RUSSIAN.model);
    if (conlluPars.length !== section.paragraphs.length) {
      throw new Error(`${plan.unit}: CoNLL-U has ${conlluPars.length} paragraphs, source has ${section.paragraphs.length}`);
    }
    for (let i = 0; i < section.paragraphs.length; i++) {
      const srcPar = section.paragraphs[i]!;
      const cPar = conlluPars[i]!;
      if (srcPar.n !== cPar.par) throw new Error(`${plan.unit}: paragraph mismatch source ${srcPar.n} vs CoNLL-U ${cPar.par}`);
      if (srcPar.text !== cPar.text) {
        throw new Error(`${plan.unit} par ${srcPar.n}: CoNLL-U text differs from source`);
      }
    }

    const chunked = chunkSection(conlluPars);
    const enMap = parseTsvMap(await Bun.file(join(DATA, "en", `${plan.unit}.tsv`)).text(), `data/en/${plan.unit}.tsv`);
    if (enMap.size !== chunked.length) {
      throw new Error(`${plan.unit}: English TSV has ${enMap.size} rows, chunked Russian has ${chunked.length}`);
    }

    const table = new AnalysisTable();
    const rows: Row[] = [];
    const workNotes: Record<string, string> = {};

    for (const ch of chunked) {
      const enText = enMap.get(ch.id);
      if (!enText) throw new Error(`${plan.unit}: missing English translation for row ${ch.id}`);

      const noteKeys: string[] = [];
      const lookupKey = `${plan.unit}:${ch.id}`;
      const enNote = noteTranslations.get(lookupKey);
      if (enNote) {
        const nid = `n_${plan.unit}_${ch.id}`;
        usedNotes.add(lookupKey);
        workNotes[nid] = `<p>${esc(enNote)}</p>`;
        noteKeys.push(nid);
      }

      const ru: SourceUnit = { key: `ru-${ch.id}`, kind: "prose", lines: [words.pieces(ch.sentences, table)] };
      const en: TextUnit = {
        key: `en-${ch.id}`,
        kind: "prose",
        lines: [enText],
        ...(noteKeys.length ? { notes: noteKeys } : {}),
      };
      rows.push({
        id: ch.id,
        ...(ch.continues ? { continues: true as const } : {}),
        sides: { ru: [ru], en: [en] },
      });
    }

    works.push({ slug: plan.slug, rows, analyses: table.list, notes: workNotes });
  }

  const unusedNotes = [...noteTranslations.keys()].filter((k) => !usedNotes.has(k));
  if (unusedNotes.length) throw new Error(`Unused notes in data/notes.tsv: ${unusedNotes.join(", ")}`);
  return works;
}
