import { expect, test } from "bun:test";
import { dictionaryArticle, parseDictionary } from "./dictionary";

test("drops the meanings DCS leaves in German, garbled umlauts and all", () => {
  const dict = parseDictionary(
    "id\tword\tgrammar\tpreverbs\tmeanings\n"
    + "1\tvac\t2. P.\t\tto speak; verk\uFFFCnden; in allen Landen bekannt; Ein Baum; Übermut; Freundschaft\n"
    + "2\tpāda\tm.\t\ta foot; congruity in sound of all the 4 Pādas; gl\uFFE4nzend; Mit Kraft\n",
  );
  expect(dict.byId.get("1")?.meanings).toEqual(["to speak"]);
  expect(dict.byId.get("2")?.meanings).toEqual(["a foot", "congruity in sound of all the 4 Pādas"]);
});

test("drops German meanings with no mark of the language, and keeps a botanist's name", () => {
  const dict = parseDictionary(
    "id\tword\tgrammar\tpreverbs\tmeanings\n"
    + "1\ttad\tpron\t\tthis; gleicher\n"
    + "2\tmad\t3. P.\t\tto rejoice; (Wasser) sieden; ohne Gebreste; schuldlos\n"
    + "3\tpīlu\tm.\t\ta tree; Careya arborea Schrad.; a spy\n",
  );
  expect(dict.byId.get("1")?.meanings).toEqual(["this"]);
  expect(dict.byId.get("2")?.meanings).toEqual(["to rejoice"]);
  expect(dict.byId.get("3")?.meanings).toEqual(["a tree", "Careya arborea Schrad.", "a spy"]);
});

test("puts labelled meanings and cross-references behind the everyday ones, their labels behind them", () => {
  const dict = parseDictionary(
    "id\tword\tgrammar\tpreverbs\tmeanings\n"
    + "1\tā\tind\t\t[gramm.] the letter ā; = ca; up to; [gemm.]; ah!\n"
    + "2\tsu\tind\t\t[ibc.] good-; quite\n"
    + "3\tchid\tadj\t\tifc. cutting; [medic.] purging\n",
  );
  expect(dict.byId.get("1")?.meanings).toEqual(["up to", "ah!", "the letter ā [gramm.]", "= ca"]);
  expect(dict.byId.get("2")?.meanings).toEqual(["good- [ibc.]", "quite"]);
  expect(dict.byId.get("3")?.meanings).toEqual(["cutting ifc.", "purging [medic.]"]);
});

test("classes a row's article by its grammar column", () => {
  const dict = parseDictionary(
    "id\tword\tgrammar\tpreverbs\tmeanings\n"
    + "1\tsu\t6. P.\t\tto press out\n"
    + "2\tvid\tDenom. P.\t\tto know\n"
    + "3\tśata\tmn\t\ta hundred\n"
    + "4\tsu\tind\t\tgood\n"
    + "5\tx\t\t\tunclassed\n"
    + "6\ty\tqq\t\tunknown\n",
  );
  const classes = (id: string) => dictionaryArticle(dict.byId.get(id)!)!.sections[0]!.classes;
  expect(classes("1")).toContain("VERB");
  expect(classes("1")).not.toContain("ADV");
  expect(classes("2")).toContain("VERB");
  expect(classes("3")).toContain("NUM");
  expect(classes("4")).toContain("ADV");
  expect(classes("4")).not.toContain("NOUN");
  expect(classes("5")).toBeUndefined();
  expect(() => classes("6")).toThrow("qq");
});
