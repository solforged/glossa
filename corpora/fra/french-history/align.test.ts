import { expect, test } from "bun:test";
import { load } from "cheerio";
import { sourceUnits, textUnits, type Work } from "../../../scripts/core/types";
import { align, extractNoteCalls } from "./align";

const preface = "michelet-t1-preface-1869";
const chapter = "michelet-t1-l1-c1";
const supplement = "michelet-t1-l1-c1-supplement";
const verseFr = "Un chant.\n\nUn autre vers.";
const verseEn = "A song.\n\nAnother line.";
const makeRows = (n: number, fr: string) => Array.from({ length: n }, (_, i) => ({ id: i + 1, fr }));
const volume = [
  { slug: preface, rows: makeRows(10, "Une œuvre.") },
  { slug: chapter, rows: [{ id: 1, fr: "Galls[5] et [6]." }, ...makeRows(4, "Galls.").slice(1), { id: 5, fr: verseFr }] },
  { slug: supplement, rows: [{ id: 1, fr: "ÉCLAIRCISSEMENTS\nSUR LES IBÈRES." }, { id: 2, fr: "Galls (voy. p. 165, note 1)." }, { id: 3, fr: "À Westminster[139]." }] },
];
const chapterDrafts = [
  { id: 1, en: "Gauls[5] and [6].", note: "Reader’s comment <here>." },
  { id: 2, en: "Gauls." }, { id: 3, en: "Gauls." }, { id: 4, en: "Gauls." }, { id: 5, en: verseEn },
];
const drafts = new Map<string, unknown>([
  [preface, volume[0]!.rows.map(({ id }) => ({ id, en: "A work." }))],
  [chapter, chapterDrafts],
  [supplement, [{ id: 1, en: "SUPPLEMENT\nON THE IBERIANS." }, { id: 2, en: "Gauls (see p. 165, note 1)." }, { id: 3, en: "At Westminster[139]." }]],
]);
const frenchNotes = new Map([["5", [": A & B.", "Suite française."]], ["6", [": Un détail."]], ["139", [": Une pierre."]]]);
const englishNotes = { "5": [": A and B.", 'English continuation with "5": text.'], "6": [": A detail."], "139": [": A stone."] };
const siteSlugs = [preface, chapter, supplement];
const frenchHeadings = { [preface]: ["PRÉFACE DE 1869"], [chapter]: ["HISTOIRE DE FRANCE", "CHAPITRE PREMIER\nCELTES ET IBÈRES"] };
const englishHeadings = { [preface]: ["PREFACE OF 1869"], [chapter]: ["HISTORY OF FRANCE", "CHAPTER ONE\nCELTS AND IBERIANS"] };
const call = (n: number) => `<a id="footnotetag${n}" name="footnotetag${n}"></a><a href="#footnote${n}"><span>[${n}]</span></a>`;
const callsHtml = `<p>Galls${call(5)} et ${call(6)}.</p>
  <p>Galls (voy. p. 165, note <a href="#footnote139">1</a>).</p><p>À Westminster${call(139)}.</p>`;
const run = (overrides: Partial<Parameters<typeof align>[0]> = {}) => align({
  tome: 1, volume, siteSlugs, drafts, frenchHeadings, englishHeadings, noteCalls: extractNoteCalls(load(callsHtml)),
  frenchNotes, englishNotes: JSON.stringify(englishNotes),
  // A word per annotated line, so the tests see which rows ask for contextual notes.
  pieces: (line, table, annotated) => annotated ? [[line, [table.add([line, "NOUN", "e"])]]] : [line],
  ...overrides,
});
const withChapterDrafts = (rows: unknown) => new Map(drafts).set(chapter, rows);

test("metadata heads precede the numbered text, with their own keys and printed lines", () => {
  const works = run();
  expect(works.map(w => w.slug)).toEqual(siteSlugs);
  const rows = works[1]!.rows;
  expect(rows.map(r => r.id)).toEqual(["1", "2", "3", "4", "5"]);
  const fr = sourceUnits(rows[0]!, "fr");
  expect(fr.slice(0, 2)).toEqual([
    { key: "fr-1-head-1", kind: "head", lines: [["HISTOIRE DE FRANCE"]] },
    { key: "fr-1-head-2", kind: "head", lines: [["CHAPITRE PREMIER"], ["CELTES ET IBÈRES"]] },
  ]);
  expect(fr[2]).toEqual({ key: "fr-1", kind: "prose", lines: [[["Galls[5] et [6].", [0]]]] });
  expect(textUnits(rows[0]!, "en")).toEqual([
    { key: "en-1-head-1", kind: "head", lines: ["HISTORY OF FRANCE"] },
    { key: "en-1-head-2", kind: "head", lines: ["CHAPTER ONE", "CELTS AND IBERIANS"] },
    { key: "en-1", kind: "prose", lines: ["Gauls[5] and [6]."], notes: ["michelet-5", "michelet-6", "reader-1"] },
  ]);
  expect(sourceUnits(rows[1]!, "fr").map(u => u.key)).toEqual(["fr-2"]);
});

