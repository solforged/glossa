import { describe, expect, test } from "bun:test";
import { cleanParagraph, parseWikisource } from "./wikisource";

const page = (body: string) => ["{{Отексте", "| АВТОР = Петр Никитич Ткачев", "}}", body].join("\n");

describe("parseWikisource", () => {
  test("takes the first heading as the title, later ones as heading rows, and drops front matter and commentary", () => {
    const text = parseWikisource(page([
      "'''Ткачев П. Н. Избранное'''",
      "",
      "М., 2010.",
      "",
      "=== «НАБАТ» <br>(Программа журнала) ===",
      "",
      "=== В НАБАТ! ===",
      "Первый ''абзац''<sup>306</sup>.",
      "",
      "Второй абзац.",
      "=== КОММЕНТАРИИ ===",
      "<sup>306</sup> Комментарий.",
      "",
      "{{примечания|title=}}",
      "[[Категория:Статьи]]",
    ].join("\n")));
    expect(text.title).toBe("«НАБАТ» (Программа журнала)");
    expect(text.blocks).toEqual([
      { kind: "head", text: "В НАБАТ!" },
      { kind: "par", n: 1, text: "Первый абзац.", notes: [] },
      { kind: "par", n: 2, text: "Второй абзац.", notes: [] },
    ]);
  });

  test("expands {{roman}} in headings and applies each fix exactly once", () => {
    const raw = page("=== Лекция {{roman|12}} ===\nМожет снасти\u00a0свое.");
    expect(parseWikisource(raw, [["снасти свое", "спасти свое"]]).title).toBe("Лекция XII");
    expect(parseWikisource(raw, [["снасти свое", "спасти свое"]]).blocks[0]).toMatchObject({ text: "Может спасти свое." });
    expect(() => parseWikisource(raw, [["нет такого", "x"]])).toThrow(/matches 0 times/);
  });

  test("stops on markup it does not know", () => {
    expect(() => parseWikisource(page("=== Т ===\nТекст {{razr|слово}}."))).toThrow(/unexpected markup/);
  });
});

describe("cleanParagraph", () => {
  test("lifts footnotes out at the offset of the word they follow", () => {
    const { text, notes } = cleanParagraph("Пресса <ref>Разумеется, ''только'' русская.</ref> не видит.", "p");
    expect(text).toBe("Пресса не видит.");
    expect(notes).toEqual([{ at: 6, text: "Разумеется, только русская." }]);
  });
});
