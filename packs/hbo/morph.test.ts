import { expect, test } from "bun:test";
import { describeMorph } from "./morph";

test("labels Hebrew infinitives, participles, and nominal state accurately", () => {
  expect(describeMorph("VERB HebBinyan=PAAL|VerbForm=Inf")).toEqual({
    pos: "verb",
    form: "Qal infinitive absolute",
    props: [],
  });
  expect(describeMorph("VERB Definite=Cons|HebBinyan=HIFIL|VerbForm=Inf")).toEqual({
    pos: "verb",
    form: "Hiphil infinitive construct",
    props: [],
  });
  expect(describeMorph("VERB Gender=Masc|HebBinyan=PAAL|Number=Sing|VerbForm=Part|Voice=Act")).toEqual({
    pos: "verb",
    form: "Qal active participle, masculine singular absolute",
    props: [],
  });
  expect(describeMorph("VERB Definite=Cons|Gender=Masc|HebBinyan=PAAL|Number=Sing|VerbForm=Part|Voice=Act")).toEqual({
    pos: "verb",
    form: "Qal active participle, masculine singular construct",
    props: [],
  });
  // Bare feature probes without Number omit unmarked absolute state while naming explicit state.
  expect(describeMorph("VERB VerbForm=Part")).toEqual({ pos: "verb", form: "participle", props: [] });
  expect(describeMorph("ADJ Definite=Cons")).toEqual({ pos: "adjective", form: "construct", props: [] });
  expect(describeMorph("NOUN Definite=Def")).toEqual({ pos: "noun", form: "determined", props: [] });
  expect(describeMorph("NOUN Number=Sing")).toEqual({ pos: "noun", form: "singular absolute", props: [] });
});
