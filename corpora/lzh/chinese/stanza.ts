// Builds a Stanza collection of the Classical Chinese reader: the Daodejing, the Zhuangzi and the Han Feizi. The text
// is Chinese Wikisource's, cut into rows by the collection's own parser (<collection>/lib/wikisource.ts); Stanza's
// lzh model (kyoto_nocharlm) tagged each work's sentences, vendored as CoNLL-U in <collection>/data/conllu/; the English
// is a new AI-assisted translation (data/en/), with the translator's notes (data/notes.tsv).
import { exists } from "node:fs/promises";
import { join } from "node:path";
import { AnalysisTable } from "../../../scripts/core/analyses";
import type { Row, SourceUnit, TextUnit, Work } from "../../../scripts/core/types";
import type { LemmaState } from "../../../packs/lzh/build/state";
import { noteHtml, parseChapterConllu, readNotesMap, readTsvMap, rowPieces, type TextRow } from "../../../packs/lzh/build/stanza";
import type { CollectionBuild } from "./common";
import { cutWords, joinNames, markSenses } from "./senses";

export interface StanzaCollection {
  id: string;
  /** The slugs of its works, in order. */
  works: readonly string[];
  /** A work's rows as the edition gives them: one per chapter or paragraph, numbered from 1. */
  rows: (slug: string) => Promise<readonly TextRow[]>;
}

export async function buildStanza({ id, works: slugs, rows: editionRows }: StanzaCollection, state: LemmaState): Promise<CollectionBuild> {
  const data = join(import.meta.dir, id, "data");
  const notesPath = join(data, "notes.tsv");
  const allNotes = (await exists(notesPath)) ? readNotesMap(await Bun.file(notesPath).text(), "data/notes.tsv") : new Map<string, string[]>();
  const usedNoteKeys = new Set<string>();

  const works: Work[] = [];
  for (const slug of slugs) {
    const edition = await editionRows(slug);
    const taggedRows = parseChapterConllu(await Bun.file(join(data, "conllu", `${slug}.conllu`)).text(), slug);
    const english = readTsvMap(await Bun.file(join(data, "en", `${slug}.tsv`)).text(), `data/en/${slug}.tsv`);
    if (taggedRows.length !== edition.length) {
      throw new Error(`${slug}: CoNLL-U has ${taggedRows.length} rows, the Wikisource parser produced ${edition.length}`);
    }
    if (english.size !== edition.length) throw new Error(`${slug}: data/en/${slug}.tsv has ${english.size} rows, expected ${edition.length}`);
    for (const row of taggedRows) {
      for (const sentence of row.sentences) {
        cutWords(sentence.tokens);
        joinNames(slug, sentence.tokens);
      }
    }
    markSenses(slug, taggedRows.flatMap((row) => row.sentences.flatMap((sentence) => sentence.tokens)));

    const table = new AnalysisTable();
    const rows: Row[] = [];
    const workNotes: Record<string, string> = {};
    for (const [i, src] of edition.entries()) {
      const tagged = taggedRows[i]!;
      if (tagged.row !== src.index) throw new Error(`${slug}: CoNLL-U row ${tagged.row} does not match row ${src.index}`);
      if (tagged.text !== src.text) throw new Error(`${slug}.${src.index}: CoNLL-U text differs from Wikisource`);
      if (tagged.continues !== src.continues) throw new Error(`${slug}.${src.index}: CoNLL-U # continues differs from Wikisource parser`);
      const rowId = `${slug}.${src.index}`;
      const enText = english.get(rowId);
      if (!enText) throw new Error(`${slug}: missing English translation for ${rowId}`);

      const noteKeys = (allNotes.get(rowId) ?? []).map((note, idx) => {
        usedNoteKeys.add(rowId);
        const key = `${rowId}-n${idx + 1}`;
        workNotes[key] = `<p>${noteHtml(note)}</p>`;
        return key;
      });

      const sourceUnit: SourceUnit = { key: `lzh-${src.index}`, kind: "prose", lines: [rowPieces(state, tagged, table)] };
      const enUnit: TextUnit = { key: `en-${src.index}`, kind: "prose", lines: [enText], ...(noteKeys.length ? { notes: noteKeys } : {}) };
      rows.push({
        id: String(src.index),
        ...(src.continues ? { continues: true as const } : {}),
        sides: { lzh: [sourceUnit], en: [enUnit] },
      });
    }
    works.push({ slug, rows, analyses: table.list, notes: workNotes });
  }

  const orphanNotes = [...allNotes.keys()].filter((k) => !usedNoteKeys.has(k));
  if (orphanNotes.length) throw new Error(`Unused note keys in ${id}/data/notes.tsv: ${orphanNotes.join(", ")}`);
  return { works, summary: [] };
}
