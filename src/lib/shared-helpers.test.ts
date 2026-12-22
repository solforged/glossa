import { describe, expect, test } from "bun:test";
import { pack as araPack } from "../../packs/ara";
import { pack as fasPack } from "../../packs/fas";
import { pack as grcPack } from "../../packs/grc";
import { pack as latPack } from "../../packs/lat";
import { pack as nonPack } from "../../packs/non";
import { pack as sanPack } from "../../packs/san";
import { dictionaryHtmlFor } from "./entry-html";
import { readingForms } from "./morph";
import { buildWorkOutline } from "./outline";
import { isParadigmSpellingCompatible, selectParadigm, type Paradigm } from "./paradigm";
import {
  foldTranslation, queryTerm, renderHighlightedSnippet, searchFold, type SearchFold, type SnippetOptions,
} from "./search-highlight";

describe("shared readingForms", () => {
  test("merges single-feature variations and counts the readings after the first form", () => {
    const readings = readingForms(
      [
        "NOUN Case=Acc|Gender=Masc|Number=Sing",
        "NOUN Case=Dat|Gender=Masc|Number=Sing",
        "NOUN Case=Gen|Gender=Masc|Number=Plur",
      ],
      (m) => nonPack.describeMorph(m),
    );
    expect(readings).toEqual({ forms: ["accusative or dative singular", "genitive plural"], others: 1 });
  });
});

describe("shared buildWorkOutline", () => {
  test("builds listed division outlines with stripped leading numbers, CJK openings and the headings inside", () => {
    const out = buildWorkOutline(
      [{ name: "Chapter", list: true, opening: true }, { name: "Verse" }],
      [
        { id: "1.1", ord: 0, headText: "1. Opening Rubric", firstBodyLine: "ignored" },
        { id: "1.2", ord: 1, headText: "A later heading" },
        { id: "1.3", ord: 2, firstBodyLine: "unlisted" },
        { id: "2.1", ord: 3, firstBodyLine: "子曰：「學而時習之，不亦說乎？」" },
      ],
    );
    expect(out).toEqual([
      { id: "1.1", ord: 0, num: "1", text: "Opening Rubric" },
      { id: "1.2", ord: 1, num: "2", text: "A later heading", depth: 1 },
      { id: "2.1", ord: 3, num: "2", text: "子曰學而時習之不亦說乎", plain: true },
    ]);
  });

  test("ranks a part over its sections, and keeps paragraphs apart from headings", () => {
    const paragraph = (n: number, ord: number) => ({ id: String(n), ord, firstBodyLine: `Text ${n}` });
    const out = buildWorkOutline(
      [{ name: "Paragraph", list: true, opening: true }],
      [
        { id: "h1-1", ord: 0, headText: "A. Part" },
        { id: "h1-2", ord: 1, headText: "§ 1." },
        paragraph(1, 2),
        { id: "h2-1", ord: 3, headText: "§ 2." },
        paragraph(2, 4),
      ],
    );
    expect(out.map((o) => [o.id, o.depth ?? 0, o.plain ?? false])).toEqual([
      ["h1-1", 0, false], ["h1-2", 1, false], ["1", 0, true], ["h2-1", 1, false], ["2", 0, true],
    ]);
  });

  test("numbers a listed level that restarts by its whole division (Kaṭha 1.1–2.3)", () => {
    const out = buildWorkOutline(
      [{ name: "Adhyāya" }, { name: "Vallī", list: true }, { name: "Verse" }],
      [
        { id: "1.1.1", ord: 0, headText: "Adhyāya 1 · Vallī 1" },
        { id: "1.2.1", ord: 1, headText: "Adhyāya 1 · Vallī 2" },
        { id: "2.1.1", ord: 2, headText: "Adhyāya 2 · Vallī 1" },
      ],
    );
    expect(out.map((o) => o.num)).toEqual(["1.1", "1.2", "2.1"]);
  });

  test("outlines long verse paragraphs but omits short uniform stanzas (tercets/quatrains)", () => {
    const tercets = buildWorkOutline(
      [{ name: "Canto" }, { name: "Line" }],
      [
        { id: "1.1", ord: 0, firstLine: 1, lineCount: 3, firstBodyLine: "Nel mezzo del cammin" },
        { id: "1.4", ord: 1, firstLine: 4, lineCount: 3, firstBodyLine: "Ahi quanto a dir" },
      ],
    );
    expect(tercets).toEqual([]);

    const epic = buildWorkOutline(
      [{ name: "Book" }, { name: "Line" }],
      [
        { id: "1.1", ord: 0, firstLine: 1, lineCount: 11, firstBodyLine: "Arma virumque cano, Troiae" },
        { id: "1.12", ord: 1, firstLine: 12, lineCount: 22, firstBodyLine: "Urbs antiqua fuit," },
      ],
    );
    expect(epic).toEqual([
      { id: "1.1", ord: 0, num: "1", text: "Arma virumque cano" },
      { id: "1.12", ord: 1, num: "12", text: "Urbs antiqua fuit" },
    ]);

    const drama = buildWorkOutline(
      [{ name: "Line" }],
      [
        { id: "zueignung", ord: 0, headText: "Zueignung" },
        { id: "1", ord: 1, firstLine: 1, lineCount: 8, firstBodyLine: "Ihr naht euch wieder," },
        { id: "truber-tag", ord: 2, headText: "Trüber Tag. Feld." },
        { id: "truber-tag.1", ord: 3, firstBodyLine: "Im Elend! Verzweifelnd!" },
        { id: "kerker", ord: 4, headText: "Kerker" },
        { id: "4405", ord: 5, firstLine: 4405, lineCount: 7, firstBodyLine: "Mich faßt ein längst entwohnter Schauer," },
      ],
    );
    expect(drama).toEqual([
      { id: "zueignung", ord: 0, num: "1", text: "Zueignung" },
      { id: "truber-tag", ord: 2, num: "", text: "Trüber Tag. Feld." },
      { id: "kerker", ord: 4, num: "4405", text: "Kerker" },
    ]);
  });
});

