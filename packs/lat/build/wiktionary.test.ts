import { expect, test } from "bun:test";
import { entriesFor, formatExtract, type WiktEntry } from "./wiktionary";

test("the shared extract retains distinct homographs but writes identical entries only once", () => {
  const adj: WiktEntry = { word: "malus", pos: "adj", tags: [], forms: [] };
  const noun = { ...adj, pos: "noun" };
  expect(formatExtract([adj, structuredClone(adj), noun])).toBe(`${JSON.stringify(adj)}\n${JSON.stringify(noun)}\n`);
});

test("a reader gets its direct entries and named declensions, not another reader's tables", () => {
  const verb: WiktEntry = { word: "rumpō", pos: "verb", tags: [], forms: [{ form: "ruptus", tags: ["perfect", "participle"] }] };
  const part: WiktEntry = { word: "ruptus", pos: "participle", tags: [], forms: [] };
  const homograph = { ...part, pos: "noun" };
  const adj: WiktEntry = { word: "bonus", pos: "adj", tags: [], forms: [], head: [{ form: "melior", tags: ["comparative"] }] };
  const comparative: WiktEntry = { word: "melior", pos: "adj", tags: [], forms: [] };
  const all = [adj, comparative, verb, homograph, part];
  expect(entriesFor(all, ["rumpo"])).toEqual([verb, part]);
  expect(entriesFor(all, ["ruptus"])).toEqual([homograph, part]);
  expect(entriesFor(all, ["bonus"])).toEqual([adj, comparative]);
});
