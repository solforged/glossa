import { describe, expect, test } from "bun:test";
import type { Analysis } from "../../scripts/core/types";
import type { Paradigm } from "../../src/lib/paradigm";
import { extract, ParadigmBuilder } from "./build/paradigms";
import { dialectOf, trimEntry, type WiktEntry } from "./build/wiktionary";
import { morphCells, paradigmKind, sameForm } from "./paradigm";
import { paradigmHtml, paradigmSliceHtml } from "./tables";

const table = (label: string, ...forms: [string, string][]) => [
  { form: label, tags: ["table-tags"] },
  ...forms.map(([form, tags]) => ({ form, tags: tags.split(" ") })),
];

const odysseus: WiktEntry = {
  word: "Ὀδυσσεύς", pos: "name", tags: [], forms: [
    ...table("Attic declension-3", ["Ὀδῠσσέως", "genitive singular"], ["Ὀδῠσσεύς", "nominative singular"]),
    ...table("Epic declension-3", ["Ὀδῠσσῆος", "genitive singular"], ["Ὀδῠσσεύς", "nominative singular"]),
  ],
};

describe("morphCells", () => {
  test("maps AGDT's tense and aspect to the Greek tenses", () => {
    expect(morphCells("VERB Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act")).toEqual(["act|impf_ind_3sg"]);
    expect(morphCells("VERB Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act")).toEqual(["act|aor_ind_3sg"]);
    expect(morphCells("VERB Mood=Opt|Number=Dual|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act")).toEqual(["act|pres_opt_3du"]);
  });

  test("gives a middle or passive form the table's middle–passive cell too", () => {
    expect(morphCells("VERB Tense=Pres|VerbForm=Inf|Voice=Mid,Pass")).toEqual(["mid|pres_inf", "mp|pres_inf", "pass|pres_inf"]);
  });

  test("puts a participle in its declension and on its citation row", () => {
    expect(morphCells("VERB Case=Gen|Gender=Masc|Number=Sing|Tense=Pres|VerbForm=Part|Voice=Act"))
      .toEqual(["p_act_pres|gsm", "act|pres_part_m"]);
  });

  test("declines personal pronouns without gender", () => {
    expect(paradigmKind("PRON Case=Dat|Number=Sing|PronType=Prs", "ἐγώ")).toBe("noun");
    expect(morphCells("PRON Case=Dat|Number=Sing|PronType=Prs", "ἐγώ")).toEqual(["|ds"]);
    expect(paradigmKind("PRON Case=Nom|Gender=Masc|Number=Sing|PronType=Dem", "οὗτος")).toBe("adj");
  });
});

describe("sameForm", () => {
  test("ignores accents and the movable nu, and reads elided forms", () => {
    expect(sameForm("ἐστί", "ἐστιν")).toBe(true);
    expect(sameForm("δέ", "δʼ")).toBe(true);
    expect(sameForm("ναῦν", "νῆα")).toBe(false);
  });

  test("takes a nu for movable only after ε or ι", () => {
    expect(sameForm("ἔλυσε", "ἔλυσεν")).toBe(true);
    expect(sameForm("πᾶσιν", "πᾶσι")).toBe(true);
    expect(sameForm("ὅν", "ὅ")).toBe(false);
    expect(sameForm("ἐγώ", "ἐγών")).toBe(false);
  });
});

describe("wiktionary extract", () => {
  test("keeps the Epic and Attic tables and drops other dialects and romanizations", () => {
    expect(dialectOf("Epic declension-2")).toBe("epic");
    expect(dialectOf("contracted present")).toBe("attic");
    expect(dialectOf("Attic Ionic imperfect")).toBe("attic");
    expect(dialectOf("Ionic declension-1")).toBeUndefined();
    const entry = trimEntry({
      word: "θεά", pos: "noun", senses: [{ tags: [] }], forms: [
        { form: "Ionic declension-1", tags: ["table-tags"], source: "declension" },
        { form: "θεή", tags: ["nominative", "singular"], source: "declension" },
        { form: "Attic declension-1", tags: ["table-tags"], source: "declension" },
        { form: "θεᾱ́", tags: ["nominative", "singular"], source: "declension" },
        { form: "theā́", tags: ["romanization"], source: "declension" },
      ],
    });
    expect(entry?.forms.map(({ form }) => form)).toEqual(["Attic declension-1", "θεᾱ́"]);
  });
});

