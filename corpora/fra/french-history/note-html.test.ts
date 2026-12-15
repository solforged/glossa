import { expect, test } from "bun:test";
import { load } from "cheerio";
import { renderNote } from "./note-html";

const table111 = { rows: [
  ["", "Arma", { text: "virumque(ac)", colspan: "2" }, "cano", "Trojæ", "qui", "primus", "ab", "oris"],
  ["Gaeliq.", "Arm", "agg", "fer", "can", "", "pi", "pim", "fra", "or"],
  ["Gallois.", "Arvau", "ac", "gwr", "canwyv", "Troiau", "cw", "priv", "o", "or"],
  [{ text: "", colspan: "10" }],
  [{ text: "Cambro-Briton, janvier 1822.", colspan: "10" }],
] };
const table113 = { rows: [
  ["", "Breton.", "Gallois.", "Irlandais.", "Latin."],
  ["Bâton.", "....", "....", "batta.", "baculus."],
  ["Carriole, chariot.", "carr.", "....", "carr.", "currus."],
  ["Lait.", "....", "laeth.", "laith.", "lac, lactis."],
] };

function withTable(n: string, fr: unknown, en: unknown) {
  return renderNote(1, n, [": On peut citer:", JSON.stringify(fr)], ["Here are examples:", JSON.stringify(en)]);
}

test("pairs the five paragraphs of note 4 without requiring a leading English colon", () => {
  const fr = [": Je ne veux pas anticiper ici.", "Aux protestants, le fait très-capital de la Saint-Barthélemi.",
    "Aux royalistes, tout un monde de curieux faits anecdotiques.", "Aux financiers, le système de Law.", "Pour la Révolution, que dire?"];
  const en = ["I do not wish to anticipate here.", "For the Protestants, the crucial fact of St. Bartholomew's Day.",
    "For the royalists, a whole world of curious anecdotes.", "For the financiers, Law's system.", "As for the Revolution, what can I say?"];
  const $ = load(renderNote(1, "4", fr, en));
  const paragraphs = (lang: string) => $(`section[lang=${lang}] > p`).slice(1).map((_, p) => $(p).text()).get();
  expect(paragraphs("fr")).toEqual([fr[0]!.slice(2), ...fr.slice(1)]);
  expect(paragraphs("en")).toEqual(en);
  expect(() => renderNote(1, "4", fr, en.slice(0, -1))).toThrow("Tome 1, endnote 4: mismatched");
  expect(() => renderNote(1, "4", fr, [...en.slice(0, -1), " "])).toThrow("Tome 1, endnote 4: missing text");
});

test("omits the label-only paragraph and preserves stanza, blank-line and inscription breaks", () => {
  const html = renderNote(1, "151", [":", "Moi, je vueil l'œil et brun le teint,\nBien que l'œil verd toute la France adore.", "Une strophe\n\nUn autre vers.", "Ronsard."],
    [":", "I want the eyes and the complexion dark,\nThough all France adores green eyes.", "A stanza\n\nAnother line.", "Ronsard."]);
  expect(html).not.toContain("<p>:</p>");
  expect(html).toContain("<p>Une strophe<br><br>Un autre vers.</p><p>Ronsard.</p>");
  expect(html).toContain("<p>I want the eyes and the complexion dark,<br>Though all France adores green eyes.</p>");
  expect(() => renderNote(1, "151", [":", "Vers."], ["Intro.", "Verse."])).toThrow("label-only block");
  expect(renderNote(1, "65", [": Inscription:", "D. M.\nPVERI SEPTENTRI\nONIS ANNOR XII QUI"],
    ["Inscription:", "D. M.\nPVERI SEPTENTRI\nONIS ANNOR XII QUI"])).toContain("<p>D. M.<br>PVERI SEPTENTRI<br>ONIS ANNOR XII QUI</p>");
});

test("does not rewrite the existing English of notes 5 and 6", () => {
  for (const [n, en] of [
    ["5", "Even long after Alexander’s death, Cassander, now king of Macedonia, was one day walking at Delphi, looking at the statues."],
    ["6", "Ὅσον ἄχρηστον ποιῆσαι τό λοιπὸν, Strabo, bk. IV, apud Scr. R. Fr. I, 30.—Notice how greatly the ancients were struck by the Gauls’ instinct for rhetoric and their noisy character."],
  ] as const) {
    const $ = load(renderNote(1, n, [": Texte français."], [en]));
    expect($("section[lang=en] > p").last().text()).toBe(en);
  }
});

test("renders note 111’s spanning cells, empty cells and citation in both languages", () => {
  const en = { rows: table111.rows.map(row => row.map(cell => cell === "Gaeliq." ? "Gaelic."
    : cell === "Gallois." ? "Welsh." : typeof cell === "object" && cell.text.startsWith("Cambro-Briton")
      ? { ...cell, text: "Cambro-Briton, January 1822." } : cell)) };
  const $ = load(withTable("111", table111, en));
  for (const lang of ["fr", "en"]) {
    const rows = $(`section[lang=${lang}] table > tbody > tr`);
    expect(rows.map((_, row) => $(row).children().length).get()).toEqual([9, 10, 10, 1, 1]);
    expect(rows.eq(0).children('[colspan="2"]').text()).toBe("virumque(ac)");
    expect(rows.eq(1).children().eq(5).text()).toBe("");
    expect(rows.eq(3).html()).toBe('<td colspan="10"></td>');
    expect(rows.eq(4).children().attr("colspan")).toBe("10");
  }
  expect($("section[lang=fr] th").first().text()).toBe("Gaeliq.");
  expect($("section[lang=en] th").first().text()).toBe("Gaelic.");
  expect($("section[lang=en] tr").last().text()).toBe("Cambro-Briton, January 1822.");
});

