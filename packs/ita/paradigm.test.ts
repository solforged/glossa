import { describe, expect, test } from "bun:test";
import type { Analysis } from "../../scripts/core/types";
import { extract, ParadigmBuilder, unstressed } from "./build/paradigms";
import { Wiktionary, type WiktEntry } from "./build/wiktionary";
import { morphCells, paradigmKind, sameForm } from "./paradigm";
import { paradigmHtml } from "./tables";

const form = (value: string, tags: string, source?: string) => ({ form: value, tags: tags.split(" "), ...(source ? { source } : {}) });
const conj = (value: string, tags: string) => form(value, tags, "conjugation");
const entry = (word: string, pos: string, head: string, forms: WiktEntry["forms"]): WiktEntry =>
  ({ word, pos, head, senses: [{ glosses: ["a gloss"] }], forms });

const DARE = entry("dare", "verb", "dàre", [
  form("dò", "first-person present singular"),
  conj("dàre", "infinitive"), conj("avére", "auxiliary"), conj("dàndo", "gerund"), conj("dàto", "participle past"),
  conj("dàvano", "imperfect indicative plural third-person"),
  conj("diédi", "first-person historic indicative past singular"),
  conj("dètti", "Traditional first-person historic indicative past singular"),
  conj("déssi", "first-person imperfect singular subjunctive"),
  conj("dìa", "formal imperative second-person-semantically singular third-person"),
  conj("non dàre", "imperative negative second-person singular"),
  conj("darà", "future indicative singular third-person"),
]);
const BUONO = entry("buono", "adj", "buono (feminine buona, masculine plural buoni, feminine plural buone, superlative buonissimo)", [
  form("buona", "feminine"), form("buoni", "masculine plural"), form("buone", "feminine plural"),
  form("buonissimo", "superlative"), form("bonìno", "diminutive informal"),
]);
// kaikki leaves out the forms of some head lines.
const GRANDE = entry("grande", "adj", "grande (plural grandi, comparative più grande or maggiore, superlative grandissimo or massimo)", undefined);
const BRACCIO = entry("braccio", "noun", "braccio m (plural (in most meanings) braccia f or (figurative) bracci m)", undefined);
const ABATE = entry("abate", "noun", "abate m (plural abati, feminine badessa)", [
  form("abati", "plural"), form("badessa", "feminine"), form("badesse", "feminine plural"),
]);
const IL = entry("il", "article", "il m sg (plural i)", [
  form("i", "plural"), form("il", "masculine singular", "inflection"), form("lo (l')", "masculine singular", "inflection"),
  form("i", "masculine plural", "inflection"), form("gli", "masculine plural", "inflection"),
]);

describe("morphCells", () => {
  test("maps both annotations' tenses to the same cells", () => {
    expect(morphCells("VERB Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin")).toEqual(["impf|3s"]);
    expect(morphCells("VERB Mood=Ind|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin")).toEqual(["impf|3s"]);
    expect(morphCells("VERB Aspect=Perf|Mood=Ind|Number=Plur|Person=1|Tense=Past|VerbForm=Fin")).toEqual(["hist|1p"]);
    expect(morphCells("AUX Aspect=Imp|Mood=Sub|Number=Sing|Person=3|Tense=Imp|VerbForm=Fin")).toEqual(["subimpf|3s"]);
    expect(morphCells("VERB Mood=Cnd|Number=Plur|Person=3|Tense=Pres")).toEqual(["cnd|3p"]);
    expect(morphCells("VERB VerbForm=Conv|Voice=Act")).toEqual(["|ger"]);
  });

  test("declines the past participle and leaves out one the treebank gives a person", () => {
    expect(morphCells("VERB Aspect=Perf|Gender=Fem|Number=Plur|VerbForm=Part|Voice=Pass")).toEqual(["|ppfp"]);
    expect(morphCells("VERB Gender=Masc|Number=Sing|Tense=Past|VerbForm=Part")).toEqual(["|ppms"]);
    expect(morphCells("VERB Aspect=Imp|Gender=Masc|Number=Sing|VerbForm=Part|Voice=Act")).toEqual(["|ppres"]);
    expect(morphCells("AUX Aspect=Perf|Gender=Masc|Number=Sing|Person=1|Tense=Past|VerbForm=Part")).toEqual([]);
  });

  test("gives adjectives, articles and possessives a gender table, and none to personal pronouns", () => {
    expect(morphCells("ADJ Number=Sing")).toEqual(["|ms", "|fs"]);
    expect(morphCells("ADJ Degree=Abs|Gender=Fem|Number=Plur")).toEqual(["sup|fp"]);
    expect(paradigmKind("DET Definite=Def|Gender=Masc|Number=Sing|PronType=Art")).toBe("adj");
    expect(paradigmKind("DET Gender=Fem|Number=Sing|Poss=Yes|PronType=Prs")).toBe("adj");
    expect(paradigmKind("PRON Clitic=Yes|Gender=Masc|Number=Sing|Person=3|PronType=Prs")).toBeUndefined();
    expect(paradigmKind("NOUN Gender=Fem")).toBeUndefined();
  });
});

