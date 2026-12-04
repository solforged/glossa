import { expect, test } from "bun:test";
import { parseGummere, roman } from "./gummere";

/** The API's answer for pages of a letter, given out of order as the API may. */
const answer = (pages: Record<number, string>) => JSON.stringify({
  query: { pages: Object.entries(pages).reverse().map(([n, content]) => ({ title: `Page:Vol.djvu/${n}`, revisions: [{ slots: { main: { content } } }] })) },
});

test("letters are named by lowercase Roman numerals", () => {
  expect([1, 4, 9, 14, 40, 47, 90, 99, 124].map(roman)).toEqual(["i", "iv", "ix", "xiv", "xl", "xlvii", "xc", "xcix", "cxxiv"]);
});

test("a letter runs from its page section's start to its end, across pages", () => {
  const sections = parseGummere(answer({
    9: "<noinclude>{{c|EPISTLE II.}}</noinclude>Last words of the letter before.<section end=\"i\" /><section begin=\"ii\" />{{c|II. ON READING}}\n\n" +
      "{{verse||'''1.'''}} {{sc|Judging}} by what you write, a {{hws|well|well-ordered}}<noinclude>{{right|5}}</noinclude>",
    11: "<noinclude>header</noinclude>{{hwe|ordered|well-ordered}} mind.<ref>''Cf.'' {{greek|λόγος}}.</ref> {{verse||'''2.'''}} Be careful{{peh|—}}",
    13: "lest you wander.\n\n{{c|{{fine|A line of verse,<br/>\n{{gap|2em}}and another.}}}}\nFarewell.<section end=\"ii\" /><section begin=\"iii\" />Next.",
  }), 2);
  expect(sections).toEqual([
    { n: "1", paragraphs: [{ kind: "prose", lines: ["Judging by what you write, a well-ordered mind."], notes: ['<i>Cf.</i> <span lang="grc">λόγος</span>.'] }] },
    { n: "2", paragraphs: [
      { kind: "prose", lines: ["Be careful—lest you wander."], notes: [] },
      { kind: "verse", lines: ["A line of verse,", "and another."], notes: [] },
      { kind: "prose", lines: ["Farewell."], notes: [] },
    ] },
  ]);
});

test("a section that opens inside a verse quotation splits it", () => {
  const sections = parseGummere(answer({
    1: "<section begin=\"v\" />{{verse||'''1.'''}} He said:\n{{c|{{fine|{{verse||'''2.'''}} ’Twas night.<ref name=\"a\">A fragment.</ref>}}}}\nNot so.<ref name=\"a\"/><section end=\"v\" />",
  }), 5);
  expect(sections[1]).toEqual({ n: "2", paragraphs: [
    { kind: "verse", lines: ["’Twas night."], notes: ["A fragment."] },
    { kind: "prose", lines: ["Not so."], notes: ["A fragment."] },
  ] });
});

test("templates it does not know stop the parse", () => {
  expect(() => parseGummere(answer({ 1: "<section begin=\"i\" />{{verse||'''1.'''}} {{mystery|x}}<section end=\"i\" />" }), 1)).toThrow(/mystery/);
});
