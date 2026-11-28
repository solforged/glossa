import { expect, test } from "bun:test";
import { describeMorph } from "../morph";
import { robinsonMorph } from "./robinson";

test("verbs keep the AGDT conversion's tenses; second tenses and deponents become their tense and voice", () => {
  expect(robinsonMorph("V-2AAI-3S", "λέγω")).toBe("VERB Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act");
  expect(robinsonMorph("V-IAI-3S", "λέγω")).toBe("VERB Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act");
  expect(robinsonMorph("V-RPP-ASN-ATT", "γράφω")).toBe("VERB Aspect=Perf|Case=Acc|Gender=Neut|Number=Sing|Tense=Past|VerbForm=Part|Voice=Pass");
  expect(robinsonMorph("V-PNI-3S", "ἔρχομαι")).toBe("VERB Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Mid,Pass");
  expect(robinsonMorph("V-AON", "ἀποκρίνομαι")).toBe("VERB Tense=Past|VerbForm=Inf|Voice=Pass");
  expect(robinsonMorph("V-PAI-3S", "εἰμί")).toMatch(/^AUX /u);
  expect(describeMorph(robinsonMorph("V-2RAP-NSM", "οἶδα")).form).toBe("perfect active participle, masculine nominative singular");
});

test("pronouns take their type from the tag, possessives are adjectives of the possessed", () => {
  expect(robinsonMorph("P-1NS-K", "κἀγώ")).toBe("PRON Case=Nom|Number=Sing|Person=1|PronType=Prs");
  expect(robinsonMorph("P-GSM", "αὐτός")).toBe("PRON Case=Gen|Gender=Masc|Number=Sing|PronType=Prs");
  expect(robinsonMorph("K-ASN", "ὅσος")).toBe("PRON Case=Acc|Gender=Neut|Number=Sing|PronType=Rel");
  expect(robinsonMorph("S-2SAPM", "σός")).toBe("ADJ Case=Acc|Gender=Masc|Number=Plur");
  expect(robinsonMorph("T-NSF", "ὁ")).toBe("DET Case=Nom|Gender=Fem|Number=Sing|PronType=Art");
});

test("suffixes give degree and polarity; names, numerals, Hebrew and Aramaic words are told apart", () => {
  expect(robinsonMorph("A-NSM-N", "οὐδείς")).toBe("ADJ Case=Nom|Gender=Masc|Number=Sing|Polarity=Neg");
  expect(robinsonMorph("ADV-C", "μᾶλλον")).toBe("ADV Degree=Cmp");
  expect(robinsonMorph("CONJ", "ἵνα")).toBe("SCONJ");
  expect(robinsonMorph("N-GSM", "Ἰησοῦς")).toMatch(/^PROPN /u);
  expect(robinsonMorph("A-NUI", "δώδεκα")).toBe("NUM");
  expect(describeMorph(robinsonMorph("HEB", "ἀμήν")).pos).toBe("foreign word");
});

test("an unknown tag or value stops the build", () => {
  expect(() => robinsonMorph("V-PAZ-3S", "λέγω")).toThrow("tense, voice and mood");
  expect(() => robinsonMorph("N-NSF-X", "βίβλος")).toThrow("suffix");
  expect(() => robinsonMorph("Z-NSF", "βίβλος")).toThrow("part of speech");
});
