import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { FRENCH } from "../../../../packs/fra/build/reader";
import { parseConlluUnit } from "../../../../scripts/core/conllu";
import { hasReadable, readTextSync } from "../../../../scripts/core/pins";
import { parseSourceTsv, parseTsvMap } from "../../../../scripts/core/source-tsv";
import { NOTE_MARK } from "./lib/works";
import { WORK_SLUGS } from "./sources";

const DATA = join(import.meta.dir, "data");
const HAS_CONLLU = WORK_SLUGS.some((slug) => hasReadable(join(DATA, "conllu", `${slug}.conllu`)));

describe("sorel corpus integrity", () => {
  test.skipIf(!HAS_CONLLU)("every work aligns French TSV, CoNLL-U, English TSV, and bilingual footnotes", () => {
    for (const slug of WORK_SLUGS) {
      const source = parseSourceTsv(readFileSync(join(DATA, "fr", `${slug}.tsv`), "utf8"), `data/fr/${slug}.tsv`);
      const conllu = parseConlluUnit(readTextSync(join(DATA, "conllu", `${slug}.conllu`)), slug, FRENCH.model);
      const english = parseTsvMap(readFileSync(join(DATA, "en", `${slug}.tsv`), "utf8"), `data/en/${slug}.tsv`);

      expect(conllu).toHaveLength(source.paragraphs.length);
      expect(english.size).toBe(source.paragraphs.length);

      const notesPath = join(DATA, "notes", `${slug}.tsv`);
      const notes = existsSync(notesPath)
        ? parseTsvMap(readFileSync(notesPath, "utf8"), `data/notes/${slug}.tsv`)
        : new Map<string, string>();
      const seenNotes: string[] = [];

      for (const [i, rec] of source.paragraphs.entries()) {
        expect(conllu[i]!.text).toBe(rec.text);
        const en = english.get(String(rec.par))!;
        expect(en).toBeTruthy();
        const marked = [...en.matchAll(NOTE_MARK)].map((m) => m[1]!);
        expect(marked).toEqual(rec.noteIds);
        for (const nid of rec.noteIds) {
          const val = notes.get(nid);
          expect(val).toBeTruthy();
          expect(val!.split("\t")).toHaveLength(2);
          seenNotes.push(nid);
        }
      }
      expect(seenNotes).toHaveLength(notes.size);
    }
  });
});
