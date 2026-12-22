import { describe, expect, test } from "bun:test";
import { GERMAN } from "../../packs/deu/build/reader";
import { FRENCH } from "../../packs/fra/build/reader";
import { RUSSIAN } from "../../packs/rus/build/reader";
import { AnalysisTable } from "./analyses";
import { parseConlluUnit } from "./conllu";
import { isForeignScript, udpipeWords, type LemmaRecord } from "./udpipe-reader";

const row = (id: number, form: string, lemma: string, upos: string, feats = "_", misc = "_") =>
  [id, form, lemma, upos, "_", feats, "_", "_", "_", misc].join("\t");

describe("udpipeWords language repairs", () => {
  /** The lemmas shown for words given as [form, UDPipe lemma, class], after the language's repair and `repair`. */
  const lemmasOf = (language: typeof GERMAN, words: readonly (readonly [string, string, string])[], repair?: Parameters<typeof udpipeWords>[1]) => {
    const conllu = [
      "# unit = u",
      "# par = 1",
      "# sent_id = u-p1-s1",
      `# text = ${words.map(([form]) => form).join(" ")}`,
      ...words.map(([form, lemma, upos], i) => row(i + 1, form, lemma, upos)),
      "",
    ].join("\n");
    const table = new AnalysisTable();
    const pieces = udpipeWords(language, repair).pieces(parseConlluUnit(conllu, "u", language.model)[0]!.sentences, table);
    return pieces.flatMap((piece) => (typeof piece === "string" ? [] : piece[1].map((id) => table.list[id]![0])));
  };

  test("files German alle under all, before a reader's own repair sees the word", () => {
    const seen: string[] = [];
    expect(lemmasOf(GERMAN, [["allen", "alle", "DET"], ["Alle", "Alle", "PROPN"]], (word) => {
      seen.push(word.lemma);
      return word;
    })).toEqual(["all", "Alle"]);
    expect(seen).toEqual(["all", "Alle"]);
  });
});

