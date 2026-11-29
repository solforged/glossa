import { expect, test } from "bun:test";
import { pack } from "../../packs/lat";
import { pack as persian } from "../../packs/fas";
import { dictionaryHtmlFor } from "./entry-html";

test("collapsed plain homograph summaries strip formatting, truncate, then escape text", () => {
  const plain = 'a & b "quoted" ' + "x".repeat(80);
  const html = dictionaryHtmlFor(pack, { entries: { frieze: [{ head: "test", sections: [
    { classes: ["NOUN"], senses: [{ gloss: "matching sense" }] },
    { classes: ["VERB"], senses: [{ gloss: `<b>a</b>${plain.slice(1)}` }] },
  ] }] } }, { morph: "NOUN" });
  expect(html.match(/<span class="homograph-gloss">(.*?)<\/span>/)?.[1])
    .toBe(`a &amp; b &quot;quoted&quot; ${"x".repeat(80 - plain.indexOf("x"))}…`);
});

test("a compound's parts in a running-text dictionary show all their entries, not a first gloss of the wrong sense", () => {
  const part = (...texts: string[]) => ({ entries: { steingass: texts.map((text) => ({ head: "کوه", sections: [{ text }] })) } });
  const html = dictionaryHtmlFor(persian, { entries: {}, parts: ["تیره", "کوه"] }, { parts: new Map([
    ["تیره", part("Obscure, dark")],
    ["کوه", part("A window.", "A mountain, hill")],
  ]) });
  const parts = [...html.matchAll(/<details class="compound-part"><summary>(.*?)<\/summary>(.*?)<\/details>/g)];
  expect(parts.map((m) => m[1])).toEqual(["<b>تیره</b>", "<b>کوه</b>"]);
  expect(parts[1]![2]).toContain("A mountain, hill");
});