test("keeps verse, blank lines, and lineated supplement rubrics, asking for notes only in the annotated paragraphs", () => {
  const [pref, ch, supp] = run();
  expect(sourceUnits(ch!.rows[4]!, "fr")).toEqual([{ key: "fr-5", kind: "stanza", lines: [["Un chant."], [""], ["Un autre vers."]] }]);
  expect(textUnits(ch!.rows[4]!, "en")[0]).toMatchObject({ kind: "stanza", lines: ["A song.", "", "Another line."] });
  expect(sourceUnits(supp!.rows[0]!, "fr")[0]).toMatchObject({ lines: [["ÉCLAIRCISSEMENTS"], ["SUR LES IBÈRES."]] });
  const glossed = (work: Work) => work.rows.flatMap(row => sourceUnits(row, "fr").flatMap(u => u.lines.flat()))
    .filter(piece => typeof piece !== "string").length;
  expect(glossed(pref!)).toBe(9);
  expect(glossed(ch!)).toBe(3);
  expect(glossed(supp!)).toBe(0);
});

test("attaches all bilingual note blocks once and keeps reader notes separate", () => {
  const [, ch, supp] = run();
  expect(ch!.notes["michelet-5"]).toContain("A &amp; B.");
  expect(ch!.notes["michelet-5"]).toContain("Suite française.");
  expect(ch!.notes["michelet-5"]).toContain("English continuation");
  expect(ch!.notes["reader-1"]).toContain("Reader’s comment &lt;here&gt;.");
  expect(textUnits(supp!.rows[1]!, "en")[0]!.notes).toEqual([]); // Printed cross-reference, not a call.
  expect(textUnits(supp!.rows[2]!, "en")[0]!.notes).toEqual(["michelet-139"]);
  expect(Object.keys(supp!.notes)).toEqual(["michelet-139"]);
});

test("numbered anchor pairs, not all links to footnotes, define the calls", () => {
  expect(extractNoteCalls(load(callsHtml))).toEqual(["5", "6", "139"]);
  expect(() => extractNoteCalls(load(callsHtml.replace("[5]", "[6]")))).toThrow("Malformed French note call");
  expect(() => extractNoteCalls(load('<a href="#footnote5">[5]</a>'))).toThrow("Malformed French note call");
  expect(() => extractNoteCalls(load('<a id="footnotetag5"></a>'))).toThrow("Unpaired French note-call anchor");
  expect(() => run({ noteCalls: ["6", "5", "139"] })).toThrow("does not match the French note-call anchors");
  expect(() => run({ noteCalls: ["5", "6", "139", "99"] })).toThrow("Missing printed row for French note call 99");
});

test("rejects extra, misordered or misnumbered drafts and headings", () => {
  expect(() => run({ siteSlugs: [chapter, preface, supplement] })).toThrow("match the drafted sections in print order");
  const missingDraft = new Map(drafts);
  missingDraft.delete(supplement);
  expect(() => run({ drafts: missingDraft })).toThrow("match the drafted sections in print order");
  expect(() => run({ drafts: new Map(drafts).set("extra", []) })).toThrow("Orphan draft section");
  expect(() => run({ drafts: withChapterDrafts(chapterDrafts.slice(0, -1)) })).toThrow("expected 5 draft rows");
  expect(() => run({ drafts: withChapterDrafts(chapterDrafts.toReversed()) })).toThrow("§1: missing or misaligned");
  expect(() => run({ drafts: withChapterDrafts([chapterDrafts[0], ...chapterDrafts.slice(0, -1)]) })).toThrow("§2: missing or misaligned");
  expect(() => run({ englishHeadings: {} })).toThrow("expected 1 translated heading blocks");
  expect(() => run({ englishHeadings: { ...englishHeadings, [supplement]: ["Extra"] } })).toThrow("Orphan English heading section");
  expect(() => run({ englishHeadings: { ...englishHeadings, [preface]: ["PREFACE[5]"] } })).toThrow("unexpected English note call in heading");
});

