import { expect, test } from "bun:test";
import { load } from "cheerio";
import { extractVolume, layouts } from "./volume";

const page = (n: number | string) => `<span class="pagenum"><a id="page${n}"></a>(p. ${n})</span>`;
const opening = Array.from({ length: 8 }, (_, i) => `<p>Préface, alinéa ${i + 2}.</p>`).join("\n");
const fixture = `
<div>*** START OF THE PROJECT GUTENBERG EBOOK 47969 ***</div>
<p>DIVISION DE L'OUVRAGE</p>
<ul class="advert"><li>Tomes I et II.</li><li>Tomes III et IV.</li></ul>
<h1>HISTOIRE<br />DE FRANCE</h1>
<div class="figcenter"><img src="images/img001.jpg" alt="Décoration" /></div>
<p>LIBRAIRIE INTERNATIONALE<br />A. LACROIX &amp; C<sup>ie</sup>, ÉDITEURS</p>
<h2>${page("i")} PRÉFACE DE 1869</h2>
<p>Une grande ${page("ii")} lumière.</p>
${opening}
<p>Dans le brillant matin de Juillet.</p>
<p>Paris, 1870.</p>
<p>${page("xlv")} TABLE DE LA PRÉFACE DE 1869</p>
<ul class="toc_pref none"><li>&nbsp; <span class="ralign">Pages.</span></li>
<li>L'Histoire <span class="ralign"><a href="#pageii">II</a></span></li></ul>
<p>${page(1)} HISTOIRE DE FRANCE</p>
<h2>LIVRE PREMIER<br />CELTES.&mdash;IBÈRES.&mdash;ROMAINS</h2>
<h3>CHAPITRE PREMIER<br />CELTES ET IBÈRES</h3>
<p>Strabon décrit les Gaulois.</p>
<p>Galls<a id="footnotetag5"></a><a href="#footnote5"><span>[5]</span></a>.</p>
<p>Leurs banquets <em>se terminaient ${page(3)} mal</em>.</p>
<p>Une autre race.</p>
<h4><a id="eclair1_1"></a>${page(33)} ÉCLAIRCISSEMENTS<br />SUR LES IBÈRES OU BASQUES. (<i>Voy.</i> page <a href="#page1">1</a>.)</h4>
<p>Des Ibères.</p>
<h3>${page(43)} CHAPITRE II<br />ÉTAT DE LA GAULE DANS LE SIÈCLE QUI PRÉCÈDE LA
CONQUÊTE&mdash;DRUIDISME&mdash;CONQUÊTE DE CÉSAR</h3>
<hr /><p>58-51 avant Jésus-Christ</p><hr /><p>Les druides.</p>
<h4><a id="eclair1_2"></a>ÉCLAIRCISSEMENTS<br />SUR LES TRADITIONS RELIGIEUSES.</h4>
<p>En Irlande.</p><h5>§ 1<sup>er</sup>.</h5><p>Une tradition.</p>
<h3>${page(77)} CHAPITRE III<br />LA GAULE SOUS L'EMPIRE.&mdash;DÉCADENCE DE L'EMPIRE.&mdash;GAULE CHRÉTIENNE.</h3>
<p>Sous l'Empire.</p>
<h4><a id="eclair1_3"></a>ÉCLAIRCISSEMENTS<br />SUR LA LÉGENDE DE SAINT MARTIN.</h4>
<p>Une légende.</p>
<h3>${page(136)} CHAPITRE IV<br />RÉCAPITULATION&mdash;SYSTÈMES DIVERS&mdash;INFLUENCE DES RACES INDIGÈNES,
DES RACES ÉTRANGÈRES&mdash;SOURCES CELTIQUES ET LATINES DE LA LANGUE
FRANÇAISE&mdash;DESTINÉE DE LA RACE CELTIQUE</h3>
<p>La cornemuse:</p>
<div class="center_poem"><p class="poem">
<span>«Cha till, cha till, cha till, sin tuile:»</span><br />
Nous ne reviendrons,
  reviendrons, reviendrons<br /><span>Jamais.</span></p></div>
<h4><a id="eclair1_4"></a>ÉCLAIRCISSEMENTS<br />EXTRAIT DE L'OUVRAGE DE M. PRICE.</h4>
<p>M. Price.</p>
<h2>${page(179)} LIVRE II<br />LES ALLEMANDS</h2>
<h3>CHAPITRE PREMIER<br />MONDE GERMANIQUE&mdash;INVASION&mdash;MÉROVINGIENS</h3>
<p>Derrière la vieille Europe.</p>
<h4><a id="eclair2_1"></a>ÉCLAIRCISSEMENTS<br />TRIADES DE L'ÎLE DE BRETAGNE.</h4>
<p class="resume">Qui sont les triades.</p>
<h3>${page(303)} CHAPITRE II<br />CARLOVINGIENS&mdash;VIII<sup>e</sup>, IX<sup>e</sup> ET X<sup>e</sup> SIÈCLES</h3>
<p>700-900 ap. J.-C.</p><p>FIN DU PREMIER VOLUME.</p>
<h2>${page(367)} TABLE DES MATIÈRES</h2>
<ul class="toc none">
<li>Préface <a href="#pagei">I</a></li>
<li>Celtes et Ibères. <a href="#page1">1</a>
  <ul class="none subsect"><li>${page(368)} Race gauloise. <a href="#page2">2</a></li></ul>
</li>
<li><ul class="none subsect"><li>Race ibérienne. <a href="#page3">3</a></li></ul></li>
</ul>
<p>Paris.&mdash;Imp. Moderne (Barthier, d<sup>r</sup>), rue J.-J.-Rousseau, 61.</p>
<h2>Notes</h2>
<div class="footnote"><p><a id="footnote5"></a>5: Un texte exclu.</p><table><tr><td>Une note.</td></tr></table></div>
<div>*** END OF THE PROJECT GUTENBERG EBOOK 47969 ***</div>`;

