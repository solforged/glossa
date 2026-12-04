import { expect, test } from "bun:test";
import { cut, textOf, type Word } from "../lib/text";
import { parseEnglish, parseGreek } from "./perseus";

test("preserves the edition's transposition and makes a partly marked deletion a whole verse", () => {
  const { rows } = parseGreek(`<TEI><text><body><div type="edition">
    <milestone unit="card" n="1"/><l n="1">Μοῦσαι</l>
    <milestone unit="card" n="168"/><l n="168">Ζεύς</l>
    <l n="170">καὶ τοί</l><l n="169">τηλοῦ</l>
    <l n="169a"><del>τοῦ δεσμὸ</del>ν ἔλυσε.</l><l n="174">μηκέτι</l>
  </div></body></text></TEI>`, true);
  expect(rows.map(({ id, verses }) => [id, verses.map(({ n }) => n)])).toEqual([
    ["1", ["1"]], ["168", ["168", "170", "169"]], ["169a", ["169a"]], ["174", ["174"]],
  ]);
  const words: Word[] = [];
  const deleted = rows[2]!.verses[0]!;
  const pieces = cut(textOf(deleted.spans), deleted.n, words, /[ .]/gu);
  expect(pieces.map((part) => typeof part === "string" ? part : words[part]!.surface).join("")).toBe("[τοῦ δεσμὸν ἔλυσε.]");
  expect(words.filter((word) => !word.deleted)).toEqual([]);
});

test("a card starting inside a translated verse does not swallow prose or carry a note into the next card", () => {
  const rows = parseEnglish(`<TEI><text><body><div type="translation">
    <l n="1"><milestone unit="card" n="1"/>Sing of the Muses.</l>
    <l n="169a">Zeus freed him.<note>See <hi>the scholia</hi> &amp; other sources.</note>
    <milestone unit="card" n="174"/>Would that I had never lived then.</l>
  </div></body></text></TEI>`, ["1", "174"], new Set(["169a"]));
  expect([...rows]).toEqual([
    ["1", { paragraphs: ["Sing of the Muses."], notes: [] }],
    ["169a", { paragraphs: ["Zeus freed him."], notes: ["See <i>the scholia</i> &amp; other sources."] }],
    ["174", { paragraphs: ["Would that I had never lived then."], notes: [] }],
  ]);
});
