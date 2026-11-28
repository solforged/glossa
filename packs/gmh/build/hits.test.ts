import { expect, test } from "bun:test";
import { describeMorph } from "../morph";
import { hitsMorph } from "./hits";

test("inflection is read by its values, whatever their number and order", () => {
  expect(hitsMorph("PI|Nom.Sg")).toBe("PRON Case=Nom|Number=Sing|PronType=Ind");
  expect(hitsMorph("PI|*.Nom.Sg.st")).toBe("PRON Case=Nom|Number=Sing|PronType=Ind|Strength=Strong");
  expect(hitsMorph("ADJA|Pos.*.Gen.Pl..%.~.+.~.wk")).toBe("ADJ Case=Gen|Degree=Pos|Number=Plur|Strength=Weak");
  expect(hitsMorph("VVFIN|(Subj).Past.Pl.3")).toBe("VERB Mood=Sub|Number=Plur|Person=3|Tense=Past|VerbForm=Fin");
  expect(hitsMorph("NA|Akk.S,P")).toBe("NOUN Case=Acc|Number=Plur,Sing");
});

test("joined forms take their class from the first part and the inflection from the part that has one", () => {
  // zallen = ze allen, erz = er ez, dune = du ne
  expect(hitsMorph("APPR+DIA|Fem.Dat.Pl.st")).toBe("ADP Case=Dat|Gender=Fem|Number=Plur|Strength=Strong");
  expect(hitsMorph("PPER|Masc.Nom.Sg.3+PPER|Neut.Akk.Sg.3")).toBe("PRON Case=Nom|Gender=Masc|Number=Sing|Person=3|PronType=Prs");
  expect(hitsMorph("PPER-PTKNEG|Nom.Sg.2")).toBe("PRON Case=Nom|Number=Sing|Person=2|Polarity=Neg|PronType=Prs");
});

test("possessives take their possessor from MHDBDB's pronoun lemma", () => {
  expect(hitsMorph("DPOSA|Masc.Nom.Sg.st", "er"))
    .toBe("DET Case=Nom|Gender=Masc|Number=Sing|Number[psor]=Sing|Person[psor]=3|Poss=Yes|PronType=Prs|Strength=Strong");
  expect(hitsMorph("DPOSA|Masc.Nom.Sg.st")).not.toContain("psor");
  expect(() => hitsMorph("DPOSA|Masc.Nom.Sg.st", "mîn")).toThrow("possessor");
});

test("a malformed tag is undefined, an unknown value or class stops the build", () => {
  expect(hitsMorph("*.Nom.Pl.3")).toBeUndefined();
  expect(hitsMorph("NA|Akk..Gen.Pl")).toBeUndefined();
  expect(() => hitsMorph("NA|Dat.Du")).toThrow("Unknown HiTS value");
  expect(() => hitsMorph("XY|_")).toThrow("Unknown HiTS word class");
});

test("the shared labels name articles, modals and separable particles", () => {
  expect(describeMorph(hitsMorph("DDART|Masc.Nom.Sg")!)).toEqual({ pos: "definite article", form: "masculine nominative singular", props: [] });
  expect(describeMorph(hitsMorph("APPRART|Masc.Dat.Sg")!).pos).toBe("preposition with article");
  expect(describeMorph(hitsMorph("VMFIN|Ind.Pres.Pl.2")!)).toEqual({ pos: "auxiliary verb", form: "2nd person plural present indicative", props: ["modal"] });
  expect(describeMorph(hitsMorph("PTKVZ|_")!).props).toEqual(["separable verb particle"]);
});