const extract = (html = fixture) => extractVolume(load(html), 1);
const french = (slug: string) => extract().find(section => section.slug === `michelet-t1-${slug}`)!.rows.map(row => row.fr);

test("separates the fifteen print divisions in order and keeps the pilot paragraph IDs", () => {
  const volume = extract();
  expect(volume.map(section => section.slug)).toEqual([
    "front", "preface-1869", "preface-contents", "l1-c1", "l1-c1-supplement", "l1-c2", "l1-c2-supplement", "l1-c3", "l1-c3-supplement",
    "l1-c4", "l1-c4-supplement", "l2-c1", "l2-c1-supplement", "l2-c2", "contents",
  ].map(suffix => `michelet-t1-${suffix}`));
  for (const { rows } of volume) expect(rows.map(row => row.id)).toEqual(rows.map((_, i) => i + 1));
  expect(volume[1]!.rows.slice(0, 10)).toEqual([
    { id: 1, fr: "Une grande lumière." },
    ...Array.from({ length: 8 }, (_, i) => ({ id: i + 2, fr: `Préface, alinéa ${i + 2}.` })),
    { id: 10, fr: "Dans le brillant matin de Juillet." },
  ]);
  expect(volume[1]!.rows.at(-1)).toEqual({ id: 11, fr: "Paris, 1870." });
  expect(volume[3]!.rows).toEqual([
    { id: 1, fr: "Strabon décrit les Gaulois." }, { id: 2, fr: "Galls[5]." },
    { id: 3, fr: "Leurs banquets se terminaient mal." }, { id: 4, fr: "Une autre race." },
  ]);
  expect(layouts[1].headings["michelet-t1-l1-c1"]).toEqual([
    "HISTOIRE DE FRANCE", "LIVRE PREMIER\nCELTES.—IBÈRES.—ROMAINS", "CHAPITRE PREMIER\nCELTES ET IBÈRES",
  ]);
  expect(layouts[1].headings["michelet-t1-l2-c1"]?.[0]).toBe("LIVRE II\nLES ALLEMANDS");
});

test("keeps title-page words, lineated verse, and supplement subheadings and prose", () => {
  expect(french("front")).toEqual([
    "DIVISION DE L'OUVRAGE", "Tomes I et II.", "Tomes III et IV.", "HISTOIRE\nDE FRANCE", "LIBRAIRIE INTERNATIONALE\nA. LACROIX & Cie, ÉDITEURS",
  ]);
  expect(french("l1-c4")).toEqual(["La cornemuse:", "«Cha till, cha till, cha till, sin tuile:»\nNous ne reviendrons, reviendrons, reviendrons\nJamais."]);
  expect(french("l1-c1-supplement")[0]).toBe("ÉCLAIRCISSEMENTS\nSUR LES IBÈRES OU BASQUES. (Voy. page 1.)");
  expect(french("l1-c2")).toEqual(["58-51 avant Jésus-Christ", "Les druides."]);
  expect(french("l1-c2-supplement")).toEqual(["ÉCLAIRCISSEMENTS\nSUR LES TRADITIONS RELIGIEUSES.", "En Irlande.", "§ 1er.", "Une tradition."]);
  expect(french("l2-c1-supplement")).toEqual(["ÉCLAIRCISSEMENTS\nTRIADES DE L'ÎLE DE BRETAGNE.", "Qui sont les triades."]);
});

test("keeps independent nested TOC entries, printed page references and colophon, but not endnotes", () => {
  expect(french("preface-contents")).toEqual(["TABLE DE LA PRÉFACE DE 1869", "Pages.", "L'Histoire II"]);
  expect(french("contents")).toEqual([
    "TABLE DES MATIÈRES", "Préface I", "Celtes et Ibères. 1", "Race gauloise. 2", "Race ibérienne. 3",
    "Paris.—Imp. Moderne (Barthier, dr), rue J.-J.-Rousseau, 61.",
  ]);
  expect(french("l2-c2").at(-1)).toBe("FIN DU PREMIER VOLUME.");
});