describe("udpipeWords foreign-script handling", () => {
  test("rejoins split embedded Greek tokens in German as plain text without emitting analyses or lemmas", () => {
    const conllu = [
      "# unit = u",
      "# par = 1",
      "# sent_id = u-p1-s1",
      "# text = Begriffs (νόμῳ) und Καλλιγένεια Κουροτρόφος.",
      row(1, "Begriffs", "Begriff", "NOUN", "Case=Gen|Gender=Masc|Number=Sing"),
      row(2, "(", "(", "PUNCT", "_", "SpaceAfter=No"),
      row(3, "νόμ", "νόμ", "PROPN", "Case=Gen|Gender=Masc|Number=Sing", "SpaceAfter=No"),
      row(4, "ῳ", "ῳ", "PROPN", "_", "SpaceAfter=No"),
      row(5, ")", ")", "PUNCT"),
      row(6, "und", "und", "CCONJ"),
      row(7, "Κα", "κα", "PROPN", "Foreign=Yes", "SpaceAfter=No"),
      row(8, "λλιγένεια", "λλιγένεια", "PROPN", "Foreign=Yes"),
      row(9, "Κουροτρόφος", "κουροτρόφος", "PROPN", "Case=Dat|Gender=Masc|Number=Sing", "SpaceAfter=No"),
      row(10, ".", ".", "PUNCT"),
      "",
    ].join("\n");

    const parsed = parseConlluUnit(conllu, "u", GERMAN.model);
    const lemmas = new Map<string, LemmaRecord>();
    const table = new AnalysisTable();
    const pieces = udpipeWords(GERMAN, undefined, lemmas).pieces(parsed[0]!.sentences, table);

    expect(pieces).toEqual([
      ["Begriffs", [0]],
      " (νόμῳ) ",
      ["und", [1]],
      " Καλλιγένεια Κουροτρόφος.",
    ]);
    expect(table.list).toEqual([
      ["Begriff", "NOUN Case=Gen|Gender=Masc|Number=Sing", "e"],
      ["und", "CCONJ", "e"],
    ]);
    expect([...lemmas.keys()]).toEqual(["begriff", "und"]);
  });

  test("preserves German X abbreviations, embedded Latin, and digits while keeping coverage foreign flags", () => {
    const conllu = [
      "# unit = u",
      "# par = 1",
      "# sent_id = u-p1-s1",
      "# text = deus usw. 1848.",
      row(1, "deus", "deus", "PROPN", "Foreign=Yes"),
      row(2, "usw.", "usw.", "X"),
      row(3, "1848", "1848", "NUM", "_", "SpaceAfter=No"),
      row(4, ".", ".", "PUNCT"),
      "",
    ].join("\n");

    const parsed = parseConlluUnit(conllu, "u", GERMAN.model);
    const lemmas = new Map<string, LemmaRecord>();
    const table = new AnalysisTable();
    const pieces = udpipeWords(GERMAN, undefined, lemmas).pieces(parsed[0]!.sentences, table);

    expect(pieces).toEqual([["deus", [0]], " ", ["usw.", [1]], " ", ["1848", [2]], "."]);
    expect(lemmas.get("deus")?.foreign).toBe(true);
    expect(lemmas.get("usw.")?.foreign).toBe(true);
    expect(lemmas.get("1848")?.foreign).toBe(true);
  });

  test("leaves embedded Greek plain in French and embedded Latin plain in Russian while keeping mixed-script Russian", () => {
    const frConllu = [
      "# unit = u",
      "# par = 1",
      "# sent_id = u-p1-s1",
      "# text = Le γένος pater.",
      row(1, "Le", "le", "DET", "Definite=Def|Gender=Masc|Number=Sing|PronType=Art"),
      row(2, "γένος", "γένος", "NOUN"),
      row(3, "pater", "pater", "X", "Foreign=Yes", "SpaceAfter=No"),
      row(4, ".", ".", "PUNCT"),
      "",
    ].join("\n");
    const frTable = new AnalysisTable();
    const frLemmas = new Map<string, LemmaRecord>();
    const frPieces = udpipeWords(FRENCH, undefined, frLemmas)
      .pieces(parseConlluUnit(frConllu, "u", FRENCH.model)[0]!.sentences, frTable);
    expect(frPieces).toEqual([["Le", [0]], " γένος ", ["pater", [1]], "."]);
    expect([...frLemmas.keys()]).toEqual(["le", "pater"]);

    const ruConllu = [
      "# unit = u",
      "# par = 1",
      "# sent_id = u-p1-s1",
      "# text = ultima ratio α-частица 12-ти.",
      row(1, "ultima", "ultima", "X", "Foreign=Yes"),
      row(2, "ratio", "ratio", "X", "Foreign=Yes"),
      row(3, "α-частица", "α-частица", "NOUN", "Animacy=Inan|Case=Nom|Gender=Fem|Number=Sing"),
      row(4, "12-ти", "12", "NUM", "_", "SpaceAfter=No"),
      row(5, ".", ".", "PUNCT"),
      "",
    ].join("\n");
    const ruTable = new AnalysisTable();
    const ruLemmas = new Map<string, LemmaRecord>();
    const ruPieces = udpipeWords(RUSSIAN, undefined, ruLemmas)
      .pieces(parseConlluUnit(ruConllu, "u", RUSSIAN.model)[0]!.sentences, ruTable);
    expect(ruPieces).toEqual(["ultima ratio ", ["α-частица", [0]], " ", ["12-ти", [1]], "."]);
    expect([...ruLemmas.keys()]).toEqual(["α-частица", "12"]);

    expect(isForeignScript("νόμ", GERMAN.letters)).toBe(true);
    expect(isForeignScript("1848", GERMAN.letters)).toBe(false);
    expect(isForeignScript("deus", GERMAN.letters)).toBe(false);
  });
});
