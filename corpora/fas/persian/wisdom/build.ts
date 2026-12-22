import { join } from "node:path";
import { cacheDir } from "../../../../scripts/core/fetch";
import { readPinned } from "../../../../scripts/core/pins";
import { buildWisdom, loadEditions, type Edition } from "../../../wisdom/build";
import type { Annotator } from "../shahnameh/lib/annotate";
import { parseSection } from "../shahnameh/lib/conllu";
import { site } from "./site";
import { CONLLU_SHA, PINS, sources } from "./sources";

/** The checked-in editions, and Bayhaqī's, whose Persian is Ganjoor's. */
export async function editions(): Promise<Map<string, Edition>> {
const facing = await Bun.file(join(import.meta.dir, "data/hasanak.json")).json() as Omit<Edition, "rows"> & {
  rows: { id: string; english: string }[];
};
const rows: Edition["rows"] = [];
for (const [file, [, sha]] of Object.entries(sources)) {
  const section = file.slice(2, -5);
  const { Verses } = JSON.parse(await readPinned(join(cacheDir(site.id), file), sha, file)) as {
    Verses: { CoupletIndex: number; Text: string; Position: string }[];
  };
  // Ganjoor gives a prose paragraph one index, and the two halves of a verse the same index.
  for (const [i, parts] of Map.groupBy(Verses, v => v.CoupletIndex)) {
    const id = `${section}.${i + 1}`;
    const translation = facing.rows[rows.length];
    const positions = parts.map(p => p.Position).join("/");
    if (translation?.id !== id || (positions !== "Paragraph" && positions !== "Right/Left")) {
      throw new Error(`Bayhaqī ${id}: source and translation divisions differ`);
    }
    const original = parts.map(p => p.Text.replace(/\u200c(?![\p{L}\p{M}])/gu, "").replace(/\s+/gu, " ").trim()).join("\n");
    rows.push({ ...translation, original, ...(positions === "Right/Left" ? { kind: "stanza" } : {}) });
  }
}
if (rows.length !== facing.rows.length) throw new Error("Bayhaqī: unmatched English passages");
const editions = await loadEditions(import.meta.dir, PINS);
editions.set("hasanak", { ...facing, rows });
return editions;
}

export async function build(an: Annotator) {
  return buildWisdom(site, "fa", await editions(), async (slug) => {
    const name = `data/conllu/${slug}.conllu`;
    // A sentence of the annotation is a source line of the edition.
    const lines = parseSection(await readPinned(join(import.meta.dir, name), CONLLU_SHA[slug]!, name), slug);
    return lines.map((line) => ({ text: line.text, pieces: (table) => an.pieces(line, table) }));
  });
}
