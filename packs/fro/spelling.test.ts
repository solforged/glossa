import { expect, test } from "bun:test";
import { fold, searchKey } from "./spelling";

test("fold ignores case and accents and keeps ç", () => {
  expect(fold("Anseïs")).toBe("anseis");
  expect(fold("Ço")).toBe("ço");
  expect(fold("remés")).toBe("remes");
});

test("searchKey lets a query typed without ç find the word, at the same length", () => {
  expect(searchKey("Ço")).toBe("co");
  expect(searchKey("Ço").length).toBe("Ço".length);
});
