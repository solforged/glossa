import { expect, test } from "bun:test";
import { describeMorph } from "../../../../packs/ang/morph";
import { otherMorph } from "./beowulf-grammar";
import type { GlossGrammar } from "./beowulf-glossary";

function entry(lemma: string, head: string, form = "", usage = "", surface = lemma, line?: string): GlossGrammar {
  return { lemma, head, form, usage, surface, ...(line === undefined ? {} : { line }) };
}

test("distinguishes finite mood, tense, and contextual person", () => {
  expect(otherMorph(entry("gefrignan", ", st. 3,", "; , pret. 1p.,")))
    .toBe("VERB Mood=Ind|Number=Plur|Person=1|Tense=Past|VerbForm=Fin");
  expect(otherMorph(entry("willan", "anom.", "; neg. , pret. subj., 1s.")))
    .toBe("AUX Mood=Sub|Number=Sing|Person=1|Polarity=Neg|Tense=Past|VerbForm=Fin");
  expect(otherMorph(entry("beon / wesan", "anom. + st. 5", "pret. imp. 2s.")))
    .toBe("AUX Mood=Imp|Number=Sing|Person=2|Tense=Pres|VerbForm=Fin");
  expect(otherMorph(entry("gebidan", "st. 1", "pres. imp., p.")))
    .toBe("VERB Mood=Imp|Number=Plur|Person=2|Tense=Pres|VerbForm=Fin");
});

test("uses the occurrence, not the preterite-present class or another sense of the same verb", () => {
  expect(otherMorph(entry("magan", "pret-pres.", "pres. 1s.")))
    .toBe("AUX Mood=Ind|Number=Sing|Person=1|Tense=Pres|VerbForm=Fin");
  expect(otherMorph(entry("habban", "wk. 3", "pret. 3s.", "w. uninfl. pp.")))
    .toBe("AUX Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin");
  expect(otherMorph(entry("habban", "wk. 3", "pret. 3s.")))
    .toBe("VERB Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin");
});

test("interprets inflected infinitives and participial agreement", () => {
  const infinitive = otherMorph(entry("gebidan", "st. 1", "infl. inf."));
  expect(infinitive).toBe("VERB Case=Dat|VerbForm=Inf");
  expect(describeMorph(infinitive!).form).toBe("dative infinitive");
  expect(otherMorph(entry("onsendan", "wk. 1", "pp., aas.", "", "onsended", "2266")))
    .toBe("VERB Case=Acc|Gender=Neut|Number=Sing|Tense=Past|VerbForm=Part");
  expect(otherMorph(entry("beran", "st. 4", "pres. ptc., mns.")))
    .toBe("VERB Case=Nom|Gender=Masc|Number=Sing|Tense=Pres|VerbForm=Part");
  expect(describeMorph("ADJ Case=Nom|Gender=Masc|Number=Sing|Tense=Past|VerbForm=Part"))
    .toEqual({ pos: "adjective", form: "past participle, masculine nominative singular", props: [] });
});

test("uses attested dual and agreement features without assigning gender to first-person pronouns", () => {
  expect(otherMorph(entry("ic, wit, we", "personal pron.", "dp. dual")))
    .toBe("PRON Case=Dat|Number=Dual|Person=1|PronType=Prs");
  expect(otherMorph(entry("he, heo, hit", "personal pron.", "fds.")))
    .toBe("PRON Case=Dat|Gender=Fem|Number=Sing|Person=3|PronType=Prs");
  const possessive = otherMorph(entry("uncer", "adj. poss.", "mdp. wk."));
  expect(possessive).toBe("DET Case=Dat|Gender=Masc|Number=Plur|Number[psor]=Dual|Person[psor]=1|Poss=Yes|PronType=Prs|Strength=Weak");
  expect(describeMorph(possessive!).props).toContain("1st person dual possessor");
});

test("distinguishes demonstrative and relative particles, adpositions, and conjunctions", () => {
  expect(otherMorph(entry("se, seo, þæt; þa", "demonstrative pron.", "fas.", "dem. adj.")))
    .toBe("DET Case=Acc|Gender=Fem|Number=Sing|PronType=Dem");
  expect(otherMorph(entry("þe", ". relative particle pron.", "mds.", "relative (w. dem.)")))
    .toBe("PART PronType=Rel");
  expect(otherMorph(entry("þe", "relative particle pron.", "nnn.", "w. conj."))).toBe("PART");
  expect(otherMorph(entry("be, bi", "prep., with dat."))).toBe("ADP");
  expect(otherMorph(entry("to", "prep., with infl.inf."))).toBe("PART PartType=Inf");
  expect(otherMorph(entry("ond", "conj."))).toBe("CCONJ");
  expect(otherMorph(entry("þenden", "conj."))).toBe("SCONJ");
});

test("keeps numerical and adverbial features and leaves noun headers to the nominal parser", () => {
  expect(otherMorph(entry("fif", "adj. card. num.", "undecl., nap.")))
    .toBe("NUM Case=Acc|Gender=Neut|Number=Plur|NumType=Card");
  expect(otherMorph(entry("þridda", "adj. ord. num.", "mds. wk.")))
    .toBe("ADJ Case=Dat|Gender=Masc|Number=Sing|NumType=Ord|Strength=Weak");
  expect(otherMorph(entry("hraþe", "adv.", "comparative"))).toBe("ADV Degree=Cmp");
  expect(otherMorph(entry("ne", "adv."))).toBe("ADV Polarity=Neg");
  expect(otherMorph(entry("þing", "n.", "as."))).toBeUndefined();
});
