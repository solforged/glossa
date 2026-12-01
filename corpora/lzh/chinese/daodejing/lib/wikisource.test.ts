import { describe, expect, test } from "bun:test";
import { parseDaodejingWangBi } from "./wikisource";

describe("Daodejing Wang Bi Wikisource parser", () => {
  test("extracts 81 chapters, strips commentary and colophons, and normalizes variants", () => {
    const body = Array.from({ length: 81 }, (_, i) => {
      const n = i + 1;
      const line = n === 6 ? "-{谷}-神不死，是謂玄牝。" : n === 49 ? "百姓皆注其耳目,聖人皆孩之。" : "道可道﹕非常道﹗";
      return `==${n}章==\n${line}\n:{{*|王弼注。}}\n`;
    }).join("\n");
    const raw = `{{header}}\n=上篇=\n${body}\n=跋=\n晁說之跋\n`;
    const chapters = parseDaodejingWangBi(raw);
    expect(chapters).toHaveLength(81);
    expect(chapters[0]!.text).toBe("道可道：非常道！");
    expect(chapters[5]!.text).toBe("谷神不死，是謂玄牝。");
    expect(chapters[48]!.text).toBe("百姓皆注其耳目，聖人皆孩之。");
  });

  test("throws when chapter count is not 81", () => {
    expect(() => parseDaodejingWangBi("==一章==\n道可道。\n=跋=\n")).toThrow("expected 81");
  });
});