test("rejects unaccounted-for text, markup, and section boundaries instead of dropping them", () => {
  expect(() => extract(fixture.replace("<p>Une autre race.", "Texte entre deux blocs.<p>Une autre race."))).toThrow("michelet-t1-l1-c1: unexpected text");
  expect(() => extract(fixture.replace("<p>Une autre race.</p>", "<blockquote>Une autre race.</blockquote>"))).toThrow("unexpected <blockquote>");
  expect(() => extract(fixture.replace("C<sup>ie</sup>", "C<small>ie</small>"))).toThrow("unexpected <small>");
  expect(() => extract(fixture.replace("(p. ii)", "A printed sentence."))).toThrow("unexpected page marker");
  expect(() => extract(fixture.replace("CELTES ET IBÈRES</h3>", "UN AUTRE TITRE</h3>"))).toThrow("expected metadata heading");
  expect(() => extract(fixture.replace('id="eclair1_1"', 'id="other"'))).toThrow("michelet-t1-l1-c1-supplement: expected h4:has(#eclair1_1)");
  expect(() => extract(fixture.replace("alt=\"Décoration\" /></div>", "alt=\"Décoration\" />Une légende.</div>"))).toThrow("unexpected ornament content");
  expect(() => extract(fixture.replace("<div>*** END", "<p>Un épilogue.</p><div>*** END"))).toThrow("expected the terminal Notes block");
});

const laterChapters = [226, 272, 310, 353].map((n, i) =>
  `<h3>${page(n)} ${layouts[2].headings[`michelet-t2-l4-c${i + 2}`]![0]!.replaceAll("\n", "<br>")}</h3><p>Page ${n}.</p>`);
const tomeII = `
<div>*** START OF THE PROJECT GUTENBERG EBOOK 43321 ***</div>
<p class="p4 center">HISTOIRE DE FRANCE</p>
<p class="p2 center">TOME DEUXIÈME</p>
<h1>${page(1)} HISTOIRE DE FRANCE</h1>
<h3>CHAPITRE III<br><span class="smaller">Suite du chapitre II<br>DISSOLUTION DE L'EMPIRE CARLOVINGIEN</span></h3>
<p>C'est sous Louis le Débonnaire.</p>
<h2>${page(79)} LIVRE III<br><span class="smaller">TABLEAU DE LA FRANCE</span></h2>
<p>L'histoire de France commence avec la langue française.</p>
<a id="eclaircissements" name="eclaircissements"></a>
<h3>${page(194)} ÉCLAIRCISSEMENTS<br><span class="smaller">SUR LES COLLIBERTS</span></h3>
<p class="poem10">Un vers,<br>un autre.</p>
<h2>${page(199)} LIVRE IV</h2>
<a id="l4c1" name="l4c1"></a>
<h3>CHAPITRE PREMIER<br><span class="smaller">L'AN 1000. LE ROI DE FRANGE ET LE PAPE FRANÇAIS. ROBERT ET
GERBERT.&mdash;FRANCE FÉODALE<br>1000-1031</span></h3>
<p>Cette vaste révélation.</p>
${laterChapters.join("\n")}
<h2>${page(429)} TABLE DES MATIÈRES</h2>
<div class="index">
<ul class="none"><li>&nbsp;<span class="ralign">Pages</span></li></ul>
<p class="center">CHAPITRE III</p>
<ul class="none"><li><span class="smcap index-4">Dissolution de l'empire Carlovingien</span>
<span class="ralign"><a href="#page1">1</a></span></li></ul>
</div>
<p class="p2 center smaller">Paris.&mdash;Imprimerie Moderne.</p>
<h2>Notes</h2>
<div class="footnote"><p><a id="footnote1"></a>1: Une note.</p></div>
<div>*** END OF THE PROJECT GUTENBERG EBOOK 43321 ***</div>`;

test("splits tome II at its own rubrics, skipping navigation anchors and keeping the index", () => {
  const volume = extractVolume(load(tomeII), 2);
  expect(volume.map(section => [section.slug, section.rows.map(row => row.fr)])).toEqual([
    ["michelet-t2-front", ["HISTOIRE DE FRANCE", "TOME DEUXIÈME"]],
    ["michelet-t2-l2-c3", ["C'est sous Louis le Débonnaire."]],
    ["michelet-t2-l3", ["L'histoire de France commence avec la langue française."]],
    ["michelet-t2-l3-supplement", ["ÉCLAIRCISSEMENTS\nSUR LES COLLIBERTS", "Un vers,\nun autre."]],
    ["michelet-t2-l4-c1", ["Cette vaste révélation."]],
    ...[226, 272, 310, 353].map((n, i) => [`michelet-t2-l4-c${i + 2}`, [`Page ${n}.`]]),
    ["michelet-t2-contents", [
      "TABLE DES MATIÈRES", "Pages", "CHAPITRE III", "Dissolution de l'empire Carlovingien 1", "Paris.—Imprimerie Moderne.",
    ]],
  ]);
  expect(() => extractVolume(load(tomeII.replace('<a id="l4c1" name="l4c1"></a>', '<a id="l4c1">Texte</a>')), 2))
    .toThrow("expected metadata heading");
  expect(() => extractVolume(load(tomeII), 1)).toThrow("PG 47969: unexpected Gutenberg wrapper");
});

