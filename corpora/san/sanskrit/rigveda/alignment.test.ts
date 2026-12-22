import { describe, expect, test } from "bun:test";
import { iastToDevanagari } from "../../../../packs/san/script";
import { alignRigvedaHymn, fixGriffith, normalizeAufrecht, parseAddressees, repairDcsForm } from "./alignment";

describe("Rigveda Aufrecht normalization and Devanagari conversion", () => {
  test("strips Vedic pitch accents and converts ISO-15919 vocalic liquids and retroflex lateral", () => {
    expect(normalizeAufrecht("agním īḷe puróhitaṁ yajñásya devám r̥tvíjam")).toBe(
      "agnim īḻe purohitaṃ yajñasya devam ṛtvijam",
    );
    expect(iastToDevanagari(normalizeAufrecht("agním īḷe puróhitaṁ"))).toBe(
      "अग्निम् ईळे पुरोहितं",
    );
    // Double r̥r̥ encodes long vocalic ṝ in Aufrecht (RV 10.78.3, 10.78.8).
    expect(normalizeAufrecht("pitr̥r̥ṇā́ṁ stotr̥ŕ̥n")).toBe("pitṝṇāṃ stotṝn");
    expect(iastToDevanagari(normalizeAufrecht("pitr̥r̥ṇā́ṁ"))).toBe("पितॄणां");
    // Vocalic l̥ maps to ḷ (ऌ), while dotted ḷ maps to retroflex ḻ (ळ).
    expect(normalizeAufrecht("kl̥ptá mīḷhúṣe")).toBe("kḷpta mīḻhuṣe");
    expect(iastToDevanagari(normalizeAufrecht("mīḷhúṣe"))).toBe("मीळ्हुषे");
  });

  test("writes the vowel under an independent svarita once", () => {
    expect(normalizeAufrecht("vīryāā̀ṇi ny ūā̀ ṣú divīā̀va sáhas tanvaì")).toBe("vīryāṇi ny ū ṣu divīva sahas tanvi");
    // A real hiatus or diphthong under an accent stays.
    expect(normalizeAufrecht("dyaùṣ dūráādhīḥ suūtáyo")).toBe("dyauṣ dūraādhīḥ suūtayo");
  });

  test("preserves Vedic pluta 3 and cleans editorial markers", () => {
    expect(normalizeAufrecht("adháḥ svid āsī́3d upári svid āsī3t")).toBe("adhaḥ svid āsī3d upari svid āsī3t");
    expect(iastToDevanagari(normalizeAufrecht("āsī3t"))).toBe("आसी३त्");
    expect(normalizeAufrecht("makṣv .ìtthā́ dhiyā́ narā")).toBe("makṣv itthā dhiyā narā");
    expect(normalizeAufrecht("\\!\\ káyā yāti // \\!\\")).toBe("kayā yāti");
    expect(normalizeAufrecht("śéṣe váneṣu māt!róḥ")).toBe("śeṣe vaneṣu mātroḥ");
  });

  test("repairs DCS halfwidth encoding in Rigveda forms", () => {
    expect(repairDcsForm("mṛ\uFFB1ayantaḥ")).toBe("mṛḻayantaḥ");
    expect(repairDcsForm("k\uFFB1p")).toBe("kḷp");
    expect(repairDcsForm("āp\uFFDE")).toBe("āpṝ");
  });

  test("formats VedaWeb addressees into clean English headings", () => {
    const map = parseAddressees(JSON.stringify({
      "01.001": [["An Agni", "Agni"]],
      "10.129": [["Der Ursprung der Dinge", "the origin of things."]],
    }));
    expect(map.get("01.001")).toBe("Agni");
    expect(map.get("10.129")).toBe("The origin of things");
  });

  test("replaces damaged Griffith stanzas, only ones that exist and change", () => {
    const stanzas = () => new Map([["10.025.02", "rn all thy forms"]]);
    expect(fixGriffith(stanzas(), "10.025.02\tIn all thy forms").get("10.025.02")).toBe("In all thy forms");
    expect(() => fixGriffith(stanzas(), "10.025.03\tIn all thy forms")).toThrow("unknown stanza");
    expect(() => fixGriffith(stanzas(), "10.025.02\trn all thy forms")).toThrow("changes nothing");
  });
});

