import { describe, expect, test } from "bun:test";
import { align, type TreeWord } from "./treebank";

const tree = (...surfaces: string[]): TreeWord[] => surfaces.map((surface, id) => ({ id, surface, parts: [] }));
const ids = (text: string, words: readonly TreeWord[]) => align(text.split(" "), words).map((own) => own.map((w) => w.id));

describe("align", () => {
  test("passes over a treebank word the text lacks", () => {
    expect(ids("le teste et puis j arai la", tree("le", "teste", "et", "puis", "que", "j", "arai", "la")))
      .toEqual([[0], [1], [2], [3], [5], [6], [7]]);
  });

  test("leaves a stretch the treebank lacks without words", () => {
    expect(ids("il erra tant qu il vin estoit si bele", tree("il", "erra", "estoit", "si", "bele")))
      .toEqual([[0], [1], [], [], [], [], [2], [3], [4]]);
  });

  test("keeps a word spelled otherwise", () => {
    expect(ids("vos et moi irons", tree("vos", "e", "moi", "irons"))).toEqual([[0], [1], [2], [3]]);
  });
});
