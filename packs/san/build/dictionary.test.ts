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