// Tome III's 2007 transcription: license blocks in <pre>, unlabeled rubrics in <h4>, a
// transcriber's note, a paragraph without its <p>, and endnotes as trailing body paragraphs.
const head = (slug: string, tags: string[], n: string) => layouts[3].headings[slug]!
  .map((text, i) => `<${tags[i] ?? "h4"}>${text}${i === tags.length - 1 ? page(n) : ""}</${tags[i] ?? "h4"}>`).join("\n");
const tomeIII = `<pre>The Project Gutenberg EBook of Histoire de France
Release Date: January 22, 2007 [EBook #20415]
*** START OF THIS PROJECT GUTENBERG EBOOK HISTOIRE DE FRANCE ***
Produced by volunteers.</pre>
<p>[Notes au lecteur de ce fichier digital.<br>Un guillemet a été retiré.]</p>
<h1>HISTOIRE<br>DE FRANCE</h1><p class="p2"> </p><h3>TOME TROISIÈME</h3><h6>1876</h6>
${head("michelet-t3-l4-c6", ["h1", "h3"], "001")}
<p>La face du ${page("002")} monde.</p>
La mort d'Henri II fut un malheur pour Philippe; elle<a id="notetag1" name="notetag1"></a><a href="#note1">[1]</a>.
${head("michelet-t3-l4-c7", ["h3"], "059")}<p>Voilà le pape.</p>
${head("michelet-t3-l4-c8", ["h3"], "116")}<p>Saint Louis.</p>
${head("michelet-t3-l4-supplement", ["h3"], "196")}<p class="poem">Un vers,<br>un autre.</p>
${head("michelet-t3-l5-c1", ["h2"], "235")}<p>Le fils de saint Louis.</p>
${head("michelet-t3-l5-c2", ["h3"], "263")}<p>Philippe le Bel.</p><h3>FIN DU TROISIÈME VOLUME.</h3>
<h2>TABLE DES MATIÈRES</h2>${page("335")}<h3>CHAPITRE VI</h3>
<p class="index"><a href="#page001">Situation du monde.</a><br>
<span class="index-5"><a href="#page031">1187. Prise de Jérusalem.</a></span><br></p>
<h6>PARIS. &mdash; IMPRIMERIE MODERNE.</h6>
<p><a id="note1" name="note1"></a><b>Note 1:</b> Une note.<a href="#notetag1">(retour)</a></p>
<pre>End of the Project Gutenberg EBook of Histoire de France, by Jules Michelet</pre>`;

test("reads tome III's legacy transcription without its editorial matter or endnotes", () => {
  const volume = extractVolume(load(tomeIII), 3);
  expect(volume.map(section => [section.slug, section.rows.map(row => row.fr)])).toEqual([
    ["michelet-t3-front", ["HISTOIRE\nDE FRANCE", "TOME TROISIÈME", "1876"]],
    ["michelet-t3-l4-c6", ["La face du monde.", "La mort d'Henri II fut un malheur pour Philippe; elle[1]."]],
    ["michelet-t3-l4-c7", ["Voilà le pape."]],
    ["michelet-t3-l4-c8", ["Saint Louis."]],
    ["michelet-t3-l4-supplement", ["Un vers,\nun autre."]],
    ["michelet-t3-l5-c1", ["Le fils de saint Louis."]],
    ["michelet-t3-l5-c2", ["Philippe le Bel.", "FIN DU TROISIÈME VOLUME."]],
    ["michelet-t3-contents", [
      "TABLE DES MATIÈRES", "CHAPITRE VI", "Situation du monde.", "1187. Prise de Jérusalem.", "PARIS. — IMPRIMERIE MODERNE.",
    ]],
  ]);
  expect(() => extractVolume(load(tomeIII.replace("La mort d'Henri", "La vie d'Henri")), 3)).toThrow("unexpected text");
  expect(() => extractVolume(load(tomeIII.replace("[Notes au lecteur", "[Note")), 3)).toThrow("missing transcriber's note");
  expect(() => extractVolume(load(tomeIII.replace("[EBook #20415]", "[EBook #20416]")), 3)).toThrow("unexpected Gutenberg wrapper");
  expect(() => extractVolume(load(tomeIII.replace("<h6>PARIS", "<div>PARIS").replace("MODERNE.</h6>", "MODERNE.</div>")), 3)).toThrow();
});

