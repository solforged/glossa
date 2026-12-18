import { describe, expect, test } from "bun:test";
import { alignKyotoToPunctuated, parseKyotoDocs, parseLeggeWikisource, type KyotoWord } from "./kyoto";

const tok = (form: string): KyotoWord => ({
  form, lemma: form, upos: "NOUN", xpos: "n,名詞,人,人", feats: {}, gloss: "test",
});

describe("Kyoto UD alignment and Legge Wikisource parser", () => {
  test("parses Legge bilingual Wikisource blocks and skips header/title/license", () => {
    const raw = `{{header
 | title = The Great Learning
}}
{{lang|zh|'''大學'''}}

'''The Great Learning'''

{{lang|zh|大學之道，在明明德。}}

What the Great Learning teaches, is to ''illustrate'' illustrious virtue.

{{translation license
|original={{pd-old}}
}}
[[Category:Chinese Classics]]`;
    const pairs = parseLeggeWikisource(raw, "test");
    expect(pairs).toHaveLength(1);
    expect(pairs[0]!.zh).toBe("大學之道，在明明德。");
    expect(pairs[0]!.en).toEqual(["What the Great Learning teaches, is to illustrate illustrious virtue."]);
  });

  test("aligns Kyoto tokens across punctuated blocks with minor glyph variants", () => {
    const tokens = [..."大學之道在明明德在親民"].map(tok);
    const aligned = alignKyotoToPunctuated(tokens, ["大學之道，", "在明明德，在親民。"], "test");
    expect(aligned.blocks[0]!.tokens.map((t) => t.form).join("")).toBe("大學之道");
    expect(aligned.blocks[0]!.punctAfter.get(3)).toBe("，");
    expect(aligned.blocks[1]!.tokens.map((t) => t.form).join("")).toBe("在明明德在親民");
    expect(aligned.blocks[1]!.punctAfter.get(3)).toBe("，");
    expect(aligned.blocks[1]!.punctAfter.get(6)).toBe("。");
  });

  test("skips stray punctuation mis-tagged as a content word", () => {
    const raw = [
      "# newdoc id = test_1",
      "# sent_id = test_1_1",
      "# text = “",
      "1\t“\t“\tVERB\tv,動詞,行為,動作\t_\t0\troot\t_\tSpaceAfter=No",
      "",
      "# sent_id = test_1_2",
      "# text = 諾",
      "1\t諾\t諾\tVERB\tv,動詞,行為,伝達\t_\t0\troot\t_\tGloss=agree",
      "",
    ].join("\n");
    const [doc] = parseKyotoDocs(raw);
    expect(doc!.tokens.map((t) => t.form)).toEqual(["諾"]);
  });
});
