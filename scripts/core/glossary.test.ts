import { expect, test } from "bun:test";
import { buildGlossary } from "./glossary";

const fold = (s: string) => s.toLowerCase();

test("buildGlossary escapes HTML in article glosses and labels while keeping plain lexicon glosses", () => {
  const map = buildGlossary([
    { head: "Abzucht", pos: "noun <arch.>", gloss: "drain, sewer (< Latin aquae ductus) & conduit" },
  ], fold);
  const hit = map.get("abzucht")!;
  expect(hit.article.sections[0]!.label).toBe("<i>noun &lt;arch.&gt;</i> ");
  expect(hit.article.sections[0]!.senses?.[0]?.gloss).toBe("drain, sewer (&lt; Latin aquae ductus) &amp; conduit");
  expect(hit.gloss).toBe("drain, sewer (< Latin aquae ductus) & conduit");
});

test("buildGlossary rejects duplicate folded headwords", () => {
  expect(() => buildGlossary([
    { head: "Staat", pos: "noun", gloss: "state" },
    { head: "staat", pos: "noun", gloss: "duplicate" },
  ], fold, "test")).toThrow("test: duplicate headword staat");
});
