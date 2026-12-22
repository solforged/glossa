import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pack } from "../../../../packs/ang";
import { BtDictionary, btKey } from "../../../../packs/ang/build/bt";
import { Wiktionary } from "../../../../packs/ang/build/wiktionary";
import { Concordance, type Outputs } from "../../../../scripts/core/outputs";
import { corpusDictionaryIds, splitDictRecords } from "../../../../scripts/core/pack";
import type { Analysis, LemmaStat } from "../../../../scripts/core/types";
import type { DictHit } from "../../../../src/lib/dict";
import { dictionaryHtmlFor } from "../../../../src/lib/entry-html";
import { addWorkDictionary, dictionaryConcordance } from "./dictionary";

const noBt = new BtDictionary([]);
const noWikt = new Wiktionary("");
const poemWork = (analyses: Analysis[]) => [{ slug: "beowulf", analyses }];

test("requires nonempty definitions, exact attested readings and no duplicate rows", () => {
  const analyses: Analysis[] = [["Bēowulf", "PROPN Case=Nom", "e"]];
  const row = "Bēowulf\tPROPN\t-\tA hero of the Geats.";
  const invalid = [
    ["\t\t\t", "expected lemma, UPOS"],
    ["Bēowulf\tPROPN\t-\t ", "expected lemma, UPOS"],
    ["Beowulf\tPROPN\t-\tA hero of the Geats.", "no Beowulf reading for Beowulf [PROPN]"],
    ["Bēowulf\tNOUN\t-\tA hero of the Geats.", "no Beowulf reading for Bēowulf [NOUN]"],
  ];
  for (const [text, reason] of invalid) {
    expect(() => addWorkDictionary("beowulf", poemWork(analyses), [{ path: "names.tsv", text: `# Glossary\n${text}` }], new Map(), noBt, noWikt))
      .toThrow(`names.tsv:2: ${reason}`);
  }
  expect(() => addWorkDictionary("beowulf", poemWork(analyses), [{
    path: "names.tsv", text: "# Glossary\nBēowulf\tPROPN\twulf\tA hero of the Geats.",
  }], new Map(), noBt, noWikt)).toThrow(/names\.tsv:2: .*proper name.*alias/u);
  expect(() => addWorkDictionary("beowulf", poemWork(analyses), [{ path: "names.tsv", text: row }, { path: "other.tsv", text: row }], new Map(), noBt, noWikt))
    .toThrow("other.tsv:1: duplicate Beowulf entry for Bēowulf [PROPN]");
});

test("a sourced Bosworth–Toller variant adds real articles without replacing sources", () => {
  const analyses: Analysis[] = [["hronrād", "NOUN", "e"]];
  const files = [{ path: "nouns.tsv", text: "hronrād\tNOUN\thran-rád\tSea or ocean <figurative>." }];
  const records = new Map<string, DictHit>([["hronrad", { entries: {
    bt: [{ head: "hronrād", sections: [{ classes: ["VERB"], senses: [{ gloss: "Unrelated homograph." }] }] }],
    wikt: [{ head: "hronrād", sections: [{ senses: [{ gloss: "A variant spelling." }] }] }],
  } }]]);
  expect(() => addWorkDictionary("beowulf", poemWork(analyses), files, records, noBt, noWikt))
    .toThrow("nouns.tsv:1: no substantive Bosworth–Toller article for hran-rád");
  const bt = new BtDictionary([{ id: "1", headword: "hran-rád", body: "<column><gramGrp><pos>noun</pos></gramGrp><def>ocean</def></column>" }]);
  const dict = addWorkDictionary("beowulf", poemWork(analyses), files, records, bt, noWikt);
  const hit = records.get("hronrad")!;
  expect(hit.entries.bt?.map(({ head }) => head)).toEqual(["hranrād", "hronrād"]);
  expect(hit.entries.wikt?.[0]?.sections[0]?.senses?.[0]?.gloss).toBe("A variant spelling.");
  expect(hit.entries.beowulf).toEqual([{ head: "hronrād", works: ["beowulf"], sections: [
    { classes: ["NOUN"], senses: [{ gloss: "Sea or ocean &lt;figurative&gt;." }] },
  ] }]);
  expect(dict.gloss("hronrād", "NOUN")).toBe("Sea or ocean <figurative>.");
});

