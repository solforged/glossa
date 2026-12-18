import { describe, expect, test } from "bun:test";
import { cleanParagraphText, parseWikiEssay } from "./wiki";

describe("cleanParagraphText", () => {
  test("repairs mojibake, stray capitalization, italics, and typographic spaces", () => {
    expect(cleanParagraphText("''Героем''\u202f—\u2009капитул NТtre-Dame de\u00a0Paris. Исследователь Должен.")).toBe(
      "Героем — капитул Notre-Dame de Paris. Исследователь должен.",
    );
  });

  test("unwraps centered ellipsis divider", () => {
    expect(cleanParagraphText('<div style="text-align: center;">. . . . . . . . . . . .</div>')).toBe(
      ". . . . . . . . . . . .",
    );
  });
});

describe("parseWikiEssay", () => {
  test("strips Wikisource header/footer and numbers paragraphs continuously across sections", () => {
    const sample = [
      "{{Отексте",
      "| АВТОР = Николай Константинович Михайловский",
      "| НАЗВАНИЕ = Герои и толпа",
      "}}",
      "=== Герои и\u00a0толпа ===",
      "==== I ====",
      "",
      "Первый абзац.",
      "",
      "Второй абзац.",
      "",
      "==== II ====",
      "",
      "Третий абзац.",
      "",
      "Оригинал [https://example.com <u>здесь</u>].",
      "",
      "[[Категория:Статьи]]",
    ].join("\n");

    const essay = parseWikiEssay(sample);
    expect(essay.title).toBe("Герои и толпа");
    expect(essay.sections.map((s) => s.key)).toEqual(["1", "2"]);
    expect(essay.sections[0]!.paragraphs).toEqual([
      { n: 1, text: "Первый абзац." },
      { n: 2, text: "Второй абзац." },
    ]);
    expect(essay.sections[1]!.paragraphs).toEqual([{ n: 3, text: "Третий абзац." }]);
  });
});
