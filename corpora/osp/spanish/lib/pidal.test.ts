import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { keyed, parsePidal, tokenize } from "./pidal";

const words = (line: string) => tokenize(line).filter((t) => t.word).map((t) => (t.word && t.supplied ? `{${t.text}}` : t.text));

describe("tokenize", () => {
  test("a word wholly in italics is supplied; one partly in italics is the manuscript's", () => {
    expect(words("”{e Per Ansuórez,} | fe{d} juró")).toEqual(["{e}", "{Per}", "{Ansuórez}", "fed", "juró"]);
  });
  test("the apostrophe of an elided sound stays with its word", () => {
    expect(words("”ca d’ aquellos moros | no’ lo ha buscado, todo ’l día")).toEqual(
      ["ca", "d’", "aquellos", "moros", "no’", "lo", "ha", "buscado", "todo", "’l", "día"]);
  });
  test("the text between words keeps the marks and the caesura", () => {
    expect(tokenize("“¡valelde!” | dixo").filter((t) => !t.word).map((t) => t.text)).toEqual(["“¡", "!” | "]);
  });
});

describe("pidal.txt", async () => {
  const { cantares, laisses } = parsePidal(await Bun.file(join(import.meta.dir, "../data/pidal.txt")).text());
  test("three cantares, 152 laisses", () => {
    expect(cantares.map((c) => c.n)).toEqual([1, 2, 3]);
    expect(laisses.length).toBe(152);
  });
  // Menéndez Pidal moves some verses to where he thinks they belong, keeping the manuscript's numbers.
  test("every verse number from 1 to 3730 once, but those the edition's numbering passes over or leaves out", () => {
    const gaps = new Set([99, 1043, 2432, 3663, 3679]);
    const numbers = keyed(laisses).flatMap(({ item }) => item.kind === "verse" && /^\d/u.test(item.label)
      ? (/^(\d+)-(\d+)$/u.exec(item.label)?.slice(1).map(Number) ?? (/b$/u.test(item.label) ? [] : [Number(item.label)]))
      : []);
    expect(numbers.sort((a, b) => a - b)).toEqual(Array.from({ length: 3730 }, (_, i) => i + 1).filter((n) => !gaps.has(n)));
  });
  test("keys are unique", () => {
    const keys = keyed(laisses).map((line) => line.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
