import { expect, test } from "bun:test";
import { parseEnglishBekker, parseGreek, parseGreekBekker, parseGreekChapters } from "./prose";
import { textOf } from "./text";

const linesOf = (body: string) => parseGreek(`<TEI><text><body><div type="edition">
  <div type="textpart" subtype="chapter" n="1"><div type="textpart" subtype="section" n="1">${body}</div></div>
</div></body></text></TEI>`, undefined, "test")[0]!.blocks.map((block) => (block.kind === "prose"
  ? textOf(block.text).chars.join("")
  : block.lines.map((line) => textOf(line).chars.join(""))));

test("verse broken by <lb/>: Leopold's lines run between the breaks, Schenkl's each begin at one", () => {
  expect(linesOf("<p>Βίον θερίζειν <lb/>καὶ τὸν μὲν εἶναι.</p>")).toEqual([["Βίον θερίζειν", "καὶ τὸν μὲν εἶναι."]]);
  expect(linesOf("<p>Καὶ <quote>τὰ μὲν ἐκ γαίας <lb/>τὰ δʼ ἀπʼ αἰθερίου</quote></p>")).toEqual(["Καὶ", ["τὰ μὲν ἐκ γαίας", "τὰ δʼ ἀπʼ αἰθερίου"]]);
  expect(linesOf("<p>πῶς ἡ λέγουσα <quote><lb/>μανθάνω μὲν <lb/>θυμὸς δὲ</quote></p>")).toEqual(["πῶς ἡ λέγουσα", ["μανθάνω μὲν", "θυμὸς δὲ"]]);
});

test("parseGreekBekker reads direct bekker_page divs and splits milestone-marked books", () => {
  const direct = parseGreekBekker(`<TEI><text><body><div type="edition"><div subtype="book" n="1">
    <div subtype="bekker_page" n="1252a"><p rend="align(indent)">ἐπειδὴ πᾶσαν πόλιν.</p></div>
    <div subtype="bekker_page" n="1252b"><p>φύσει μὲν οὖν.</p></div>
  </div></div></body></text></TEI>`, "1", "Pol. 1");
  expect(direct.map((s) => [s.section, s.paragraph])).toEqual([["1252a", true], ["1252b", false]]);

  const milestone = parseGreekBekker(`<TEI><text><body><div type="edition"><div subtype="book" n="1">
    <div subtype="section" n="1"><p rend="align(indent)"><milestone unit="page" n="980a"/>πάντες ἄνθρωποι <milestone unit="page" n="980b"/>φύσει.</p></div>
  </div></div></body></text></TEI>`, "1", "Met. 1");
  expect(milestone.map((s) => [s.section, s.paragraph, s.blocks.map((b) => (b.kind === "prose" ? textOf(b.text).chars.join("") : ""))])).toEqual([
    ["980a", true, ["πάντες ἄνθρωποι"]],
    ["980b", false, ["φύσει."]],
  ]);

  const carry = parseGreekBekker(`<TEI><text><body><div type="edition"><div subtype="book" n="2">
    <div subtype="section" n="1"><p rend="align(indent)">διττῆς δὴ <milestone unit="page" n="1103b"/>καὶ τῆς ἠθικῆς.</p></div>
  </div></div></body></text></TEI>`, "2", "EN 2", "1103a");
  expect(carry.map((s) => s.section)).toEqual(["1103a", "1103b"]);
});

test("parseGreek handles subchapter divs, <pb/> between subchapters, and U+1FBF elision marks", () => {
  const secs = parseGreek(`<TEI><text><body><div type="edition">
    <div subtype="chapter" n="1"><div subtype="subchapter" n="1"><p>τούτοις δ\u1fbf ἢ χωρίς.</p></div><pb n="239"/><div subtype="subchapter" n="2"><p>δεύτερον.</p></div></div>
  </div></body></text></TEI>`, undefined, "Poet.");
  expect(secs.map((s) => [`${s.chapter}.${s.section}`, s.blocks[0]?.kind === "prose" ? textOf(s.blocks[0].text).chars.join("") : ""])).toEqual([
    ["1.1", "τούτοις δʼ ἢ χωρίς."],
    ["1.2", "δεύτερον."],
  ]);
});

test("parseGreek numbers the sections of a book without chapters as the book's, past Whiston's milestones", () => {
  const secs = parseGreek(`<TEI><text><body><div type="edition"><div subtype="book" n="1"><head>λόγος α.</head>
    <milestone unit="Whiston_section" n="14"/><div subtype="section" n="73"><p>Ἄρξομαι δὲ πρῶτον.</p></div>
    <div subtype="section" n="74"><p>οὗτος δὴ τοίνυν.</p></div>
  </div></div></body></text></TEI>`, "1", "Ap. 1");
  expect(secs.map((s) => [`${s.chapter}.${s.section}`, s.heading])).toEqual([["1.73", "λόγος α."], ["1.74", undefined]]);
});

test("parseEnglishBekker formats virtue tables (<list rend='row'>) and notes across Bekker pages", () => {
  const pages = parseEnglishBekker(`<TEI><text><body><div type="translation"><div subtype="book" n="2">
    <div subtype="section" n="3"><p rend="align(indent)"><milestone unit="section" n="1220b"/>Table:
      <list rend="table">
        <item><list rend="row"><item>Rashness</item><item>Cowardice</item><item>Courage</item></list></item>
        <milestone unit="section" n="1221a"/>
        <item><list rend="row"><item>Shamelessness<note>A note.</note></item><item>Bashfulness</item><item>Modesty</item></list></item>
      </list>
    </p></div>
  </div></div></body></text></TEI>`, "2", "EE 2");
  expect(pages.map((p) => p.section)).toEqual(["1220b", "1221a"]);
  expect(pages[0]!.blocks[1]).toEqual({ kind: "verse", lines: ["Rashness · Cowardice · Courage"] });
  expect(pages[1]!.notes).toEqual(["A note."]);
});

test("parseGreekChapters merges subsections, adds numeral keraia, and skips trailing fragments", () => {
  const chaps = parseGreekChapters(`<TEI><text><body><div type="edition">
    <div subtype="section" n="1"><div subtype="subsection" n="1"><p>φυλαὶ <num>δ</num> ι ἦσαν.</p></div><div subtype="subsection" n="2"><p>δεύτερον.</p></div></div>
    <div subtype="section" n="frag_1"><div subtype="subsection" n="1"><p>ἀπόσπασμα.</p></div></div>
  </div></body></text></TEI>`, "Ath. Pol.");
  expect(chaps.length).toBe(1);
  expect(chaps[0]!.blocks.map((b) => (b.kind === "prose" ? textOf(b.text).chars.join("") : ""))).toEqual([
    "φυλαὶ δʹ ἦσαν.",
    "δεύτερον.",
  ]);
});
