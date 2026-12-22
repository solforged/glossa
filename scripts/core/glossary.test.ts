import { expect, test } from "bun:test";
import { buildGlossary, glossFor } from "./glossary";

const fold = (s: string) => s.toLowerCase();

test("buildGlossary escapes HTML in article glosses and labels while keeping plain lexicon glosses", () => {
  const map = buildGlossary([
    { head: "Abzucht", pos: "noun <arch.>", gloss: "drain, sewer (< Latin aquae ductus) & conduit" },
  ], fold);
  const hit = map.get("abzucht")!;
  expect(hit.article.sections[0]!.label).toBe("<i>noun &lt;arch.&gt;</i> ");
  expect(hit.article.sections[0]!.senses?.[0]?.gloss).toBe("drain, sewer (&lt; Latin aquae ductus) &amp; conduit");
  expect(glossFor(hit, "NOUN")).toBe("drain, sewer (< Latin aquae ductus) & conduit");
});

test("buildGlossary rejects duplicate folded headwords", () => {
  expect(() => buildGlossary([
    { head: "Staat", pos: "noun", gloss: "state" },
    { head: "staat", pos: "noun", gloss: "duplicate" },
  ], fold, "test")).toThrow("test: duplicate headword staat");
});

test("buildGlossary gives each word class of a headword its own section and lexicon gloss", () => {
  const entry = buildGlossary([
    { head: "pas", pos: "adverb", gloss: "not", classes: ["ADV"] },
    { head: "pas", pos: "noun", gloss: "step", classes: ["NOUN"] },
  ], fold).get("pas")!;
  expect(entry.article.sections.map((s) => s.classes)).toEqual([["ADV"], ["NOUN"]]);
  expect(glossFor(entry, "NOUN")).toBe("step");
  expect(glossFor(entry, "ADV")).toBe("not");
});

test("buildGlossary rejects a shared headword whose classes overlap or are not named", () => {
  const not = { head: "pas", pos: "adverb", gloss: "not", classes: ["ADV"] };
  const step = { head: "pas", pos: "noun", gloss: "step" };
  expect(() => buildGlossary([not, { ...step, classes: ["NOUN", "ADV"] }], fold)).toThrow("duplicate headword pas");
  expect(() => buildGlossary([not, step], fold)).toThrow("duplicate headword pas");
  expect(() => buildGlossary([step, not], fold)).toThrow("duplicate headword pas");
});