describe("extract", () => {
  test("fills an Epic table's cells under its prefix", () => {
    expect(extract(odysseus)?.cells).toEqual({ "|gs": ["Ὀδῠσσέως"], "|ns": ["Ὀδῠσσεύς"], "epic:|gs": ["Ὀδῠσσῆος"], "epic:|ns": ["Ὀδῠσσεύς"] });
  });

  test("drops the article a declension table prints, so that a form is the word alone", () => {
    const entry: WiktEntry = { word: "κάμηλος", pos: "noun", tags: [], forms: [
      { form: "Attic declension-2", tags: ["table-tags"] },
      { form: "ἡ κάμηλος", tags: ["nominative", "singular"] },
      { form: "αἱ κάμηλοι", tags: ["nominative", "plural"] },
      { form: "κάμηλοι", tags: ["plural", "vocative"] },
    ] };
    expect(extract(entry)?.cells).toEqual({ "|ns": ["κάμηλος"], "|np": ["κάμηλοι"], "|vp": ["κάμηλοι"] });
  });

  test("files a deponent's voiceless forms as middle–passive and splits a movable nu", () => {
    const cells = extract({
      word: "χώομαι", pos: "verb", tags: [], forms: [
        ...table("Epic present", ["χώομαι", "first-person indicative singular"], ["χώεσθαι", "infinitive"]),
        ...table("Attic present", ["ἐστῐ́(ν)", "active third-person indicative singular"]),
      ],
    })!.cells;
    expect(cells["epic:mp|pres_ind_1sg"]).toEqual(["χώομαι"]);
    expect(cells["epic:mp|pres_inf"]).toEqual(["χώεσθαι"]);
    expect(cells["act|pres_ind_3sg"]).toEqual(["ἐστῐ́", "ἐστῐ́ν"]);
  });
});

describe("ParadigmBuilder", () => {
  test("declines a verb's participle from its own entry", () => {
    const verb: WiktEntry = {
      word: "λύω", pos: "verb", tags: [],
      forms: table("Attic present", ["λύων", "active masculine participle"], ["λύει", "active third-person indicative singular"]),
    };
    const participle: WiktEntry = {
      word: "λύων", pos: "verb", tags: ["participle"],
      forms: table("Attic declension-3", ["λύοντος", "genitive masculine singular"]),
    };
    const morph = "VERB Case=Gen|Gender=Masc|Number=Sing|Tense=Pres|VerbForm=Part|Voice=Act";
    const builder = new ParadigmBuilder();
    builder.use(["λύω", morph, "e"]);
    builder.attest("λύοντος", [["λύω", morph, "e"]]);
    const [paradigm] = builder.build([verb, participle]);
    expect(paradigm?.cells["p_act_pres|gsm"]).toEqual(["λύοντος"]);
    expect(paradigm?.attested["p_act_pres|gsm"]).toEqual({ "λύοντος": 1 });
  });
});

describe("paradigmHtml", () => {
  const analysis: Analysis = ["Ὀδυσσεύς", "PROPN Case=Gen|Gender=Masc|Number=Sing", "e"];
  const builder = new ParadigmBuilder();
  builder.use(analysis);
  builder.attest("Ὀδυσσῆος", [analysis]);
  const [paradigm] = builder.build([odysseus]);
  const html = (form: string) => paradigmHtml(paradigm!, { id: "t", highlight: morphCells(analysis[1]), form });

  test("opens the dialect whose table has the clicked form", () => {
    expect(html("Ὀδυσσῆος")).toMatch(/id="t-dialect-epic" name="t-dialect" value="epic:" checked/u);
    expect(html("Ὀδυσσέως")).toMatch(/id="t-dialect-attic" name="t-dialect" value="" checked/u);
  });

  test("defaults to Attic when form is omitted, honors optional dialect, and highlights epic:-prefixed drill keys", () => {
    expect(paradigmHtml(paradigm!, { id: "t" })).toMatch(/id="t-dialect-attic" name="t-dialect" value="" checked/u);
    expect(paradigmHtml(paradigm!, { id: "t", dialect: "epic" })).toMatch(/id="t-dialect-epic" name="t-dialect" value="epic:" checked/u);
    const drill = paradigmHtml(paradigm!, { id: "t", highlight: ["epic:|gs"] });
    expect(drill).toMatch(/id="t-dialect-epic" name="t-dialect" value="epic:" checked/u);
    expect(drill).toContain('class="para-cell is-current" data-cell="epic:|gs"');
    expect(drill).not.toContain('class="para-cell is-current" data-cell="|gs"');
  });

  test("shows the text's form beside a table that lacks it", () => {
    expect(html("Ὀδυσσῆος")).toContain('Ὀδῠσσέως / <i class="para-alt">Ὀδυσσῆος</i>');
    expect(html("Ὀδυσσῆος")).toContain('<span lang="grc">Ὀδῠσσῆος</span>');
    expect(html("Ὀδυσσῆος")).not.toContain("para-here");
  });

  test("counts a cell's occurrences on lemma pages, and only marks them in the word panel", () => {
    builder.attest("Ὀδυσσῆος", [analysis]);
    const [twice] = builder.build([odysseus]);
    const counted = paradigmHtml(twice!, { id: "t", counts: true });
    expect(counted).toMatch(/<span class="para-attested is-count" aria-label="attested 2× [^"]*">2<\/span>/u);
    expect(counted).toContain("A number counts the occurrences of forms attested");
    expect(paradigmHtml(twice!, { id: "t" })).toMatch(/<span class="para-attested" aria-label="attested 2× [^"]*">·<\/span>/u);
  });
});

