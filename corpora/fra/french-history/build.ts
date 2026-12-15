import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { load } from "cheerio";
import { pack } from "../../../packs/fra";
import { cacheDir } from "../../../scripts/core/fetch";
import { Concordance, Outputs } from "../../../scripts/core/outputs";
import type { Work } from "../../../scripts/core/types";
import { align, extractNoteCalls } from "./align";
import { extractEndnotes } from "./endnotes";
import { englishHeadings, site } from "./site";
import { htmlFile, TOMES, tomeNumbers } from "./sources";
import { extractVolume, layouts } from "./volume";
import { dict, glosses } from "./words";
import { sha256 } from "../../../scripts/core/pins";

const data = join(import.meta.dir, "data");
const dataFiles = (await readdir(data)).filter(file => file.endsWith(".json"));
const works: Work[] = [];
for (const tome of tomeNumbers) {
  const file = htmlFile(tome);
  const bytes = await Bun.file(join(cacheDir(site.id), file)).bytes();
  const sha = sha256(bytes);
  if (sha !== TOMES[tome].sha) throw new Error(`${file}: SHA-256 ${sha}, expected ${TOMES[tome].sha}; check the edition before rebuilding`);
  // Older transcriptions declare ISO-8859-1.
  const charset = /<meta[^>]*charset=([\w-]+)/iu.exec(new TextDecoder("ascii").decode(bytes.subarray(0, 1024)))?.[1] ?? "utf-8";
  const $ = load(new TextDecoder(charset).decode(bytes));
  const volume = extractVolume($, tome);
  const frenchNotes = extractEndnotes($, tome);
  const noteCount = layouts[tome].notes;
  if (frenchNotes.size !== noteCount) throw new Error(`${file}: expected ${noteCount} French endnotes, found ${frenchNotes.size}`);
  for (let n = 1; n <= noteCount; n++) {
    if (!frenchNotes.has(String(n))) throw new Error(`${file}: missing French endnote ${n}`);
  }

  // Each tome's slugs, draft files and note file share the prefix michelet-tN-.
  const prefix = `michelet-t${tome}-`;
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
  }));
}
if (works.length !== site.works.length) throw new Error(`Site lists ${site.works.length} divisions; built ${works.length}`);

const out = new Outputs(site.id);
await out.reset();
const concordance = new Concordance(site.sides);
for (const work of works) {
  await out.writeWork(work);
  const counts = concordance.addWork(work.slug, work.rows, work.analyses);
  console.log(`${work.slug}: ${work.rows.length} aligned rows; ${counts.parsed} glossed occurrences`);
}
await out.writeShards("lex", dict);
await concordance.write(out, lemma => glosses.get(pack.fold(lemma)) ?? "");
