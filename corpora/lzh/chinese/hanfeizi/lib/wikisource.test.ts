import { describe, expect, test } from "bun:test";
import { parseChapterConllu, splitParagraphToRows, splitSentences } from "../../../../../packs/lzh/build/stanza";
import { parseHanfeiziChapter } from "./wikisource";

describe("Han Feizi Wikisource parser", () => {
  test("extracts onlyinclude body and resolves inline variant templates", () => {
    const raw = `{{header2
|title=[[韓非子]]
|notes={{Textquality|100%}}
}}
<onlyinclude>
明主之所導制其臣者，二柄而已矣。二柄者，刑德也。

是以人民{{另|悅|說}}之。
</onlyinclude>
[[Category:韓非子]]`;
    const parsed = parseHanfeiziChapter(raw, "test");
    expect(parsed.paragraphs).toEqual([
      "明主之所導制其臣者，二柄而已矣。二柄者，刑德也。",
      "是以人民悅之。",
    ]);
    expect(parsed.variants).toEqual([{ primary: "悅", variant: "說" }]);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0]!.continues).toBe(false);
    expect(parsed.rows[1]!.continues).toBe(false);
  });

  test("does not split inside an unclosed quotation", () => {
    const para = "王曰：「前句如此。後句如彼。」臣對曰：「諾。」";
    expect(splitSentences(para)).toEqual([
      "王曰：「前句如此。後句如彼。」",
      "臣對曰：「諾。」",
    ]);
  });

  test("splits long paragraphs into balanced continuation rows", () => {
    const sentence = "明主之所導制其臣者，二柄而已矣。"; // 14 Han chars
    const longPara = sentence.repeat(24); // 336 Han chars > 260
    const rows = splitParagraphToRows(longPara);
    expect(rows.length).toBeGreaterThanOrEqual(2);
    expect(rows.join("")).toBe(longPara);
  });

  test("rejects stray markup in body", () => {
    expect(() => parseHanfeiziChapter("<onlyinclude>道者{{bad}}也。</onlyinclude>", "bad")).toThrow();
  });
});

describe("Han Feizi CoNLL-U parser", () => {
  test("parses sentences into rows and verifies Han character alignment", () => {
    const conllu = `# generator = Stanza 1.15.1, Classical Chinese (lzh, kyoto_nocharlm)

# sent_id = test-1.1
# row = 1
# text = 二柄者，刑德也。
1\t二\t二\tNUM\tn,数詞,数字,*\t_\t_\t_\t_\tSpaceAfter=No
2\t柄\t柄\tNOUN\tn,名詞,制度,儀礼\t_\t_\t_\t_\tSpaceAfter=No
3\t者\t者\tPART\tp,助詞,提示,*\t_\t_\t_\t_\tSpaceAfter=No
4\t刑\t刑\tNOUN\tn,名詞,制度,儀礼\t_\t_\t_\t_\tSpaceAfter=No
5\t德\t德\tNOUN\tn,名詞,描写,態度\t_\t_\t_\t_\tSpaceAfter=No
6\t也\t也\tPART\tp,助詞,句末,*\t_\t_\t_\t_\tSpaceAfter=No
`;
    const rows = parseChapterConllu(conllu, "test");
    expect(rows).toHaveLength(1);
    expect(rows[0]!.text).toBe("二柄者，刑德也。");
    expect(rows[0]!.sentences[0]!.tokens).toHaveLength(6);
  });
});
