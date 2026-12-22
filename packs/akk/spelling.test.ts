import { expect, test } from "bun:test";
import { searchKey } from "./spelling";

test("plain, ASCII and marked spellings of a word are one search key", () => {
  for (const typed of ["sharru", "sarru", "szarru", "šarru"]) expect(searchKey(typed)).toBe(searchKey("šarru"));
  expect(searchKey("akhu")).toBe(searchKey("aḫu"));
  expect(searchKey("Assur-nadin-sumi")).toBe(searchKey("Aššur-nādin-šumi"));
  expect(searchKey("reu")).toBe(searchKey("rēʾû"));
});

test("the letters that tell words apart stay apart", () => {
  expect(searchKey("šarru")).not.toBe(searchKey("šāru"));
});
