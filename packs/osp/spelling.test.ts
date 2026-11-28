import { expect, test } from "bun:test";
import { fold, searchKey } from "./spelling";

test("fold ignores case and accents and keeps ç and ñ", () => {
  expect(fold("Álvar Fáñez")).toBe("alvar fañez");
  expect(fold("Çid")).toBe("çid");
  expect(fold("avié")).toBe("avie");
  expect(fold("d’aquellos")).toBe("d'aquellos");
});

test("searchKey lets a query typed without ç or ñ find the word", () => {
  expect(searchKey("Çid")).toBe(searchKey("Cid"));
  expect(searchKey("señor")).toBe("senor");
  expect(searchKey("Çid").length).toBe("Çid".length);
});
