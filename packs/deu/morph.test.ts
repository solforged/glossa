import { describe, expect, test } from "bun:test";
import { normalizeGermanMorph } from "./build/morph";
import { describeMorph } from "./morph";

describe("German morphology describer", () => {
  test("labels nouns, articles, pronouns, and adjectives", () => {
    expect(describeMorph("NOUN Case=Gen|Gender=Masc|Number=Sing")).toEqual({
      pos: "noun",
      form: "masculine genitive singular",
      props: [],
    });
    expect(describeMorph("DET Case=Dat|Definite=Def|Gender=Neut|Number=Sing|PronType=Art")).toEqual({
      pos: "definite article",
      form: "neuter dative singular",
      props: [],
    });
    expect(describeMorph("PRON Case=Acc|Person=3|PronType=Prs|Reflex=Yes")).toEqual({
      pos: "reflexive pronoun",
      form: "3rd person accusative",
      props: [],
    });
    expect(describeMorph("ADJ Case=Nom|Degree=Cmp|Gender=Fem|Number=Sing")).toEqual({
      pos: "adjective",
      form: "comparative feminine nominative singular",
      props: [],
    });
    expect(describeMorph("PRON Case=Nom|Number=Plur|Person=3|Polite=Form|PronType=Prs")).toEqual({
      pos: "personal pronoun",
      form: "3rd person nominative plural",
      props: ["formal"],
    });
  });

  test("labels finite verbs, subjunctive, modals, participles, and separable particles", () => {
    expect(describeMorph("VERB Mood=Sub|Number=Sing|Person=3|Tense=Past|VerbForm=Fin")).toEqual({
      pos: "verb",
      form: "3rd person singular past subjunctive",
      props: [],
    });
    expect(describeMorph("VERB Tense=Past|VerbForm=Part")).toEqual({
      pos: "verb",
      form: "past participle",
      props: [],
    });
    expect(normalizeGermanMorph("AUX", "Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin", "VMFIN")).toBe(
      "AUX Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|VerbType=Mod",
    );
    expect(describeMorph(normalizeGermanMorph("AUX", "Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin", "VMFIN"))).toEqual({
      pos: "auxiliary verb",
      form: "3rd person singular present indicative",
      props: ["modal"],
    });
    expect(describeMorph(normalizeGermanMorph("ADP", "_", "PTKVZ"))).toEqual({
      pos: "particle",
      form: "",
      props: ["separable verb particle"],
    });
    expect(describeMorph(normalizeGermanMorph("PART", "_", "PTKZU"))).toEqual({
      pos: "particle",
      form: "",
      props: ["infinitive marker"],
    });
  });
});