describe("sameForm", () => {
  test("takes a form cut short before another word for the table's", () => {
    expect(sameForm("esser", "essere")).toBe(true);
    expect(sameForm("quel", "quello")).toBe(true);
    expect(sameForm("gran", "grande")).toBe(true);
    expect(sameForm("se’", "sei")).toBe(true);
    expect(sameForm("Perchè", "perché")).toBe(true);
    expect(sameForm("avea", "aveva")).toBe(false);
    expect(sameForm("va", "vai")).toBe(false);
    expect(sameForm("buon", "buona")).toBe(false);
  });
});

describe("extract", () => {
  test("reads the conjugation without stress marks, and declines the past participle", () => {
    const cells = extract(DARE)!.cells;
    expect(cells["|inf"]).toEqual(["dare"]);
    expect(cells["|aux"]).toEqual(["avere"]);
    expect(cells["impf|3p"]).toEqual(["davano"]);
    expect(cells["hist|1s"]).toEqual(["diedi", "detti"]);
    expect(cells["subimpf|1s"]).toEqual(["dessi"]);
    expect(cells["fut|3s"]).toEqual(["darà"]);
    expect(cells["imp|3s"]).toEqual(["dia"]);
    expect(cells["imp|2s"]).toBeUndefined();
    expect(["|ppms", "|ppfs", "|ppmp", "|ppfp"].map((key) => cells[key])).toEqual([["dato"], ["data"], ["dati"], ["date"]]);
  });

  test("declines an adjective from its head line, with its absolute superlative", () => {
    expect(extract(BUONO)!.cells).toEqual({
      "|ms": ["buono"], "|fs": ["buona"], "|mp": ["buoni"], "|fp": ["buone"],
      "sup|ms": ["buonissimo"], "sup|fs": ["buonissima"], "sup|mp": ["buonissimi"], "sup|fp": ["buonissime"],
    });
    const grande = extract(GRANDE)!.cells;
    expect([grande["|fs"], grande["|mp"], grande["sup|fp"]]).toEqual([["grande"], ["grandi"], ["grandissime"]]);
  });

  test("reads a noun's plural, not its feminine's", () => {
    expect(extract(BRACCIO)!.cells).toEqual({ "|s": ["braccio"], "|p": ["braccia"] });
    expect(extract(ABATE)!.cells).toEqual({ "|s": ["abate"], "|p": ["abati"] });
  });

  test("reads an article's table, with its elided forms", () => {
    expect(extract(IL)!.cells).toEqual({ "|ms": ["il", "lo", "l'"], "|mp": ["i", "gli"] });
  });

  test("keeps an accent only on a final vowel", () => {
    expect(unstressed("dièdero")).toBe("diedero");
    expect(unstressed("però")).toBe("però");
  });
});

describe("ParadigmBuilder", () => {
  const wiktionary = new Wiktionary([DARE, BUONO].map((e) => JSON.stringify(e)).join("\n"));

  test("counts the text's forms, a cut-short one in the table's cell, a normalized word not at all", () => {
    const builder = new ParadigmBuilder();
    const verb: Analysis = ["dare", "VERB Mood=Ind|Number=Plur|Person=3|Tense=Imp|VerbForm=Fin", "e"];
    const adj: Analysis = ["buono", "ADJ Number=Sing", "e"];
    builder.use(verb);
    builder.use(adj);
    builder.attest("davan", [verb]);
    builder.attest("davono", [verb]);
    builder.attest("buon", [adj]);
    builder.attest("dàvvi", [[verb[0], verb[1], "e", "dare"]]);
    const [dare, buono] = builder.build(wiktionary);
    expect(dare!.attested).toEqual({ "impf|3p": { davan: 1, davono: 1 } });
    expect(buono!.attested).toEqual({ "|ms": { buon: 1 } });
  });
});

describe("paradigmHtml", () => {
  test("opens the clicked tense and shows the text's spelling beside the table's", () => {
    const html = paradigmHtml({
      lemma: "dare", kind: "verb", cells: extract(DARE)!.cells, source: "wiktionary",
      attested: { "impf|3p": { davan: 1, davono: 1 } },
    }, { id: "t", highlight: ["impf|3p"], form: "davan" });
    expect(html).toContain('<details class="para-block" open><summary>Imperfect</summary>');
    expect(html).toContain('<details class="para-block"><summary>Present</summary>');
    expect(html).toContain('davano / <i class="para-alt">davono</i>');
    expect(html).not.toContain('<i class="para-alt">davan</i>');
    expect(html).toContain('here: <span lang="it">davan</span>');
  });
});
