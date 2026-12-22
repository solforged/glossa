import { describe, expect, test } from "bun:test";
import type { Analysis } from "../../scripts/core/types";
import { extract, ParadigmBuilder } from "./build/paradigms";
import type { WiktEntry } from "./build/wiktionary";
import { morphCells, paradigmKind } from "./paradigm";
import { paradigmHtml } from "./tables";

const form = (value: string, tags: string) => ({ form: value, tags: tags.split(" ") });

const RUMPO: WiktEntry = {
  word: "rumpo", pos: "verb", tags: ["conjugation-3"], forms: [
    form("rumpō", "active first-person indicative present singular"),
    form("rūpit", "active indicative perfect singular third-person"),
    form("rupsō", "active first-person future sigmatic singular"),
    form("rumpere", "active infinitive present"),
    form("ruptus + present active indicative of sum", "indicative passive perfect"),
    form("ruptus", "participle passive perfect"),
    form("rumpendī", "genitive gerund noun-from-verb"),
    form("ruptū", "ablative noun-from-verb supine"),
  ],
};
// Participle pages often do not say which participle they decline.
const RUPTUS: WiktEntry = {
  word: "ruptus", pos: "verb", tags: ["declension-1", "declension-2", "participle"], forms: [
    form("ruptus", "masculine nominative singular"),
    form("ruptīs", "ablative feminine masculine neuter plural"),
  ],
};
const MAGNUS: WiktEntry = {
  word: "magnus", pos: "adj", tags: ["declension-1", "declension-2"], forms: [form("māgnus", "masculine nominative singular")],
  head: [form("maior", "comparative"), form("maximus", "superlative"), form("maxumus", "superlative")],
};
const MAXIMUS: WiktEntry = {
  word: "maximus", pos: "adj", tags: ["declension-1", "declension-2", "superlative"],
  forms: [form("maximus", "masculine nominative singular")],
};
const MAXUMUS: WiktEntry = { ...MAXIMUS, word: "maxumus", forms: [form("maxumus", "masculine nominative singular")] };
const EGO: WiktEntry = {
  word: "ego", pos: "pron", tags: [], forms: [form("mē", "accusative singular"), form("egō", "nominative singular")],
};
const PRIMUS: WiktEntry = {
  word: "primus", pos: "adj", tags: ["declension-1", "declension-2"], forms: [form("prīmus", "masculine nominative singular")],
};

describe("morphCells", () => {
  test("maps LASLA's analyses to cells", () => {
    expect(morphCells("NOUN Case=Acc|InflClass=IndEurO|Number=Sing")).toEqual(["|as"]);
    expect(morphCells("PRON Case=Acc|Number=Sing|Person=1|PronType=Prs")).toEqual(["|as"]);
    expect(morphCells("ADJ Case=Abl|Degree=Abs|Gender=Masc,Neut|Number=Sing")).toEqual(["sup|bsm", "sup|bsn"]);
    expect(morphCells("DET Case=Dat|Gender=Masc|Number=Sing|PronType=Dem")).toEqual(["pos|dsm"]);
    expect(morphCells("VERB Aspect=Perf|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act"))
      .toEqual(["act|perf_ind_3sg"]);
    expect(morphCells("VERB Aspect=Imp|Mood=Sub|Number=Plur|Person=3|Tense=Past|VerbForm=Fin|Voice=Pass"))
      .toEqual(["pass|impf_sub_3pl"]);
  });

  test("files deponents under the active, as Wiktionary does", () => {
    expect(morphCells("VERB Aspect=Imp|Deponent=Yes|Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Pass"))
      .toEqual(["act|pres_ind_3sg"]);
    expect(morphCells("VERB Aspect=Imp|Deponent=Yes|VerbForm=Inf|Voice=Pass")).toEqual(["act|inf_pres"]);
  });

  test("declines participles and places the gerund and supine", () => {
    expect(morphCells("VERB Aspect=Perf|Case=Abl|Degree=Pos|Gender=Fem|Number=Plur|VerbForm=Part|Voice=Pass"))
      .toEqual(["pperf|bpf"]);
    expect(morphCells("VERB Aspect=Prosp|Case=Abl|Degree=Pos|Gender=Fem|Number=Plur|VerbForm=Gdv|Voice=Pass"))
      .toEqual(["gdv|bpf"]);
    expect(morphCells("VERB Aspect=Prosp|Case=Gen|Degree=Pos|Number=Sing|VerbForm=Ger|Voice=Pass")).toEqual(["ger|g"]);
    expect(morphCells("VERB Aspect=Prosp|Case=Abl|VerbForm=Sup")).toEqual(["sup|b"]);
  });

  test("files the Index Thomisticus's passive prospective participle under the gerundive, the active under the future participle", () => {
    // dicendum, and a deponent's loquendi; dicturum; futurum, which has no voice.
    expect(morphCells("VERB Aspect=Prosp|Case=Nom|Gender=Neut|Number=Sing|VerbForm=Part|Voice=Pass")).toEqual(["gdv|nsn"]);
    expect(morphCells("VERB Aspect=Prosp|Case=Gen|Deponent=Yes|Gender=Neut|Number=Sing|VerbForm=Part|Voice=Pass")).toEqual(["gdv|gsn"]);
    expect(morphCells("VERB Aspect=Prosp|Case=Acc|Degree=Pos|Gender=Masc|Number=Sing|VerbForm=Part|Voice=Act")).toEqual(["pfut|asm"]);
    expect(morphCells("AUX Aspect=Prosp|Case=Nom|Degree=Pos|Gender=Neut|Number=Sing|VerbForm=Part")).toEqual(["pfut|nsn"]);
  });

  test("gives a pronoun without a number the cells of both, as the reflexive has one form for them", () => {
    expect(morphCells("PRON Case=Acc|Person=3|PronType=Prs|Reflex=Yes")).toEqual(["|as", "|ap"]);
    expect(morphCells("PRON Case=Dat|Number=Sing|Person=3|PronType=Prs|Reflex=Yes")).toEqual(["|ds"]);
    expect(morphCells("NOUN Case=Acc")).toEqual([]);
  });

  test("leaves uninflected classes without a table", () => {
    expect(paradigmKind("ADV Degree=Pos")).toBeUndefined();
    expect(paradigmKind("NUM NumType=Card|Number=Plur")).toBeUndefined();
  });
});

