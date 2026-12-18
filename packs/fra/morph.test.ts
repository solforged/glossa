import { describe, expect, test } from "bun:test";
import { normalizeFrenchMorph } from "./build/morph";
import { describeMorph } from "./morph";

describe("French morphology describer", () => {
  test("labels nouns, articles, pronouns, and adjectives", () => {
    expect(describeMorph(normalizeFrenchMorph("NOUN", "Gender=Fem|Number=Plur"))).toEqual({
      pos: "noun",
      form: "feminine plural",
      props: [],
    });
    expect(describeMorph(normalizeFrenchMorph("DET", "Definite=Def|Number=Sing|PronType=Art"))).toEqual({
      pos: "definite article",
      form: "singular",
      props: [],
    });
    expect(describeMorph(normalizeFrenchMorph("PRON", "Case=Nom|Emph=No|Gender=Masc|Number=Sing|Person=3|PronType=Prs"))).toEqual({
      pos: "personal pronoun",
      form: "3rd person masculine nominative singular",
      props: [],
    });
    expect(describeMorph(normalizeFrenchMorph("PRON", "Person=3|PronType=Prs|Reflex=Yes"))).toEqual({
      pos: "reflexive pronoun",
      form: "3rd person",
      props: [],
    });
    expect(describeMorph(normalizeFrenchMorph("ADJ", "Degree=Pos|Gender=Fem|Number=Plur"))).toEqual({
      pos: "adjective",
      form: "feminine plural",
      props: [],
    });
  });

  test("labels finite verbs, subjunctive, conditional, and past/present participles", () => {
    expect(describeMorph(normalizeFrenchMorph("VERB", "Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin"))).toEqual({
      pos: "verb",
      form: "3rd person singular past indicative",
      props: [],
    });
    expect(describeMorph(normalizeFrenchMorph("VERB", "Mood=Sub|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin"))).toEqual({
      pos: "verb",
      form: "3rd person singular imperfect subjunctive",
      props: [],
    });
    expect(describeMorph(normalizeFrenchMorph("VERB", "Mood=Cnd|Number=Plur|Person=3|Tense=Pres|VerbForm=Fin"))).toEqual({
      pos: "verb",
      form: "3rd person plural present conditional",
      props: [],
    });
    expect(describeMorph(normalizeFrenchMorph("VERB", "Gender=Masc|Number=Sing|VerbForm=Part|Voice=Act"))).toEqual({
      pos: "verb",
      form: "past participle, masculine singular",
      props: [],
    });
    expect(describeMorph(normalizeFrenchMorph("VERB", "Gender=Fem|Number=Plur|VerbForm=Part|Voice=Pass"))).toEqual({
      pos: "verb",
      form: "past passive participle, feminine plural",
      props: [],
    });
    expect(describeMorph(normalizeFrenchMorph("VERB", "Tense=Pres|VerbForm=Part"))).toEqual({
      pos: "verb",
      form: "present participle",
      props: [],
    });
  });
});
