import { expect, test } from "bun:test";
import { headwordKey } from "../spelling";
import { HeadwordIndex, ownWord } from "./headwords";
import type { LexiconEntry } from "./lexica";

const entry = (head: string): LexiconEntry => ({ keys: [headwordKey(head)], article: { head, sections: [] } });
/** The headwords each dictionary keeps for a lemma, from what its index finds. */
function kept(lemma: string, dictionaries: Record<string, readonly string[]>): Record<string, string[]> {
  const indexes = Object.entries(dictionaries).map(([id, heads]) => ({ id, index: new HeadwordIndex(heads.map(entry)) }));
  const hits = indexes.flatMap(({ id, index }) => {
    const found = index.find(lemma);
    return found ? [{ id, found }] : [];
  });
  return Object.fromEntries(ownWord(lemma, hits, indexes.map(({ index }) => index))
    .map(({ id, found }) => [id, found.entries.map(({ article }) => article.head)]));
}

test("a word that a dictionary lists besides the lemma, with another accent, is left out", () => {
  expect(kept("νόμος", { autenrieth: ["νομός"], lsj: ["νόμος", "νομός"] })).toEqual({ lsj: ["νόμος"] });
});

test("a headword accented otherwise is the lemma's where no dictionary tells the two apart", () => {
  expect(kept("Ζεύς", { autenrieth: ["Ζεῦς"], lsj: ["Ζεύς"] })).toEqual({ autenrieth: ["Ζεῦς"], lsj: ["Ζεύς"] });
  expect(kept("νομος", { autenrieth: ["νομός"], lsj: ["νόμος", "νομός"] })).toEqual({ autenrieth: ["νομός"], lsj: ["νόμος", "νομός"] });
});

test("the iota subscript does not make another word", () => {
  expect(kept("ἀποθνῄσκω", { autenrieth: ["ἀποθνήσκω"], lsj: ["ἀποθνῄσκω"] }))
    .toEqual({ autenrieth: ["ἀποθνήσκω"], lsj: ["ἀποθνῄσκω"] });
});

test("an enclitic keeps the article filed under its accented form, not the question word's", () => {
  expect(kept("τε", { autenrieth: ["τέ"], lsj: ["τε", "τέ"] })).toEqual({ autenrieth: ["τέ"], lsj: ["τε"] });
  expect(kept("που", { autenrieth: ["ποῦ"], lsj: ["που", "ποῦ"] })).toEqual({ lsj: ["που"] });
});
