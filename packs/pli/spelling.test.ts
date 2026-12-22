import { expect, test } from "bun:test";
import { searchKey } from "./spelling";

test("a word is found without its diacritics, whichever way its nasal is written", () => {
  expect(searchKey("nibbāna")).toBe(searchKey("nibbana"));
  expect(searchKey("saṅgho")).toBe(searchKey("saṁgho"));
  expect(searchKey("kata’nti")).toBe(searchKey("katanti"));
});
