import { expect, test } from "bun:test";
import { proielPieces, type ProielToken } from "./proiel";
import { markLosses } from "./proiel-bible";

const token = (form: string, before: string | null, after: string | null): ProielToken =>
  ({ id: form, form, lemma: form, pos: "Df", morphology: "---------n", relation: "aux", before, after, citation: "MATT 5.37" });

test("tokens printed with nothing or a hyphen between them are one written word", () => {
  const tokens = [token("sijai", null, null), token("þ", "-", null), token("þan", "-", " "), token("waurd", null, ": ")];
  const seen: [string, string | undefined][] = [];
  const pieces = proielPieces(tokens, (t, segment) => seen.push([t.form, segment]) - 1);
  expect(pieces).toEqual([["sijai-þ-þan", [0, 1, 2]], " ", ["waurd", [3]], ":"]);
  expect(seen).toEqual([["sijai", "sijai"], ["þ", "þ"], ["þan", "þan"], ["waurd", undefined]]);
});

test("what is printed before a token separates it, and a line keeps a leading lacuna", () => {
  const tokens = [token("ak", "...", " "), token("ana", null, null), token("izwis", " ", ".")];
  expect(proielPieces(tokens, () => 0)).toEqual(["...", ["ak", [0]], " ", ["ana", [0]], " ", ["izwis", [0]], "."]);
});

test("a run of lost verses is named over the next row, but not before the first row or after the last", () => {
  const verse = (chapter: number, verse: number) => ({ chapter, verse, text: `${chapter}.${verse}` });
  const english = [verse(12, 37), verse(12, 38), verse(12, 39), verse(12, 40), verse(13, 1), verse(13, 2), verse(13, 3), verse(13, 4)];
  const row = (id: string) => ({ id, sides: { en: [{ key: `kjv-${id}`, kind: "prose" as const, lines: [id] }] } });
  const rows = [row("12.38"), row("13.3")];
  markLosses(rows, english, () => false);
  expect(rows.map((r) => [r.id, r.sides.en.map((u) => [u.kind, u.lines[0]])])).toEqual([
    ["12.38", [["prose", "12.38"]]],
    ["13.3", [["head", "Verses 12:39–13:2 are lost."], ["prose", "13.3"]]],
  ]);
});