// Tome IV's 2007 transcription: like tome III's, but with #footnoteN anchors, a two-paragraph
// transcriber's note, links back to the contents, and one note ending outside its paragraph.
const headIV = (slug: string, tags: string[], n: string) => layouts[4].headings[slug]!
  .map((text, i) => `<${tags[i] ?? "h4"}>${i === 0 && n ? page(n) : ""}${text.replace("\n", "<br>")}</${tags[i] ?? "h4"}>`).join("\n");
const tam = '<a href="#tam"><span class="smaller">(Retour à la Table des Matières)</span></a>';
const tomeIV = `<pre>Title: Histoire de France 1305-1364 (Volume 4 of 19)
Release Date: September 9, 2007 [EBook #22552]
*** START OF THIS PROJECT GUTENBERG EBOOK HISTOIRE DE FRANCE 1305-1364 ***
Produced by volunteers.</pre>
<p class="tn">[Transcriber's note: Seules les erreurs clairement introduites ont été corrigées.</p>
<p class="tn">La note 276 n'étant pas complète dans l'édition utilisée...]</p>
<h1>HISTOIRE DE FRANCE</h1><h3>TOME QUATRIÈME</h3>
<h1>HISTOIRE

DE FRANCE</h1>
<h2>${page("001")} PRÉFACE DE 1837</h2>
<p>L'ère nationale est le <span class="smcap"><abbr title="14">XIV</abbr></span><sup>e</sup> siècle<a id="footnotetag1" name="footnotetag1"></a><a href="#footnote1" title="Lien vers la note 1"><span class="smaller">[1]</span></a>.${tam}</p>
<h2>${page("003")} LIVRE <abbr title="5">V</abbr>.</h2>
${headIV("michelet-t4-l5-c3", ["h3"], "").split("\n").slice(1).join("\n")}<p>L'or.${tam}</p>
${headIV("michelet-t4-l5-c4", ["h3"], "044")}<p>Le Temple.</p>
${headIV("michelet-t4-l5-c5", ["h3"], "101")}<p>Le procès.</p>
${headIV("michelet-t4-l6-c1", ["h2", "h3"], "156")}<p>L'Angleterre.</p>
${headIV("michelet-t4-l6-c2", ["h3"], "238")}<p>Poitiers.</p>
${headIV("michelet-t4-l6-c3", ["h3"], "260")}<p>Jacquerie.</p><h3>FIN DU QUATRIÈME VOLUME.</h3>
<a id="tam" name="tam"></a>
<h2>${page("331")} TABLE DES MATIÈRES</h2>
<p class="p2 index"><a href="#page003">L'or.</a></p>
<h3>PARIS.&mdash;IMPRIMERIE MODERNE.</h3>
<p class="p2"><a id="footnote1" name="footnote1"></a>
<b>Note 1:</b> Une note, c. <abbr title="14">XIV</abbr>,
<a href="#footnotetag1"><span class="smaller">(Retour au texte)</span></a></p>1860.]
<pre>End of the Project Gutenberg EBook of Histoire de France 1305-1364 (Volume 4</pre>`;

test("reads tome IV's legacy transcription without its editorial matter, contents links or endnotes", () => {
  const volume = extractVolume(load(tomeIV), 4);
  expect(volume.map(section => [section.slug, section.rows.map(row => row.fr)])).toEqual([
    ["michelet-t4-front", ["HISTOIRE DE FRANCE", "TOME QUATRIÈME"]],
    ["michelet-t4-preface", ["L'ère nationale est le XIVe siècle[1]."]],
    ["michelet-t4-l5-c3", ["L'or."]],
    ["michelet-t4-l5-c4", ["Le Temple."]],
    ["michelet-t4-l5-c5", ["Le procès."]],
    ["michelet-t4-l6-c1", ["L'Angleterre."]],
    ["michelet-t4-l6-c2", ["Poitiers."]],
    ["michelet-t4-l6-c3", ["Jacquerie.", "FIN DU QUATRIÈME VOLUME."]],
    ["michelet-t4-contents", ["TABLE DES MATIÈRES", "L'or.", "PARIS.—IMPRIMERIE MODERNE."]],
  ]);
  expect(() => extractVolume(load(tomeIV.replace("La note 276", "La note 277")), 4)).toThrow("missing transcriber's note");
  expect(() => extractVolume(load(tomeIV.replace("(Retour à la Table des Matières)", "(Retour)")), 4)).toThrow("unexpected contents link");
  expect(() => extractVolume(load(tomeIV.replace("1860.]", "1861.]")), 4)).toThrow("expected the terminal endnotes");
});

// Tome V (2013): the newer layout, with a transcriber's note, links to the transcriber's
// translations ("[TD-n]"), and book and chapter rubrics inside the contents index.
const headV = (slug: string, tags: string[], n: string) => layouts[5].headings[slug]!
  .map((text, i) => `<${tags[i]}>${i === 0 ? page(n) : ""}${text.replaceAll("\n", "<br>")}</${tags[i]}>`).join("\n");