describe("shared search-highlight", () => {
  const marked = (text: string, query: string, fold: SearchFold, options: Partial<SnippetOptions> = {}, prefix = false) =>
    renderHighlightedSnippet(text, [queryTerm(query, prefix, fold)], { fold, ...options });

  test("marks folded terms and widens to whole words when requested", () => {
    expect(foldTranslation("café")).toBe("cafe");
    expect(marked("parayopetāste narāḥ", "narah", searchFold(sanPack))).toBe("parayopetāste <mark>narāḥ</mark>");
    expect(marked("kṛṣṇa-arjunau gatau", "kṛṣṇa", searchFold(sanPack), { wholeWords: true }))
      .toBe("<mark>kṛṣṇa-arjunau</mark> gatau");
  });

  test("matches whole words only, unless a beginning is asked for, and whatever an edition segmented", () => {
    expect(marked("arma virumque cano", "uir", latPack.searchKey)).toBe("arma virumque cano");
    expect(marked("arma virumque cano", "uir", latPack.searchKey, {}, true)).toBe("arma <mark>virumque</mark> cano");
    expect(marked("و بِخاکِ، افتاد", "خاک", fasPack.searchKey, { surfaces: new Set(["بِخاکِ"]) }))
      .toBe("و <mark>بِخاکِ</mark>، افتاد");
  });

  test("asks for the accents typed, taking a grave for its acute and a Devanagari query as transliterated", () => {
    expect(marked("καὶ καῖ", "καί", grcPack.searchKey)).toBe("<mark>καὶ</mark> καῖ");
    expect(marked("καὶ καῖ", "και", grcPack.searchKey)).toBe("<mark>καὶ</mark> <mark>καῖ</mark>");
    expect(marked("rāma uvāca", "राम", searchFold(sanPack))).toBe("<mark>rāma</mark> uvāca");
  });

  test("keeps a matched letter's trailing vowel signs inside the highlight", () => {
    expect(marked("سُهرابِ گُرد", "سهراب", fasPack.searchKey)).toBe("<mark>سُهرابِ</mark> گُرد");
  });

  test("snaps truncated snippet boundaries to whitespace and bounds giant tokens", () => {
    expect(marked("والحكم العادل في البلاد", "غيرموجود", araPack.searchKey, { maxChars: 8 })).toBe("والحكم …");
    expect(marked("beginnings of conquest", "beg", foldTranslation, { maxChars: 17 }, true))
      .toBe("<mark>beginnings</mark> of …");

    const giant = "a".repeat(120);
    expect(marked(giant, "zzz", foldTranslation, { maxChars: 20 })).toBe(`${"a".repeat(20)} …`);

    const afterGiant = marked(`${"a".repeat(100)} target tail`, "target", foldTranslation, { maxChars: 60 });
    expect(afterGiant.startsWith("… ")).toBe(true);
    expect(afterGiant).toContain("<mark>target</mark>");
    expect(afterGiant.length).toBeLessThan(100);

    expect(marked("سُهراب", "zzz", fasPack.searchKey, { maxChars: 1 })).toBe("سُ …");
    expect(marked("hello world", "zzz", foldTranslation, { maxChars: 8, wholeWords: true })).toBe("hello world");
  });
});

describe("paradigm spelling", () => {
  test("keeps names and common nouns separate in a folded bucket", () => {
    const common: Paradigm = { lemma: "scyld", kind: "noun", cells: {}, attested: {}, source: "wiktionary" };
    const name = { ...common, lemma: "Scyld" };
    const variant = { ...name, lemma: "Scȳld" };

    expect(selectParadigm([common], name.lemma, "noun")).toBeUndefined();
    expect(selectParadigm([name], common.lemma, "noun")).toBeUndefined();
    expect(selectParadigm([common, variant], name.lemma, "noun")).toBe(variant);
    expect(selectParadigm([common, variant, name], name.lemma, "noun")).toBe(name);
    expect([common, variant, name].filter((record) => isParadigmSpellingCompatible(record, name.lemma)))
      .toEqual([variant, name]);
  });
});

describe("entry-html escaping", () => {
  test("escapes HTML special characters in plainLabel homograph summaries", () => {
    const html = dictionaryHtmlFor(latPack, {
      entries: {
        frieze: [{
          head: "test",
          sections: [
            { classes: ["NOUN"], senses: [{ gloss: "a noun gloss" }] },
            { classes: ["VERB"], senses: [{ gloss: "to test & 1 < 2 \"quotes\"" }] },
          ],
        }],
      },
    }, { morph: "NOUN Case=Nom|Number=Sing" });
    expect(html).toContain("to test &amp; 1 &lt; 2 &quot;quotes&quot;");
  });
});
