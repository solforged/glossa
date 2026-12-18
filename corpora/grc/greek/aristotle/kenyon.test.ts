import { expect, test } from "bun:test";
import { parseKenyon } from "./kenyon";

const wrap = (wiki: string) => JSON.stringify({
  query: { pages: [{ title: "Athenian Constitution", revisions: [{ slots: { main: { content: wiki } } }] }] },
});

test("parses chapters, headings, footnotes, and leaves genuine numbers untouched", () => {
  const sections = parseKenyon(wrap(`==Preface==
Intro.

==Constitution of Athens==
===I. Sketch of Athenian History===

====1. Condemnation [of the Alcmeonidae].====

[They1 were tried] with 500 jurors. In view of this,2 Epimenides purified the city.

===II. Present Form===

====2. Oligarchy and {b) serfdom. ====

The poorer classes were serfs.3

==Footnotes==

1 First note with ''italics'' and πόλις.

2 Second note.

3 Third note.

[[Category:Test]]`), "Ath. Pol.");

  expect(sections.map((s) => s.chapter)).toEqual(["1", "2"]);
  expect(sections[0]!.heading).toBe("Condemnation [of the Alcmeonidae].");
  expect(sections[0]!.blocks).toEqual([{ kind: "prose", text: "[They were tried] with 500 jurors. In view of this, Epimenides purified the city." }]);
  expect(sections[0]!.notes).toEqual([
    'First note with <i>italics</i> and <span lang="grc">πόλις</span>.',
    "Second note.",
  ]);
  expect(sections[1]!.heading).toBe("Oligarchy and (b) serfdom.");
  expect(sections[1]!.blocks).toEqual([{ kind: "prose", text: "The poorer classes were serfs." }]);
  expect(sections[1]!.notes).toEqual(["Third note."]);
});

test("rejects out-of-order chapters", () => {
  expect(() => parseKenyon(wrap(`==Constitution of Athens==
====1. First====
Text.
====3. Skipped====
Text.
==Footnotes==`), "Ath. Pol.")).toThrow(/expected chapter 2, got 3/);
});