const td = '<a id="tradtag1" name="tradtag1"></a><a href="#trad1"><span class="smaller">[TD-1]</span></a>';
const tomeV = `<div>*** START OF THE PROJECT GUTENBERG EBOOK 41967 ***</div>
<p class="tn">Note: Seules les erreurs clairement introduites par le typographe ont été corrigées.</p>
<h1>HISTOIRE DE FRANCE</h1><p class="p2 center">TOME CINQUIÈME</p>
${headV("michelet-t5-preface", ["h2"], "i")}<p>Ce volume.</p>
${headV("michelet-t5-l6-c4", ["h2", "h3", "h4"], "1")}<p>«Deum timete${td}», dit-il.</p>
${headV("michelet-t5-l7-c1", ["h2", "h3", "h4"], "73")}<p>Suger.</p>
${headV("michelet-t5-l7-c2", ["h3", "h4"], "105")}<p>Le roi.</p>
${headV("michelet-t5-l7-c3", ["h3", "h4"], "129")}<p>La folie.</p>
${headV("michelet-t5-l8-c1", ["h2", "h3", "h4"], "163")}<p>Orléans.</p>
${headV("michelet-t5-l8-c2", ["h3", "h4"], "226")}<p>Les partis.</p>
${headV("michelet-t5-l8-c3", ["h3", "h4"], "280")}<p>Constance.</p><h3>FIN DU CINQUIÈME VOLUME.</h3>
<h2>${page("337")} TABLE DES MATIÈRES</h2>
<div class="index"><h3>LIVRE VI<br>CHAPITRE IV</h3>
<ul class="none"><li>Bertrand Duguesclin <span class="ralign"><a href="#page3">3</a></span></li></ul></div>
<h2>Notes</h2>
<div class="footnote"><p><a id="footnote1" name="footnote1"></a><b><a href="#footnotetag1">1</a></b>: Une note.</p></div>
<div>*** END OF THE PROJECT GUTENBERG EBOOK 41967 ***</div>`;

test("reads tome V without its transcriber's note or links to the transcriber's translations", () => {
  const volume = extractVolume(load(tomeV), 5);
  expect(volume.map(section => [section.slug, section.rows.map(row => row.fr)])).toEqual([
    ["michelet-t5-front", ["HISTOIRE DE FRANCE", "TOME CINQUIÈME"]],
    ["michelet-t5-preface", ["Ce volume."]],
    ["michelet-t5-l6-c4", ["«Deum timete», dit-il."]],
    ["michelet-t5-l7-c1", ["Suger."]],
    ["michelet-t5-l7-c2", ["Le roi."]],
    ["michelet-t5-l7-c3", ["La folie."]],
    ["michelet-t5-l8-c1", ["Orléans."]],
    ["michelet-t5-l8-c2", ["Les partis."]],
    ["michelet-t5-l8-c3", ["Constance.", "FIN DU CINQUIÈME VOLUME."]],
    ["michelet-t5-contents", ["TABLE DES MATIÈRES", "LIVRE VI\nCHAPITRE IV", "Bertrand Duguesclin 3"]],
  ]);
  expect(() => extractVolume(load(tomeV.replace("[TD-1]", "[TD]")), 5)).toThrow("unexpected translation link");
});

// Tome X (2013): a repeated transcriber's note, preface pages numbered in capitals and a
// quotation set as a block of paragraphs. Its chapters are not grouped into books.
const headX = (slug: string, n: string) => {
  const [chapter, rubric] = layouts[10].headings[slug] ?? [];
  return `<h3>${page(n)} ${chapter}</h3>${rubric ? `<h4>${rubric.replaceAll("\n", "<br>")}</h4>` : ""}`;
};
const chaptersX = [11, 33, 49, 63, 81, 101, 122, 143, 172, 188, 209, 220, 243, 258, 275, 307, 323, 343, 358, 378, 406]
  .map((n, i) => `${headX(`michelet-t10-c${i + 1}`, String(n))}${i === 1 ? "<h4>LA PRESSE[2]</h4>" : ""}<p>Chapitre ${i + 1}.</p>`).join("\n");
const tomeX = `<div>*** START OF THE PROJECT GUTENBERG EBOOK 42141 ***</div>
<div class="tn"><p>Notes au lecteur de ce fichier digital:</p></div>
<p class="tn">Note: Seules les erreurs clairement introduites par le typographe ont été corrigées.</p>
<h1>HISTOIRE DE FRANCE</h1><p class="p2 center">TOME DIZIÈME</p>
<h1>HISTOIRE DE FRANCE</h1>
<p>${page("I")} J'ai, pour l'histoire.</p><p class="date">Paris, 21 juin 1855.</p>
<h2>${page("9")} NOTE DE LA MÉTHODE</h2><p>Un événement.</p>
${chaptersX}
<div class="quote"><p>«Audict an 1534.</p>
  <p>${page("353")} «Le 4 décembre.</p></div>
<h2>${page("431")} TABLE DES MATIÈRES</h2>
<h2>Notes</h2>
<div class="footnote"><p><a id="footnote1" name="footnote1"></a><b><a href="#footnotetag1">1</a></b>: Une note.</p></div>
<div>*** END OF THE PROJECT GUTENBERG EBOOK 42141 ***</div>`;

