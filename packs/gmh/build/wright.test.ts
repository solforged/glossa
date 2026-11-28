import { expect, test } from "bun:test";
import { parseWright, spellings } from "./wright";

const GLOSSARY = [
  "GLOSSARY", "", "_ABBREVIATIONS_", "", "  _sv._ = strong verb.", "", "  A", "",
  "  {ane} ({an}), _prep. c. dat._ or _acc._ on, by, in; of;",
  "      along with; until, 9.6;",
  "    {an dër stat}, at once, on the spot.",
  "  {aht(e)}, _num._ eight, 62.",
  "", "H.", "",
  "  {suln}, {süln}, _pret.-pres._ (_pres._ {sol}, should,",
  "ought), shall, 40, 93.",
  "", "       *       *       *       *       *", "  {after the glossary}",
].join("\r\n");

test("entries: headwords and variants, grammar, senses without the grammar's paragraph numbers", () => {
  const entries = parseWright(GLOSSARY);
  expect(entries.map((e) => e.heads)).toEqual([["ane", "an"], ["aht(e)"], ["suln", "süln"]]);
  expect(entries[0]!.article).toEqual({
    head: "ane",
    sections: [{
      grammar: "(<i>an</i>) <i>prep. c. dat.</i>",
      senses: [{ gloss: "or <i>acc.</i> on, by, in; of; along with; until" }, { gloss: "<i>an dër stat</i>, at once, on the spot." }],
    }],
  });
  expect(entries[1]!.article.sections[0]!.senses).toEqual([{ gloss: "eight." }]);
  // A line transcribed without its indent carries on the line before.
  expect(entries[2]!.article.sections[0]).toEqual({
    grammar: "<i>pret.-pres.</i> (<i>pres.</i> <i>sol</i>, should, ought)", senses: [{ gloss: "shall." }],
  });
});

test("optional letters give every spelling", () => {
  expect(spellings("kün(n)egin(ne)")).toEqual(["künneginne", "künnegin", "küneginne", "künegin"]);
});
