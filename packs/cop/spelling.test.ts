import { expect, test } from "bun:test";
import { transliterate } from "./script";
import { fold, searchKey } from "./spelling";

test("strokes, dots and the manuscripts' dividers are no part of a word's spelling", () => {
  expect(fold("ⲛ̄ⲧⲉ︤ⲣ︥ⲟ⳿")).toBe(fold("ⲛⲧⲉⲣⲟ"));
  expect(fold("[ⲉⲧ]ⲙⲛ̄")).toBe("ⲉⲧⲙⲛ");
});

test("a word is found by its Latin letters", () => {
  expect(searchKey("ⲣⲱⲙⲉ")).toBe(searchKey("rome"));
  expect(searchKey("ϣⲏⲣⲉ")).toBe(searchKey("shere"));
});

test("a number written in letters is not transliterated", () => {
  expect(transliterate("ⲓ̅ⲃ̅")).toBe("");
  expect(transliterate("ⲡⲛ︤ⲁ︥")).toBe("pna");
});
