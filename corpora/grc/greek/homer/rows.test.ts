import { expect, test } from "bun:test";
import type { EnglishCard, GreekLine } from "./lib/perseus";
import { cutPage } from "./rows";

// Thirty-two lines: sentences end after lines 9, 17 and 25, and Murray's four sentences run beside them line for line.
const lines: GreekLine[] = Array.from({ length: 32 }, (_, i) => ({
  n: i + 1, text: [9, 17, 25].includes(i + 1) ? "ἔπος." : "ἔπος", paragraph: false,
}));
const sentence = (first: string, length: number): string => `${first}${" word".repeat(length)}.`;
const sentences = [sentence("Sing", 89), sentence("Then", 79), sentence("So", 80), sentence("Thus", 69)];
const page: EnglishCard = { start: 1, paragraphs: [sentences.join(" ")], marks: [] };

test("a row is cut only where a Greek sentence and an English one both end", () => {
  const rows = cutPage(lines, page, 33);
  expect(rows.map((row) => row.from)).toEqual([0, 9, 17, 25]);
  expect(rows.map((row) => row.paragraphs)).toEqual(sentences.map((text) => [text]));
});

test("a page whose Greek has no sentence end inside it stays one row, its English whole", () => {
  const run = lines.map((line) => ({ ...line, text: "ἔπος" }));
  expect(cutPage(run, page, 33)).toEqual([{ from: 0, paragraphs: page.paragraphs }]);
});
