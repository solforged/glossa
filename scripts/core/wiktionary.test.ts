import { describe, expect, test } from "bun:test";
import { Wiktionary } from "./wiktionary";

const fold = (s: string) => s.toLowerCase().replace(/ё/gu, "е");
const jsonl = (entries: readonly object[]) => entries.map((e) => JSON.stringify(e)).join("\n");

describe("Wiktionary", () => {
  test("prefers lowercase common entries over capitalized proper nouns, acronyms, and German nouns when name is false", () => {
    const wikt = new Wiktionary(jsonl([
      { word: "Es", pos: "noun", senses: [{ glosses: ["E-flat"] }] },
      { word: "es", pos: "pron", senses: [{ glosses: ["it, they"] }] },
      { word: "SO", pos: "name", senses: [{ glosses: ["ISO 3166-2:CH code of Solothurn"] }] },
      { word: "So", pos: "noun", senses: [{ glosses: ["abbreviation of Sonntag"] }] },
      { word: "so", pos: "adv", senses: [{ glosses: ["so, such, that"] }] },
      { word: "ПО", pos: "noun", senses: [{ glosses: ["software"] }] },
      { word: "По", pos: "name", senses: [{ glosses: ["Po (a river in Italy)"] }] },
      { word: "по", pos: "prep", senses: [{ glosses: ["along, by, according to"] }] },
      { word: "Правда", pos: "name", senses: [{ glosses: ["Pravda (newspaper)"] }] },
      { word: "правда", pos: "noun", senses: [{ glosses: ["truth"] }] },
    ]), { fold });

    expect(wikt.gloss("es")).toBe("it, they");
    expect(wikt.gloss("so")).toBe("so, such, that");
    expect(wikt.gloss("по")).toBe("along, by, according to");
    expect(wikt.gloss("правда")).toBe("truth");
    expect(wikt.gloss("правда", true)).toBe("Pravda (newspaper)");
    // article() keeps both homographs (common first) so proper-noun and common lookups share one record.
    expect(wikt.article("правда")?.map((a) => a.head)).toEqual(["правда", "Правда"]);
  });

  test("disambiguates homographs by UPOS and attaches classes to article sections", () => {
    const wikt = new Wiktionary(jsonl([
      { word: "Sein", pos: "noun", senses: [{ glosses: ["existence, being"] }] },
      { word: "sein", pos: "verb", senses: [{ glosses: ["to be"] }] },
      { word: "sein", pos: "det", senses: [{ glosses: ["his"] }] },
      { word: "И", pos: "noun", senses: [{ glosses: ["The name of the Cyrillic script letter И."] }] },
      { word: "и", pos: "noun", senses: [{ glosses: ["The name of the Cyrillic script letter И."] }] },
      { word: "и", pos: "conj", senses: [{ glosses: ["and"] }] },
    ]), { fold });

    expect(wikt.gloss("sein", false, "AUX")).toBe("to be");
    expect(wikt.gloss("sein", false, "NOUN")).toBe("existence, being");
    expect(wikt.gloss("sein", false, "DET")).toBe("his");
    expect(wikt.gloss("и", false, "CCONJ")).toBe("and");

    const sections = wikt.article("и")?.find((a) => a.head === "и")?.sections ?? [];
    expect(sections.map((s) => s.classes)).toEqual([["NOUN"], ["CCONJ", "SCONJ"]]);
  });

  test("as lemmas, keeps a causative or pronoun definition beside an entry's senses but not form names alone", () => {
    const wikt = new Wiktionary(jsonl([
      {
        word: "stellen", pos: "verb", senses: [
          { glosses: ["causative of stehen: to put"], tags: ["causative", "form-of"] },
          { glosses: ["to feign"] },
          { glosses: ["past participle of stellen"], tags: ["form-of", "participle"] },
        ],
      },
      {
        word: "sich", pos: "pron", senses: [
          { glosses: ["reflexive pronoun: himself"], tags: ["form-of", "pronoun"] },
          { glosses: ["each other"] },
        ],
      },
      {
        word: "mich", pos: "pron", senses: [
          { glosses: ["accusative of ich: me"], tags: ["form-of"] },
          { glosses: ["reflexive pronoun of ich: myself"], tags: ["form-of", "pronoun"] },
        ],
      },
    ]), { fold, lemmasOnly: true });

    expect(wikt.entries("stellen")[0]?.glosses).toEqual(["causative of stehen: to put", "to feign"]);
    expect(wikt.entries("sich")[0]?.glosses).toEqual(["reflexive pronoun: himself", "each other"]);
    // Every sense names a form: no lemma entry, so the caller falls back to the whole one.
    expect(wikt.has("mich")).toBe(false);
  });

  test("skips pure bracketed grammar headers, keeps parent meanings, and ignores bare numeric entries", () => {
    const wikt = new Wiktionary(jsonl([
      {
        word: "в", pos: "prep", senses: [
          { glosses: ["[with prepositional]"] },
          { glosses: ["[with prepositional]", "in, at, inside"] },
        ],
      },
      {
        word: "entlang", pos: "prep", senses: [
          { glosses: ["along; indicates location or movement", "[with genitive]"] },
          { glosses: ["along; indicates location or movement", "[with dative]"] },
        ],
      },
      { word: "300", pos: "noun", senses: [{ glosses: ["a WIA, a soldier wounded in action"] }] },
      { word: "1", pos: "article", senses: [{ glosses: ["abbreviation of ein"] }] },
    ]), { fold });

    expect(wikt.gloss("в", false, "ADP")).toBe("in, at, inside");
    expect(wikt.entries("entlang")[0]?.glosses).toEqual(["along; indicates location or movement"]);
    expect(wikt.has("300")).toBe(false);
    expect(wikt.has("1")).toBe(false);
  });
});
