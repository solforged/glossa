import { expect, test } from "bun:test";
import { proielPieces, type ProielToken } from "./proiel";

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
