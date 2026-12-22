import { describe, expect, test } from "bun:test";
import { pack as gothic } from "../../packs/got";
import { pack as egyptian } from "../../packs/egy";
import { pack as chinese } from "../../packs/lzh";
import { queryTerm, renderHighlightedSnippet, type SearchFold } from "./search-highlight";

function hasLoneSurrogate(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        i++;
      } else {
        return true;
      }
    } else if (c >= 0xdc00 && c <= 0xdfff) {
      return true;
    }
  }
  return false;
}

const snippet = (text: string, query: string, fold: SearchFold, maxChars?: number) =>
  renderHighlightedSnippet(text, [queryTerm(query, false, fold)], { fold, maxChars });

describe("renderHighlightedSnippet", () => {
  test("centers unspaced Classical Chinese snippets around matches past char 240", () => {
    const prefix = "子曰學而時習之不亦說乎有朋自遠方來不亦樂乎人不知而不慍不亦君子乎".repeat(10); // 330 Han chars
    const text = `${prefix}道可道非常道${"天下皆知美之為美斯惡已".repeat(20)}`;
    const html = snippet(text, "道可道", chinese.searchKey);
    expect(html.startsWith("… ")).toBe(true);
    expect(html.endsWith(" …")).toBe(true);
    expect(html).toContain("<mark>道可道</mark>");
  });

  test("does not drop late matches when a stray early space precedes a long unspaced run", () => {
    const text = `序 ${"天地玄黃宇宙洪荒日月盈昃辰宿列張".repeat(20)}君子務本${"本立而道生".repeat(10)}`;
    const html = snippet(text, "君子務本", chinese.searchKey);
    expect(html).toContain("<mark>君子務本</mark>");
  });

  test("highlights matches even when maxChars is smaller than default lead context", () => {
    const text = `${"alpha beta gamma ".repeat(15)}targetword ${"delta epsilon ".repeat(10)}`;
    const html = snippet(text, "targetword", (s) => s.toLowerCase(), 40);
    expect(html).toContain("<mark>targetword</mark>");
  });

  test("never slices mid-surrogate-pair for Gothic or CJK Ext B text", () => {
    // Odd leading BMP char shifts every 2-unit astral char so even offsets land mid-surrogate.
    const extB = `甲${"𠀀𠀁𠀂𠀃𠀄".repeat(60)}𠀅𠀆${"𠀇𠀈𠀉".repeat(50)}`;
    const noMatchEven = snippet(extB, "不存在", chinese.searchKey, 240);
    const noMatchOdd = snippet(extB, "不存在", chinese.searchKey, 241);
    expect(hasLoneSurrogate(noMatchEven)).toBe(false);
    expect(hasLoneSurrogate(noMatchOdd)).toBe(false);

    const extBHit = snippet(extB, "𠀅𠀆", chinese.searchKey, 240);
    expect(extBHit).toContain("<mark>𠀅𠀆</mark>");
    expect(hasLoneSurrogate(extBHit)).toBe(false);

    const extBHitOdd = snippet(extB, "𠀅𠀆", chinese.searchKey, 241);
    expect(extBHitOdd).toContain("<mark>𠀅𠀆</mark>");
    expect(hasLoneSurrogate(extBHitOdd)).toBe(false);

    // Gothic in Wulfila's alphabet (U+10330..U+1034A) with spaces between words.
    const gothText = `a ${"𐌰𐌱𐌲𐌳𐌴𐌵 ".repeat(45)}𐌲𐌿𐌸 ${"𐌷𐌸𐌹𐌺𐌻𐌼 ".repeat(40)}`;
    const gothNoMatch = snippet(gothText, "zzzz", gothic.searchKey, 240);
    expect(hasLoneSurrogate(gothNoMatch)).toBe(false);

    const gothHit = snippet(gothText, "𐌲𐌿𐌸", gothic.searchKey, 240);
    expect(gothHit).toContain("<mark>𐌲𐌿𐌸</mark>");
    expect(hasLoneSurrogate(gothHit)).toBe(false);
  });
});

test("a word the index keys whole is marked whole", () => {
  // The index folds a line first, so the dots and brackets Egyptian folding drops join the letters around them.
  expect(snippet("⸢šms.w⸣ Zꜣ-nh.t ḏd=f", "smsu", egyptian.searchKey)).toBe("⸢<mark>šms.w</mark>⸣ Zꜣ-nh.t ḏd=f");
  expect(snippet("⸢šms.w⸣ Zꜣ-nh.t ḏd=f", "f", egyptian.searchKey)).toBe("⸢šms.w⸣ Zꜣ-nh.t ḏd=<mark>f</mark>");
});
