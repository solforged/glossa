// bun corpora/deu/altertum/meyer/verify.ts [packs directory] — verify the same download the reader installs.
import { Database } from "bun:sqlite";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import * as spelling from "../../../../packs/deu/spelling";
import { ROOT } from "../../../../scripts/core/outputs";
import { bunSqlTarget } from "../../../../scripts/core/pack";
import { sha256 } from "../../../../scripts/core/pins";
import { decodeRowSource, decodeRowTranslations, type PackCatalog } from "../../../../src/lib/pack-codec";
import { hydrateCorpusPack } from "../../../../src/lib/pack-wire";
import { loadVolume, scans } from "./volume";

const { rows, parts, pageCount } = loadVolume();
scans(true);
const dir = process.argv[2] ?? join(ROOT, "dist/packs");
const catalog: PackCatalog = await Bun.file(join(dir, "catalog.json")).json();
const item = catalog.readers.find((r) => r.id === "altertum")?.collections?.find((c) => c.id === "meyer");
assert(item, "Meyer missing from German Scholarship");
const wire = Bun.zstdDecompressSync(await Bun.file(join(dir, item.zstFile)).bytes());
assert.equal(sha256(wire), item.sha256, item.zstFile);
const db = new Database(":memory:");
interface StoredRow {
  slug: string;
  cite: string;
  continues: number;
  src_text: string;
  tr_text: string;
  tok_blob: Uint8Array;
  layout_json: string | null;
  tr_layout_json: string | null;
}
try {
  const stats = await hydrateCorpusPack(bunSqlTarget(db), wire, spelling, deflateRawSync);
  assert(stats.analyses && stats.tokens && stats.postings, "Meyer missing word analyses or concordance");
  const works = db.query<{ slug: string }, []>("SELECT slug FROM works ORDER BY id").all();
  assert.deepEqual(works.map((w) => w.slug), parts.map((part) => part.slug), "wrong or missing works");
  const stored = db.query<StoredRow, []>(`SELECT slug, cite, continues, src_text, tr_text, tok_blob, layout_json, tr_layout_json
    FROM rows LEFT JOIN works ON works.id = rows.work_id ORDER BY work_id, ord`);
  let i = 0, images = 0, notes = 0;
  for (const entry of stored.iterate()) {
    const block = rows[i++];
    assert(block, `unexpected row ${entry.cite}`);
    const { id, slug, type, de, en, picture } = block;
    assert.equal(entry.slug, slug, id);
    assert.equal(entry.cite, id, slug);
    assert.equal(entry.continues, Number(type === "C"), id);
    const source = decodeRowSource(entry.src_text, entry.tok_blob, entry.layout_json);
    const [translation] = decodeRowTranslations(entry.tr_text, entry.tr_layout_json, 1);
    assert.equal(source.length, picture ? 2 : 1, id);
    assert.equal(translation?.length, 1, id);
    const pieces = source[0]!.lines[0]!;
    assert.equal(pieces.map((p) => typeof p === "string" ? p : p[0]).join(""), de, `German ${id}`);
    if (/[a-zäöü]{3}/iu.test(de)) assert(pieces.some((p) => typeof p !== "string" && p[1].length), `untagged ${id}`);
    assert.deepEqual(translation?.[0]?.lines, [en], `English ${id}`);
    for (const unit of [source[0], translation?.[0]]) {
      assert.equal(unit?.kind, type === "H" ? "head" : "prose", id);
      if (type === "N") assert.equal(unit?.label, "Note", id);
    }
    if (type === "N") notes++;
    if (picture) {
      const image = source[1]?.figure;
      assert(image && image.alt && source[1]?.label === "Facsimile", id);
      const data = readFileSync(join(ROOT, "app/public", image.src));
      assert(data.toString("ascii", 8, 12) === "WEBP" && data.equals(readFileSync(picture)), `facsimile ${id}`);
      images++;
    }
  }
  assert.equal(i, rows.length, "incomplete local pack");
  assert.equal(images, pageCount, "not every page has its facsimile");
  console.log(`${pageCount} pages; ${works.length} sections; ${i} aligned blocks (${notes} note blocks); ${images} facsimiles.`);
  console.log("Missing pages: 0; missing sections: 0; missing blocks: 0; empty translations: 0; placeholders: 0.");
} finally {
  db.close();
}
