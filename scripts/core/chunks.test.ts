import { describe, expect, test } from "bun:test";
import { chunkSection } from "./chunks";
import type { Paragraph, Sentence } from "./conllu";

const makeSent = (id: string, words: number): Sentence => ({
  unit: "s1",
  par: 1,
  id,
  text: Array.from({ length: words }, (_, i) => `слово${i}`).join(" ") + ".",
  surfaces: [],
});

describe("chunkSection", () => {
  test("keeps short paragraphs intact and splits long paragraphs into balanced continuation rows", () => {
    const shortPar: Paragraph = {
      par: 1,
      text: makeSent("s1-p1-s1", 40).text,
      sentences: [makeSent("s1-p1-s1", 40)],
    };
    const longSents = [60, 55, 65, 50, 60].map((w, i) => makeSent(`s1-p2-s${i + 1}`, w));
    const longPar: Paragraph = {
      par: 2,
      text: longSents.map((s) => s.text).join(" "),
      sentences: longSents,
    };

    const rows = chunkSection([shortPar, longPar]);
    expect(rows.map((r) => [r.id, r.origPar, r.continues])).toEqual([
      ["1", 1, false],
      ["2", 2, false],
      ["3", 2, true],
      ["4", 2, true],
    ]);
    // Joining the split rows reconstructs the original paragraph verbatim.
    expect(rows.slice(1).map((r) => r.text).join(" ")).toBe(longPar.text);
  });
});