describe("Rigveda stanza-local DCS alignment", () => {
  test("aligns avagraha elision and compounds onto Aufrecht surface tokens", () => {
    const dcs = `## text: Ṛgveda
## chapter: ṚV, 1, 4
# text = rāyaḥ avaniḥ ratna dhātamam
# sent_id = 1_1
1\trāyaḥ\trayi\tNOUN\t_\tCase=Gen|Gender=Masc|Number=Sing\t0\troot\t_\tLemmaId=66831|OccId=1|Unsandhied=rāyaḥ
2\tavaniḥ\tavani\tNOUN\t_\tCase=Nom|Gender=Fem|Number=Sing\t0\troot\t_\tLemmaId=54263|OccId=2|Unsandhied=avaniḥ
3\tratna\tratna\tNOUN\t_\tCase=Cpd|Gender=Neut\t4\tobj\t_\tLemmaId=66168|OccId=3|Unsandhied=ratna
4\tdhātamam\tdhātama\tADJ\t_\tCase=Acc|Gender=Masc|Number=Sing\t0\troot\t_\tLemmaId=219609|OccId=4|Unsandhied=dhātamam
`;
    const { stanzas, stats } = alignRigvedaHymn(1, 4, [
      { stanza: 1, lines: ["rāyo 'vaniḥ ratnadhātamam"] },
    ], dcs);
    expect(stats.aligned).toBe(3);
    expect(stats.rejected).toBe(0);
    const toks = stanzas[0]!.lines[0]!;
    expect(toks[0]!.words.map((w) => w.lemma)).toEqual(["rayi"]);
    expect(toks[1]!.words.map((w) => w.lemma)).toEqual(["avani"]);
    expect(toks[2]!.words.map((w) => w.lemma)).toEqual(["ratna", "dhātama"]);
  });

  test("handles out-of-order DCS stanzas and leaves unannotated stanzas empty rather than misaligned", () => {
    const dcs = `## text: Ṛgveda
## chapter: ṚV, 1, 149
# text = abhi dvi janmā
# sent_id = 2_1
1\tabhi\tabhi\tADP\t_\t_\t0\troot\t_\tLemmaId=171289|OccId=10|Unsandhied=abhi
2\tdvi\tdvi\tNUM\t_\tCase=Cpd\t3\tnummod\t_\tLemmaId=166283|OccId=11|Unsandhied=dvi
3\tjanmā\tjanman\tNOUN\t_\tCase=Nom|Gender=Masc|Number=Sing\t0\troot\t_\tLemmaId=87673|OccId=12|Unsandhied=janmā

# text = agnim īḍe purohitam
# sent_id = 1_1
1\tagnim\tagni\tNOUN\t_\tCase=Acc|Gender=Masc|Number=Sing\t0\troot\t_\tLemmaId=5705|OccId=1|Unsandhied=agnim
2\tīḍe\tīḍ\tVERB\t_\tMood=Ind|Number=Sing|Person=1|Tense=Pres\t0\troot\t_\tLemmaId=156134|OccId=2|Unsandhied=īḍe
3\tpurohitam\tpurohita\tNOUN\t_\tCase=Acc|Gender=Masc|Number=Sing\t0\troot\t_\tLemmaId=144596|OccId=3|Unsandhied=purohitam
`;
    const { stanzas, stats } = alignRigvedaHymn(1, 149, [
      { stanza: 1, lines: ["agnim īḻe purohitaṃ"] },
      { stanza: 2, lines: ["abhi dvijanmā"] },
      { stanza: 3, lines: ["unannotated stanza"] },
    ], dcs);
    expect(stats.aligned).toBe(5);
    expect(stats.unannotated).toBe(2);
    expect(stanzas[0]!.lines[0]![1]!.words.map((w) => w.lemma)).toEqual(["īḍ"]);
    expect(stanzas[1]!.lines[0]![1]!.words.map((w) => w.lemma)).toEqual(["dvi", "janman"]);
    expect(stanzas[2]!.lines[0]![0]!.words).toEqual([]);
  });
});
