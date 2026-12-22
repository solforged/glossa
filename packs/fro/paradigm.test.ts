import { describe, expect, test } from "bun:test";
import { paradigm } from "./build/paradigms";
import { cellsHolding } from "./paradigm";
import { paradigmHtml } from "./tables";

const row = (form: string, tags: string) => ({ form, tags: tags.split(" "), source: "conjugation" });
const PORTER = {
  word: "porter", pos: "verb", forms: [
    row("porter", "infinitive"), row("avoir porté", "infinitive multiword-construction"),
    row("porte", "indicative present singular third-person"), row("portons", "first-person indicative plural present"),
    row("port", "first-person present singular subjunctive"), row("porterai", "first-person future indicative singular"),
    row("portereit", "conditional singular third-person"), row("porte", "imperative second-person singular"),
  ],
};
const CHASTEL = {
  word: "chastel", pos: "noun", forms: [
    { form: "chastel oblique singular or", tags: ["canonical", "masculine"] },
    { form: "chasteaus", tags: ["oblique", "plural"] }, { form: "chasteaus", tags: ["nominative", "singular"] },
    { form: "chastel", tags: ["nominative", "plural"] },
  ],
};

describe("paradigm", () => {
  test("reads each mood, tense and person from the tags, leaving out compound tenses", () => {
    expect(paradigm(PORTER, "porter")!.cells).toEqual({
      inf: ["porter"], ind_pres_3s: ["porte"], ind_pres_1p: ["portons"], sub_pres_1s: ["port"],
      ind_fut_1s: ["porterai"], cond_3s: ["portereit"], imp_2s: ["porte"],
    });
  });

  test("adds a noun's headword as its oblique singular", () => {
    expect(paradigm(CHASTEL, "chastel")!.cells)
      .toEqual({ os: ["chastel"], op: ["chasteaus"], ns: ["chasteaus"], np: ["chastel"] });
  });
});

describe("cellsHolding", () => {
  const porter = paradigm(PORTER, "porter")!;

  test("finds the written form, and the Oxford text's -t through the tables' spelling", () => {
    expect(cellsHolding(porter, "portons")).toEqual(["ind_pres_1p"]);
    expect(cellsHolding(porter, "portet")).toEqual(["ind_pres_3s", "imp_2s"]);
    expect(cellsHolding(porter, "portuns")).toEqual(["ind_pres_1p"]);
    expect(cellsHolding(porter, "aporte")).toEqual([]);
    expect(cellsHolding({ ...porter, cells: { ind_pres_3s: ["chevauche"] } }, "chevalchet")).toEqual(["ind_pres_3s"]);
  });

  test("marks those cells in the table", () => {
    const html = paradigmHtml(porter, { id: "t", form: "porterai" });
    expect(html).toContain('<td class="para-cell is-current" data-cell="ind_fut_1s">');
    expect(html).not.toContain('class="para-cell is-current" data-cell="inf"');
  });
});
