import { describe, expect, test } from "bun:test";
import { AnalysisTable } from "../../../scripts/core/analyses";
import { briefGlossFor } from "../../../src/lib/entry-html";
import { parseMorph } from "../../../src/lib/morph";
import { pack } from "..";
import { parseUnihanReadings } from "./unihan";
import { LemmaState } from "./state";
import { wiktionaryArticle } from "./wiktionary";

const noun = { form: "子", upos: "NOUN", xpos: "n,名詞,人,人", feats: {} };

describe("LemmaState", () => {
  test("a lemma's treebank glosses and morphologies add up across the texts that tag it", () => {
    const state = new LemmaState();
    const table = new AnalysisTable();
    state.analysisFor("子", { ...noun, gloss: "master" }, table);
    state.analysisFor("子", { ...noun, gloss: "master" }, new AnalysisTable());
    state.analysisFor("子", noun, new AnalysisTable()); // a Stanza token: no gloss
    const use = state.uses.get("子")!;
    expect([...use.morphs.get("NOUN")!.values()].reduce((a, b) => a + b, 0)).toBe(3);
    const { records } = state.buildDictionary({ wiktionary: new Map(), unihan: new Map() });
    expect(records.get("子")!.entries.kyoto![0]!.sections.map((s) => s.senses!.map((sense) => sense.gloss))).toEqual([
      ['master <span class="gloss-count">×2</span>'],
    ]);
  });

  test("a word's own sense gives its pinyin and its headline gloss", () => {
    const state = new LemmaState();
    const table = new AnalysisTable();
    const say = { form: "說", upos: "VERB", xpos: "v,動詞,行為,伝達", feats: {}, gloss: "explain" };
    const glad = { form: "說", upos: "VERB", xpos: "v,動詞,行為,態度", feats: {}, gloss: "relaxed" };
    const morphs = [say, say, glad].map((token) => table.list[state.analysisFor("說", token, table)]![1]);
    const { records } = state.buildDictionary({ wiktionary: new Map(), unihan: new Map() });
    expect(morphs.map((morph) => parseMorph(morph).feats.Pinyin![0])).toEqual(["shuō", "shuō", "yuè"]);
    expect(morphs.map((morph) => briefGlossFor(pack, records.get("說"), { lemma: "說", morph }))).toEqual(["explain", "explain", "relaxed"]);
  });

  test("a sense settled for one place gives that word its reading and meaning, over the tag's", () => {
    const state = new LemmaState();
    const table = new AnalysisTable();
    const court = { form: "朝", upos: "NOUN", xpos: "n,名詞,制度,場", feats: {} };
    const reading = (id: number) => parseMorph(table.list[id]![1]).feats.Pinyin![0];
    const [form, [tagged], ...plain] = state.word("朝", court, table);
    expect([form, reading(tagged!), plain]).toEqual(["朝", "cháo", []]);
    const [, [settled], , gloss] = state.word("朝", { ...court, pinyin: "zhāo", contextGloss: "morning" }, table);
    expect([reading(settled!), gloss]).toEqual(["zhāo", "morning"]);
  });

  test("the lexicon takes the treebank's gloss for a class it tagged, and Unihan's definition for one it did not", () => {
    const state = new LemmaState();
    state.analysisFor("道", { ...noun, gloss: "way" }, new AnalysisTable());
    const verb = { form: "道", upos: "VERB", xpos: "v,動詞,行為,動作", feats: {} };
    state.analysisFor("道", verb, new AnalysisTable()); // tagged by Stanza only as a verb
    const unihan = parseUnihanReadings("U+9053\tkDefinition\tway, road; speak\nU+9053\tkMandarin\tdào\n", new Set(["道"]));
    const lookups = { wiktionary: new Map(), unihan };
    const { records } = state.buildDictionary(lookups);
    const morphOf = (upos: string) => [...state.uses.get("道")!.morphs.get(upos)!.keys()][0]!;
    expect(state.glossFor("道", morphOf("NOUN"), records, lookups)).toBe("dào · way");
    expect(state.glossFor("道", morphOf("VERB"), records, lookups)).toBe("dào · way, road; speak");
  });

  test("wiktionaryArticle ranks historical senses below untagged core senses", () => {
    const article = wiktionaryArticle("道", [{
      word: "道", pos: "character",
      sounds: [{ zh_pron: "dào", tags: ["Pinyin", "Standard-Chinese"] }],
      senses: [
        { glosses: ["a path or course"] },
        { glosses: ["an administrative division"], tags: ["historical"] },
        { glosses: ["the Way; the Dao"] },
        { glosses: ["to lead, guide"], tags: ["literary"] },
        { glosses: ["variant of 導"], alt_of: ["導"] },
      ],
    }])!;
    expect(article.sections[0]!.senses!.map((s) => s.gloss)).toEqual([
      "<em>(literary)</em> to lead, guide",
      "a path or course",
      "the Way; the Dao",
      "<em>(historical)</em> an administrative division",
      "variant of 導",
    ]);
  });
});
