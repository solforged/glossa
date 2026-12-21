import { describe, expect, test } from "bun:test";
import type { Article } from "../../../src/lib/dict";
import { articleOf, glossOf, indexHeadwords, type LaneEntry } from "./lane";
import { AraLexicon } from "./lexicon";
import { markArabic, shortGloss, Wiktionary } from "./wiktionary";

const laneArticle = (gloss: string): Article => ({ head: "test", sections: [{ senses: [{ gloss }] }] });

describe("Arabic gloss extraction", () => {
  test("Lane glossOf skips cross-references and joins split subject-pronoun italics", () => {
    expect(glossOf(laneArticle('<i>He,</i> or <i>it, entered.</i> (S, K.)'))).toBe("He, or it, entered");
    expect(glossOf(laneArticle('<i>He</i> (a ram) <i>had much wool.</i> (S.)'))).toBe("He had much wool");
    expect(glossOf(laneArticle('<i>It</i> [a camel, sheep, or merchandise, (see 1,)] <i>was driven</i> [or <i>brought</i>]'))).toBe("It was driven");
    expect(glossOf(laneArticle('[as an inf. n.] is <i>syn. with</i> <span lang="ar">قَصْدٌ</span>: <i>He pursued a right course.</i>')))
      .toBe("He pursued a right course");
    expect(glossOf(laneArticle('<i>i. q.</i> <span lang="ar">أَعْوَانُ الرَّجُلِ</span>.'))).toBe("");
  });

  test("Arabic Wiktionary shortGloss strips bracketed valence notes and nested parentheticals", () => {
    expect(shortGloss("to move [with مِنْ (min) ‘from inside’] (somewhere) to outside; to leave; to exit"))
      .toBe("to move to outside");
    expect(shortGloss("to result from [+عَنْ or مِنْ (something)]")).toBe("to result from");
    expect(shortGloss("to be (or become) open")).toBe("to be open");
  });

  test("ranks function-word entries ahead of alphabet letters and emits dir=rtl on inline Arabic", () => {
    const wikt = new Wiktionary({
      entries: [
        { word: "ب", voc: "ب", pos: "character", head: "ب • (b)", senses: [{ glosses: ["The second letter of the Arabic alphabet"] }] },
        { word: "ب", voc: "ب", pos: "symbol", head: "ب • (b)", senses: [{ glosses: ["The second numeral symbol"] }] },
        { word: "ب", voc: "بِـ", pos: "prep", head: "بِـ • (bi-)", senses: [{ glosses: ["with, by"] }] },
        { word: "ف", voc: "ف", pos: "character", head: "ف • (f)", senses: [{ glosses: ["The twentieth letter of the Arabic alphabet"] }] },
        { word: "ف", voc: "فَـ", pos: "conj", head: "فَـ • (fa-)", senses: [{ glosses: ["then, and then"] }] },
        { word: "ل", voc: "ل", pos: "character", head: "ل • (l)", senses: [{ glosses: ["The twenty-third letter of the Arabic alphabet"] }] },
        { word: "ل", voc: "لِـ", pos: "particle", head: "لِـ • (li-)", senses: [{ glosses: ["let"] }] },
        { word: "ل", voc: "لَـ", pos: "particle", head: "لَـ • (la-)", senses: [{ glosses: ["truly, verily"] }] },
        { word: "ل", voc: "لِـ", pos: "prep", head: "لِـ • (li-)", senses: [{ glosses: ["to, for"] }] },
      ],
    });
    expect(wikt.lookup("بِ", "ADP")?.gloss).toBe("with");
    expect(wikt.lookup("بِ", "ADP")?.articles[0]?.head).toBe("بِـ");
    expect(wikt.lookup("فَ", "CCONJ")?.gloss).toBe("then");
    expect(wikt.lookup("لِ", "ADP")?.gloss).toBe("to");
    expect(wikt.lookup("لَ", "PART")?.gloss).toBe("truly");
    expect(wikt.lookup("ب", "X")?.gloss).toBe("The second letter of the Arabic alphabet");

    const letterEntry: LaneEntry = {
      file: "b0.xml", supplement: false, roots: ["b"], head: "ب", itype: "alphabetical letter",
      xml: '<entryFree><form><itype>alphabetical letter</itype><orth lang="ar">b</orth></form><hi>The second letter of the alphabet</hi>; cf. <foreign lang="ar">ktb</foreign> and <foreign lang="he">א</foreign></entryFree>',
    };
    const rendered = articleOf(letterEntry, { limit: 1000 }, new Map()).article.sections[0]!.senses![0]!.gloss;
    expect(rendered).toContain('<span lang="ar" dir="rtl">كتب</span>');
    expect(rendered).toContain('<span lang="he" dir="rtl">א</span>');
    expect(markArabic("see كِتَاب here")).toBe('see <span lang="ar" dir="rtl">كِتَاب</span> here');

    const emptyWikt = new Wiktionary({
      entries: [{ word: "ب", voc: "ب", pos: "character", head: "ب", senses: [{ glosses: ["The second letter"] }] }],
    });
    const laneFiles = { entries: [letterEntry], byRoot: new Map([["b", [letterEntry]]]), ...indexHeadwords([letterEntry]) };
    const lex = new AraLexicon(laneFiles, emptyWikt, { laneLimit: 1000, laneArticles: 3, rootEntries: 2 });
    expect(lex.lookup("بِ", undefined, "ADP")?.gloss).toBe("");
    expect(lex.lookup("ب", undefined, "X")?.gloss).toBe("The second letter");
  });

  test("Lane numbers its paragraphs once: a numbered paragraph's senses take letters, and a lone paragraph is not numbered", () => {
    const entry = (xml: string): LaneEntry => ({ file: "f0.xml", supplement: false, roots: ["fqr"], head: "فَقِيرٌ", itype: "", xml });
    const parts = (xml: string) => articleOf(entry(`<entryFree><form><orth lang="ar">faqiyrN</orth></form>${xml}</entryFree>`), { limit: 1000 }, new Map())
      .article.sections.map((section) => ({ label: section.label, markers: section.senses!.map((sense) => sense.marker) }));
    // Perseus leaves the first paragraph and sense unmarked: -b2- and -A2- are the second.
    expect(parts("A hollow dug around a shoot. ― -b2- A well. -A2- Also, a man. ― -b2- Broken-backed. -A3- A third."))
      .toEqual([
        { label: "<strong>1.</strong> ", markers: ["a.", "b."] },
        { label: "<strong>2.</strong> ", markers: ["a.", "b."] },
        { label: "<strong>3.</strong> ", markers: [undefined] },
      ]);
    expect(parts("A hollow. ― -b2- A well. ― -b3- A pool.")).toEqual([{ label: undefined, markers: ["1.", "2.", "3."] }]);
    // An empty first paragraph does not leave a lone "1." before the real one.
    expect(parts("-A2- Only this.")).toEqual([{ label: undefined, markers: [undefined] }]);
  });
});
