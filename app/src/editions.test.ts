import { expect, test } from "bun:test";
import { refsInEdition, type EditionChoice } from "./editions";

const choice = (readerId: string, ...slugs: string[]): EditionChoice => ({
  label: readerId,
  editions: slugs.map((slug) => ({ readerId, slug, label: readerId, work: { slug, abbr: slug, title: slug, english: slug, levels: [] } })),
});
const places = (readerId: string, slug: string, cite: string, other: EditionChoice) =>
  refsInEdition(readerId, slug, [cite], other).map((ref) => `${ref.edition.slug} ${ref.cite}`);

test("a verse an edition numbers once brings both verses it holds, over a chapter's end too", () => {
  expect(places("vulgate", "mark", "4.40", choice("greek-bible", "mark"))).toEqual(["mark 4.40", "mark 4.41"]);
  expect(places("vulgate", "numbers", "13.1", choice("tanakh", "numbers"))).toEqual(["numbers 12.16", "numbers 13.1"]);
});

test("a verse an edition lacks is not offered in it", () => {
  const coptic = choice("coptic", "mark");
  expect(places("greek-bible", "mark", "9.44", coptic)).toEqual([]);
  expect(places("greek-bible", "mark", "9.45", coptic)).toEqual(["mark 9.45"]);
});

test("each verse is found in whichever of a choice's works holds it", () => {
  const greek = choice("greek-bible", "daniel", "susanna", "bel");
  expect(places("vulgate", "daniel", "13.1", greek)).toEqual(["susanna 1.1"]);
  expect(places("vulgate", "daniel", "12.1", greek)).toEqual(["daniel 12.1"]);
});