test("reads tome X without its repeated transcriber's note and keeps block quotations as rows", () => {
  const volume = extractVolume(load(tomeX), 10);
  const rows = new Map(volume.map(section => [section.slug, section.rows.map(row => row.fr)]));
  expect(rows.get("michelet-t10-front")).toEqual(["HISTOIRE DE FRANCE", "TOME DIZIÈME"]);
  expect(rows.get("michelet-t10-preface")).toEqual(["J'ai, pour l'histoire.", "Paris, 21 juin 1855."]);
  expect(rows.get("michelet-t10-method")).toEqual(["Un événement."]);
  // A rubric with a note call stays a numbered row, so its call can be checked and translated.
  expect(rows.get("michelet-t10-c2")).toEqual(["LA PRESSE[2]", "Chapitre 2."]);
  expect(rows.get("michelet-t10-c21")).toEqual(["Chapitre 21.", "«Audict an 1534.", "«Le 4 décembre."]);
  expect(rows.get("michelet-t10-contents")).toEqual(["TABLE DES MATIÈRES"]);
  expect(() => extractVolume(load(tomeX.replace('<div class="quote"><p>', '<div class="quote"><ul><li>x</li></ul><p>')), 10)).toThrow("unexpected <ul>");
});

// Tome XI (2013) has no endnotes, so no closing Notes block.
const chaptersXI = layouts[11].sections.slice(2, -1).map(([slug, selector], i) => {
  const n = /#page(\d+)/u.exec(selector!)![1]!;
  const blocks = layouts[11].headings[slug]!.map(h => h.replaceAll("\n", "<br>"));
  const head = i ? `<h3>${page(n)} ${blocks[0]}</h3>` : `<h1>${page(n)} ${blocks[0]}</h1><h3>${blocks[1]}</h3>`;
  return `${head}${i ? "" : '<p class="poem10">Plus ferme foy<br>jamais ne fut jurée</p>'}<p>Chapitre ${i + 1}.</p>`;
}).join("\n");
const tomeXI = `<div>*** START OF THE PROJECT GUTENBERG EBOOK 42744 ***</div>
<h1>HISTOIRE DE FRANCE</h1><p class="p2 center">TOME ONZIÈME</p>
<p class="p4">${page("I")} Dans cette préface.</p>
<div class="quote"><p>Dans le prochain volume.</p></div>
${chaptersXI}
<p class="p2 center smaller">FIN DU TOME ONZIÈME</p>
<h2>${page("409")} TABLE DES MATIÈRES</h2>
<div class="index"><ul class="none"><li>Préface I</li></ul></div>
<div>*** END OF THE PROJECT GUTENBERG EBOOK 42744 ***</div>`;

test("reads tome XI, which has no endnotes", () => {
  const rows = new Map(extractVolume(load(tomeXI), 11).map(section => [section.slug, section.rows.map(row => row.fr)]));
  expect(rows.get("michelet-t11-preface")).toEqual(["Dans cette préface.", "Dans le prochain volume."]);
  expect(rows.get("michelet-t11-c1")).toEqual(["Plus ferme foy\njamais ne fut jurée", "Chapitre 1."]);
  expect(rows.get("michelet-t11-c26")).toEqual(["Chapitre 26.", "FIN DU TOME ONZIÈME"]);
  expect(rows.get("michelet-t11-contents")).toEqual(["TABLE DES MATIÈRES", "Préface I"]);
});

// Tome XII (2012) has plain-text license blocks, endnotes in a closing Notes block and a
// transcriber's note after them. Chapter rubrics with a note call stay numbered rows.
const chaptersXII = layouts[12].sections.slice(1).map(([slug, selector], i) => {
  const n = /#page(\d+)/u.exec(selector!)?.[1] ?? "1";
  const blocks = (layouts[12].headings[slug] ?? [`RUBRIQUE ${i + 1}`]).map(h => h.replaceAll("\n", "<br>"));
  const head = i ? `<h2>${page(n)} ${blocks[0]}</h2>` : `<h1>${blocks[0]}</h1><h2>${page(n)} ${blocks[1]}</h2>`;
  return `${head}<p>Division ${i + 1}.</p>`;
}).join("\n");
const tomeXII = `<pre>[EBook #39335]
*** START OF THIS PROJECT GUTENBERG EBOOK HISTOIRE DE FRANCE 1573-1598 ***</pre>
<h1>HISTOIRE<br>DE FRANCE</h1><p class="p4 center">TOME DOUZIÈME</p>
${chaptersXII}
<h2>Notes</h2>
<div class="footnote"><p><a id="footnote1" name="footnote1"></a><b><a href="#footnotetag1">1</a></b>: Une note.</p></div>
<div class="p4 tn"><p>La note 8 n'a pas d'ancre dans le texte.</p></div>
<pre>End of the Project Gutenberg EBook of Histoire de France 1573-1598</pre>`;

