import { describe, expect, test } from "bun:test";
import { UDPIPE as DEU } from "../../packs/deu/build/udpipe";
import { UDPIPE as RUS } from "../../packs/rus/build/udpipe";
import { parseConlluUnit } from "./conllu";

describe("parseConlluUnit", () => {
  test("rebuilds Russian text with punctuation and keeps punctuation non-clickable", () => {
    const sample = [
      "# unit = s1",
      "# par = 1",
      "# sent_id = s1-p1-s1",
      "# text = «Герой» — это человек.",
      "1\t«\t«\tPUNCT\t_\t_\t2\tpunct\t_\tSpaceAfter=No",
      "2\tГерой\tгерой\tNOUN\t_\tAnimacy=Anim|Case=Nom|Gender=Masc|Number=Sing\t5\tnsubj\t_\tSpaceAfter=No",
      "3\t»\t»\tPUNCT\t_\t_\t2\tpunct\t_\t_",
      "4\t—\t—\tPUNCT\t_\t_\t5\tpunct\t_\t_",
      "5\tэто\tэто\tPART\t_\t_\t6\texpl\t_\t_",
      "6\tчеловек\tчеловек\tNOUN\t_\tAnimacy=Anim|Case=Nom|Gender=Masc|Number=Sing\t0\troot\t_\tSpaceAfter=No",
      "7\t.\t.\tPUNCT\t_\t_\t6\tpunct\t_\t_",
    ].join("\n");

    const pars = parseConlluUnit(sample, "s1", RUS);
    expect(pars).toHaveLength(1);
    expect(pars[0]!.text).toBe("«Герой» — это человек.");
    expect(pars[0]!.sentences[0]!.surfaces[0]!.words).toEqual([]);
    expect(pars[0]!.sentences[0]!.surfaces[1]!.words[0]!.lemma).toBe("герой");
  });

  test("rebuilds exact German text including preposition-article contractions and separable particles", () => {
    const sample = [
      "# unit = sample",
      "# par = 1",
      "# sent_id = sample-p1-s1",
      "# text = Er stand im Raume auf.",
      "1\tEr\ter\tPRON\tPPER\tCase=Nom|Gender=Masc|Number=Sing|Person=3|PronType=Prs\t_\t_\t_\t_",
      "2\tstand\tstehen\tVERB\tVVFIN\tMood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin\t_\t_\t_\t_",
      "3-4\tim\t_\t_\t_\t_\t_\t_\t_\t_",
      "3\tin\tin\tADP\tAPPR\t_\t_\t_\t_\t_",
      "4\tdem\tder\tDET\tART\tCase=Dat|Definite=Def|Gender=Masc|Number=Sing|PronType=Art\t_\t_\t_\t_",
      "5\tRaume\tRaum\tNOUN\tNN\tCase=Dat|Gender=Masc|Number=Sing\t_\t_\t_\t_",
      "6\tauf\tauf\tADP\tPTKVZ\t_\t_\t_\t_\tSpaceAfter=No",
      "7\t.\t.\tPUNCT\t$.\t_\t_\t_\t_\t_",
    ].join("\n");
    const pars = parseConlluUnit(sample, "sample", DEU);
    expect(pars).toHaveLength(1);
    expect(pars[0]!.text).toBe("Er stand im Raume auf.");
    const surfaces = pars[0]!.sentences[0]!.surfaces;
    expect(surfaces[2]!.form).toBe("im");
    expect(surfaces[2]!.words.map((w) => [w.form, w.lemma])).toEqual([["in", "in"], ["dem", "der"]]);
    expect(surfaces[4]!.words[0]!.morph).toBe("PART PartType=Vbp");
  });
});
