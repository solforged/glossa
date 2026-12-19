import { describe, expect, test } from "bun:test";
import { applyContextGlosses, parseContextGlosses, parseSourceTsv, parseTsvMap } from "./source-tsv";
import type { Piece } from "./types";

describe("source TSV parser", () => {
  test("parses headings, sequential paragraphs, multi-paragraph rowIds, and note keys", () => {
    const sample = [
      "H\ts-1\tLeben und Kosmos\tLife and Cosmos",
      "P\t1\tDas organische Leben ist ein Urphänomen.",
      "P\t2\tErster Absatz.\tsb-heraklit",
      "P\t2\tZweiter Absatz.",
    ].join("\n");
    const parsed = parseSourceTsv(sample, "test.tsv");
    expect(parsed.records).toHaveLength(4);
    expect(parsed.paragraphs).toEqual([
      { kind: "par", par: 1, rowId: "1", text: "Das organische Leben ist ein Urphänomen.", noteIds: [] },
      { kind: "par", par: 2, rowId: "2", text: "Erster Absatz.", noteIds: ["sb-heraklit"] },
      { kind: "par", par: 3, rowId: "2", text: "Zweiter Absatz.", noteIds: [] },
    ]);
  });

  test("marks C records as carrying on the paragraph before", () => {
    const parsed = parseSourceTsv("P\t3.1\tErster Theil.\nC\t4.1\tFortsetzung.\t4-1", "test.tsv");
    expect(parsed.paragraphs.map((p) => [p.rowId, p.continues, p.noteIds])).toEqual([
      ["3.1", undefined, []],
      ["4.1", true, ["4-1"]],
    ]);
  });

  test("rejects duplicate keys in translation TSV maps", () => {
    expect(() => parseTsvMap("1\tFirst\n1\tSecond\n", "en.tsv")).toThrow(/duplicate key "1"/);
  });

  test("glosses one exact occurrence, skipping punctuation and counting a contraction once", () => {
    const pieces: Piece[] = [["hat", [0]], ", ", ["im", [1, 2]], " ", ["hat", [0]], "."];
    const glosses = parseContextGlosses("# Comment\nintro\t1\t3\that\towes\nintro\t2\t1\that\thas\n", "gloss.tsv");
    applyContextGlosses(pieces, glosses.get("intro:1")!, "intro:1");
    expect(pieces).toEqual([["hat", [0]], ", ", ["im", [1, 2]], " ", ["hat", [0], 0, "owes"], "."]);
    expect(() => applyContextGlosses(pieces.slice(2), glosses.get("intro:1")!, "intro:1"))
      .toThrow(/expects "hat", found no word/);
    expect(() => applyContextGlosses([["ist", [0]]], glosses.get("intro:2")!, "intro:2"))
      .toThrow(/expects "hat", found "ist"/);
  });

  test("rejects malformed and duplicate gloss anchors", () => {
    const line = "intro\t1\t2\that\towes";
    expect(() => parseContextGlosses(`${line}\n${line}\n`, "gloss.tsv")).toThrow(/duplicate context gloss/);
    expect(() => parseContextGlosses("intro\t1\t0\that\towes", "gloss.tsv")).toThrow(/malformed context gloss/);
  });
});
