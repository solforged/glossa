import { expect, test } from "bun:test";
import { BtDictionary } from "../../../../packs/ang/build/bt";
import { Wiktionary } from "../../../../packs/ang/build/wiktionary";
import { sourceUnits } from "../../../../scripts/core/types";
import { buildBeowulf } from "./beowulf";
import type { BeowulfGlossary } from "./beowulf-glossary";
import { createBeowulfWords } from "./beowulf-words";

function fixture(glossary: BeowulfGlossary, overrides = "", bt = new BtDictionary([]), entries: unknown[] = []) {
  const wikt = new Wiktionary(entries.map((entry) => JSON.stringify(entry)).join("\n"));
  return createBeowulfWords(glossary, [{ path: "review.tsv", text: overrides }], bt, wikt);
}

test("same spelling has different contextual morphology from one line to another", () => {
  const work = buildBeowulf([{ id: "1", ang: "cyningas", en: "kings" }, { id: "2", ang: "cyningas", en: "kings" }], fixture(new Map([
    ["1:cyningas", [{ lemma: "cyning", morph: "NOUN Case=Nom|Number=Plur" }]],
    ["2:cyningas", [{ lemma: "cyning", morph: "NOUN Case=Acc|Number=Plur" }]],
  ])));
  expect(work.analyses).toEqual([
    ["cyning", "NOUN Case=Nom|Number=Plur", "e"],
    ["cyning", "NOUN Case=Acc|Number=Plur", "e"],
  ]);
  expect(work.rows.map((row) => sourceUnits(row, "ang")[0]?.lines)).toEqual([[[["cyningas", [0]]]], [[["cyningas", [1]]]]]);
});

test("overrides use exact surfaces and ordinals across the caesura, not headings or punctuation", () => {
  const work = buildBeowulf([{ id: "3", ang: "né, ... ne!", en: "nor ... not!", heading: "II" }], fixture(new Map(), [
    "3\t1\tné\tne\tCCONJ\tnor",
    "3\t2\tne\tne\tADV Polarity=Neg",
  ].join("\n")));
  expect(work.analyses).toEqual([["ne", "CCONJ", "e"], ["ne", "ADV Polarity=Neg", "e"]]);
  const [heading, verse] = sourceUnits(work.rows[0]!, "ang");
  expect(heading?.lines).toEqual([["II"]]);
  expect(verse?.lines).toEqual([[["né", [0], 0, "nor"], ",", " ... ", ["ne", [1]], "!"]]);
});

test("a joined written word keeps its ordered segments and one contextual gloss", () => {
  const work = buildBeowulf([{ id: "2041", ang: "béahgesyhð", en: "sees the ring" }], fixture(new Map(), [
    "2041\t1\tbéahgesyhð\tbēag\tNOUN Case=Acc|Number=Sing\tsees the ring\tbéah",
    "2041\t1\tbéahgesyhð\tgesēon\tVERB Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin\t\tgesyhð",
  ].join("\n")));
  expect(work.analyses).toEqual([
    ["bēag", "NOUN Case=Acc|Number=Sing", "e", "béah"],
    ["gesēon", "VERB Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin", "e", "gesyhð"],
  ]);
  expect(sourceUnits(work.rows[0]!, "ang")[0]?.lines).toEqual([[["béahgesyhð", [0, 1], 0, "sees the ring"]]]);
  expect(() => fixture(new Map(), [
    "2041\t1\tbéahgesyhð\tbēag\tNOUN\t\tbeah",
    "2041\t1\tbéahgesyhð\tgesēon\tVERB\t\tgesyhð",
  ].join("\n"))).toThrow('2041:1 segments must join to "béahgesyhð"');
});

