import { expect, test } from "bun:test";
import { load } from "cheerio";
import { extractEndnotes } from "./endnotes";

const start = (n: string, text: string) => `<p><a id="footnote${n}" name="footnote${n}"></a>
  <b><a href="#footnotetag${n}">${n}</a></b>${text}</p>`;
const section = (html: string) => `<div class="footnote">${html}</div>`;
const extract = (html: string) => extractEndnotes(load(section(html)), 1);

test("keeps printed IDs, every continuation, and inline source content", () => {
  const $ = load(`<p>À Westminster<a id="footnotetag139"></a><a href="#footnote139">[139]</a>.</p>
    <p>Voy. p. 165, note <a href="#footnote139">1</a>.</p>
    ${section(start("139", `: Édouard I<sup>er</sup> la fit
      placer, en 1300, à <b>Westminster</b>.`) + `
      <p>Voy. les <a href="#eclair1_4">Éclaircissements</a>.</p>
      <p>Œuvre &amp; citation <span class="pagenum">(p. 165)</span> «&#966;&#8049;&#959;&#962;».</p>`
      + start("7", ". Un autre texte."))}
    <div>Fin du fichier.</div>`);
  const expected: [string, string[]][] = [
    ["139", [": Édouard Ier la fit placer, en 1300, à Westminster.", "Voy. les Éclaircissements.", "Œuvre & citation «φ\u1f71ος»."]],
    ["7", [". Un autre texte."]],
  ];
  expect([...extractEndnotes($, 1)]).toEqual(expected);
  expect([...extractEndnotes($, 1)]).toEqual(expected); // Do not consume markers in the shared DOM.
});

test("preserves verse and epigraph breaks, including after a colon-only start (151, 185)", () => {
  const notes = extract(start("65", ": On a trouvé l'inscription suivante:") + `
    <p class="center">D. M.<br />
      PVERI SEPTENTRI<br />ONIS ANNOR XII QUI</p>
    <p>«Aux mânes de l'enfant Septentrion.»</p>
    ${start("151", ":")}
    <div class="center_poem">
      <p class="poem"><span class="add1em">Moi, je vueil l'&oelig;il et brun le teint,</span><br />
      Bien que l'&oelig;il <i>verd</i> toute la France adore.</p>
      <p class="poem">Une strophe<br /><br />Un autre vers.</p>
    </div>
    <p class="source smcap">Ronsard.</p>
    <p>Ode à Jacques Lepeletier.</p>
    ${start("185", ":")}
    <div class="center_poem"><p class="poem">Je te donnerais volontiers mon bouclier,<br />
      Si j'osais te l'offrir devant Chriemhild...</p></div>`);
  expect(notes.get("65")).toEqual([
    ": On a trouvé l'inscription suivante:",
    "D. M.\nPVERI SEPTENTRI\nONIS ANNOR XII QUI",
    "«Aux mânes de l'enfant Septentrion.»",
  ]);
  expect(notes.get("151")).toEqual([
    ":",
    "Moi, je vueil l'œil et brun le teint,\nBien que l'œil verd toute la France adore.",
    "Une strophe\n\nUn autre vers.",
    "Ronsard.",
    "Ode à Jacques Lepeletier.",
  ]);
  expect(notes.get("185")).toEqual([
    ":",
    "Je te donnerais volontiers mon bouclier,\nSi j'osais te l'offrir devant Chriemhild...",
  ]);
});

test("keeps multilingual tables as distinct blocks with labels, blanks, spans and citations", () => {
  const notes = extract(start("111", ": Il n'y a pas un homme illettré qui ne comprenne:") + `
    <table summary="languages">
      <tr><td>&nbsp;</td><td>Arma</td><td colspan="2">virumque(ac)</td></tr>
      <tr><td><span class="smcap">Gaeliq.</span></td><td><em>Arm</em></td><td></td><td>fer</td></tr>
      <tr><td colspan="4">&nbsp;</td></tr>
      <tr><td colspan="4" class="right">Cambro-Briton, janvier 1822.</td></tr>
    </table>
    ${start("113", ": On peut citer les exemples suivants:")}
    <table><caption>Langues</caption><thead><tr><th></th><th>Breton.</th><th>Latin.</th></tr></thead>
      <tbody><tr><td>Carriole, chariot.</td><td>carr. | kar.</td><td>currus.</td></tr></tbody>
    </table><p>Une dernière référence.</p>`);
  const [intro, table] = notes.get("111")!;
  expect(intro).toBe(": Il n'y a pas un homme illettré qui ne comprenne:");
  expect(notes.get("111")).toHaveLength(2);
  expect(JSON.parse(table!)).toEqual({ rows: [
    ["", "Arma", { text: "virumque(ac)", colspan: "2" }],
    ["Gaeliq.", "Arm", "", "fer"],
    [{ text: "", colspan: "4" }],
    [{ text: "Cambro-Briton, janvier 1822.", colspan: "4" }],
  ] });
  const [, secondTable, continuation] = notes.get("113")!;
  expect(JSON.parse(secondTable!)).toEqual({ caption: "Langues", rows: [
    ["", "Breton.", "Latin."], ["Carriole, chariot.", "carr. | kar.", "currus."],
  ] });
  expect(continuation).toBe("Une dernière référence.");
});

test("rejects duplicate definitions, malformed backlinks and missing bodies", () => {
  const n = start("3", ": Première note.");
  expect(() => extract(n + n)).toThrow("Duplicate endnote 3");
  expect(() => extract(n.replace("#footnotetag3", "#footnotetag4"))).toThrow("Endnote 3: invalid backlink");
  expect(() => extract(n.replace(">3</a>", ">4</a>"))).toThrow("Endnote 3: invalid backlink");
  expect(() => extract(n.replace('name="footnote3"', 'name="footnote4"'))).toThrow("malformed endnote anchor");
  expect(() => extract(start("3", ":"))).toThrow("Endnote 3: missing body");
});

test("rejects stray blocks and unconsumed note markers", () => {
  const n = start("3", ": Première note.");
  expect(() => extract("<p>Texte sans note.</p>" + n)).toThrow("Stray block before first endnote");
  expect(() => extract(n + "Texte hors paragraphe.")).toThrow("stray text");
  expect(() => extract(n + '<p>Une suite <a id="footnote4"></a>mal rattachée.</p>')).toThrow("Stray endnote marker: footnote4");
  expect(() => extract(n + '<p>Une suite <a href="#footnotetag4">4</a>.</p>')).toThrow("Stray endnote marker: #footnotetag4");
  expect(() => extractEndnotes(load(section(n) + start("4", ": Hors des notes.")), 1)).toThrow("Stray endnote marker: footnote4");
});

// Tome III (2007 transcription): body-level notes labeled "Note N:", with an optional "(retour)" link.
const legacy = (html: string) => extractEndnotes(load(`<p>Texte<a id="notetag1" name="notetag1"></a><a href="#note1">[1]</a>
  <a id="notetag2" name="notetag2"></a><a href="#note2">[2]</a>.</p>${html}<pre>End of the Project Gutenberg EBook</pre>`), 3);
const note = (n: string, text: string) => `<p><a id="note${n}" name="note${n}"></a>\n<b>Note ${n}:</b> ${text}</p>`;

test("reads legacy notes, their continuations and verse, without labels or backlinks", () => {
  expect([...legacy(note("1", "Une note.") + note("2", "Une autre:") + `<div class="poem"><p>Un vers,<br>un autre.</p></div>
    <p><span class="left40">(Virg.)<a href="#notetag2">(retour)</a></span></p>`)]).toEqual([
    ["1", ["Une note."]],
    ["2", ["Une autre:", "Un vers,\nun autre.", "(Virg.)"]],
  ]);
  expect(() => legacy(note("1", 'Une note.<a href="#notetag2">(retour)</a>') + note("2", "Une autre."))).toThrow("Endnote 1: invalid backlink");
  expect(() => legacy(note("1", 'Une <a href="#notetag1">(retour)</a> note.') + note("2", "Une autre."))).toThrow("Endnote 1: invalid backlink");
  expect(() => legacy(note("1", "Une note.").replace("Note 1:", "Note 2:") + note("2", "Une autre."))).toThrow("malformed anchor or label");
  expect(() => legacy(note("1", "Une note.") + note("1", "Encore."))).toThrow("Duplicate endnote 1");
});

// Tome IV: the same layout under #footnoteN, with "(Retour au texte)" links and one ending left outside its note.
const legacyIV = (html: string) => extractEndnotes(load(`<p>Texte<a id="footnotetag421" name="footnotetag421"></a><a href="#footnote421">[421]</a>.</p>
  ${html}<pre>End of the Project Gutenberg EBook</pre>`), 4);
const noteIV = (text: string) => `<p><a id="footnote421" name="footnote421"></a>\n<b>Note 421:</b> Perrens, c. XIV,
  <a href="#footnotetag421"><span class="smaller">(Retour au texte)</span></a></p>${text}`;

test("reads tome IV's notes and rejoins the ending its transcription leaves outside note 421", () => {
  expect([...legacyIV(noteIV("1860.]"))]).toEqual([["421", ["Perrens, c. XIV, 1860.]"]]]);
  expect(() => legacyIV(noteIV("1861.]"))).toThrow("Endnote 421: stray text");
});

test("leaves out tome V's links to the transcriber's translations and the translations themselves", () => {
  const td = '<a id="tradtag1" name="tradtag1"></a><a href="#trad1"><span class="smaller">[TD-1]</span></a>';
  const translations = `<h2>Traductions effectuées lors de la préparation de ce fichier.</h2>
    <p><a id="trad1" name="trad1"></a><b><a href="#tradtag1">TD-1</a></b>: «à peine quarante chevaux»</p>`;
  expect([...extract(start("50", `: «Vix quadraginta caballos.${td}» Wals.`) + translations)]).toEqual([["50", [": «Vix quadraginta caballos.» Wals."]]]);
  expect(() => extract(start("50", ": Une note.") + translations + "<p>Une suite.</p>")).toThrow("Translations: unexpected block");
});

test("ignores a table's column widths (tome X, note 24)", () => {
  const notes = extract(start("24", ": Une chanson.") + `
    <table summary="Poème."><colgroup><col width="50%"><col width="50%"></colgroup>
      <tr><td>Ay vist una Fantina</td><td>J'ai vu une Fantine</td></tr></table>`);
  expect(JSON.parse(notes.get("24")![1]!)).toEqual({ rows: [["Ay vist una Fantina", "J'ai vu une Fantine"]] });
});

