import { describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { extractWiktionary, Wiktionary, type WiktEntry } from "./wiktionary";

const BA_ENTRIES: WiktEntry[] = [
  { word: "ب", voc: "ب", pos: "character", head: "", senses: [{ glosses: ["The second letter of the Arabic alphabet"] }] },
  { word: "ب", voc: "ب", pos: "symbol", head: "ب • (b)", senses: [{ glosses: ["The second numeral symbol"] }] },
  {
    word: "ب",
    voc: "ب",
    pos: "noun",
    head: "ب • (b)",
    senses: [{ glosses: ["abbreviation of باب (bāb, “chapter”)"], tags: ["alt-of"], alt_of: ["باب"] }],
  },
  { word: "ب", voc: "بِـ", pos: "prep", head: "بِـ • (bi-)", senses: [{ glosses: ["with, by (a means)"] }] },
  { word: "باب", voc: "بَاب", pos: "noun", head: "بَاب • (bāb) m", senses: [{ glosses: ["door, gate"] }, { glosses: ["chapter"] }] },
  {
    word: "أبواب",
    voc: "أَبْوَاب",
    pos: "noun",
    head: "أَبْوَاب • (ʔabwāb) m pl",
    senses: [{ glosses: ["plural of بَاب (bāb)"], tags: ["form-of"], form_of: ["بَاب"] }],
  },
  {
    word: "ص",
    voc: "ص",
    pos: "abbrev",
    head: "ص • (ṣ)",
    senses: [{ glosses: ["page"], tags: ["alt-of"], alt_of: ["صَفْحَة"] }],
  },
  {
    word: "ج",
    voc: "ج",
    pos: "noun",
    head: "ج • (j)",
    senses: [{ glosses: ["volume"], tags: ["alt-of", "abbreviation"], alt_of: ["جُزْء"] }],
  },
  { word: "صفحة", voc: "صَفْحَة", pos: "noun", head: "صَفْحَة • (ṣafḥa) f", senses: [{ glosses: ["page"] }] },
  { word: "جزء", voc: "جُزْء", pos: "noun", head: "جُزْء • (juzʔ) m", senses: [{ glosses: ["part, volume"] }] },
  {
    word: "اله",
    voc: "إِلَه",
    pos: "noun",
    head: "إِلَه • (ʔilāh) m",
    senses: [{ glosses: ["alternative spelling of إِلٰه (ʔilāh)"], tags: ["alt-of"], alt_of: ["إِلٰه"] }],
  },
  { word: "إله", voc: "إِلٰه", pos: "noun", head: "إِلٰه • (ʔilāh) m", senses: [{ glosses: ["god, deity"] }] },
];

describe("Arabic Wiktionary redirects", () => {
  test("skips abbreviation redirects while preserving form_of and spelling-variant redirects", () => {
    const wikt = new Wiktionary({ entries: BA_ENTRIES });

    const bi = wikt.lookup("بِ", "ADP");
    expect(bi?.articles.map((a) => a.head)).toEqual(["بِـ", "ب"]);
    expect(bi?.gloss).toBe("with");

    const bare = wikt.lookup("ب", "X");
    expect(bare?.articles.map((a) => a.head)).toEqual(["ب", "بِـ"]);

    // Standalone abbreviation entries keep their own concise gloss without dragging in the expanded target.
    expect(wikt.lookup("ص", "X")?.articles.map((a) => a.head)).toEqual(["ص"]);
    expect(wikt.lookup("ج", "X")?.articles.map((a) => a.head)).toEqual(["ج"]);

    // Legitimate inflection and spelling redirects still resolve to the base article.
    expect(wikt.lookup("أَبْوَاب", "NOUN")?.articles.map((a) => a.head)).toEqual(["بَاب"]);
    expect(wikt.lookup("إِلَه", "NOUN")?.articles.map((a) => a.head)).toEqual(["إِلٰه"]);
  });

  test("extractWiktionary keeps abbreviation tags and does not pull abbreviation targets", async () => {
    const dir = mkdtempSync(join(tmpdir(), "glossa-ara-wikt-"));
    try {
      const dump = join(dir, "kaikki.jsonl");
      const raw = [
        {
          word: "ب",
          pos: "noun",
          head_templates: [{ expansion: "ب • (b)" }],
          senses: [{ glosses: ["abbreviation of باب (bāb, “chapter”)"], tags: ["abbreviation", "alt-of"], alt_of: [{ word: "باب" }] }],
        },
        {
          word: "ب",
          pos: "prep",
          head_templates: [{ expansion: "بِـ • (bi-)" }],
          senses: [{ glosses: ["with, by"] }],
        },
        {
          word: "باب",
          pos: "noun",
          head_templates: [{ expansion: "بَاب • (bāb) m" }],
          senses: [{ glosses: ["door, gate"] }],
        },
        {
          word: "أبواب",
          pos: "noun",
          head_templates: [{ expansion: "أَبْوَاب • (ʔabwāb) m pl" }],
          senses: [{ glosses: ["plural of بَاب (bāb)"], tags: ["form-of"], form_of: [{ word: "بَاب" }] }],
        },
      ];
      writeFileSync(dump, raw.map((e) => JSON.stringify(e)).join("\n") + "\n");

      const biOnly = await extractWiktionary(dump, ["بِ"]);
      expect(biOnly.entries.map((e) => e.voc)).toEqual(["ب", "بِـ"]);
      expect(biOnly.entries[0]!.senses[0]!.tags).toEqual(["abbreviation", "alt-of"]);

      const withPlural = await extractWiktionary(dump, ["أَبْوَاب"]);
      expect(withPlural.entries.map((e) => e.voc)).toEqual(["أَبْوَاب", "بَاب"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
