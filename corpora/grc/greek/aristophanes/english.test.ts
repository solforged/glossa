import { expect, test } from "bun:test";
import { align, gutenbergSpeeches, perseusSpeeches, type Turn } from "./english";

const turn = (speaker: string, line: number, words: number, questions = 0, opensLine = true): Turn =>
  ({ speaker, line, words, questions, opensLine });
const said = (speaker: string, text: string) => ({ speaker, paragraphs: [text] });
const cast = { A: "Α", B: "Β" };

test("a turn the translation folds into one speech shares its row, and a turn inside a line cannot open one", () => {
  const greek = [turn("Α", 1, 6), turn("Β", 2, 2), turn("Α", 2, 3, 0, false), turn("Β", 3, 6)];
  const english = [
    said("A", "one two three four five six"), said("B", "one two"), said("A", "one two three"), said("B", "one two three four five six"),
  ];
  expect(align(greek, english, cast)).toEqual([
    { g: 0, gEnd: 1, e: 0, eEnd: 1 }, { g: 1, gEnd: 3, e: 1, eEnd: 3 }, { g: 3, gEnd: 4, e: 3, eEnd: 4 },
  ]);
});

test("questions place a speech that alternating speakers and lengths leave open", () => {
  // The translation opens with a speech of B's that has no Greek of its own: it must join the first row.
  const greek = [turn("Β", 1, 4, 1), turn("Α", 2, 4), turn("Β", 3, 4, 1), turn("Α", 4, 4)];
  const english = [
    said("B", "what is this here?"), said("A", "it is a thing"), said("B", "what is that there?"), said("A", "it is the other"),
  ];
  const shifted = [said("B", "stop now my friend"), ...english];
  expect(align(greek, shifted, cast).map((p) => [p.g, p.e, p.eEnd])).toEqual([[0, 0, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5]]);
});

test("Perseus's speeches lose their directions, take their lines, and carry on through a speech with no speaker", () => {
  const xml = '<TEI.2><text><body><div1><milestone n="1" unit="card"/><sp><speaker>Chorus.</speaker><stage>Enter.</stage>' +
    '<p>First <milestone unit="line" n="5"/>part.</p></sp><sp><p>Second part.</p></sp>' +
    '<sp><speaker>Demos</speaker><l n="9b">Verse <q>quoted</q>.</l></sp></div1></body></text></TEI.2>';
  expect(perseusSpeeches(xml, "test")).toEqual([
    { speaker: "Chorus", paragraphs: ["First part.", "Second part."], from: 1, to: 5 },
    { speaker: "Demos", paragraphs: ["Verse “quoted”."], from: 9, to: 9 },
  ]);
});

test("Gutenberg's speeches open with a speaker of the cast, and another's name is an error, not more of the speech", () => {
  const book = (body: string) => `DRAMATIS PERSONAE\n\nSCENE: A street.\n\n${body}\n\nFINIS OF "THE PLAY"\n`;
  const body = "OLD MAN.[12] (_aside_) Well--there.[13]\n\n(_He goes._)\n\nAnd _more_.\n\nBOY Why?";
  expect(gutenbergSpeeches(book(body), "THE PLAY", ["OLD MAN", "BOY"], "test")).toEqual([
    { speaker: "OLD MAN", paragraphs: ["Well—there.", "And more."] },
    { speaker: "BOY", paragraphs: ["Why?"] },
  ]);
  expect(() => gutenbergSpeeches(book(`${body}\n\nA HERALD. Hear!`), "THE PLAY", ["OLD MAN", "BOY"], "test"))
    .toThrow("the cast does not name the speaker");
});