test("reads a note without a call only where the layout expects one (tome XII, note 8)", () => {
  const tomeXII = (html: string) => extractEndnotes(load(section(start("7", ": Avant.") + html)), 12);
  const bare = `<p><a id="footnote8" name="footnote8"></a><b>8</b>: Sans appel.</p>`;
  expect([...tomeXII(bare)]).toEqual([["7", [": Avant."]], ["8", [": Sans appel."]]]);
  expect(() => extract(bare)).toThrow("Endnote 8: invalid backlink");
  expect(() => tomeXII(bare.replace("<b>8</b>", "<b>9</b>"))).toThrow("Endnote 8: invalid backlink");
});

// Tomes XIV and XVII–XIX (2007–2009): bracketed backlinks, <strong> labels in XVIII and XIX, and
// two transcriber's notes after tome XVII's.
const legacyLate = (tome: 17 | 18, html: string) => extractEndnotes(load(`<p>Texte<a id="footnotetag1" name="footnotetag1"></a><a href="#footnote1">[1]</a>.</p>
  ${html}<pre>End of Project Gutenberg's Histoire de France</pre>`), tome);
const noteLate = (label: string, n: string, back: string) =>
  `<p class="p4"><a id="footnote${n}" name="footnote${n}"></a> <${label}>Note ${n}:</${label}> Une note.<a href="#footnotetag${n}"><span class="small">[${back}]</span></a></p>`;

test("reads the later legacy notes' bracketed backlinks and strong labels, without the transcriber's notes", () => {
  expect([...legacyLate(18, noteLate("strong", "1", "Retour au texte"))]).toEqual([["1", ["Une note."]]]);
  const notes = noteLate("b", "1", "Retour au texte principal.") + noteLate("b", "NT-1", "Retour au texte principal.");
  expect([...legacyLate(17, notes)]).toEqual([["1", ["Une note."]]]);
  expect(() => legacyLate(17, `${notes}<p>Une suite.</p>`)).toThrow("Transcriber's note NT-1: unexpected continuation");
  expect(() => legacyLate(17, notes.replace('href="#footnotetagNT-1"', 'href="#footnotetag1"'))).toThrow("Transcriber's note NT-1: invalid backlink");
  expect(() => legacyLate(18, noteLate("strong", "1", "Retour"))).toThrow("Endnote 1: invalid backlink");
});