test("Bosworth–Toller aliases match the head's printed casing", () => {
  const bt = new BtDictionary([
    { id: "1", headword: "Eal-wealda", body: "<column><gramGrp><pos>noun</pos></gramGrp><def>The ruler of all.</def></column>" },
    { id: "2", headword: "eal-wealda", body: "<column><gramGrp><pos>adjective</pos></gramGrp><def>Unrelated homograph.</def></column>" },
    { id: "3", headword: "CLOM", body: "<column><gramGrp><pos>noun</pos></gramGrp><def>A fetter.</def></column>" },
  ]);
  const records = new Map<string, DictHit>();
  addWorkDictionary("beowulf", poemWork([["alwalda", "NOUN", "e"], ["clamm", "NOUN", "e"]]), [{
    path: "nouns.tsv",
    text: "alwalda\tNOUN\tEal-wealda\tA title for God as ruler of all.\nclamm\tNOUN\tCLOM\tA restraint or fetter.",
  }], records, bt, noWikt);
  expect(records.get("alwalda")?.entries.bt?.map(({ head }) => head)).toEqual(["Ealwealda"]);
  expect(records.get("clamm")?.entries.bt?.map(({ head }) => head)).toEqual(["clom"]);
});

test("Bosworth–Toller grammar notes name the right genders and drop corrections to other pages", () => {
  const bt = new BtDictionary([
    { id: "1", headword: "hé", body: "<column><gramGrp><pos>pronoun</pos></gramGrp><grammar>m: heó; f: hit;  n.</grammar><def>He, she, it</def></column>" },
    { id: "2", headword: "hé", body: '<entry add="1"><column><gramGrp><pos>pronoun</pos></gramGrp><grammar>[In p. 513, col. 1. l. 60 Enachis should be read for Enac his.]</grammar><def>nom. sing. m. hé</def></column></entry>' },
    { id: "3", headword: "óðer", body: "<column><gramGrp><pos>adjective</pos></gramGrp><def>and ordinal, used as adj. and as subst., always of strong declension; other, second</def></column>" },
  ]);
  const sections = bt.article(btKey("hé"))!.articles[0]!.sections;
  expect(sections.map((section) => section.grammar)).toEqual(["f. heō; n. hit", undefined]);
  expect(bt.gloss(btKey("óðer"), "ADJ")).toBe("other, second");
});

test("empty articles, unrelated common homographs, and names from another work do not cover a reading", () => {
  const records = new Map<string, DictHit>([["eofor", { entries: {
    bt: [
      { head: "eofor", sections: [{ classes: ["NOUN", "PROPN"], senses: [{ gloss: "Boar." }] }] },
      { head: "Eofor", sections: [{ classes: ["PROPN"], grammar: "m.", senses: [{ gloss: " <i> </i> " }] }] },
    ],
    names: [{ head: "Eofor", works: ["mark"], sections: [{ senses: [{ gloss: "A person in another work." }] }] }],
  } }]]);
  const works = poemWork([["Eofor", "PROPN", "e"]]);
  expect(() => addWorkDictionary("beowulf", works, [], records, noBt, noWikt)).toThrow("Eofor [PROPN]");
  const name = { head: "Eofor", works: ["beowulf"], sections: [{ senses: [{ gloss: "A Geatish warrior." }] }] };
  records.get("eofor")!.entries.names!.push(name);
  expect(addWorkDictionary("beowulf", works, [], records, noBt, noWikt).gloss("Eofor", "PROPN"))
    .toBe("A Geatish warrior.");
  expect(() => addWorkDictionary("beowulf", poemWork([["eofor", "NOUN", "e"]]), [], new Map([["eofor", { entries: { names: [name] } }]]), noBt, noWikt))
    .toThrow("eofor [NOUN]");
});

test("one segment's entry does not cover a joined word's other segment", () => {
  const analyses: Analysis[] = [["bēag", "NOUN Case=Acc", "e", "béah"], ["gesēon", "VERB", "e", "gesyhð"]];
  const files = [{ path: "nouns.tsv", text: "bēag\tNOUN\t-\tAn ornamental ring." }];
  const records = new Map<string, DictHit>();
  expect(() => addWorkDictionary("beowulf", poemWork(analyses), files, records, noBt, noWikt)).toThrow("1 reading(s) without a substantive dictionary sense\ngesēon [VERB]");
  expect(records.size).toBe(0);
  files.push({ path: "verbs.tsv", text: "gesēon\tVERB\t-\tTo see." });
  expect(addWorkDictionary("beowulf", poemWork(analyses), files, records, noBt, noWikt).gloss("gesēon", "VERB")).toBe("To see.");
});

