import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseTsvMap } from "../../../../scripts/core/source-tsv";

const root = resolve(import.meta.dir, "../../../..");
const illustrations = join(root, ".cache/sources/altertum/meyer/illustrations");

function read(name: string) {
  return parseTsvMap(readFileSync(join(import.meta.dir, name), "utf8"), name);
}

// The parts restart the printed pagination. Front leaves use scan numbers, and a
// letter after a page identifies an insert bound immediately after that page.
const front = "f007 f008 f010 f011 f012 f013 f014 f015 f017 f020 f021 f022 f023".split(" ");
const inserts = [
  "d006a d008a d030a d032a d034a d036a d054a d060a d066a d082a d084a d086a d088a d088b d090a",
  "d096a d100a d112a d136a d232a d244a d274a d274b d284a d304a d322a d322b d322c d322d",
  "m010a m068a m110a m116a m116b m128a m146a m188a m188b m218a m232a m242a m242b m244a",
  "m244b m258a m258b m290a m296a m300a m300b m308a m322a m358a",
].join(" ").split(" ");
const numbered = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => prefix + String(i + 1).padStart(3, "0"));

// Section starts in the printed contents (419–420) and register (407–418).
const starts = [
  "f007", "f013", "f017", "d001", "d024", "d030", "d238", "d267", "m000", "m001", "m013",
  "m015", "m024", "m030", "m043", "m056", "m070", "m083", "m100", "m131",
  "m147", "m156", "m171", "m190", "m198", "m204",
  "m212", "m225", "m249", "m260", "m269", "m278", "m293", "m304", "m322",
  "m329", "m335", "m345", "m360", "m379", "m387", "m397",
  "m407", "m413", "m415", "m416", "m417", "m419", "m420",
];

// Meyer himself discusses untranslated words and inscriptions omitted in drawings.
const placeholder = /\b(?:TODO|TBD|FIXME|placeholder|lorem ipsum)\b|(?:^|[[{<])\s*(?:missing|illegible|unclear|unreadable|untranslated|untranscribed|omitted here|translation needed)(?:\s*[\]}>.!:]|$)|\[(?:figure|image)\b|\ufffd|```|^[.·…?—\s]+$/iu;
function block(side: Map<string, string>, id: string, lang: string) {
  const text = side.get(id);
  assert(text && text.trim(), `${id}: missing or empty ${lang}`);
  assert(text.trim() === text && !/[\x00-\x1f]/.test(text) && !placeholder.test(text), `${id}: invalid ${lang} or placeholder`);
  return text;
}

export function readSections() {
  const divisions = new Map<string, { slug: string; group: string; title: string; english: string }>();
  for (const [start, fields] of read("sections.tsv")) {
    const [slug, group, title, en, ...extra] = fields.split("\t");
    assert(slug && group && title && en && !extra.length, `bad section at ${start}`);
    divisions.set(start, { slug, group, title, english: en });
  }
  assert.deepEqual([...divisions.keys()].map((k) => k.split(".")[0]), starts, "section starts");
  return divisions;
}

// The print often attaches a footnote number without a space. Otherwise GSD
// reads e.g. "hinwiese.3)" as a word with the lemma "hinwiese.3".
export function tagText(de: string): string {
  return de.replace(/(?<=[\p{L}.,;:!?“”»"])(?=\d{1,2}\))/gu, " ");
}

export function loadVolume() {
  const divisions = readSections();
  const pages = read("pages.tsv");
  const german = read("de.tsv");
  const english = read("en.tsv");
  assert.deepEqual([...pages.keys()], [...front, ...[...numbered("d", 322), "m000", ...numbered("m", 420), ...inserts].sort()], "source page sequence");
  const rows = [];
  let slug = "";
  // pages.tsv: page, scan(s), parallel OCR witness(es), rotation, ordered
  // source block types, SHA-256 of the German blocks joined with LF.
  for (const [page, fields] of pages) {
    const [scan, witnesses, rotation, types, sha, ...extra] = fields.split("\t");
    assert(scan && /^[AC]\d+(,[AC]\d+)?$/.test(scan) && witnesses && rotation && /^(0|90|270)$/.test(rotation), page);
    if (/^[dm]\d{3}$/.test(page) && page !== "m000") {
      assert.match(witnesses, /^[BC]\d+(,B\d+)?$/, `missing independent witness: ${page}`);
    }
    assert(types && /^[RHPCNFL]+$/.test(types) && sha && !extra.length, `bad block inventory: ${page}`);
    const hash = createHash("sha256");
    const caption = types.includes("F") ? types.indexOf("F") : types.length - 1;
    for (let i = 0; i < types.length; i++) {
      const id = `${page}.${i + 1}`;
      const type: string = types[i]!;
      const start = divisions.get(id);
      if (start) {
        assert.equal(type, "H", `missing section heading at ${id}`);
        slug = start.slug;
      }
      const de = block(german, id, "German");
      const en = block(english, id, "English");
      if (i) hash.update("\n");
      hash.update(de);
      // Keep the facsimile with its caption, or the last block of a text page.
      const picture = i === caption
        ? join(illustrations, `${page}-${scan}-${rotation}.webp`) : undefined;
      rows.push({ id, page, slug, type, de, en, picture });
    }
    assert.equal(hash.digest("hex"), sha, `${page}: German differs from the source inventory`);
  }
  assert.deepEqual([...german.keys()], rows.map((r) => r.id), "German block order");
  assert.deepEqual([...english.keys()], rows.map((r) => r.id), "English block order");
  const parts = [...divisions.values()];
  assert.deepEqual([...new Set(rows.map((r) => r.slug))], parts.map((p) => p.slug), "uncovered sections");
  return { rows, parts, pageCount: pages.size };
}

export function scans(check: boolean) {
  const result = Bun.spawnSync(["python3", join(import.meta.dir, "scans.py"), ...(check ? ["--check"] : [])], {
    stdout: "inherit", stderr: "inherit",
  });
  assert.equal(result.exitCode, 0, "Meyer scan preparation or source comparison failed");
}