describe("paradigmSliceHtml", () => {
  const verb: Paradigm = {
    lemma: "δοκέω",
    kind: "verb",
    cells: {
      "act|pres_ind_1sg": ["δοκέω", "δοκῶ"],
      "act|pres_ind_3sg": ["δοκέει", "δοκεῖ"],
      "act|pres_opt_1sg": ["δοκέοιμι", "δοκοίην"],
      "act|pres_opt_3sg": ["δοκέοι", "δοκοίη"],
      "act|pres_inf": ["δοκεῖν"],
      "act|pres_part_m": ["δοκῶν"],
      "act|pres_part_f": ["δοκοῦσα"],
      "act|pres_part_n": ["δοκοῦν"],
      "p_act_pres|nsm": ["δοκῶν"],
      "p_act_pres|gsm": ["δοκοῦντος"],
      "epic:act|perf_ind_3sg": ["δέδοκε"],
    },
    attested: {
      "act|pres_opt_3sg": { "δοκοίη": 3 },
    },
    source: "wiktionary",
  };

  test("renders Indicative beside Optative for non-indicative finite verbs with only the clicked cell highlighted", () => {
    const html = paradigmSliceHtml(verb, {
      id: "s0",
      highlight: morphCells("VERB Mood=Opt|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act"),
      form: "δοκοίη",
      dialect: "attic",
    });
    expect(html).toContain("<caption>Present active · Indicative vs. Optative</caption>");
    expect(html).toContain('<th scope="col">indicative</th><th scope="col">optative</th>');
    expect(html).toContain('class="para-cell is-current" data-cell="act|pres_opt_3sg"');
    expect(html).toContain("δοκεῖ");
    expect(html).not.toContain("2nd du");
  });

  test("falls back to Epic table when Attic lacks the tense and labels the caption clearly", () => {
    const html = paradigmSliceHtml(verb, {
      id: "s1",
      highlight: morphCells("VERB Aspect=Perf|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act"),
      form: "δέδοκε",
      dialect: "attic",
    });
    expect(html).toContain("<caption>Perfect indicative active · Epic table</caption>");
    expect(html).toContain('data-cell="epic:act|perf_ind_3sg"');
  });

  test("pairs infinitive with indicative anchor and highlights only the declined cell on participles", () => {
    const inf = paradigmSliceHtml(verb, {
      id: "s2",
      highlight: morphCells("VERB Tense=Pres|VerbForm=Inf|Voice=Act"),
      form: "δοκεῖν",
      dialect: "attic",
    });
    expect(inf).toContain('class="para-cell is-current" data-cell="act|pres_inf"');
    expect(inf).toContain("1st sg indicative");

    const part = paradigmSliceHtml(verb, {
      id: "s3",
      highlight: morphCells("VERB Case=Gen|Gender=Masc|Number=Sing|Tense=Pres|VerbForm=Part|Voice=Act"),
      form: "δοκοῦντος",
      dialect: "attic",
    });
    expect(part).toContain("<caption>Present active participle · Singular</caption>");
    expect(part).toContain('class="para-cell is-current" data-cell="p_act_pres|gsm"');
    // Citation nominative strip stays unhighlighted when the declined table holds the clicked cell.
    expect(part).not.toContain('class="para-cell is-current" data-cell="act|pres_part_m"');
  });

  test("returns empty string for non-verbs or missing tenses", () => {
    expect(paradigmSliceHtml({ ...verb, kind: "noun" }, { id: "s4", highlight: ["|ns"] })).toBe("");
    expect(paradigmSliceHtml(verb, { id: "s5", highlight: ["act|fut_ind_3sg"] })).toBe("");
  });
});