test("an explicit Wiktionary spelling variant displays its substantive same-class entry", () => {
  const wikt = new Wiktionary([
    { word: "in", pos: "adv", senses: [{ glosses: ["alternative form of inn"] }] },
    { word: "inn", pos: "noun", senses: [{ glosses: ["A dwelling."] }] },
    { word: "inn", pos: "adv", senses: [{ glosses: ["Inward, into a place."] }] },
  ].map((entry) => JSON.stringify(entry)).join("\n"));
  const records = new Map<string, DictHit>([["in", { entries: {
    bt: [{ head: "in", sections: [{ classes: ["ADP"], senses: [{ gloss: "Within." }] }] }],
    wikt: wikt.article("in")!,
  } }]]);
  const lookup = addWorkDictionary("beowulf", poemWork([["in", "ADP", "e"], ["in", "ADV", "e"]]), [], records, noBt, wikt);
  expect(lookup.gloss("in", "ADV")).toBe("Inward, into a place.");
  const hit = records.get("in")!;
  expect(hit.entries.wikt?.map(({ head }) => head)).toEqual(["in", "inn"]);
  expect(dictionaryHtmlFor(pack, hit, { lemma: "in", morph: "ADV", work: "beowulf" })).toContain("Inward, into a place.");
  expect(dictionaryHtmlFor(pack, hit, { lemma: "in", morph: "ADP", work: "beowulf" })).not.toContain("Wiktionary");
  expect(() => addWorkDictionary("beowulf", poemWork([["in", "ADV", "e"]]), [], new Map([["in", { entries: { wikt: wikt.article("in")! } }]]), noBt, noWikt))
    .toThrow("in [ADV]");
});

test("editorial definitions display only for their work, exact spelling and reading", () => {
  const records = new Map<string, DictHit>([["eofor", { entries: {
    bt: [{ head: "eofor", sections: [{ classes: ["NOUN", "PROPN"], senses: [{ gloss: "Boar." }] }] }],
  } }]]);
  const files = [{ path: "glossary.tsv", text: [
    "Eofor\tPROPN\t-\tA Geatish warrior.",
    "nathwylc\tDET\t-\tSome, of unspecified identity.",
    "nathwylc\tPRON\t-\tSomeone or something unspecified.",
  ].join("\n") }];
  const lookup = addWorkDictionary("beowulf", poemWork([
    ["Eofor", "PROPN", "e"], ["eofor", "NOUN", "e"], ["nathwylc", "DET", "e"], ["nathwylc", "PRON", "e"],
  ]), files, records, noBt, noWikt);
  const { langRecords, corpusRecords } = splitDictRecords(records, corpusDictionaryIds(pack));
  expect(langRecords.get("eofor")?.entries.beowulf).toBeUndefined();
  expect(corpusRecords.get("eofor")?.entries.beowulf?.[0]?.head).toBe("Eofor");
  const eofor = records.get("eofor");
  const name = dictionaryHtmlFor(pack, eofor, { lemma: "Eofor", morph: "PROPN", work: "beowulf" });
  expect(name).toContain("<h4>Beowulf glossary</h4>");
  expect(name).toContain("A Geatish warrior.");
  expect(dictionaryHtmlFor(pack, eofor, { lemma: "eofor", morph: "NOUN", work: "beowulf" })).not.toContain("A Geatish warrior.");
  expect(dictionaryHtmlFor(pack, eofor, { lemma: "Eofor", morph: "PROPN", work: "mark" })).not.toContain("Beowulf glossary");
  const html = dictionaryHtmlFor(pack, records.get("nathwylc"), { lemma: "nathwylc", morph: "DET" });
  expect(html).toContain("Some, of unspecified identity.");
  expect(html).not.toContain("Someone or something unspecified.");
  const { classFor } = dictionaryConcordance(addWorkDictionary("prose", [], [], new Map(), noBt, noWikt), lookup);
  expect(classFor("nathwylc", "DET")).not.toBe(classFor("nathwylc", "PRON"));
});

