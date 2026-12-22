// The rows of the Marx reader's works, from the pinned German TSVs (data/de/*.tsv, format scripts/core/source-tsv.ts):
// each paragraph is checked character for character against the vendored UDPipe 2 CoNLL-U and paired with the English
// under data/en/ and the footnotes under data/notes/. Consecutive paragraphs of one row id make one row (a thesis of
// several paragraphs, a preface's date and signatures), and a heading stands at the head of the row after it, so the
// outline names each section by its title.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { GERMAN } from "../../../../packs/deu/build/reader";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import { parseConlluUnit } from "../../../../scripts/core/conllu";
import { esc } from "../../../../scripts/core/html";
import { readPinned } from "../../../../scripts/core/pins";
import { parseSourceTsv, parseTsvMap, type HeadingRecord } from "../../../../scripts/core/source-tsv";
import type { Row, SourceUnit, TextUnit, Work } from "../../../../scripts/core/types";
import type { Words } from "../../../../scripts/core/udpipe-reader";
import { DATA } from "../fetch";
import { CONLLU_SHA, SOURCE_SHA, WORK_SLUGS } from "../sources";

/** A note's key, ending in the number the edition prints ("fn7", "p1888fn2"). */
const NOTE_NUMBER = /fn(\d+)$/u;
/** A note call in an English TSV. */
const NOTE_MARK = /\{([a-z0-9]+)\}/gu;
/** A heading id that is a section's own numeral, printed above its title. */
const SECTION_NUMERAL = /^[IVX]+$/u;

const superscript = (digits: string): string => [...digits].map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]).join("");

export async function marxWorks(words: Words): Promise<Work[]> {
  const works: Work[] = [];
  for (const slug of WORK_SLUGS) {
    const label = `data/de/${slug}.tsv`;
    const source = parseSourceTsv(await readPinned(join(DATA, "de", `${slug}.tsv`), SOURCE_SHA[slug], label), label);
    const conlluPath = join(DATA, "conllu", `${slug}.conllu`);
    const conlluText = await readPinned(conlluPath, CONLLU_SHA[slug], `data/conllu/${slug}.conllu`);
    const tagged = new Map(parseConlluUnit(conlluText, slug, GERMAN.model).map((p) => [p.par, p]));
    if (tagged.size !== source.paragraphs.length) {
      throw new Error(`${slug}: CoNLL-U has ${tagged.size} paragraphs, source has ${source.paragraphs.length}`);
    }
    const english = parseTsvMap(await Bun.file(join(DATA, "en", `${slug}.tsv`)).text(), `data/en/${slug}.tsv`);
    if (english.size !== source.paragraphs.length) {
      throw new Error(`${slug}: English has ${english.size} paragraphs, source has ${source.paragraphs.length}`);
    }
    const notesPath = join(DATA, "notes", `${slug}.tsv`);
    const notes = existsSync(notesPath)
      ? parseTsvMap(await Bun.file(notesPath).text(), `data/notes/${slug}.tsv`)
      : new Map<string, string>();

    const workNotes: Record<string, string> = {};
    /** A line of English with its note calls numbered, and the keys of those notes. */
    const translated = (text: string): { lines: string[]; notes?: string[] } => {
      const keys: string[] = [];
      const line = text.replace(NOTE_MARK, (_, key: string) => {
        const [orig, en] = notes.get(key)?.split("\t") ?? [];
        const number = NOTE_NUMBER.exec(key)?.[1];
        if (!orig || !en || !number) throw new Error(`data/notes/${slug}.tsv: missing or malformed note ${key}`);
        if (key in workNotes) throw new Error(`${slug}: note ${key} called twice`);
        workNotes[key] = `<p lang="de">${number}) ${esc(orig)}</p><p>${superscript(number)} ${esc(en)}</p>`;
        keys.push(key);
        return superscript(number);
      });
      return { lines: [line], ...(keys.length ? { notes: keys } : {}) };
    };

    const table = new AnalysisTable();
    const rows: Row[] = [];
    const rowIds = new Set<string>();
    let de: SourceUnit[] = [];
    let en: TextUnit[] = [];
    let headings: HeadingRecord[] = [];
    for (const rec of source.records) {
      if (rec.kind === "head") {
        headings.push(rec);
        continue;
      }
      if (rows.at(-1)?.id !== rec.rowId || headings.length) {
        if (rowIds.has(rec.rowId)) throw new Error(`${slug}: duplicate row ${rec.rowId}`);
        rowIds.add(rec.rowId);
        de = headings.map((h) => ({
          key: `de-h-${h.id}`,
          kind: "head",
          ...(SECTION_NUMERAL.test(h.id) ? { label: h.id } : {}),
          lines: [[h.de]],
        }));
        en = headings.map((h) => ({ key: `en-h-${h.id}`, kind: "head", ...translated(h.en) }));
        headings = [];
        rows.push({ id: rec.rowId, sides: { de, en }, ...(rec.continues ? { continues: true as const } : {}) });
      }
      const par = tagged.get(rec.par);
      const text = english.get(String(rec.par));
      if (par?.text !== rec.text) throw new Error(`${slug} ${rec.rowId}: CoNLL-U text differs from ${label}`);
      if (!text) throw new Error(`${slug}: missing English for paragraph ${rec.par} (${rec.rowId})`);
      const unit = translated(text);
      if ((unit.notes ?? []).join() !== rec.noteIds.join()) {
        throw new Error(`${slug} ${rec.rowId}: English calls notes [${unit.notes ?? []}], source lists [${rec.noteIds}]`);
      }
      de.push({ key: `de-${rec.par}`, kind: "prose", lines: [words.pieces(par.sentences, table)] });
      en.push({ key: `en-${rec.par}`, kind: "prose", ...unit });
    }
    if (headings.length) throw new Error(`${slug}: heading with no paragraph after it`);
    const unused = [...notes.keys()].filter((key) => !(key in workNotes));
    if (unused.length) throw new Error(`${slug}: notes called by no row: ${unused.join(", ")}`);
    works.push({ slug, rows, analyses: table.list, notes: workNotes });
  }
  return works;
}