test("rejects unmatched, duplicate and orphan calls and note translations across the volume", () => {
  const changeFirstEnglish = (en: string) => withChapterDrafts([{ ...chapterDrafts[0], en }, ...chapterDrafts.slice(1)]);
  expect(() => run({ drafts: changeFirstEnglish("Gauls[6] and [5].") })).toThrow("English note calls differ from French");
  expect(() => run({ drafts: changeFirstEnglish("Gauls[5] and [6][6].") })).toThrow("English note calls differ from French");
  expect(() => run({
    volume: volume.map(s => s.slug === supplement ? { ...s, rows: [...s.rows, { id: 4, fr: "Un double[5]." }] } : s),
    drafts: new Map(drafts).set(supplement, [...drafts.get(supplement) as object[], { id: 4, en: "A duplicate[5]." }]),
    noteCalls: ["5", "6", "139", "5"],
  })).toThrow("duplicate call to note 5");
  expect(() => run({ englishNotes: JSON.stringify({ "5": englishNotes["5"], "6": englishNotes["6"] }) })).toThrow("translated blocks for note 139");
  expect(() => run({ englishNotes: JSON.stringify({ ...englishNotes, "5": ["Too short."] }) })).toThrow("expected 2 translated blocks for note 5");
  expect(() => run({ englishNotes: JSON.stringify({ ...englishNotes, "5": ["First block.", " "] }) })).toThrow("nonempty blocks");
  expect(() => run({ englishNotes: JSON.stringify({ ...englishNotes, "7": ["Extra."] }) })).toThrow("Orphan English note 7");
  expect(() => run({ frenchNotes: new Map(frenchNotes).set("7", [": Sans appel."]) })).toThrow("Unreferenced French note 7");
  const missingDefinition = new Map(frenchNotes);
  missingDefinition.delete("139");
  expect(() => run({ frenchNotes: missingDefinition, englishNotes: JSON.stringify({ "5": englishNotes["5"], "6": englishNotes["6"] }) }))
    .toThrow("missing French definition of note 139");
  expect(() => run({ englishNotes: String.raw`{"5":["first"],"\u0035":["duplicate"]}` })).toThrow("Duplicate English note 5");
});

test("publishes only drafted sections, still checking the calls of the rest", () => {
  const partial = new Map(drafts);
  partial.delete(chapter);
  const { "5": _, "6": __, ...rest } = englishNotes;
  const published = { drafts: partial, siteSlugs: [preface, supplement], englishHeadings: { [preface]: ["PREFACE OF 1869"] } };
  const works = run({ ...published, englishNotes: JSON.stringify(rest) });
  expect(works.map(w => w.slug)).toEqual([preface, supplement]);
  expect(Object.keys(works[1]!.notes)).toEqual(["michelet-139"]);
  expect(() => run(published)).toThrow("English note 5 belongs to an unpublished section");
  expect(() => run({ ...published, englishHeadings })).toThrow(`Orphan English heading section: ${chapter}`);
  expect(() => run({ ...published, englishNotes: JSON.stringify(rest), noteCalls: ["6", "5", "139"] }))
    .toThrow(`${chapter}: [5] does not match the French note-call anchors`);
});

test("reads tome III's note-call anchors under their own prefix", () => {
  const html = '<p>A<a id="notetag1" name="notetag1"></a><a href="#note1">[1]</a>.</p><p><a id="note1"></a>Note.<a href="#notetag1">(retour)</a></p>';
  expect(extractNoteCalls(load(html), "note")).toEqual(["1"]);
  expect(() => extractNoteCalls(load(html.replace(">[1]<", ">[2]<")), "note")).toThrow("Malformed French note call");
});

test("leaves out tome XVII's calls to the transcriber's notes", () => {
  const nt = '<a id="footnotetagNT-1" name="footnotetagNT-1"></a><a href="#footnoteNT-1"><span>[NT-1]</span></a>';
  expect(extractNoteCalls(load(`${callsHtml}<p>Une date${nt}.</p>`))).toEqual(["5", "6", "139"]);
  expect(() => extractNoteCalls(load(`${callsHtml}<p>Une date<a href="#footnoteNT-1">[NT-1]</a>.</p>`))).toThrow("Malformed transcriber's note call");
});

test("shows a note without a call after its division's first row", () => {
  const notes = new Map([...frenchNotes, ["8", [": Sans appel."]]]);
  const english = JSON.stringify({ ...englishNotes, "8": [": Uncalled."] });
  const [, ch] = run({ uncalledNotes: { 8: chapter }, frenchNotes: notes, englishNotes: english });
  expect(textUnits(ch!.rows[0]!, "en").at(-1)!.notes).toEqual(["michelet-5", "michelet-6", "michelet-8", "reader-1"]);
  expect(ch!.notes["michelet-8"]).toContain("Uncalled.");
  expect(() => run({ frenchNotes: notes, englishNotes: english })).toThrow("Unreferenced French note 8");
  expect(() => run({ uncalledNotes: { 5: chapter } })).toThrow("Uncalled note 5");
});