test("the foreign file alone covers quoted X readings, including a segment of a joined word", () => {
  const analyses: Analysis[] = [["and", "CCONJ", "e", "&"], ["corban", "X Foreign=Yes", "e", "corban"]];
  const works = [{ slug: "mark", analyses }, { slug: "apollonius-of-tyre", analyses: [analyses[0]!] }];
  const records = new Map<string, DictHit>([["corban", { entries: {
    beowulf: [{ head: "corban", works: ["beowulf"], sections: [{ classes: ["X"], senses: [{ gloss: "An entry for the poem only." }] }] }],
    bt: [{ head: "corban", sections: [{ classes: ["X"], senses: [{ gloss: "A coincidentally matching native article." }] }] }],
  } }]]);
  const native = { path: "function.tsv", text: "and\tCCONJ\t-\tAnd, joining two elements." };
  const foreign = { path: "foreign.tsv", text: "corban\tX\t-\tAn offering dedicated to God.", foreign: true as const };
  expect(() => addWorkDictionary("prose", works, [native], records, noBt, noWikt))
    .toThrow("1 reading(s) without a substantive dictionary sense\nmark: corban [X]");
  expect(() => addWorkDictionary("prose", works, [native, { path: native.path, text: foreign.text }], records, noBt, noWikt))
    .toThrow("corban [X] must be in the foreign glossary");
  expect(() => addWorkDictionary("prose", works, [native, { ...foreign, text: "corban\tNOUN\t-\tAn offering." }], records, noBt, noWikt))
    .toThrow("foreign.tsv:1: no Old English prose reading for corban [NOUN]");
  expect(() => addWorkDictionary("prose", works, [foreign], records, noBt, noWikt))
    .toThrow("apollonius-of-tyre: and [CCONJ]\nmark: and [CCONJ]");
  expect(records.has("and")).toBe(false);

  const lookup = addWorkDictionary("prose", works, [native, foreign], records, noBt, noWikt);
  expect(lookup.gloss("corban", "X", "mark")).toBe("An offering dedicated to God.");
  expect(lookup.gloss("corban", "X", "apollonius-of-tyre")).toBeUndefined();
  expect(records.get("and")?.entries.prose?.[0]?.works).toEqual(["mark", "apollonius-of-tyre"]);
  expect(records.get("corban")?.entries.prose?.[0]?.works).toEqual(["mark"]);
  const { corpusRecords, langRecords } = splitDictRecords(records, corpusDictionaryIds(pack));
  expect(langRecords.get("corban")?.entries.prose).toBeUndefined();
  const hit = corpusRecords.get("corban");
  const html = dictionaryHtmlFor(pack, hit, { lemma: "corban", morph: "X Foreign=Yes", work: "mark" });
  expect(html).toContain("<h4>Old English prose glossary</h4>");
  expect(html).toContain("An offering dedicated to God.");
  expect(html).not.toContain("Beowulf glossary");
  expect(dictionaryHtmlFor(pack, hit, { lemma: "corban", morph: "X", work: "apollonius-of-tyre" })).not.toContain("Old English prose glossary");
  expect(dictionaryHtmlFor(pack, hit, { lemma: "corban", morph: "NOUN", work: "mark" })).not.toContain("Old English prose glossary");
});

test("a prose name requires a sense for its work and exact lemma, not another work's name or a native homograph", () => {
  const analyses: Analysis[] = [["Eofor", "PROPN", "e"]];
  const works = [{ slug: "mark", analyses }, { slug: "apollonius-of-tyre", analyses }];
  const entries = {
    names: [{ head: "Eofor", works: ["mark"], sections: [{ senses: [{ gloss: "A character in Mark." }] }] }],
    bt: [{ head: "eofor", sections: [{ classes: ["NOUN", "PROPN"], senses: [{ gloss: "A boar." }] }] }],
  };
  const records = new Map<string, DictHit>([["eofor", { entries }]]);
  expect(() => addWorkDictionary("prose", works, [], records, noBt, noWikt)).toThrow("apollonius-of-tyre: Eofor [PROPN]");
  entries.names.push({ head: "Eofor", works: ["apollonius-of-tyre"], sections: [{ senses: [{ gloss: "A character in the romance." }] }] });
  const lookup = addWorkDictionary("prose", works, [], records, noBt, noWikt);
  expect(lookup.gloss("Eofor", "PROPN", "mark")).toBe("A character in Mark.");
  expect(lookup.gloss("Eofor", "PROPN", "apollonius-of-tyre")).toBe("A character in the romance.");
  entries.bt.push({ head: "Eofor", sections: [{ classes: ["NOUN", "PROPN"], senses: [{ gloss: "An unrelated capitalized noun." }] }] });
  expect(() => addWorkDictionary("prose", [{ slug: "mark", analyses: [["eofor", "PROPN", "e"]] }], [], records, noBt, noWikt))
    .toThrow("mark: eofor [PROPN]");
});

