import { expect, test } from "bun:test";
import { cut, fixText, textOf, type Span, type Word } from "./text";

const printed = (spans: Span[], fix?: [string, string]) => {
  const text = textOf(spans);
  if (fix) fixText(text, fix[0], fix[1], "test");
  const words: Word[] = [];
  const parts = cut(text, "test", words, /[ ]/gu);
  return { line: parts.map((part) => (typeof part === "string" ? part : words[part]!.surface)).join(""), words };
};

test("letters an editor deletes within a word are left out; a deleted prefix stays in brackets", () => {
  const within = printed([{ text: "προ", kind: "text" }, { text: "σ", kind: "deleted" }, { text: "τίθεσαι", kind: "text" }]);
  expect(within.line).toBe("προτίθεσαι");
  expect(within.words.map((w) => w.deleted ?? false)).toEqual([false]);
  const prefix = printed([{ text: "τὸ ", kind: "text" }, { text: "ἀνα", kind: "deleted" }, { text: "λεγόμενον", kind: "text" }]);
  expect(prefix.line).toBe("τὸ [ἀνα]λεγόμενον");
});

test("a space a repair adds is the author’s text, so it parts a deleted prefix from the word before", () => {
  const spans: Span[] = [{ text: "καὶ σὺ", kind: "text" }, { text: "μ", kind: "deleted" }, { text: "βούλευσαι", kind: "text" }];
  expect(printed(spans, ["καὶ σὺμβούλευσαι", "καὶ σὺ μβούλευσαι"]).line).toBe("καὶ σὺ [μ]βούλευσαι");
});
