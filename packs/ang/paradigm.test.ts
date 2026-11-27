import { describe, expect, test } from "bun:test";
import type { Analysis } from "../../scripts/core/types";
import { extract, ParadigmBuilder } from "./build/paradigms";
import { morphCells, paradigmKind } from "./paradigm";
import { paradigmHtml } from "./tables";

const row = (form: string, tags: string) => ({ form, tags: tags.split(" "), source: "conjugation" });
const head = (label: string) => [row(label, "table-tags"), row("ang-conj", "inflection-template")];

// kaikki's rows for wesan: the plural tags do not say which plural is the subjunctive's.
const WESAN = {
  word: "wesan", pos: "verb", forms: [
    ...head("irregular"),
    row("wesan", "infinitive"), row("wesenne", "infinitive"),
    row("eom", "first-person present singular"), row("is", "present singular third-person"),
    row("wæs", "past singular third-person"),
    row("sind", "plural present"), row("sindon", "plural present"), row("wǣron", "past plural"),
    row("sīe", "present singular"), row("wǣre", "past singular"),
    row("sīen", "plural present"), row("wǣren", "past plural"),
    row("wes", "imperative past present singular"), row("wesaþ", "imperative past plural present"),
    row("wesende", "imperative present"), row("-", "imperative past"),
  ],
};
const decl = (form: string, tags: string) => ({ form, tags: tags.split(" "), source: "declension" });
const GOD = {
  word: "god", pos: "adj", forms: [
    decl("strong", "table-tags"), decl("ġōdne", "accusative masculine singular"),
    decl("weak", "table-tags"), decl("gōdan", "accusative masculine singular"),
  ],
};
const SE = { word: "se", pos: "pron", forms: [decl("no-table-tags", "table-tags"), decl("þǣre", "dative feminine singular")] };
/** Dump lines as kaikki writes them: the word, then the language. */
const jsonl = (...entries: { word: string }[]) => entries.map(({ word, ...rest }) =>
  `{"word": ${JSON.stringify(word)}, "lang": "Old English", ${JSON.stringify(rest).slice(1)}`).join("\n");

describe("morphCells", () => {
  test("maps ISWOC's analyses to cells", () => {
    expect(morphCells("NOUN Case=Gen|Gender=Masc|Number=Sing")).toEqual(["|gs"]);
    expect(morphCells("PRON Case=Nom|Gender=Masc|Number=Plur|Person=3|PronType=Prs")).toEqual(["|3np"]);
    expect(morphCells("PRON Case=Acc|Gender=Fem|Number=Sing|Person=3|PronType=Prs")).toEqual(["|3asf"]);
    expect(morphCells("ADJ Case=Dat|Degree=Pos|Gender=Masc|Number=Sing|Strength=Weak")).toEqual(["wk|dsm"]);
    expect(morphCells("VERB Mood=Ind|Number=Plur|Person=3|Tense=Pres|VerbForm=Fin")).toEqual(["|pres_ind_pl"]);
    expect(morphCells("VERB Mood=Sub|Number=Sing|Person=1|Tense=Past|VerbForm=Fin")).toEqual(["|past_sub_sg"]);
  });

  test("gives every reading of a value ISWOC leaves open", () => {
    expect(morphCells("DET Case=Dat|Gender=Fem|Number=Sing|PronType=Dem")).toEqual(["str|dsf", "wk|dsf"]);
    expect(morphCells("VERB Number=Sing|Person=3|Tense=Past|VerbForm=Fin")).toEqual(["|past_ind_3sg", "|past_sub_sg"]);
  });

  test("puts a declined participle on its participle's cell", () => {
    expect(morphCells("VERB Case=Nom|Gender=Masc|Number=Sing|Strength=Strong|Tense=Pres|VerbForm=Part"))
      .toEqual(["|part_pres"]);
    expect(paradigmKind("DET Number[psor]=Sing|Person[psor]=3|Poss=Yes|PronType=Prs")).toBeUndefined();
  });
});

describe("extract", () => {
  test("tells the subjunctive plural by its place after the subjunctive singular", () => {
    const { cells } = extract(WESAN)!;
    expect(cells["|pres_ind_pl"]).toEqual(["sind", "sindon"]);
    expect(cells["|pres_sub_pl"]).toEqual(["sīen"]);
    expect(cells["|past_sub_sg"]).toEqual(["wǣre"]);
    expect(cells["|imp_pl"]).toEqual(["wesaþ"]);
    expect(cells["|part_pres"]).toEqual(["wesende"]);
    expect(cells["|part_past"]).toBeUndefined();
  });

  test("reads strong and weak declensions from their table rows, without the dots over g", () => {
    expect(extract(GOD)!.cells).toEqual({ "str|asm": ["gōdne"], "wk|asm": ["gōdan"] });
  });
});

describe("ParadigmBuilder", () => {
  const build = (dump: string, words: [string, Analysis][]) => {
    const builder = new ParadigmBuilder();
    for (const [, analysis] of words) builder.use(analysis);
    for (const [surface, analysis] of words) builder.attest(surface, [analysis]);
    return builder.build(dump);
  };

  test("takes the table of the page a spelling points to", () => {
    const eal = { word: "eal", pos: "adj", senses: [{ alt_of: [{ word: "gōd" }] }] };
    const [table] = build(jsonl(eal, GOD), [["ealne", ["eal", "ADJ Case=Acc|Degree=Pos|Gender=Masc|Number=Sing|Strength=Strong", "e"]]]);
    expect(table!.cells["str|asm"]).toEqual(["gōdne"]);
  });

  test("counts an open reading only in the cells the table has", () => {
    const [table] = build(jsonl(SE), [["þare", ["se", "DET Case=Dat|Gender=Fem|Number=Sing|PronType=Dem", "e"]]]);
    expect(table!.attested).toEqual({ "str|dsf": { þare: 1 } });
  });
});

describe("paradigmHtml", () => {
  test("shows the texts' spelling beside the table's", () => {
    const html = paradigmHtml({
      lemma: "hē", kind: "personal", cells: { "|3np": ["hīe"], "|1ns": ["ic"] }, attested: { "|3np": { hi: 2 } },
      source: "wiktionary",
    }, { id: "t", highlight: ["|3np"], form: "hi" });
    expect(html).toContain('<span lang="ang">hīe / <i class="para-alt">hi</i></span>');
    expect(html).not.toContain("para-here");
  });
});
