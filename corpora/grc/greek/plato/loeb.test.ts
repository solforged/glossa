import { expect, test } from "bun:test";
import { parseLoeb, reopened } from "./loeb";

test("a milestone set a clause early or late moves to the words that open its section", () => {
  const mark = (n: string) => `<milestone unit="section" resp="Stephanus" n="${n}"/>`;
  const xml = `${mark("1a")} He said, ${mark("1b")} if he wishes.
    The rules seem ${mark("1c")} best to me.`;
  expect(reopened(xml, "laws", { "1b": "The rules seem", "1c": "to me" })).toBe(`${mark("1a")} He said,  if he wishes.
    ${mark("1b")}The rules seem  best ${mark("1c")}to me.`);
  expect(() => reopened(xml, "laws", { "1b": "no such words" })).toThrow("0 of");
});

test("a reported exchange crosses a Stephanus boundary without repeating the narrator or swallowing a footnote", () => {
  const xml = `<div type="translation"><p><said who="#Phaedo"><label>Phaedo.</label>
    <milestone unit="section" n="59a"/>He said, <q>I am <milestone unit="section" n="59b"/>here.</q>
    <note>See <title>Phaedo</title> &amp; <foreign xml:lang="grc">ψυχή</foreign>.</note><bibl> </bibl></said></p>
    <p><said who="#Echecrates"><label>Ech.</label>And then?</said></p></div>`;
  expect(parseLoeb(xml, "crito").get("crito")!.rows).toEqual([
    { id: "59a", paragraphs: [{ speaker: "Phaedo", text: "He said, “I am" }], notes: [] },
    { id: "59b", paragraphs: [{ text: "here.”" }, { speaker: "Echecrates", text: "And then?" }],
      notes: ['See <i>Phaedo</i> &amp; <span lang="grc">ψυχή</span>.'] },
  ]);
});

test("letters ending and opening in the same section share one citation and retain both addresses", () => {
  const xml = `<div type="translation">
    <div subtype="letter" n="1"><p><milestone n="310b" unit="section"/>Farewell.</p></div>
    <div subtype="letter" n="2"><p><milestone n="310b" unit="section"/>Plato to Dionysius.</p></div></div>`;
  expect(parseLoeb(xml, "ion").get("ion")!.rows).toEqual([
    { id: "310b", paragraphs: [{ speaker: "Letter 1", text: "Farewell." }, { speaker: "Letter 2", text: "Plato to Dionysius." }], notes: [] },
  ]);
});

test("book boundaries reset the speaker even where Perseus marks a continuation", () => {
  const xml = `<div type="translation">
    <div subtype="book" n="1"><p><said who="#Socrates"><milestone unit="section" n="354c"/>I know nothing.</said></p></div>
    <div subtype="book" n="2"><p><said who="#Socrates" rend="merge"><milestone unit="section" n="357a"/>I thought we were done.</said></p></div>
  </div>`;
  const books = parseLoeb(xml, "apology");
  expect(books.get("apology-1")!.rows.map((row) => row.id)).toEqual(["354c"]);
  expect(books.get("apology-2")!.rows).toEqual([
    { id: "357a", paragraphs: [{ speaker: "Socrates", text: "I thought we were done." }], notes: [] },
  ]);
});