test("renders note 113’s column and row labels and keeps literal punctuation in cells", () => {
  const en = { rows: [["", "Breton.", "Welsh.", "Irish.", "Latin."], ["Stick.", "....", "....", "batta.", "baculus."],
    ["Cart, wagon.", "carr.", "....", "carr.", "currus."], ["Milk.", "....", "laeth.", "laith.", "lac, lactis."]] };
  const $ = load(withTable("113", table113, en));
  const english = $("section[lang=en] table");
  expect(english.find('th[scope="col"]').map((_, cell) => $(cell).text()).get()).toEqual(en.rows[0]!.slice(1));
  expect(english.find('th[scope="row"]').eq(1).text()).toBe("Cart, wagon.");
  expect(english.find("tr").eq(1).children().eq(1).text()).toBe("....");
  expect(english.find("td").last().text()).toBe("lac, lactis.");
});

test("escapes text in headings, prose, captions and cells while preserving rowspans", () => {
  const payload = `<img src=x onerror="alert('x')">&`;
  const escaped = "&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;&amp;";
  const prose = renderNote(1, payload, [`: ${payload}`], [payload]);
  expect(prose).toContain(`Michelet’s note ${escaped} · French`);
  expect(prose).toContain(`<p>${escaped}</p>`);
  expect(prose).not.toContain("<img");
  const table = { caption: payload, rows: [[{ text: payload, colspan: "2", rowspan: "2" }, "x"], ["y"]] };
  const html = withTable("113", table, table);
  expect(html).toContain(`<caption>${escaped}</caption>`);
  expect(html).toContain(`colspan="2" rowspan="2">${escaped}</th>`);
  expect(html).not.toContain("<img");
});

test("rejects missing, malformed, foreign, or misaligned table blocks", () => {
  expect(() => renderNote(1, "111", [": Texte."], ["Text."])).toThrow("missing table block");
  expect(() => renderNote(1, "113", [": Voici:", JSON.stringify(table113)], ["Here:", "{"])).toThrow("English table: invalid table JSON");
  for (const [en, error] of [
    [{ ...table113, style: "color:red" }, "invalid table structure"],
    [{ rows: [] }, "invalid table structure"],
    [{ rows: [[null]] }, "invalid table cell"],
    [{ rows: [[{ text: "Word", colspan: "2", onclick: "alert()" }]] }, "invalid table cell"],
    [{ rows: [[{ text: "Word", colspan: "0" }]] }, "invalid cell span"],
    [{ rows: [[{ text: "Word", colspan: "100" }]] }, "invalid cell span"],
    [{ rows: [[{ text: "Word", rowspan: "2" }]] }, "invalid cell span"],
    [{ rows: [["a", { text: "b", rowspan: "2" }, "c"], [{ text: "d", colspan: "2" }]] }, "invalid table grid"],
    [{ rows: [["a", "b"], ["c"]] }, "invalid table grid"],
    [{ rows: table113.rows.slice(1) }, "table shape differs"],
    [{ rows: table113.rows.map(row => row.slice(1)) }, "table row 1 shape differs"],
    [{ rows: table113.rows.map(row => row.map(cell => cell === "Bâton." ? " " : cell)) }, "table cell 2:1 differs"],
    [{ rows: table113.rows.map(row => row.map(cell => cell === "" ? "added" : cell)) }, "table cell 1:1 differs"],
    [{ rows: table113.rows.map(row => row.map(cell => cell === "Bâton." ? { text: cell, colspan: "1" } : cell)) }, "table cell 2:1 differs"],
  ] as const) {
    expect(() => withTable("113", table113, en)).toThrow(error);
  }
});

test("treats tome II's notes 111 and 113 as prose: only tome I's carry tables", () => {
  expect(renderNote(2, "111", [": Texte."], ["Text."])).toContain("<p>Text.</p>");
});

test("renders tome X's note 24 song beside its translation without header cells", () => {
  const song = (verse: string, version: string) => ({ rows: [[verse, version], [{ text: "", colspan: "2" }], ["Una serp", "Un serpent"]] });
  const $ = load(renderNote(10, "24", [": Une chanson.", JSON.stringify(song("Ay vist una Fantina", "J'ai vu une Fantine")), "Fragment."],
    ["A song.", JSON.stringify(song("Ay vist una Fantina", "I saw a Fantine")), "Fragment."]));
  expect($("table")).toHaveLength(2);
  expect($("th")).toHaveLength(0);
  expect($("section[lang=en] td").first().text()).toBe("Ay vist una Fantina");
  expect($("section[lang=en] td").eq(1).text()).toBe("I saw a Fantine");
  expect(renderNote(9, "24", [": Texte."], ["Text."])).toContain("<p>Text.</p>");
});