describe("extract", () => {
  test("writes out the perfect passive and leaves archaic sigmatic forms out", () => {
    const { kind, cells } = extract(RUMPO)!;
    expect(kind).toBe("verb");
    expect(cells["pass|perf_ind_1sg"]).toEqual(["ruptus sum"]);
    expect(cells["pass|perf_ind_3pl"]).toEqual(["ruptī sunt"]);
    expect(cells["part|pperf"]).toEqual(["ruptus"]);
    expect(cells["ger|g"]).toEqual(["rumpendī"]);
    expect(cells["sup|b"]).toEqual(["ruptū"]);
    expect(Object.values(cells).flat()).not.toContain("rupsō");
  });

  test("declines a personal pronoun without gender", () => {
    expect(extract(EGO)).toEqual({ word: "ego", kind: "noun", cells: { "|as": ["mē"], "|ns": ["egō"] } });
  });
});

/** Builds tables for analyses that each attest `form`. */
function build(entries: WiktEntry[], words: [string, Analysis][]) {
  const builder = new ParadigmBuilder();
  for (const [, analysis] of words) builder.use(analysis);
  for (const [surface, analysis] of words) builder.attest(surface, [analysis]);
  return builder.build(entries);
}

describe("ParadigmBuilder", () => {
  test("merges a participle's declension into its verb, under the participle the verb names", () => {
    const [table] = build([RUMPO, RUPTUS], [["ruptis", ["rumpō", "VERB Aspect=Perf|Case=Abl|Degree=Pos|Gender=Masc|Number=Plur|VerbForm=Part|Voice=Pass", "e"]]]);
    expect(table!.cells["pperf|bpm"]).toEqual(["ruptīs"]);
    expect(table!.attested).toEqual({ "pperf|bpm": { ruptis: 1 } });
  });

  test("merges every comparison form the head line names", () => {
    const [table] = build([MAGNUS, MAXIMUS, MAXUMUS], [["maxumus", ["māgnus", "ADJ Case=Nom|Degree=Abs|Gender=Masc|Number=Sing", "e"]]]);
    expect(table!.cells["sup|nsm"]).toEqual(["maximus", "maxumus"]);
  });

  test("files a table under the degree the text uses when the table lacks it", () => {
    const [table] = build([PRIMUS], [["primus", ["prīmus", "ADJ Case=Nom|Degree=Abs|Gender=Masc|Number=Sing", "e"]]]);
    expect(Object.keys(table!.cells)).toEqual(["sup|nsm"]);
  });

  test("keeps attested forms where Wiktionary has no table", () => {
    const morph = (c: string) => `PROPN Case=${c}|Number=Sing`;
    const tables = build([], [["Hector", ["Hector", morph("Nom"), "e"]], ["Hectora", ["Hector", morph("Acc"), "e"]]]);
    expect(tables).toEqual([{ lemma: "Hector", kind: "noun", cells: {}, attested: { "|ns": { Hector: 1 }, "|as": { Hectora: 1 } }, source: "edition" }]);
  });
});

describe("paradigmHtml", () => {
  test("highlights the reading and shows the text's variant beside the table's form", () => {
    const html = paradigmHtml({
      lemma: "superī", kind: "noun", cells: { "|gp": ["superōrum"], "|np": ["superī"] },
      attested: { "|gp": { superum: 1 } }, source: "wiktionary",
    }, { id: "t", highlight: ["|gp"], form: "superum" });
    expect(html).toContain('<span lang="la">superōrum / <i class="para-alt">superum</i></span>');
    expect(html).toMatch(/class="para-cell is-current" data-cell="\|gp"/u);
    expect(html).not.toContain("para-here");
  });
});
