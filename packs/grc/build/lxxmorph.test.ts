import { expect, test } from "bun:test";
import { describeMorph } from "../morph";
import { lxxHeadwords, lxxMorph } from "./lxxmorph";

test("verbs keep the AGDT conversion's tenses and aspects; εἰμί is the auxiliary", () => {
  expect(lxxMorph("verb", "aor ind act 3rd sg", "λέγω")).toBe("VERB Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act");
  expect(lxxMorph("verb", "imperf ind mid/pass 3rd sg", "ἔρχομαι"))
    .toBe("VERB Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Mid,Pass");
  expect(lxxMorph("participle", "perf ptc pass neut acc sg", "γράφω"))
    .toBe("VERB Aspect=Perf|Case=Acc|Gender=Neut|Number=Sing|Tense=Past|VerbForm=Part|Voice=Pass");
  expect(lxxMorph("verb", "pres ind act 3rd sg", "εἰμί")).toMatch(/^AUX /u);
  expect(describeMorph(lxxMorph("verb", "aor imperat act 2nd sg", "λέγω")).form).toBe("2nd person singular aorist imperative active");
});

test("an open value set is an ambiguous feature", () => {
  expect(describeMorph(lxxMorph("adjective", "neut nom/voc/acc pl", "ἅγιος")).form).toBe("neuter accusative, nominative or vocative plural");
});

test("pronouns take their type from the lemma; possessives are adjectives", () => {
  expect(lxxMorph("pronoun", "gen sg", "αὐτός")).toBe("PRON Case=Gen|Number=Sing|PronType=Prs");
  expect(lxxMorph("pronoun", "masc nom pl", "ὅς")).toBe("PRON Case=Nom|Gender=Masc|Number=Plur|PronType=Rel");
  expect(lxxMorph("pronoun", "masc acc sg", "σός")).toBe("ADJ Case=Acc|Gender=Masc|Number=Sing");
  expect(lxxMorph("article", "fem nom sg", "ὁ")).toBe("DET Case=Nom|Gender=Fem|Number=Sing|PronType=Art");
});

test("uninflected words: subordinators, negatives and names", () => {
  expect(lxxMorph("conjunction", "", "ἵνα")).toBe("SCONJ");
  expect(lxxMorph("conjunction", "", "καί")).toBe("CCONJ");
  expect(lxxMorph("particle", "", "οὐ")).toBe("PART Polarity=Neg");
  expect(lxxMorph("proper noun", "", "Ισραηλ")).toMatch(/^PROPN/u);
});

test("an unknown part of speech, value or pronoun stops the build", () => {
  expect(() => lxxMorph("adverb/verb", "", "ἄγε/ἄγω")).toThrow("part of speech");
  expect(() => lxxMorph("verb", "aor ind act 3rd du", "λέγω")).toThrow('value "du"');
  expect(() => lxxMorph("pronoun", "masc nom sg", "ὁ")).toThrow("no pronoun type");
});

test("the dictionaries' headwords for lemmas they lack", () => {
  expect(lxxHeadwords("πορεύομαι")).toContain("πορεύω");
  expect(lxxHeadwords("βδελύσσω")).toContain("βδελύσσομαι");
  expect(lxxHeadwords("ὀρθῶς")[0]).toBe("ὀρθός");
  expect(lxxHeadwords("ἀληθῶς")).toContain("ἀληθής");
  // The accent of a headword found by its ending may be wrong: the lookup ignores it where it must (ἄφρων).
  expect(lxxHeadwords("ἀφρόνως")).toContain("ἀφρων");
  expect(lxxHeadwords("σωτήριον")).toContain("σωτήριος");
  expect(lxxHeadwords("ἐπιγινώσκω")[0]).toBe("ἐπιγιγνώσκω");
  expect(lxxHeadwords("καταγίνομαι")[0]).toBe("καταγίγνομαι");
  expect(lxxHeadwords("σύλλημψις")[0]).toBe("σύλληψις");
});
