import { expect, test } from "bun:test";
import { pack } from "../../packs/lat";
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
