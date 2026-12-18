import { describe, expect, test } from "bun:test";
import { parseJps } from "./jps";

const usfm = (...chapters: string[][]) =>
  ["\\id GEN", "\\h Genesis", ...chapters.flatMap((verses, c) => [`\\c ${c + 1}`, "\\p", ...verses.map((text, v) => `\\v ${v + 1} ${text}`)])].join("\n");
const ids = (book: ReturnType<typeof parseJps>) => book.verses.map((v) => `${v.chapter}.${v.verse} ${v.text}`);

describe("parseJps", () => {
  test("cuts the King James verses at the marks of the Hebrew verses", () => {
    const book = parseJps(usfm(["IN THE beginning.", "Second.", "(2-1) Laban rose."], ["(2-2) And Jacob went."]), ["IN THE", "In the"]);
    expect(ids(book)).toEqual(["1.1 In the beginning.", "1.2 Second.", "2.1 Laban rose.", "2.2 And Jacob went."]);
  });

  test("keeps a verse's own number for its text before the first mark, and carries a repeated mark on", () => {
    const book = parseJps(usfm(["THE WORD (1-1) A Psalm. (1-2) Be gracious.", "(1-3) Wash me.", "(1-3) And cleanse me.", "Rest (1-5) after."]), ["THE WORD", "The word"]);
    expect(ids(book)).toEqual([
      "1.1 The word A Psalm.", "1.2 Be gracious.", "1.3 Wash me. And cleanse me.", "1.4 Rest", "1.5 after.",
    ]);
  });

  test("takes a Psalter book's heading off its first psalm", () => {
    const book = parseJps(usfm(["BOOK I HAPPY IS the man."]), ["HAPPY IS", "Happy is"]);
    expect(ids(book)).toEqual(["1.1 Happy is the man."]);
    expect(book.headings.get(1)).toBe("Book I");
  });

  test("applies the corrections, and throws on one that does not apply", () => {
    const fixes = { unmarked: [["1.2", "1.3"]] as const, marks: { "1.4": [["1.5", "O God"]] as const } };
    const book = parseJps(usfm(["IN THE beginning.", "(1-1) Not this.", "(1-2) Nor this.", "Heading. O God, help."]), ["IN THE", "In the"], fixes);
    expect(ids(book)).toEqual(["1.1 In the beginning.", "1.2 Not this.", "1.3 Nor this.", "1.4 Heading.", "1.5 O God, help."]);
    expect(() => parseJps(usfm(["IN THE beginning."]), ["IN THE", "In the"], { marks: { "1.1": [["1.2", "Lo"]] } })).toThrow();
  });

  test("throws when a verse other than the first opens with capitals", () => {
    expect(() => parseJps(usfm(["IN THE beginning.", "AND GOD said."]), ["IN THE", "In the"])).toThrow(/opens with capitals/);
  });
});
