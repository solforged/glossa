import { expect, test } from "bun:test";
import { chooseGloss } from "./gloss";
import type { LexiconEntry } from "./lexica";

const entry = (head: string, ...glosses: string[]): LexiconEntry => ({
  keys: [head], article: { head, sections: [{ senses: glosses.map((gloss, i) => ({ marker: `${i + 1}.`, gloss })) }] },
});
const found = (id: string, ...entries: LexiconEntry[]) => ({ id, found: { entries, how: "exact" as const } });

// λέγω: Homer's "gather" heads Autenrieth and the oldest sense of the Liddell, which goes on to use "say" and "speak".
const LEGO = [
  found("autenrieth", entry("λέγω", "<i>gather, collect</i>, Il. 23.239.")),
  found("middle-liddell", entry(
    "λέγω", "<i>to pick up, gather</i>.", "<i>to say, speak</i>.", "<i>to speak</i> of; <i>to say</i> that; <i>to say</i> nothing.",
  )),
];

test("a word of every period is glossed by its usual sense, not by the first a dictionary prints", () => {
  expect(chooseGloss("λέγω", LEGO, false)).toBe("to say, speak");
});

test("an article that only sends to part of another word's is glossed from that part", () => {
  const combined: LexiconEntry = { keys: ["πρότερος", "πρῶτος"], article: { head: "πρότερος", sections: [{ senses: [
    { marker: "A.", gloss: "Comp. πρότερος," }, { marker: "I.", gloss: "<i>before</i>." },
    { marker: "B.", gloss: "Sup. πρῶτος:" }, { marker: "I.", gloss: "<i>foremost</i>." },
  ] }] } };
  const own: LexiconEntry = { keys: ["πρῶτος"], article: { head: "πρῶτος", sections: [{ senses: [{ marker: "A.", gloss: "v. πρότερος B." }] }] } };
  expect(chooseGloss("πρῶτος", [found("lsj", combined, own)], false)).toBe("foremost");
});

test("a word that is mostly Homer's keeps Autenrieth's sense", () => {
  expect(chooseGloss("λέγω", LEGO, true)).toBe("gather, collect");
});
