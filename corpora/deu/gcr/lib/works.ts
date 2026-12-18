// The rows of the Conservative Revolution edition's works, from the pinned German source TSVs (data/de/*.tsv): each
// paragraph is checked character for character against the vendored UDPipe 2 CoNLL-U under data/conllu/ and paired
// with the parallel English TSVs under data/en/, original footnotes in data/notes.tsv and the context glosses of
// data/context-glosses.tsv.
import { join } from "node:path";
import { GERMAN } from "../../../../packs/deu/build/reader";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { parseConlluUnit } from "../../../../scripts/core/conllu";
import { esc } from "../../../../scripts/core/html";
import { readPinned } from "../../../../scripts/core/pins";
import { applyContextGlosses, parseContextGlosses, parseSourceTsv, parseTsvMap, type ParagraphRecord } from "../../../../scripts/core/source-tsv";
import type { Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import type { Words } from "../../../../scripts/core/udpipe-reader";
import { DATA } from "../fetch";
import { CONLLU_SHA, SOURCE_SHA, WORK_SLUGS } from "../sources";

export async function gcrWorks(words: Words): Promise<Work[]> {
  const noteTranslations = parseTsvMap(await Bun.file(join(DATA, "notes.tsv")).text(), "data/notes.tsv");
  const contextGlosses = parseContextGlosses(await Bun.file(join(DATA, "context-glosses.tsv")).text(), "data/context-glosses.tsv");
  const usedNotes = new Set<string>();

  const works: Work[] = [];
  for (const slug of WORK_SLUGS) {
    const deText = await readPinned(join(DATA, "de", `${slug}.tsv`), SOURCE_SHA[slug]!, `data/de/${slug}.tsv`);
    const parsedSrc = parseSourceTsv(deText, `data/de/${slug}.tsv`);
    const conlluText = await readPinned(join(DATA, "conllu", `${slug}.conllu`), CONLLU_SHA[slug]!, `data/conllu/${slug}.conllu`);
    const conlluPars = parseConlluUnit(conlluText, slug, GERMAN.model);
    if (conlluPars.length !== parsedSrc.paragraphs.length) {
      throw new Error(`${slug}: CoNLL-U has ${conlluPars.length} paragraphs, source has ${parsedSrc.paragraphs.length}`);
    }
    const enMap = parseTsvMap(await Bun.file(join(DATA, "en", `${slug}.tsv`)).text(), `data/en/${slug}.tsv`);
    if (enMap.size !== parsedSrc.paragraphs.length) {
      throw new Error(`${slug}: English TSV has ${enMap.size} paragraphs, source has ${parsedSrc.paragraphs.length}`);
    }

    const table = new AnalysisTable();
    const rows: Row[] = [];
    const workNotes: Record<string, string> = {};

    const parByNum = new Map(conlluPars.map((p) => [p.par, p]));

    const pushParagraphs = (rowId: string, group: ParagraphRecord[]) => {
      const deUnits: SourceUnit[] = [];
      const enUnits: TextUnit[] = [];
      for (let j = 0; j < group.length; j++) {
        const rec = group[j]!;
        const cPar = parByNum.get(rec.par);
        if (!cPar) throw new Error(`${slug}: missing CoNLL-U paragraph ${rec.par}`);
        if (rec.text !== cPar.text) {
          throw new Error(`${slug} par ${rec.par}: CoNLL-U text differs from source TSV`);
        }
        const enText = enMap.get(String(rec.par));
        if (!enText) throw new Error(`${slug}: missing English translation for paragraph ${rec.par}`);

        const noteKeys: string[] = [];
        for (const nid of rec.noteIds) {
          const enNote = noteTranslations.get(nid);
          if (!enNote) throw new Error(`${slug} par ${rec.par}: missing note "${nid}" in data/notes.tsv`);
          usedNotes.add(nid);
          workNotes[nid] = `<p>${esc(enNote)}</p>`;
          noteKeys.push(nid);
        }
        const trKey = `${slug}:${rec.par}`;
        const trNote = noteTranslations.get(trKey);
        if (trNote) {
          const nid = `tr-${slug}-${rec.par}`;
          usedNotes.add(trKey);
          workNotes[nid] = `<p>${esc(trNote)}</p>`;
          noteKeys.push(nid);
        }

        const pieces = words.pieces(cPar.sentences, table);
        const glossKey = `${slug}:${rec.par}`;
        const glosses = contextGlosses.get(glossKey);
        if (glosses) {
          applyContextGlosses(pieces, glosses, glossKey);
          contextGlosses.delete(glossKey);
        }
        const suffix = group.length > 1 ? `-${j + 1}` : "";
        deUnits.push({ key: `de-${rowId}${suffix}`, kind: "prose", lines: [pieces] });
        enUnits.push({
          key: `en-${rowId}${suffix}`,
          kind: "prose",
          lines: [enText],
          ...(noteKeys.length ? { notes: noteKeys } : {}),
        });
      }
      rows.push({ id: rowId, sides: { de: deUnits, en: enUnits } });
    };

    let pendingRowId: string | undefined;
    let pendingGroup: ParagraphRecord[] = [];
    const flush = () => {
      if (pendingRowId !== undefined && pendingGroup.length) {
        pushParagraphs(pendingRowId, pendingGroup);
      }
      pendingRowId = undefined;
      pendingGroup = [];
    };

    for (const rec of parsedSrc.records) {
      if (rec.kind === "head") {
        flush();
        const deHead: SourceUnit = { key: `de-${rec.id}`, kind: "head", lines: [[rec.de]] };
        const enHead: TextUnit = { key: `en-${rec.id}`, kind: "head", lines: [rec.en] };
        rows.push({ id: rec.id, sides: { de: [deHead], en: [enHead] } });
      } else {
        if (pendingRowId !== undefined && pendingRowId !== rec.rowId) flush();
        pendingRowId = rec.rowId;
        pendingGroup.push(rec);
      }
    }
    flush();

    works.push({ slug, rows, analyses: table.list, notes: workNotes });
  }

  const unusedNotes = [...noteTranslations.keys()].filter((k) => !usedNotes.has(k));
  if (unusedNotes.length) throw new Error(`Unused notes in data/notes.tsv: ${unusedNotes.join(", ")}`);
  if (contextGlosses.size) throw new Error(`Unknown context-gloss paragraphs: ${[...contextGlosses.keys()].join(", ")}`);
  return works;
}
