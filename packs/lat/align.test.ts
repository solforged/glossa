import { describe, expect, test } from "bun:test";
import { alignProse } from "./build/align";
import { readLasla, repairLasla, type LaslaToken } from "./build/lasla";

const token = (form: string, ...words: string[]): LaslaToken => ({
  form,
  words: (words.length ? words : [form]).map((word) => ({ form: word, lemma: word.toLowerCase(), upos: "X", feats: "_", variant: "" })),
});
const printed = (text: string) => text.split(" ").map((surface) => ({ surface, cite: "1" }));
const never = () => false;

describe("alignProse", () => {
  test("pairs spellings, joins and splits, and leaves other words over", () => {
    const tokens = [token("o"), token("rempublicam", "rem", "publicam"), token("quod"), token("si"), token("optume"),
      token("L."), token("iis"), token("dixit")];
    const { aligned, dropped } = alignProse(printed("O rem publicam quodsi optime L eis tandem"), tokens, never);
    expect(aligned.map((w) => [w.surface, w.match, w.token?.form])).toEqual([
      ["O", "same", "o"],
      ["rem", "same", "rem"],
      ["publicam", "same", "publicam"],
      ["quodsi", "same", "quodsi"],
      ["optime", "spelling", "optume"],
      ["L", "same", "L."],
      ["eis", "spelling", "iis"],
      ["tandem", "reading", undefined],
    ]);
    expect(dropped).toBe(1);
  });

  test("a near spelling that is another form is another word", () => {
    const { aligned } = alignProse(printed("sunt"), [token("sint")], (surface) => surface === "sunt");
    expect(aligned.map((w) => w.match)).toEqual(["reading"]);
  });
});

describe("repairLasla", () => {
  const row = (id: string, form: string, lemma: string, upos: string, feats: string) =>
    [id, form, lemma, upos, "X", feats, "_", "_", "_", "CitationHierarchy=Paragraphus_1", "_"].join("\t");
  const source = [
    "# sent_id = s1",
    row("1", "non", "non", "PART", "Polarity=Neg"),
    "2-3\tnonne\t_\t_\t_\t_\t_\t_\t_\t_\t_",
    row("3", "ne", "ne", "PART", "PartType=Int"),
    row("3", "ne", "ne", "PART", "PartType=Int"),
    "",
  ].join("\n");

  test("restores the first word of a range that repeats its second", () => {
    const { source: fixed, repaired } = repairLasla(source);
    expect(repaired).toEqual(["nonne"]);
    const [line] = readLasla(fixed);
    expect(line!.line).toBe("1");
    expect(line!.tokens.map((t) => [t.form, t.words.map((w) => `${w.form}:${w.lemma}:${w.feats}`)])).toEqual([
      ["non", ["non:non:Polarity=Neg"]],
      ["nonne", ["non:non:Polarity=Neg", "ne:ne:PartType=Int"]],
    ]);
  });
});
