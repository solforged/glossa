import { describe, expect, test } from "bun:test";
import { describeMorph } from "./morph";

describe("Russian morphology describer", () => {
  test("labels nouns with animacy, gender, case, and prepositional override", () => {
    expect(describeMorph("NOUN Animacy=Inan|Case=Loc|Gender=Neut|Number=Sing")).toEqual({
      pos: "noun",
      form: "neuter prepositional singular",
      props: ["inanimate"],
    });
    expect(describeMorph("NOUN Animacy=Anim|Case=Gen|Gender=Masc|Number=Plur")).toEqual({
      pos: "noun",
      form: "masculine genitive plural",
      props: ["animate"],
    });
    expect(describeMorph("PROPN Animacy=Anim|Case=Dat|Gender=Masc|NameType=Prs|Number=Sing")).toEqual({
      pos: "proper noun",
      form: "masculine dative singular",
      props: ["animate", "personal name"],
    });
    expect(describeMorph("PROPN Animacy=Inan|Case=Nom|Gender=Masc|NameType=Com|Number=Sing")).toEqual({
      pos: "proper noun",
      form: "masculine nominative singular",
      props: ["inanimate"],
    });
    expect(describeMorph("ADJ Case=Gen|Degree=Pos|Gender=Masc|NumForm=Combi|NumType=Ord|Number=Sing")).toEqual({
      pos: "adjective",
      form: "masculine genitive singular",
      props: ["ordinal", "written in digits"],
    });
  });

  test("labels past finite verbs with gender, reflexive verbs, participles, short forms, and converbs", () => {
    expect(describeMorph("VERB Aspect=Perf|Gender=Masc|Mood=Ind|Number=Sing|Tense=Past|VerbForm=Fin|Voice=Act")).toEqual({
      pos: "verb",
      form: "masculine singular past indicative",
      props: ["perfective"],
    });
    expect(describeMorph("VERB Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Mid")).toEqual({
      pos: "verb",
      form: "3rd person singular present indicative reflexive",
      props: ["imperfective"],
    });
    expect(describeMorph("VERB Aspect=Imp|Tense=Pres|VerbForm=Conv|Voice=Act")).toEqual({
      pos: "verb",
      form: "present adverbial participle",
      props: ["imperfective"],
    });
    expect(describeMorph("ADJ Gender=Neut|Number=Sing|Variant=Short")).toEqual({
      pos: "adjective",
      form: "short neuter singular",
      props: [],
    });
    expect(describeMorph("VERB Aspect=Perf|Gender=Fem|Number=Sing|Tense=Past|Variant=Short|VerbForm=Part|Voice=Pass")).toEqual({
      pos: "verb",
      form: "past passive participle, short feminine singular",
      props: ["perfective"],
    });
  });
});
