import { describe, expect, test } from "bun:test";
import { parseZhuangziChapter } from "./wikisource";

describe("Zhuangzi Wikisource parser", () => {
  test("strips header/footer/categories, resolves {{另|…}}, and preserves editorial parens", () => {
    const raw = `{{header2
|title=[[../]]
|notes={{Textquality|100%}}
}}
北冥有魚，其名{{另|爲|為}}鯤。（之德也，）化而爲鳥。

{{footer}}
[[Category:莊子]]`;
    const parsed = parseZhuangziChapter(raw, "test");
    expect(parsed.paragraphs).toEqual(["北冥有魚，其名爲鯤。（之德也，）化而爲鳥。"]);
    expect(parsed.variants).toEqual([{ primary: "爲", variant: "為" }]);
    expect(parsed.rows).toHaveLength(1);
  });

  test("rejects stray wiki markup", () => {
    expect(() => parseZhuangziChapter("北冥有魚{{unknown}}。", "bad")).toThrow();
  });
});