test("reads tome XII's license blocks and leaves out its closing notes and transcriber's note", () => {
  const rows = new Map(extractVolume(load(tomeXII), 12).map(section => [section.slug, section.rows.map(row => row.fr)]));
  expect(rows.get("michelet-t12-front")).toEqual(["HISTOIRE\nDE FRANCE", "TOME DOUZIÈME"]);
  expect(rows.get("michelet-t12-c1")).toEqual(["Division 1."]);
  expect(rows.get("michelet-t12-c8")).toEqual(["RUBRIQUE 8", "Division 8."]);
  expect(rows.get("michelet-t12-contents")).toEqual(["RUBRIQUE 28", "Division 28."]);
  expect(() => extractVolume(load(tomeXII.replace("<h2>Notes</h2>", "")), 12)).toThrow("expected the terminal Notes block");
});

// Tome XVII (2009) has license blocks worded "Project Gutenberg's", a transcriber's note in a div,
// bracketed links back to the contents, and calls to two transcriber's notes after Michelet's.
const callXVII = (n: string) => `<a id="footnotetag${n}" name="footnotetag${n}"></a><a href="#footnote${n}" title="Go to footnote ${n}"><span class="smaller">[${n}]</span></a>`;
const tamXVII = '<a href="#tam"><span class="small">[Retour à la Table des Matières]</span></a>';
const chaptersXVII = layouts[17].sections.slice(2, -1).map(([slug, selector], i) => {
  const n = /#page(\d+)/u.exec(selector!)![1]!;
  const blocks = layouts[17].headings[slug]!.map(h => h.replaceAll("\n", "<br>"));
  const head = i ? `<h3>${page(n)} ${blocks[0]}</h3>${blocks[1] ? `<h4>${blocks[1]}</h4>` : ""}`
    : `<h1>${page(n)} ${blocks[0]}</h1><h3>${blocks[1]}</h3><h4>TROIS MOIS${callXVII("1")}<br> 1715</h4>`;
  return `${head}<p>Chapitre ${i + 1}.${i ? "" : callXVII("NT-1")}${tamXVII}</p>`;
}).join("\n");
const tomeXVII = `<pre>Release Date: June 2009 [EBook #29332]
*** START OF THIS PROJECT GUTENBERG EBOOK HISTOIRE DE FRANCE 1715-1723 ***</pre>
<div class="tn"><p>Notes au lecteur de ce fichier digital:</p><p>Les notes marquées "NT" ont été ajoutées par le transcripteur.</p></div>
<h1>HISTOIRE DE FRANCE</h1><h3>TOME DIX-SEPTIÈME</h3>
<h1>HISTOIRE DE FRANCE</h1><h2>${page("i")} PRÉFACE</h2><h4>§ 1<sup>er</sup>.</h4><p>La Régence.</p>
${chaptersXVII}
<p class="center p4">FIN DU TOME DIX-SEPTIÈME</p>
<h2>${page("397")} TABLE DES MATIÈRES</h2>
<div class="index"><ul class="none"><li>Préface I</li></ul></div>
<p class="p4"><a id="footnote1" name="footnote1"></a> <b>Note 1:</b> Une note.<a href="#footnotetag1"><span class="small">[Retour au texte principal.]</span></a></p>
<p class="p4"><a id="footnoteNT-1" name="footnoteNT-1"></a> <b>Note NT-1:</b> Une date corrigée.<a href="#footnotetagNT-1"><span class="small">[Retour au texte principal.]</span></a></p>
<pre>End of Project Gutenberg's Histoire de France 1715-1723, by Jules Michelet</pre>`;

test("reads tome XVII without its transcriber's notes, their calls or its contents links", () => {
  const rows = new Map(extractVolume(load(tomeXVII), 17).map(section => [section.slug, section.rows.map(row => row.fr)]));
  expect(rows.get("michelet-t17-front")).toEqual(["HISTOIRE DE FRANCE", "TOME DIX-SEPTIÈME"]);
  expect(rows.get("michelet-t17-preface")).toEqual(["§ 1er.", "La Régence."]);
  expect(rows.get("michelet-t17-c1")).toEqual(["TROIS MOIS[1]\n1715", "Chapitre 1."]);
  expect(rows.get("michelet-t17-c25")).toEqual(["Chapitre 25.", "FIN DU TOME DIX-SEPTIÈME"]);
  expect(rows.get("michelet-t17-contents")).toEqual(["TABLE DES MATIÈRES", "Préface I"]);
  expect(() => extractVolume(load(tomeXVII.replace("Notes au lecteur", "Note au lecteur")), 17)).toThrow("missing transcriber's note");
  expect(() => extractVolume(load(tomeXVII.replace("[Retour à la Table des Matières]", "[Retour]")), 17)).toThrow("unexpected contents link");
});
