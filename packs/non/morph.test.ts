import { expect, test } from "bun:test";
import { FormIndex } from "./build/forms";
import { indexWiktionary } from "./build/lexicon";
import { describeMorph } from "./morph";

test.each([
  ["UNKNOWN", "word class: UNKNOWN"],
  [" Case=Nom", "word class: (missing)"],
  ["NOUN Polarity=Neg", "feature: Polarity"],
  ["NOUN Case=Dat,Loc", "feature value: Case=Loc"],
  ["ADJ Definite=Maybe", "feature value: Definite=Maybe"],
  ["PRON PronType=Unknown", "feature value: PronType=Unknown"],
  ["VERB InflClass=Unknown", "feature value: InflClass=Unknown"],
])("does not hide an unlabelled tag in %s", (morph, message) => {
  // Even when the inflection table supplies its own label, the UD value must be known.
  expect(() => describeMorph(morph, { tableLabel: "strong verb" })).toThrow(`Unlabelled Old Norse ${message}`);
});

test("keeps ambiguous and context-dependent labels, including deliberately unspoken values", () => {
  expect(describeMorph("ADJ Case=Dat,Acc|Definite=Def|Degree=Pos|Number=Sing"))
    .toEqual({ pos: "adjective", form: "weak accusative or dative singular", props: [] });
  expect(describeMorph("PRON Clitic=Yes|Poss=Yes|Possessor=vér|PronType=Prs"))
    .toEqual({ pos: "possessive pronoun", form: "", props: ["enclitic", "possessive of vér"] });
  expect(describeMorph("X Foreign=Yes").pos).toBe("foreign word");
  expect(describeMorph("")).toEqual(describeMorph("X")); // Empty morphology in an older installed Edda pack.
});

test("retains lexical-only Wiktionary candidates without guessing their grammar", () => {
  const entry = (word: string, pos: string) => JSON.stringify({ word, pos, senses: [{ glosses: [word] }] });
  const index = new FormIndex();
  for (const [word, pos] of [["skaltu", "contraction"], ["van-", "prefix"], ["þ", "character"]] as const) {
    indexWiktionary(entry(word, pos), index);
    expect(index.get(word)).toEqual([[word, "X", "w"]]);
  }
  expect(() => indexWiktionary(entry("skaltu", "unknown"), index)).toThrow("Unmapped Old Norse Wiktionary part of speech: unknown");
});
