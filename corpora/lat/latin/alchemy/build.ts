import { join } from "node:path";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row, Work } from "../../../../scripts/core/types";
import type { CollectionBuild } from "../common";
import { readConllu, type Token } from "../lib/conllu";
import { alchemy } from "./site";

interface Passage {
  id: string;
  en: string;
  note?: string;
  glosses?: Record<string, string>;
}
interface EditionWork {
  slug: string;
  passages: (Passage & { tokens: Token[] })[];
}

let cached: Promise<EditionWork[]> | undefined;

// Each CoNLL-U unit is one citable passage, not necessarily a grammatical sentence.
function edition(): Promise<EditionWork[]> {
  return cached ??= Promise.all(alchemy.works.map(async ({ slug }) => {
    const base = join(import.meta.dir, slug);
    const [latin, english] = await Promise.all([Bun.file(base + ".conllu").text(), Bun.file(base + ".json").json() as Promise<Passage[]>]);
    const units = readConllu(latin).flat();
    if (units.length !== english.length) throw new Error(`${slug}: Latin and English passage counts differ`);
    const ids = new Set<string>();
    const passages = units.map(({ id, tokens }, i) => {
      const facing = english[i]!;
      if (id !== facing.id || ids.has(id) || !facing.en.trim()) throw new Error(`${slug}: unmatched or repeated passage ${id}`);
      ids.add(id);
      return { ...facing, tokens };
    });
    return { slug, passages };
  }));
}

export const words = async () => (await edition()).flatMap(({ passages }) => passages.flatMap(({ tokens }) => tokens.flatMap((t) => t.words)));

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const works: Work[] = [];
  const summary: string[] = [];
  for (const { slug, passages } of await edition()) {
    const analyses = new AnalysisTable();
    const notes: Record<string, string> = {};
    const rows: Row[] = [];
    for (const { id, tokens, en, note, glosses } of passages) {
      const pieces: Piece[] = [];
      for (const [i, token] of tokens.entries()) {
        if (!token.words.length) pieces.push(token.form);
        else {
          const ids = annotator.wordIds({ surface: token.form, token, match: "same" }, analyses);
          const gloss = glosses?.[token.words[0]!.lemma];
          pieces.push(gloss ? [token.form, ids, 0, gloss] : [token.form, ids]);
        }
        if (token.spaceAfter && i < tokens.length - 1) pieces.push(" ");
      }
      if (note) notes[id] = note;
      rows.push({ id, sides: {
        la: [{ key: id, kind: "prose", lines: [pieces] }],
        en: [{ key: id, kind: "prose", lines: [en], ...(note ? { notes: [id] } : {}) }],
      } });
    }
    works.push({ slug, rows, analyses: analyses.list, notes });
    summary.push(`  ${slug}: ${rows.length} aligned passages`);
  }
  return { works, summary };
}