test("reports missing evidence, competing readings, stale overrides and non-exact surfaces together", () => {
  const words = fixture(new Map([
    ["1:word", [{ lemma: "word", morph: "NOUN Case=Nom" }, { lemma: "word", morph: "NOUN Case=Acc" }]],
    ["1:ne", [{ lemma: "ne", morph: "ADV Polarity=Neg" }]],
  ]), "1\t2\teac\tēac\tADV\n2\t1\tword\tword\tNOUN");
  expect(() => buildBeowulf([{ id: "1", ang: "word éac né ne þā", en: "" }], words)).toThrow(
    'Beowulf annotation: 6 problem(s)\n' +
      '1:1 "word": 2 contextual glossary readings (word [NOUN Case=Nom]; word [NOUN Case=Acc])\n' +
      '1:2 "éac": review.tsv:1 expects "eac"\n' +
      '1:3 "né": repeated form in Slade\'s line; needs an occurrence override\n' +
      '1:4 "ne": repeated form in Slade\'s line; needs an occurrence override\n' +
      '1:5 "þā": no contextual glossary reading\n' +
      '2:1 "word": unused override at review.tsv:2',
  );
});

test("retains the reviewed funeral lemma, grammar and occurrence gloss ahead of the glossary", () => {
  const work = buildBeowulf([{ id: "26", ang: "Scyld", en: "Scyld" }], fixture(new Map([
    ["26:scyld", [{ lemma: "scyld", morph: "NOUN Case=Acc" }]],
  ])));
  expect(work.analyses).toEqual([["Scyld", "PROPN Case=Nom|Gender=Masc|Number=Sing", "e"]]);
  expect(sourceUnits(work.rows[0]!, "ang")[0]?.lines).toEqual([[[
    "Scyld", [0], 0, "Scyld Scefing, legendary founder of the Scylding dynasty of the Danes",
  ]]]);
});

test("dictionary heads restore length without merging homographs, names or compounds", () => {
  const bt = new BtDictionary([
    { id: "1", headword: "mód", body: "<column><gramGrp><pos>noun</pos></gramGrp><def>mind</def></column>" },
    { id: "2", headword: "ellen", body: "<column><gramGrp><pos>noun</pos></gramGrp><def>courage</def></column>" },
  ]);
  const words = fixture(new Map([
    ["1:mæg", [{ lemma: "mæg", morph: "NOUN Case=Nom|Number=Sing" }]],
    ["2:mæg", [{ lemma: "mæg", morph: "VERB Mood=Ind|Tense=Pres|VerbForm=Fin" }]],
    ["3:modes", [{ lemma: "mod", morph: "NOUN Case=Gen|Number=Sing" }]],
    ["3:modsefa", [{ lemma: "mōdsefa", morph: "NOUN Case=Nom|Number=Sing" }]],
    ["3:hroþgar", [{ lemma: "Hroðgar", morph: "PROPN Case=Nom|Number=Sing" }]],
  ]), "", bt, [
    { word: "mæg", pos: "noun", head_templates: [{ expansion: "mǣġ m" }], senses: [{ glosses: ["kinsman"] }] },
    { word: "mæg", pos: "verb", head_templates: [{ expansion: "mæġ" }], senses: [{ glosses: ["may"] }] },
    { word: "hroþgar", pos: "noun", head_templates: [{ expansion: "hrōþgār m" }], senses: [{ glosses: ["fixture"] }] },
  ]);
  expect(words.records.size).toBe(0);
  const work = buildBeowulf([
    { id: "1", ang: "maég", en: "kinsman" },
    { id: "2", ang: "mæg", en: "may" },
    { id: "3", ang: "módes módsefa Hróðgár", en: "" },
  ], words);
  expect(work.analyses).toEqual([
    ["mǣg", "NOUN Case=Nom|Number=Sing", "e"],
    ["mæg", "VERB Mood=Ind|Tense=Pres|VerbForm=Fin", "e"],
    ["mōd", "NOUN Case=Gen|Number=Sing", "e"],
    ["mōdsefa", "NOUN Case=Nom|Number=Sing", "e"],
    ["Hroðgar", "PROPN Case=Nom|Number=Sing", "e"],
  ]);
  expect(words.records.get("mod")?.entries.bt?.[0]?.sections[0]?.senses?.[0]?.gloss).toBe("mind");
  expect(words.records.get("mæg")?.entries.wikt?.map(({ head }) => head)).toEqual(["mǣg", "mæg"]);
  expect(words.records.has("ellen")).toBe(false);
  expect(words.records.has("modes")).toBe(false);
});
