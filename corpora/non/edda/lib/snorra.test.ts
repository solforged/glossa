import { expect, test } from "bun:test";
import { parseBrodeur } from "./snorra";

test("nested verse <dl> lines are emitted once, in order, not inside their parent line", () => {
  const html = `<dl><dd>Körmt and Örmt</dd>
<dd>and the Kerlaugs twain,
<dl><dd>Them shall Thor wade</dd></dl></dd>
<dd>Every day</dd></dl>`;
  const stanzas = parseBrodeur(html, "p").units.filter((u) => u.kind === "stanza");
  expect(stanzas.map((u) => u.lines)).toEqual([["Körmt and Örmt", "and the Kerlaugs twain,", "Them shall Thor wade", "Every day"]]);
});
