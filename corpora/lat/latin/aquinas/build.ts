import { join } from "node:path";
import type { LatinAnnotator } from "../../../../packs/lat/build/annotate";
import { AnalysisTable } from "../../../../scripts/core/analyses";
import type { Piece, Row } from "../../../../scripts/core/types";
import { zipMember } from "../../../../scripts/core/zip";
import { CACHE, cached, type CollectionBuild } from "../common";
import { readEdition } from "./edition";
import { aquinas } from "./site";
import { ARCHIVE, OPERA, SPLITS, treebankFile } from "./sources";
import { attestedForms, matchGentiles, readTreebank } from "./treebank";

const read = cached("aquinas");
let treebank: ReturnType<typeof readTreebank> | undefined;
const annotation = async () => treebank ??= readTreebank(await Promise.all(SPLITS.map((split) => read(treebankFile(split)))));
export const words = async () => (await annotation()).words;
const WORD = /\p{L}[\p{L}\p{M}]*/gu;

export async function build(annotator: LatinAnnotator): Promise<CollectionBuild> {
  const zip = await Bun.file(join(CACHE, "aquinas", ARCHIVE)).bytes();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const edition = readEdition((name) => decoder.decode(zipMember(zip, `AquinasOperaOmnia-${OPERA}/${name}`)));
  const ittb = await annotation();
  const local = attestedForms(ittb.words);
  const match = matchGentiles(ittb.gentiles);
  const works: CollectionBuild["works"] = [];
  const summary: string[] = [];
  for (const { slug } of aquinas.works) {
    const passages = edition.get(slug);
    if (!passages) throw new Error(`${slug}: missing Aquinas text`);
    const analyses = new AnalysisTable();
    let total = 0;
    let aligned = 0;
    let covered = 0;
    const scg = slug.startsWith("summa-contra-gentiles-");
    const ids = new Set<string>();
    const outline = passages.flatMap(({ id, contents }) => contents ? [{ cite: id, ...contents }] : []);
    const rows: Row[] = passages.map(({ id, kind, la, en, label }) => {
      if (ids.has(id)) throw new Error(`${slug}: duplicate ${id}`);
      ids.add(id);
      const words = [...la.matchAll(WORD)];
      const matches = scg ? match(words.map(([word]) => word)) : [];
      const pieces: Piece[] = [];
      let end = 0;
      words.forEach(({ 0: surface, index }, i) => {
        if (index > end) pieces.push(la.slice(end, index));
        end = index + surface.length;
        const token = matches[i];
        const ids = annotator.wordIds(token ? { surface, token, match: "same" } : { surface, match: "reading" }, analyses, local);
        total++;
        if (token) aligned++;
        if (ids.length) covered++;
        pieces.push([surface, ids]);
      });
      if (end < la.length) pieces.push(la.slice(end));
      return { id, sides: { la: la ? [{ key: id, kind, lines: [pieces], ...label && { label } }] : [], en: en ? [{ key: id, kind, lines: kind === "head" ? en.split("\n") : [en] }] : [] } };
    });
    const percent = (n: number) => (n * 100 / total).toFixed(1) + "%";
    const coverage = scg ? `${percent(aligned)} aligned to ITTB, ${percent(covered)} with an analysis` :
      `${percent(covered)} with candidate analyses`;
    summary.push(`  ${slug}: ${coverage}`);
    if (scg && aligned / total < 0.95) throw new Error(`${summary.at(-1)}; check ITTB alignment`);
    works.push({ slug, rows, analyses: analyses.list, notes: {}, ...outline.length && { outline } });
  }
  return { works, summary };
}
