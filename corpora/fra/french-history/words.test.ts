import { expect, test } from "bun:test";
import { loadLanguagePack } from "../../../app/src/packs";
import { GLOSSARY_ID, pack } from "../../../packs/fra";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { dict, glosses, pieces } from "./words";

test("loads French by id and BCP 47 code and keeps search looser than lookup", async () => {
  expect(await loadLanguagePack("fra")).toBe(pack);
  expect(await loadLanguagePack("fr")).toBe(pack);
  expect(pack.code).toBe("fr");
  expect(pack.fold("S’APPROPRIER")).toBe("s'approprier");
  expect(pack.fold("CO\u0302TE")).toBe("côte");
  expect(pack.fold("côte")).not.toBe(pack.fold("cote"));
  expect(pack.searchKey("MŒURS D’ÉPOQUE")).toBe("moeurs d'epoque");
  expect(glosses.get(pack.fold("MŒURS"))).toBe("customs, ways of life");
  const dictionary = pack.dictionaries.find((d) => d.id === GLOSSARY_ID)!;
  expect(dict.get(pack.fold("S'APPROPRIER"))?.entries[dictionary.id]?.[0]?.head).toBe("s’approprier");
});

test("preserves Gutenberg punctuation and spacing through accents, elision and inversion", () => {
  const text = "l'ÉCLAIR de Juillet, et j’aperçus la France.\n«Ils sont toujours prêts, n'eussent-ils\u00a0d'autre arme.»";
  const table = new AnalysisTable();
  const result = pieces(text, table);
  expect(result).toEqual([
    "l'", ["ÉCLAIR", [0]], " de Juillet, et j’", ["aperçus", [1]],
    " la France.\n«Ils sont toujours prêts, n'", ["eussent", [2]], "-ils\u00a0d'autre arme.»",
  ]);
  expect(result.map((piece) => typeof piece === "string" ? piece : piece[0]).join("")).toBe(text);
  expect(table.list.map(([lemma, morph, source]) => [lemma, pack.describeMorph(morph).form, source])).toEqual([
    ["éclair", "masculine singular", "e"],
    ["apercevoir", "1st person singular past indicative", "e"],
    ["avoir", "3rd person plural imperfect subjunctive", "e"],
  ]);
});

test("uses the edition's form but gives a modern headword and a contextual definition", () => {
  const table = new AnalysisTable();
  const text = "un si grand éclat";
  expect(pieces("Cette noble ple\u0301i\u0308ade historique", table)).toEqual([
    "Cette noble ", ["ple\u0301i\u0308ade", [0]], " historique",
  ]);
  expect(pieces(text, table)).toEqual(["un si grand ", ["éclat", [1]]]);
  expect(pieces(text, table)).toEqual(["un si grand ", ["éclat", [1]]]);
  expect(table.list.map(([lemma]) => lemma)).toEqual(["pléiade", "éclat"]);
  expect(glosses.get(pack.fold(table.list[0]![0]))).toContain("distinguished people");
});

test("leaves other senses, spelling, and unannotated prose alone", () => {
  const table = new AnalysisTable({ names: (word) => word });
  const plain = "Aujourd’hui, la presse a vu le marché.\nPar bonheur, je ne l'étais pas. Qu’il est vain !";
  expect(pieces(plain, table)).toEqual([plain]);
  expect(pieces("", table)).toEqual([]);
  expect(table.list).toEqual([]);
  expect(pieces("ils faisaient la presse des étrangers", table)).toEqual([
    "ils faisaient la ", ["presse", [0]], " des étrangers",
  ]);
  expect(glosses.get(pack.fold("presse"))).toContain("by force");
});
