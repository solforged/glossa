import { expect, test } from "bun:test";
import type { GlossGrammar } from "./beowulf-glossary";
import { nominalMorph } from "./beowulf-nominals";

function morph(lemma: string, surface: string, head: string, form: string, usage = ""): string | undefined {
  const entry: GlossGrammar = { lemma, surface, head, form, usage };
  return nominalMorph(entry);
}

test("reads noun gender alternatives without mistaking surface capitalization for a name", () => {
  expect(morph("sæ", "Sæ", ", mf.,", "; , ds.")).toBe("NOUN Case=Dat|Gender=Fem,Masc|Number=Sing");
  expect(morph("heafodsegn", "heafodsegn", ", mn.,", "; as.")).toBe("NOUN Case=Acc|Gender=Masc,Neut|Number=Sing");
  expect(morph("Scyldingas", "Scyldinga", ", m.,", "; gp.")).toBe("PROPN Case=Gen|Gender=Masc|Number=Plur");
  expect(morph("Hemming", "Hemninges", ", m.,", "; , nickname for Offa ; gs."))
    .toBe("PROPN Case=Gen|Gender=Masc|Number=Sing");
});

test("reads adjective agreement, comparison and strength", () => {
  expect(morph("brad", "brade", ", adj.,", "; , mis.")).toBe("ADJ Case=Ins|Degree=Pos|Gender=Masc|Number=Sing|Strength=Strong");
  expect(morph("god", "selre", ", comp. adj.,", "; nas.")).toBe("ADJ Case=Acc|Degree=Cmp|Gender=Neut|Number=Sing|Strength=Weak");
  expect(morph("god", "betsta", ", super. adj.,", "; mvs. wk.")).toBe("ADJ Case=Voc|Degree=Sup|Gender=Masc|Number=Sing|Strength=Weak");
  expect(morph("leof", "leofestan", ", adj.,", "; , mas. wk.")).toBe("ADJ Case=Acc|Degree=Sup|Gender=Masc|Number=Sing|Strength=Weak");
  expect(morph("forma", "forman", ", adj.,", "; , nds. wk.")).toBe("ADJ Case=Dat|Gender=Neut|Number=Sing|NumType=Ord|Strength=Weak");
  expect(morph("forma", "fyrmest", ", super. adj.,", "; , mns.")).toBe("ADJ Case=Nom|Degree=Sup|Gender=Masc|Number=Sing|Strength=Strong");
});

test("distinguishes adjectival participles, verbs, and agent nouns", () => {
  expect(morph("goldhroden", "goldhroden", ", adj.,", "; ; fns.", "pp."))
    .toBe("ADJ Case=Nom|Gender=Fem|Number=Sing|Strength=Strong|Tense=Past|VerbForm=Part");
  expect(morph("hioroweallende", "hioroweallende", ", adj.,", "; ; mas.", "uninfl. pres. ptc."))
    .toBe("ADJ Case=Acc|Gender=Masc|Number=Sing|Tense=Pres|VerbForm=Part");
  expect(morph("gylden", "gyldnum", ", adj.,", "; ; , mds.", "pp."))
    .toBe("ADJ Case=Dat|Degree=Pos|Gender=Masc|Number=Sing|Strength=Strong");
  expect(morph("ealodrincend", "ealodrincende", ", adj.,", "; ; , mnp.", "pres. ptc."))
    .toBe("NOUN Case=Nom|Gender=Masc|Number=Plur");
  expect(morph("drincan", "druncen", ", st. 3,", "; pp., mns.")).toBeUndefined();
});

test("uses explicit occurrence evidence to distinguish quantifier uses", () => {
  expect(morph("eall", "eallum", ", adj.,", "; , mdp.")).toBe("DET Case=Dat|Gender=Masc|Number=Plur|PronType=Tot");
  expect(morph("eall", "eallum", ", adj.,", "; ; , mdp.", "subst.")).toBe("PRON Case=Dat|Gender=Masc|Number=Plur|PronType=Tot");
  expect(morph("fela", "fela", ", adj.,", "; ; undecl., mas.", "w. part. gen.")).toBe("PRON Case=Acc|Gender=Masc|Number=Sing|PronType=Ind");
  expect(morph("eall", "ealles", ", adj.,", "; ; , ngs.", "adv.")).toBe("ADV");
  expect(morph("seo", "þone", ", demonstrative pron.,", "; , mas.")).toBeUndefined();
  expect(morph("heard", "hearde", ", adj.,", ";", "w. dat.")).toBeUndefined();
});
