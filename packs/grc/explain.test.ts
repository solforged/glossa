import { describe, expect, test } from "bun:test";
import type { Paradigm } from "../../src/lib/paradigm";
import { explainGreekForm } from "./explain";

const verbParadigm = (lemma: string, cells: Record<string, string[]>, attested: Paradigm["attested"] = {}): Paradigm => ({
  lemma,
  kind: "verb",
  cells,
  attested,
  source: Object.keys(cells).length ? "wiktionary" : "edition",
});

describe("explainGreekForm", () => {
  test("returns null for non-verbs", () => {
    expect(explainGreekForm("NOUN Case=Nom|Gender=Masc|Number=Sing", "λόγος")).toBeNull();
  });

  test("gives dedicated notes for high-frequency irregulars and distinguishes ἵστημι's two aorists", () => {
    const eimi = explainGreekForm("AUX Mood=Opt|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act", "εἰμί", {
      form: "εἴη",
    });
    expect(eimi?.wordType).toContain("irregular athematic");
    expect(eimi?.construction).toContain("εἴην");
    expect(eimi?.use).toContain("wishes");

    const eoika = explainGreekForm("VERB Aspect=Perf|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act", "ἔοικα", {
      form: "ἔοικε",
    });
    expect(eoika?.wordType).toContain("defective 2nd perfect");
    expect(eoika?.construction).toContain("ὡς ἔοικε");

    const rootAor = explainGreekForm("VERB Mood=Opt|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act", "ἵστημι", {
      form: "σταίη",
    });
    expect(rootAor?.construction).toContain("root-aorist");
    expect(rootAor?.construction).toContain("σταίην");

    const sigAor = explainGreekForm("VERB Mood=Opt|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act", "ἵστημι", {
      form: "στήσειε",
    });
    expect(sigAor?.construction).toContain("1st-aorist");
    expect(sigAor?.construction).toContain("στήσαιμι");
  });

  test("classifies contract, 1st-aorist, 2nd-aorist, and passive optatives from paradigm cells", () => {
    const dokeo = verbParadigm("δοκέω", {
      "act|pres_ind_1sg": ["δοκέω", "δοκῶ"],
      "act|fut_ind_1sg": ["δόξω"],
      "act|aor_ind_1sg": ["ἔδοξα"],
      "act|pres_opt_3sg": ["δοκέοι", "δοκοίη", "δοκοῖ"],
    });
    const contractOpt = explainGreekForm("VERB Mood=Opt|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act", "δοκέω", {
      paradigm: dokeo,
      form: "δοκοίη",
    });
    expect(contractOpt?.wordType).toBe("contract verb (-έω)");
    expect(contractOpt?.principalParts).toEqual([["pres.", "δοκέω"], ["fut.", "δόξω"], ["aor.", "ἔδοξα"]]);
    expect(contractOpt?.construction).toContain("-οίην / -οῖμεν");

    const leipo = verbParadigm("καταλείπω", {
      "act|pres_ind_1sg": ["καταλείπω"],
      "act|aor_ind_1sg": ["κατέλιπον"],
      "act|aor_opt_3sg": ["καταλίποι"],
    });
    const secondAorOpt = explainGreekForm("VERB Mood=Opt|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act", "καταλείπω", {
      paradigm: leipo,
      form: "καταλίποι",
    });
    expect(secondAorOpt?.wordType).toBe("thematic -ω verb · 2nd aorist");
    expect(secondAorOpt?.construction).toContain("2nd aorist stem");
    expect(secondAorOpt?.construction).toContain("-οι-");

    const luo = verbParadigm("λύω", {
      "act|pres_ind_1sg": ["λύω"],
      "act|aor_ind_1sg": ["ἔλυσα"],
      "act|aor_opt_3sg": ["λύσειε", "λύσαι"],
    });
    const firstAorOpt = explainGreekForm("VERB Mood=Opt|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act", "λύω", {
      paradigm: luo,
      form: "λύσειε",
    });
    expect(firstAorOpt?.wordType).toBe("thematic -ω verb · 1st aorist");
    expect(firstAorOpt?.construction).toContain("1st aorist stem");
    expect(firstAorOpt?.construction).toContain("-αι-");

    const graphoPass = explainGreekForm("VERB Mood=Opt|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Pass", "γράφω", {
      form: "γραφείη",
    });
    expect(graphoPass?.construction).toContain("Aorist passive stem");
    expect(graphoPass?.construction).toContain("-ιη-/-ι-");
  });

  test("self-verifies optative markers and falls back honestly when a cell does not match", () => {
    const weird = verbParadigm("ζήω", {
      "act|pres_ind_1sg": ["ζήω"],
      "act|pres_opt_3sg": ["ζήη"],
    });
    const res = explainGreekForm("VERB Mood=Opt|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act", "ζήω", {
      paradigm: weird,
      form: "ζήη",
    });
    expect(res?.construction).toContain("Irregular present optative");
  });

  test("explains infinitives and participles, distinguishing thematic and athematic verbs", () => {
    const partThematic = explainGreekForm("VERB Case=Gen|Gender=Masc|Number=Sing|Tense=Pres|VerbForm=Part|Voice=Act", "λύω");
    expect(partThematic?.construction).toContain("-ων, -ουσα, -ον");
    expect(partThematic?.use).toContain("Verbal adjective");

    const partAthematic = explainGreekForm("VERB Case=Nom|Gender=Masc|Number=Sing|Tense=Pres|VerbForm=Part|Voice=Act", "δείκνυμι");
    expect(partAthematic?.wordType).toBe("athematic -νυμι verb");
    expect(partAthematic?.construction).toContain("-ς, -σα, -ν");

    const infAthematic = explainGreekForm("VERB Tense=Pres|VerbForm=Inf|Voice=Act", "δείκνυμι");
    expect(infAthematic?.construction).toContain("-ναι");
  });
});
