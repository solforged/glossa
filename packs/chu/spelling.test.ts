import { expect, test } from "bun:test";
import { fold, searchKey } from "./spelling";

test("fold drops titlos and marks and joins variant letters", () => {
  expect(fold("Ꙇ҆сꙋсъ")).toBe(fold("исоусъ"));
  expect(fold("ѥдинъ")).toBe(fold("единъ"));
  expect(fold("г҃лѭ")).toBe("глѭ");
  // A letter written above the line is the letter.
  expect(fold("ⷣ҇ша")).toBe("дша");
});

test("searchKey spells Old Church Slavonic as Wiktionary romanizes it, without diacritics", () => {
  expect(searchKey("богъ")).toBe("bogu");
  expect(searchKey("глаголати")).toBe("glagolati");
  expect(searchKey("ꙗко")).toBe("jako");
  expect(searchKey("доухъ")).toBe("douxu");
  // The search page keys the text a character at a time: each character's key is its share of the word's.
  expect([..."ѹꙑщⷣ҃"].map(searchKey).join("")).toBe(searchKey("ѹꙑщⷣ҃"));
});