test("a capitalized prose article must have the right head and class and a substantive sense", () => {
  const wikt = new Wiktionary(JSON.stringify({ word: "Cāsere", pos: "noun", senses: [{ glosses: ["An emperor."] }] }));
  const entries = { bt: [
    { head: "cāsere", sections: [{ classes: ["NOUN"], senses: [{ gloss: "An unrelated lowercase homograph." }] }] },
    { head: "Caesar", sections: [{ classes: ["NOUN"], senses: [{ gloss: "An unrelated capitalized head." }] }] },
    { head: "Cāsere", sections: [
      { classes: ["NOUN"], grammar: "m.", senses: [{ gloss: "gen. of Cāsere" }] },
      { classes: ["ADJ"], senses: [{ gloss: "Imperial." }] },
    ] },
  ] };
  const records = new Map<string, DictHit>([["casere", { entries }]]);
  const works = [{ slug: "mark", analyses: [["Cāsere", "NOUN", "e"]] as Analysis[] }];
  expect(() => addWorkDictionary("prose", works, [], records, noBt, noWikt)).toThrow("mark: Cāsere [NOUN]");
  expect(addWorkDictionary("prose", works, [], records, noBt, wikt).gloss("Cāsere", "NOUN")).toBe("An emperor.");
  expect(records.get("casere")?.entries.wikt?.[0]?.head).toBe("Cāsere");
  entries.bt[2]!.sections[0]!.senses[0]!.gloss = "An emperor; imperator.";
  expect(addWorkDictionary("prose", works, [], records, noBt, noWikt).gloss("Cāsere", "NOUN")).toBe("An emperor");
});

test("Wiktionary's entry spelled as the lemma glosses it before Bosworth–Toller's first sense", () => {
  // Bosworth–Toller lists the patch before the ship; a differently marked Wiktionary head is another word.
  const records = new Map<string, DictHit>([["scip", { entries: {
    bt: [{ head: "scip", sections: [{ classes: ["NOUN"], senses: [{ gloss: "A patch, clout" }] }] }],
  } }]]);
  const lookup = (head: string) => addWorkDictionary("beowulf", poemWork([["scip", "NOUN", "e"]]), [], records, noBt,
    new Wiktionary(JSON.stringify({ word: head, pos: "noun", senses: [{ glosses: ["ship"] }] }))).gloss("scip", "NOUN");
  expect(lookup("scip")).toBe("ship");
  expect(lookup("scīp")).toBe("A patch, clout");
  expect(records.get("scip")?.entries.wikt).toBeUndefined();
});

test("the concordance keeps a poem-only homograph and prefers prose for a shared exact reading", async () => {
  const proseAnalyses: Analysis[] = [["in", "ADV", "e"], ["tō", "ADP", "e"]];
  const poemAnalyses: Analysis[] = [["in", "ADP", "e"], ["tō", "ADP", "e"]];
  const proseWorks = [{ slug: "mark", analyses: proseAnalyses }];
  const prose = addWorkDictionary("prose", proseWorks, [{ path: "function.tsv", text: "in\tADV\t-\tInward." }],
    new Map([["to", { entries: { bt: [{ head: "tō", sections: [{ classes: ["ADP"], senses: [{ gloss: "Toward; ad." }] }] }] } }]]),
    noBt, noWikt);
  const poem = addWorkDictionary("beowulf", poemWork(poemAnalyses), [{
    path: "glossary.tsv", text: "in\tADP\t-\tWithin.\ntō\tADP\t-\tAs far as.",
  }], new Map(), noBt, noWikt);
  const { glossFor, classFor } = dictionaryConcordance(prose, poem);
  const concordance = new Concordance([{ id: "ang", role: "source", label: "Old English" }]);
  concordance.addWork("mark", [{ id: "1", sides: { ang: [{ key: "s", kind: "prose", lines: [[["in", [0]], " ", ["to", [1]]]] }] } }], proseAnalyses);
  concordance.addWork("beowulf", [{ id: "1", sides: { ang: [{ key: "s", kind: "stanza", lines: [[["in", [0]], " ", ["to", [1]]]] }] } }], poemAnalyses);
  const dir = await mkdtemp(join(tmpdir(), "ang-concordance-"));
  try {
    await concordance.write({ data: dir, pins: join(dir, "unmarked.tsv"), glosses: async () => ({}) } as unknown as Outputs, glossFor, classFor);
    const lexicon = await Bun.file(join(dir, "lexicon.json")).json() as LemmaStat[];
    expect(lexicon.filter(({ lemma }) => lemma === "in").map(({ classes, gloss, works }) => ({ classes, gloss, works }))).toEqual([
      { classes: ["ADP"], gloss: "Within.", works: { beowulf: 1 } },
      { classes: ["ADV"], gloss: "Inward.", works: { mark: 1 } },
    ]);
    expect(lexicon.find(({ lemma }) => lemma === "tō")?.gloss).toBe("Toward");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
