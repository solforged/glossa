import { expect, test } from "bun:test";
import type { Article, DictHit } from "../../../src/lib/dict";
import { editorialNote, type Lookups, mergeLookups } from "./lookup";

test("editorialNote trims lexicon-absence boilerplate and skips bare placeholders", () => {
  expect(editorialNote("“unrivalled”: a compound adjective neither dictionary lists")).toBe("“unrivalled”");
  expect(editorialNote("“daily” (Lyc. 10.2), which neither dictionary lists")).toBe("“daily” (Lyc. 10.2)");
  expect(editorialNote("“abbot”: the declined Byzantine title, not the indeclinable Biblical ἀββᾶ"))
    .toBe("“abbot”: the declined Byzantine title, not the indeclinable Biblical ἀββᾶ");
  expect(editorialNote("not a headword of the Middle Liddell or the LSJ")).toBe("");
  expect(editorialNote("a rare compound neither dictionary lists")).toBe("");
});

const article = (head: string): Article => ({ head, sections: [] });
const lookups = (records: Record<string, DictHit>, glosses: Record<string, string>): Lookups =>
  ({ records: new Map(Object.entries(records)), glosses: new Map(Object.entries(glosses)), summary: [] });

test("mergeLookups takes each dictionary from the lookup that found the lemma under its own headword", () => {
  const first = lookups({
    a: { entries: { dodson: [article("d")] } },
    b: { entries: { dodson: [article("d")], lsj: [article("own")] } },
    c: { entries: { lsj: [article("via first")] }, via: "c1" },
    d: { entries: { editorial: [article("note")] } },
  }, { "α": "Dodson’s", "β": "" });
  const second = lookups({
    a: { entries: { "middle-liddell": [article("m")], lsj: [article("l")] }, via: "a1" },
    b: { entries: { lsj: [article("via second")] }, via: "b1" },
    c: { entries: { lsj: [article("via second")] }, via: "c2" },
    d: { entries: { editorial: [article("note"), article("other")] } },
    e: { entries: { lsj: [article("only second")] } },
  }, { "α": "LSJ’s", "β": "LSJ’s", "γ": "LSJ’s" });
  const { records, glosses } = mergeLookups(first, second);
  // The first lookup's own articles lead; the dictionaries' articles come from the lookup without a headword it found them under.
  expect(Object.keys(records.get("a")!.entries)).toEqual(["dodson", "middle-liddell", "lsj"]);
  expect(records.get("a")!.via).toBe("a1");
  expect(records.get("b")).toEqual({ entries: { dodson: [article("d")], lsj: [article("own")] } });
  // Both found it under another headword: the first's.
  expect(records.get("c")).toEqual({ entries: { lsj: [article("via first")] }, via: "c1" });
  // An article both bring stands once.
  expect(records.get("d")!.entries.editorial).toEqual([article("note"), article("other")]);
  expect(records.get("e")).toEqual(second.records.get("e")!);
  // The first's gloss, unless it has none.
  expect(Object.fromEntries(glosses)).toEqual({ "α": "Dodson’s", "β": "LSJ’s", "γ": "LSJ’s" });
});
