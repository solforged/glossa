// Builds the twenty landmark Zhanguoce stratagems for the Classical Chinese reader (corpora/lzh/chinese/build.ts): the
// treebank's text, clause by clause without added punctuation, grouped into rows by lib/rows.ts, beside a new
// AI-assisted English translation (data/en/) and the translator's notes (data/notes.tsv).
import { exists } from "node:fs/promises";
import { join } from "node:path";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import { noteHtml, readNotesMap, readTsvMap } from "../../../../packs/lzh/build/stanza";
import { parseKyotoDocs } from "../../../../packs/lzh/build/kyoto";
import type { LemmaState } from "../../../../packs/lzh/build/state";
import { cached, type CollectionBuild, KYOTO_FILE } from "../common";
import { segmentStratagem } from "./lib/rows";
import { STRATAGEMS } from "./sources";
import { markSenses } from "../senses";

const DATA = join(import.meta.dir, "data");

export async function build(state: LemmaState): Promise<CollectionBuild> {
  const docById = new Map(parseKyotoDocs(await cached("zhanguoce")(KYOTO_FILE)).map((d) => [d.id, d]));

  const notesPath = join(DATA, "notes.tsv");
  const allNotes = (await exists(notesPath)) ? readNotesMap(await Bun.file(notesPath).text(), "data/notes.tsv") : new Map<string, string[]>();
  const usedNoteKeys = new Set<string>();

  const works: Work[] = [];
  for (const strat of STRATAGEMS) {
    const doc = docById.get(strat.kyotoDoc);
    if (!doc) throw new Error(`zhanguoce: missing Kyoto document ${strat.kyotoDoc}`);
    markSenses(strat.slug, doc.tokens);
    const segs = segmentStratagem(doc);
    const english = readTsvMap(await Bun.file(join(DATA, "en", `${strat.slug}.tsv`)).text(), `data/en/${strat.slug}.tsv`);
    if (english.size !== segs.length) {
      throw new Error(`${strat.slug}: data/en/${strat.slug}.tsv has ${english.size} rows, expected ${segs.length}`);
    }

    const table = new AnalysisTable();
    const rows: Row[] = [];
    const workNotes: Record<string, string> = {};

    for (const seg of segs) {
      const rowId = `${strat.slug}.${seg.index}`;
      const enText = english.get(rowId);
      if (!enText) throw new Error(`${strat.slug}: missing English for ${rowId}`);

      const noteKeys = (allNotes.get(rowId) ?? []).map((note, idx) => {
        usedNoteKeys.add(rowId);
        const key = `${rowId}-n${idx + 1}`;
        workNotes[key] = `<p>${noteHtml(note)}</p>`;
        return key;
      });

      const lines: Piece[][] = seg.sentences.map((sent) => sent.tokens.map((tok) => state.word(tok.form, tok, table)));
      const src: SourceUnit = { key: `kyoto-${strat.number}.${seg.index}`, kind: "stanza", label: String(seg.index), lines };
      const en: TextUnit = {
        key: `en-${strat.number}.${seg.index}`,
        kind: "prose",
        lines: [enText],
        ...(noteKeys.length ? { notes: noteKeys } : {}),
      };
      rows.push({ id: String(seg.index), sides: { lzh: [src], en: [en] } });
    }
    works.push({ slug: strat.slug, rows, analyses: table.list, notes: workNotes });
  }

  const orphanNotes = [...allNotes.keys()].filter((k) => !usedNoteKeys.has(k));
  if (orphanNotes.length) throw new Error(`Unused note keys in zhanguoce/data/notes.tsv: ${orphanNotes.join(", ")}`);
  return { works, summary: [] };
}
