import { describe, expect, test } from "bun:test";
import { germanLookupKeys } from "./build/wiktionary";
import { fold, modernSpelling, searchKey } from "./spelling";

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

  test("respells the orthography before 1901, and only words that show it", () => {
    for (const [old, modern] of [
      ["cultur", "kultur"], ["process", "prozess"], ["cyclus", "zyklus"], ["occupation", "okkupation"],
      ["thätigkeit", "tätigkeit"], ["todt", "tot"], ["verhältniss", "verhältnis"], ["gesammt", "gesamt"],
      ["existiren", "existieren"], ["uebersetzung", "übersetzung"],
    ] as const) expect(modernSpelling(old)).toBe(modern);
    expect(modernSpelling("verhältnisse")).toBeUndefined();
    expect(modernSpelling("zweck")).toBeUndefined();
  });

  test("looks an old spelling up as the modern word, and a modern word as it stands", async () => {
    const lookupKeys = await germanLookupKeys();
    // Otherwise "Cultur" opens a note on the spelling, "Werth" a surname and "Thal" some places.
    for (const [old, modern] of [["cultur", "kultur"], ["werth", "wert"], ["thal", "tal"], ["gränze", "grenze"], ["theile", "teil"]]) {
      expect(lookupKeys(old!, true)[0]).toBe(modern!);
    }
    for (const word of ["theater", "herrscher", "grosse", "beamte"]) expect(lookupKeys(word, true)[0]).toBe(word);
    expect(lookupKeys("werth", false)).toEqual(["werth"]);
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
