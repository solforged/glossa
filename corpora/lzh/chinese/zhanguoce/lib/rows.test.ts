import { describe, expect, test } from "bun:test";
import type { KyotoDoc, KyotoSentence } from "../../../../../packs/lzh/build/kyoto";
import { segmentStratagem } from "./rows";

const sent = (id: string, text: string): KyotoSentence => ({
  id,
  text,
  tokens: [...text].map((form) => ({ form, lemma: form, upos: "NOUN", xpos: "n,名詞,人,人", feats: {}, gloss: "x" })),
});

describe("Zhanguoce stratagem segmentation", () => {
  test("keeps short stratagems in a single row", () => {
    const doc: KyotoDoc = { id: "KR2e0003_172", sentences: [sent("1", "虎求百獸而食之"), sent("2", "得狐")], tokens: [] };
    const rows = segmentStratagem(doc);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.hanCount).toBe(9);
  });

  test("splits long stratagems at sentence boundaries without ending on 曰", () => {
    const sents: KyotoSentence[] = [];
    for (let i = 0; i < 30; i++) {
      sents.push(sent(`s${i}a`, "王問群臣於朝堂之上曰"));
      sents.push(sent(`s${i}b`, "今秦兵將至奈何而可"));
    }
    const doc: KyotoDoc = { id: "test", sentences: sents, tokens: [] };
    const rows = segmentStratagem(doc);
    expect(rows.length).toBeGreaterThanOrEqual(2);
    for (const r of rows.slice(0, -1)) {
      expect(r.sentences.at(-1)!.text.endsWith("曰")).toBe(false);
    }
    expect(rows.reduce((s, r) => s + r.sentences.length, 0)).toBe(sents.length);
  });
});
