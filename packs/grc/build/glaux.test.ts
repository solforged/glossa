import { describe, expect, test } from "bun:test";
import { agdtMorph } from "./agdt";
import { readGlaux } from "./glaux";

const xml = (...forms: string[]): string =>
  `<treebank><sentence id="1">${forms.map((form, i) => {
    const original = /[[<]/u.test(form) ? ` form_original="${form.replace(/</gu, "&lt;").replace(/>/gu, "&gt;")}"` : "";
    const printed = form.replace(/[[\]<>]/gu, "");
    return `<word id="${i + 1}" form="${printed}"${original} div_section="2.3" lemma="${/G/u.test(form) ? "G" : printed}" postag="${/G/u.test(form) ? "z--------" : "n-s---nn-"}"/>`;
  }).join("")}</sentence></treebank>`;

describe("readGlaux markers", () => {
  test("a page break leaves the word it fell in whole, and alone is no token", () => {
    expect(readGlaux(xml("τGῆς", "G?", "λόγου")).map((w) => w.form)).toEqual(["τῆς", "λόγου"]);
  });

  test("as lacunae, each marker prints as … between the letters it fell in", () => {
    expect(readGlaux(xml("θεωρίαν", "G_2F", "G?πλοκα", "ἱG_6F"), { lacunae: true }).map((w) => w.form))
      .toEqual(["θεωρίαν", "…", "…", "πλοκα", "ἱ", "…"]);
  });

  test("supplied dialogue cues name their speakers without becoming words of the text", () => {
    const body = `<sentence id="1">
      <word id="1" form="SPEAKER=Σωκράτης"/>
      <word id="2" form="τί" div_stephanus_section="133c" postag="p-s---na-"/>
      <word id="3" form="SPEAKER=Ἀλκιβιάδης" speaker="&gt;"/>
      <word id="4" form="ναί" speaker="&gt;" div_stephanus_section="133c" postag="d--------"/>
      <word id="5" form="τὸ" speaker="Σωκράτης" div_stephanus_section="133c" postag="l-s---na-"/>
      <word id="6" form="δέ" speaker="NA" div_stephanus_section="133c" postag="g--------"/>
    </sentence>`;
    expect(readGlaux(body).map(({ form, speaker }) => [form, speaker])).toEqual([
      ["τί", "Σωκράτης"], ["ναί", "Ἀλκιβιάδης"], ["τὸ", "Σωκράτης"], ["δέ", undefined],
    ]);
  });

  test("square brackets mark a supplement only where the edition restores, angle brackets always", () => {
    const supplied = (options?: { restored?: boolean }) =>
      readGlaux(xml("[τοῦτο]", "<μέ>γας", "λόγου"), options).map((w) => w.supplied ?? false);
    expect(supplied()).toEqual([false, true, false]);
    expect(supplied({ restored: true })).toEqual([true, true, false]);
  });
});

describe("GLAUx's voice", () => {
  const morph = (postag: string) => agdtMorph({ lemma: "λέγω", postag, relation: "PRED", at: "1.1" });

  test("m is the middle or passive where the two are one form, and the middle where they differ", () => {
    expect(morph("v3spie---")).toBe("VERB Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Mid,Pass");
    expect(morph("v3spim---")).toBe("VERB Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Mid,Pass");
    expect(morph("v3srim---")).toBe("VERB Aspect=Perf|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Mid,Pass");
    expect(morph("v3saim---")).toBe("VERB Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Mid");
    expect(morph("v3sfim---")).toBe("VERB Mood=Ind|Number=Sing|Person=3|Tense=Fut|VerbForm=Fin|Voice=Mid");
    expect(morph("v3spip---")).toBe("VERB Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Pass");
  });
});
