import { describe, expect, test } from "bun:test";
import { fold, searchKey } from "./spelling";

describe("Russian spelling keys", () => {
  test("strips stress accents and folds ё to е while keeping й distinct from и", () => {
    expect(fold("звезда́")).toBe("звезда");
    expect(fold("Позна́ние")).toBe("познание");
    expect(fold("всё")).toBe("все");
    expect(fold("её")).toBe("ее");
    expect(fold("мо́й")).toBe("мой");
    expect(fold("мои́")).toBe("мои");
    expect(fold("мой")).not.toBe(fold("мои"));
    // Decomposed и + breve still normalizes back to й
    expect(fold("мои\u0306")).toBe("мой");
  });

  test("matches Cyrillic and Latin search queries identically", () => {
    expect(searchKey("позна́ние")).toBe("poznanie");
    expect(searchKey("Познание")).toBe(searchKey("poznanie"));
    expect(searchKey("жизнь")).toBe("zhizn");
    expect(searchKey("сущность")).toBe("sushchnost");
    expect(searchKey("объект")).toBe("obekt");
    expect(searchKey("психоэнергетика")).toBe("psikhoenergetika");
    expect(searchKey("эмпириомонизм")).toBe("empiriomonizm");
  });
});
