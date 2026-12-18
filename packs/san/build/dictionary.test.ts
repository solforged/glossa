import { expect, test } from "bun:test";
import { parseDictionary } from "./dictionary";

test("drops the meanings DCS leaves in German, garbled umlauts and all", () => {
  const dict = parseDictionary(
    "id\tword\tgrammar\tpreverbs\tmeanings\n"
    + "1\tvac\t2. P.\t\tto speak; verk\uFFFCnden; in allen Landen bekannt; Ein Baum; Übermut; Freundschaft\n"
    + "2\tpāda\tm.\t\ta foot; congruity in sound of all the 4 Pādas; gl\uFFE4nzend; Mit Kraft\n",
  );
  expect(dict.byId.get("1")?.meanings).toEqual(["to speak"]);
  expect(dict.byId.get("2")?.meanings).toEqual(["a foot", "congruity in sound of all the 4 Pādas"]);
});
