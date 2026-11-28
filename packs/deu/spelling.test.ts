import { describe, expect, test } from "bun:test";
import { fold, searchKey } from "./spelling";

describe("German spelling keys", () => {
  test("folds ß to ss while keeping umlauts distinct for dictionary lookup", () => {
    expect(fold("daß")).toBe("dass");
    expect(fold("muß")).toBe("muss");
    expect(fold("Schloß")).toBe("schloss");
    expect(fold("Preußen")).toBe(fold("Preussen"));
    expect(fold("Bewußtsein")).toBe(fold("Bewusstsein"));
    expect(fold("schon")).not.toBe(fold("schön"));
    expect(fold("Macht")).not.toBe(fold("Mächte"));
    expect(fold("fordern")).not.toBe(fold("fördern"));
  });

  test("strips umlauts and accents in search keys so plain ASCII queries match", () => {
    expect(searchKey("preußisch")).toBe("preussisch");
    expect(searchKey("Preußen")).toBe("preussen");
    expect(searchKey("über")).toBe("uber");
    expect(searchKey("Jünger")).toBe("junger");
    expect(searchKey("Völker")).toBe("volker");
    expect(searchKey("Désinvolture")).toBe("desinvolture");
  });
});
