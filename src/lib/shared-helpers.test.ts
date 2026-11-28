import { describe, expect, test } from "bun:test";
import { pack as latPack } from "../../packs/lat";
import { pack as nonPack } from "../../packs/non";
import { pack as sanPack } from "../../packs/san";
import { dictionaryHtmlFor } from "./entry-html";
import { renderReadingsHtml } from "./morph";
import { buildWorkOutline } from "./outline";
import { applySegments, flatSearchKey, foldTranslation, renderHighlightedSnippet } from "./search-highlight";

describe("shared renderReadingsHtml", () => {
  test("merges single-feature variations and folds secondary readings", () => {
    const html = renderReadingsHtml(
      [
        "NOUN Case=Acc|Gender=Masc|Number=Sing",
        "NOUN Case=Dat|Gender=Masc|Number=Sing",
        "NOUN Case=Gen|Gender=Masc|Number=Plur",
      ],
      (m) => nonPack.describeMorph(m),
    );
    expect(html).toContain('<p class="form">accusative or dative singular</p>');
    expect(html).toContain('<details class="other-readings"><summary>other readings (1)</summary>');
    expect(html).toContain('<p class="form">genitive plural</p>');
  });

  test("supports custom form formatter for linking grammar terms", () => {
    const html = renderReadingsHtml(
      ["VERB Aspect=Perf|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act"],
      (m) => latPack.describeMorph(m),
      (text) => `[${text}]`,
    );
    expect(html).toBe('<p class="form">[3rd person singular perfect indicative active]</p>');
  });
});

describe("shared buildWorkOutline", () => {
  test("builds listed division outlines with stripped leading numbers and CJK opening fallback", () => {
    const out = buildWorkOutline(
      [{ name: "Chapter", list: true, opening: true }, { name: "Verse" }],
      [
        { id: "1.1", ord: 0, headText: "1. Opening Rubric", firstBodyLine: "ignored" },
        { id: "1.2", ord: 1, headText: "duplicate chapter" },
        { id: "2.1", ord: 2, firstBodyLine: "子曰：「學而時習之，不亦說乎？」" },
      ],
    );
    expect(out).toEqual([
      { id: "1.1", ord: 0, num: "1", text: "Opening Rubric" },
      { id: "2.1", ord: 2, num: "2", text: "子曰學而時習之不亦說乎" },
    ]);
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
  });
});

describe("shared search-highlight", () => {
  test("highlights across sandhi segments and widens to whole words when requested", () => {
    const text = "parayopetāste narāḥ";
    const segs = [[0, 13, "parayā upetāḥ te"]] as const;
    expect(applySegments(text, segs)).toBe("parayā upetāḥ te narāḥ");
    expect(flatSearchKey("virum", latPack.searchKey)).toBe("uirum");
    expect(foldTranslation("café")).toBe("cafe");

    const hit = renderHighlightedSnippet(text, ["upetah"], {
      foldFn: sanPack.searchKey,
      contextFn: sanPack.searchContext,
      segments: segs,
      requireAllTerms: true,
    });
    expect(hit).toBe("<mark>parayopetāste</mark> narāḥ");

    const whole = renderHighlightedSnippet("arma virumque cano", ["uir"], {
      foldFn: latPack.searchKey,
      wholeWords: true,
    });
    expect(whole).toBe("arma <mark>virumque</mark> cano");
  });

  test("returns undefined when requireAllTerms is true and a term is missing", () => {
    expect(renderHighlightedSnippet("arma virumque", ["arma", "absent"], {
      foldFn: latPack.searchKey,
      requireAllTerms: true,
    })).toBeUndefined();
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
