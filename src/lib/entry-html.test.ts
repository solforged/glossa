import { expect, test } from "bun:test";
import { pack as oldEnglish } from "../../packs/ang";
import { pack as arabic } from "../../packs/ara";
import { pack as slavonic } from "../../packs/chu";
import { pack as persian } from "../../packs/fas";
import { pack as middleHighGerman } from "../../packs/gmh";
import { pack as gothic } from "../../packs/got";
import { pack as greek } from "../../packs/grc";
import { pack as hebrew } from "../../packs/hbo";
import { pack } from "../../packs/lat";
import { pack as chinese } from "../../packs/lzh";
import { pack as sanskrit } from "../../packs/san";
import type { DictHit } from "./dict";
import { briefGlossFor, dictionaryHtmlFor, isRtlLang, unescapeHtml } from "./entry-html";

test("collapsed plain homograph summaries strip formatting, truncate, then escape text", () => {
  const plain = 'a & b "quoted" ' + "x".repeat(80);
  const html = dictionaryHtmlFor(pack, { entries: { frieze: [{ head: "test", sections: [
    { classes: ["NOUN"], senses: [{ gloss: "matching sense" }] },
    { classes: ["VERB"], senses: [{ gloss: `<b>a</b>${plain.slice(1)}` }] },
  ] }] } }, { morph: "NOUN" });
  expect(html.match(/<span class="homograph-gloss">(.*?)<\/span>/)?.[1])
    .toBe(`a &amp; b &quot;quoted&quot; ${"x".repeat(80 - plain.indexOf("x"))}…`);
});

test("a Wiktionary head line drops the headword printed above it", () => {
  const html = dictionaryHtmlFor(pack, { entries: { wikt: [{ head: "arma", sections: [
    { label: "<i>noun</i> ", grammar: "arma • (árma) n pl", senses: [{ gloss: "arms" }] },
  ] }] } });
  expect(html).toContain('<div class="entry-grammar"><i>noun</i> (árma) n pl</div>');

  const interj = dictionaryHtmlFor(pack, { entries: { wikt: [{ head: "а", sections: [
    { label: "<i>interjection</i> ", grammar: "а! • (a!)", senses: [{ gloss: "ah!" }] },
  ] }] } });
  expect(interj).toContain('<div class="entry-grammar"><i>interjection</i> (a!)</div>');
});

test("a compound's parts in a running-text dictionary show all their entries, not a first gloss of the wrong sense", () => {
  const part = (...texts: string[]) => ({ entries: { steingass: texts.map((text) => ({ head: "کوه", sections: [{ text }] })) } });
  const html = dictionaryHtmlFor(persian, { entries: {}, parts: ["تیره", "کوه"] }, { parts: new Map([
    ["تیره", part("Obscure, dark")],
    ["کوه", part("A window.", "A mountain, hill")],
  ]) });
  const parts = [...html.matchAll(/<details class="compound-part"><summary>(.*?)<\/summary>(.*?)<\/details>/g)];
  expect(parts.map((m) => m[1])).toEqual(['<b lang="fa" dir="rtl">تیره</b>', '<b lang="fa" dir="rtl">کوه</b>']);
  expect(parts[1]![2]).toContain("A mountain, hill");
});

test("Wiktionary fills a missing Old English name without repeating the primary common-word entry", () => {
  const entries = {
    bt: [{ head: "scyld", sections: [{ classes: ["NOUN", "PROPN"], senses: [{ gloss: "a shield." }] }] }],
    wikt: [
      { head: "scyld", sections: [{ label: "<i>noun</i> ", senses: [{ gloss: "alternative form of sċield" }] }] },
      { head: "Scyld", sections: [{ label: "<i>proper noun</i> ", senses: [{ gloss: "legendary ancestor of the Scyldings" }] }] },
    ],
  };
  const morph = "PROPN Case=Nom|Number=Sing";
  const html = dictionaryHtmlFor(oldEnglish, { entries }, { morph });
  const [visible, common] = html.split('<details class="common-dictionary">', 2);
  expect(visible).toContain("<h4>Wiktionary</h4>");
  expect(visible).toContain("legendary ancestor of the Scyldings");
  expect(visible).not.toContain("a shield.");
  expect(common).toContain("<h4>Bosworth–Toller</h4>");
  expect(common).toContain("a shield.");
  expect(html).not.toContain("alternative form of sċield");

  const commonReading = dictionaryHtmlFor(oldEnglish, { entries }, { morph: "NOUN" });
  expect(commonReading).toContain("a shield.");
  expect(commonReading).not.toContain("Wiktionary");

  const bt = [...entries.bt, { head: "Scyld", sections: [{ classes: ["PROPN"], senses: [{ gloss: "Danish king" }] }] }];
  const coveredName = dictionaryHtmlFor(oldEnglish, { entries: { ...entries, bt } }, { morph });
  expect(coveredName).toContain("Danish king");
  expect(coveredName).not.toContain("Wiktionary");
});

test("a collapsed secondary dictionary opens for a proper noun when the primary only defines the common word", () => {
  const fallback = dictionaryHtmlFor(pack, {
    entries: {
      wikt: [{ head: "ceres", sections: [{ senses: [{ gloss: "grain, bread" }] }] }],
      "lewis-short": [{ head: "Ceres", sections: [{ senses: [{ gloss: "<i>the goddess of agriculture</i>" }] }] }],
    },
  }, { lemma: "Ceres", morph: "PROPN" });
  const [visible, common] = fallback.split('<details class="common-dictionary">', 2);
  expect(visible).toContain("<h4>Lewis & Short</h4>");
  expect(visible).not.toContain('<details class="dict-collapsed"><summary>Lewis & Short</summary>');
  expect(common).toContain("<h4>Wiktionary</h4>");
  expect(common).toContain("grain, bread");

  const covered = dictionaryHtmlFor(pack, {
    entries: {
      wikt: [{ head: "Ceres", sections: [{ senses: [{ gloss: "goddess of agriculture" }] }] }],
      "lewis-short": [{ head: "Ceres", sections: [{ senses: [{ gloss: "<i>the goddess of agriculture</i>" }] }] }],
    },
  }, { lemma: "Ceres", morph: "PROPN" });
  expect(covered).toContain("<h4>Wiktionary</h4>");
  expect(covered).toContain('<details class="dict-collapsed"><summary>Lewis & Short</summary>');
});

test("unicameral proper nouns stay visible while bicameral lowercase entries remain collapsed", () => {
  const heHtml = dictionaryHtmlFor(hebrew, {
    entries: { bdb: [{ head: "יהוה", sections: [{ senses: [{ gloss: "<i>Yahweh</i>" }] }] }] },
  }, { lemma: "יְהוָה", morph: "PROPN" });
  expect(heHtml).not.toContain("common-dictionary");
  expect(heHtml).toContain("Yahweh");

  const arHtml = dictionaryHtmlFor(arabic, {
    entries: { lane: [{ head: "اللّٰهُ", sections: [{ senses: [{ gloss: "<i>God</i>" }] }] }] },
  }, { lemma: "اللَّه", morph: "PROPN" });
  expect(arHtml).not.toContain("common-dictionary");
  expect(arHtml).toContain("God");

  const zhHtml = dictionaryHtmlFor(chinese, {
    entries: { wiktionary: [{ head: "孟子", sections: [{ senses: [{ gloss: "Mencius" }] }] }] },
  }, { lemma: "孟子", properNoun: true });
  expect(zhHtml).not.toContain("common-dictionary");
  expect(zhHtml).toContain("Mencius");

  const latHtml = dictionaryHtmlFor(pack, {
    entries: {
      wikt: [
        { head: "rosa", sections: [{ senses: [{ gloss: "rose" }] }] },
        { head: "Roma", sections: [{ senses: [{ gloss: "Rome" }] }] },
      ],
      hebrew: [{ head: "יִשְׂרָאֵל", sections: [{ senses: [{ gloss: "Israel" }] }] }],
    },
  }, { lemma: "Roma", morph: "PROPN" });
  const [visible, common] = latHtml.split('<details class="common-dictionary">', 2);
  expect(visible).toContain("Rome");
  expect(visible).toContain("יִשְׂרָאֵל");
  expect(visible).not.toContain("rose");
  expect(common).toContain("rose");
});

test("lowercase transliterated proper nouns stay visible in packs whose script has no case", () => {
  const cases = [
    { lang: gothic, dictId: "wikt", head: "𐌰𐌱𐍂𐌰𐌷𐌰𐌼", gloss: "Abraham" },
    { lang: gothic, dictId: "wikt", head: "abraham", gloss: "Abraham (Streitberg)" },
    { lang: sanskrit, dictId: "dcs", head: "rāma", gloss: "Rāma" },
  ];
  for (const { lang, dictId, head, gloss } of cases) {
    const html = dictionaryHtmlFor(
      lang,
      { entries: { [dictId]: [{ head, sections: [{ senses: [{ gloss }] }] }] } },
      { morph: "PROPN" },
    );
    expect(html).not.toContain('class="common-dictionary"');
    expect(html).toContain(gloss);
  }
});

test("names and compound parts carry lang where script conversion or a script font needs it", () => {
  const names = dictionaryHtmlFor(sanskrit, {
    entries: { names: [{ head: "rāma", sections: [{ senses: [{ gloss: "hero of the Rāmāyaṇa" }] }] }] },
  });
  expect(names).toContain('<p class="name-gloss"><b lang="sa-Latn">rāma</b>');

  const lzhCompound = dictionaryHtmlFor(chinese, { entries: {}, parts: ["君", "子"] }, {
    parts: new Map([
      ["君", { entries: { wiktionary: [{ head: "君", sections: [{ senses: [{ gloss: "ruler" }] }] }] } }],
      ["子", { entries: { wiktionary: [{ head: "子", sections: [{ senses: [{ gloss: "child; master" }] }] }] } }],
    ]),
  });
  expect(lzhCompound).toContain('<b lang="lzh-Hant">君</b>');
  expect(lzhCompound).toContain('<b lang="lzh-Hant">子</b>');

  const oldEnglishNames = dictionaryHtmlFor(oldEnglish, {
    entries: { beowulf: [{ head: "Scyld", sections: [{ senses: [{ gloss: "founder of the Danish line" }] }] }] },
  }, { properNoun: true });
  expect(oldEnglishNames).toContain('<p class="name-gloss"><b>Scyld</b>');
});

test("collapsed homograph summaries do not double-escape existing HTML entities", () => {
  const html = dictionaryHtmlFor(pack, {
    entries: {
      frieze: [{
        head: "test",
        sections: [
          { classes: ["NOUN"], senses: [{ gloss: "matching sense" }] },
          { classes: ["VERB"], senses: [{ gloss: "<b>arms</b> &amp; &lt;armor&gt; &quot;iron&quot; &#39;s &mdash; war" }] },
        ],
      }],
    },
  }, { morph: "NOUN" });
  expect(html.match(/<span class="homograph-gloss">(.*?)<\/span>/)?.[1])
    .toBe("arms &amp; &lt;armor&gt; &quot;iron&quot; 's — war");

  const textHtml = dictionaryHtmlFor(pack, {
    entries: {
      "lewis-short": [{
        head: "test",
        sections: [
          { classes: ["NOUN"], text: "<b>n.</b> <i>a test</i>" },
          { classes: ["VERB"], text: "<b>m.</b> &amp; <b>f.</b> &lt;arch.&gt; <i>to test</i>" },
        ],
      }],
    },
  }, { morph: "NOUN" });
  expect(textHtml.match(/<summary data-entry-ui>(.*?)<\/summary>/)?.[1]).toContain("m. &amp; f. &lt;arch.&gt;");
});

test("unescapeHtml decodes named and numeric entities and leaves unknown or out-of-range ones intact", () => {
  expect(unescapeHtml("&amp;&lt;&gt;&quot;&apos;&#39;&nbsp;&mdash;&ndash;&hellip;")).toBe(`&<>"'' —–…`);
  expect(unescapeHtml("&#257; &#x101; &#X12B; &#99999999; &#x110000; &unknown; &toString;"))
    .toBe("ā ā ī &#99999999; &#x110000; &unknown; &toString;");
});

test("headwords emit explicit lang and dir attributes including cross-script alignments", () => {
  expect(isRtlLang("ar")).toBe(true);
  expect(isRtlLang("fa")).toBe(true);
  expect(isRtlLang("hbo")).toBe(true);
  expect(isRtlLang("he-IL")).toBe(true);
  expect(isRtlLang("grc")).toBe(false);

  const arHtml = dictionaryHtmlFor(arabic, {
    via: "دَرْس",
    entries: { lane: [{ head: "دَرْس", sections: [{ senses: [{ gloss: "study" }] }] }] },
  });
  expect(arHtml).toContain('<b class="entry-headword" lang="ar" dir="rtl" data-entry-ui>دَرْس</b>');
  expect(arHtml).toContain('Listed as <span lang="ar" dir="rtl">دَرْس</span>.');

  const cuHtml = dictionaryHtmlFor(slavonic, {
    entries: {
      wikt: [{ head: "бꙑти", sections: [{ senses: [{ gloss: "to be" }] }] }],
      greek: [{ head: "εἰμί", sections: [{ senses: [{ gloss: "to be" }] }] }],
    },
  });
  expect(cuHtml).toContain('<b class="entry-headword" lang="cu" data-entry-ui>бꙑти</b>');
  expect(cuHtml).toContain('<b class="entry-headword" lang="grc" data-entry-ui>εἰμί</b>');

  const vulgHtml = dictionaryHtmlFor(pack, {
    entries: {
      hebrew: [{ head: "שָׁמַיִם", sections: [{ senses: [{ gloss: "heavens" }] }] }],
      lxx: [{ head: "οὐρανός", sections: [{ senses: [{ gloss: "heaven" }] }] }],
    },
  });
  expect(vulgHtml).toContain('<b class="entry-headword" lang="hbo" dir="rtl" data-entry-ui>שָׁמַיִם</b>');
  expect(vulgHtml).toContain('<b class="entry-headword" lang="grc" data-entry-ui>οὐρανός</b>');

  const gotHtml = dictionaryHtmlFor(gothic, {
    entries: {
      wikt: [{ head: "anastodeins", sections: [{ senses: [{ gloss: "beginning" }] }] }],
      greek: [{ head: "ἀρχή", sections: [{ senses: [{ gloss: "beginning" }] }] }],
    },
  });
  expect(gotHtml).toContain('<b class="entry-headword" lang="got" data-entry-ui>anastodeins</b>');
  expect(gotHtml).toContain('<b class="entry-headword" lang="grc" data-entry-ui>ἀρχή</b>');

  const zhHtml = dictionaryHtmlFor(chinese, {
    entries: { unihan: [{ head: "學", sections: [{ text: "learning" }] }] },
  });
  expect(zhHtml).toContain('<b lang="lzh-Hant">學</b>');
});

test("briefGlossFor picks concise head glosses without italic qualifiers or running-text transliterations", () => {
  expect(briefGlossFor(greek, {
    entries: { autenrieth: [{ head: "ἀείδω", sections: [{ senses: [{ gloss: "<i>sing</i>—I. trans." }] }] }] },
  })).toBe("sing");

  expect(briefGlossFor(arabic, {
    entries: { wikt: [{ head: "طَوَّق", sections: [{ classes: ["VERB"], senses: [{ gloss: "<i>(transitive)</i> to put a hoop around" }] }] }] },
  }, { morph: "VERB" })).toBe("(transitive) to put a hoop around");

  expect(briefGlossFor(persian, {
    entries: { steingass: [{ head: "رستم", sections: [{ text: "Rustam, hero; also <i>rustami dastān</i>." }] }] },
  })).toBe("Rustam, hero; also rustami dastān");

  expect(briefGlossFor(chinese, {
    entries: { kyoto: [{ head: "學", sections: [{ senses: [{ gloss: 'study <span class="gloss-count">×85</span>' }] }] }] },
  })).toBe("study");

  expect(briefGlossFor(greek, undefined)).toBe("");
});

test("briefGlossFor does not pull italicized terms out of names entries as the head gloss", () => {
  expect(briefGlossFor(sanskrit, {
    entries: {
      names: [{ head: "Agni", sections: [{ senses: [{ gloss: "<p>God of fire and the sacrificial hearth, priest (<i>hotṛ</i>) and messenger.</p>" }] }] }],
    },
  }, { lemma: "agni", morph: "NOUN" })).toBe("God of fire and the sacrificial hearth, priest (hotṛ) and messenger");

  expect(briefGlossFor(sanskrit, {
    entries: {
      names: [{ head: "Indra", sections: [{ senses: [{ gloss: "<p>Warrior king, wielder of the thunderbolt (<i>vajra</i>).</p>" }] }] }],
    },
  }, { lemma: "indra", morph: "NOUN" })).toBe("Warrior king, wielder of the thunderbolt (vajra)");
});

test("briefGlossFor takes a Lewis & Short entry's first translation, not the inflection notes in its italics", () => {
  const lewisShort = (senses: { marker?: string; gloss: string }[], classes?: string[]): DictHit => ({
    entries: { "lewis-short": [{ head: "x", sections: [{ ...(classes ? { classes } : {}), senses }] }] },
  });
  // deus: the first italics are the forms of the vocative and plural; the translation follows them.
  expect(briefGlossFor(pack, lewisShort([{
    marker: "I.", gloss: "<i>voc. sing.</i> deus, Vulg. Psa. 22, 3 al.; <i>nom. plur.</i> is di and dei: <i>a god, a deity</i>, Cic. N. D. 1, 22",
  }]))).toBe("a god, a deity");
  // fero: class-tagged like Wiktionary's, but its translations are italic.
  expect(briefGlossFor(pack, lewisShort([{
    marker: "I.", gloss: "<i>tempp. perff.</i>: tetuli, Plaut. Am. 2, 2, 84; <i>Supine</i>, <i>to bear</i>, <i>carry</i>, <i>bring.</i>",
  }], ["VERB"]), { morph: "VERB" })).toBe("to bear, carry, bring");
  // audācia: a Latin word divides the two italic phrases of one translation.
  expect(briefGlossFor(pack, lewisShort([{
    marker: "I.", gloss: "<i>the quality of being</i> audax, <i>boldness</i>, in a good, but oftener in a bad sense (syn.: fortitudo)",
  }], ["NOUN"]), { morph: "NOUN" })).toBe("the quality of being audax, boldness");
  // The tag spacing does not leave a space before the comma.
  expect(briefGlossFor(pack, { entries: { wikt: [{ head: "x", sections: [{ classes: ["NOUN"], senses: [{ gloss: "<b>a</b> master , possessor , ruler" }] }] }] } },
    { morph: "NOUN" })).toBe("a master, possessor, ruler");
});

test("briefGlossFor takes no Latin form that Lewis & Short cites in italics, and a short English translation", () => {
  const lewisShort = (head: string, senses: { marker?: string; gloss: string }[], classes?: string[]): DictHit => ({
    entries: { "lewis-short": [{ head, sections: [{ ...(classes ? { classes } : {}), senses }] }] },
  });
  // ab: the first sense lists the spellings and cites "afuolunt" in a parenthesis; the translation is in the second sense.
  expect(briefGlossFor(pack, lewisShort("ăb", [
    {
      marker: "I.",
      gloss: "<i>ap</i>, <i>af</i>, <i>ab</i> (av), <i>au-</i>, ā, <i>ă; aps</i>, <i>abs</i>, <i>as-</i>. The oldest form, <i>ap</i>, is proved by the MSS.: "
        + "AF SOLO, ib. 589 (<i>afuolunt</i>=avolant, Paul. ex Fest. p. 26 Müll., is one of the glosses)",
    },
    { gloss: "In space, and," },
    { marker: "II.", gloss: "Fig., in time and other relations, in which departure is included; Engl. <i>from</i>, <i>away from</i>, <i>out of; down from; since</i>, <i>after; by</i>, etc." },
  ], ["ADP"]), { morph: "ADP" })).toBe("from, away from, out of; down from; since, after; by");
  // With no translation in the entry there is no gloss, not a cited form.
  expect(briefGlossFor(pack, lewisShort("ăb", [{ marker: "I.", gloss: "<i>ap</i>, <i>af</i>, <i>ab</i>, <i>au-</i>: (<i>afuolunt</i>=avolant, Paul. ex Fest.)" }]))).toBe("");
  // gaudimonium: a translation of three letters.
  expect(briefGlossFor(pack, lewisShort("gaudĭmōnĭum", [{ marker: "I.", gloss: "ī, n. gaudeo, <i>joy</i>, Cic. Fin. 1, 2" }]))).toBe("joy");
});

test("briefGlossFor goes on to the next real sense or dictionary when an entry opens with a note or a cross-reference", () => {
  const wikt = { head: "fīō", sections: [{ classes: ["VERB"], senses: [{ gloss: "to become, be made" }] }] };
  // fio: Lewis & Short only sends the reader to facio; Wiktionary has the meaning.
  expect(briefGlossFor(pack, { entries: {
    "lewis-short": [{ head: "fīo", sections: [{ senses: [{ marker: "I.", gloss: "v. facio <i>init.</i>" }] }] }],
    wikt: [wikt],
  } }, { morph: "VERB" })).toBe("to become, be made");
  // facio: the first sense is all forms, Wiktionary's first sense is a meaning, and that beats a later sense of Lewis & Short.
  expect(briefGlossFor(pack, { entries: {
    "lewis-short": [{ head: "făcĭo", sections: [{ classes: ["VERB"], senses: [
      { marker: "I.", gloss: "<i>pass.</i>: fīo, factus; <i>imper.</i> fac; <i>init.</i>" },
      { marker: "A.", gloss: "<i>to compose</i>, <i>celebrate</i>" },
    ] }] }],
    wikt: [{ head: "faciō", sections: [{ classes: ["VERB"], senses: [{ gloss: "to do, make" }] }] }],
  } }, { morph: "VERB" })).toBe("to do, make");
  // Without another dictionary it is the entry's first numbered sense that has a translation; unnumbered lines are not read.
  expect(briefGlossFor(pack, { entries: { "lewis-short": [{ head: "făcĭo", sections: [{ classes: ["VERB"], senses: [
    { marker: "I.", gloss: "<i>pass.</i>: fīo, factus; <i>init.</i>" },
    { gloss: "<i>with acc.</i>: ut faber aedificat, <i>to build</i>" },
    { marker: "A.", gloss: "<i>to make</i>, <i>do</i>" },
  ] }] }] } }, { morph: "VERB" })).toBe("to make, do");
  // Nothing but notes and cross-references: no gloss at all.
  expect(briefGlossFor(pack, { entries: { "lewis-short": [{ head: "ămīcē", sections: [{ senses: [{ marker: "I.", gloss: "<i>fin.</i>" }] }] }] } })).toBe("");
});

test("briefGlossFor ranks Lewis & Short's articles by headword, class and length, since its long entries have no class", () => {
  const latin = { ...pack, glosses: undefined };
  // populus: the poplar is classed as a noun; the people's entry is the long one, and so has no class.
  expect(briefGlossFor(latin, { entries: { "lewis-short": [
    { head: "pōpŭlus", sections: [{ classes: ["NOUN"], senses: [{ marker: "I.", gloss: "<i>a poplar</i>, <i>poplar-tree</i>, Plin. 16, 23, 35" }] }] },
    { head: "pŏpŭlus", sections: [{ senses: [
      { marker: "I.", gloss: "(contr. POPLVS, Inscr. Column. Rostr.), i, m., <i>a people</i>, <i>the people</i>, a political community" },
      { marker: "II.", gloss: "<i>a multitude</i>, <i>host</i>, <i>crowd</i>" },
    ] }] },
  ] } }, { lemma: "populus", morph: "NOUN Case=Nom|Number=Sing" })).toBe("a people, the people");
  // os: an entry filed under a form it names ("pyxăcanthus or -os") is not the lemma's.
  expect(briefGlossFor(latin, { entries: { "lewis-short": [
    { head: "pyxăcanthus", sections: [{ classes: ["NOUN"], senses: [{ marker: "I.", gloss: "<i>a plant</i>, <i>boxthorn</i>, Plin. 12, 7, 15" }] }] },
    { head: "ōs", sections: [{ senses: [{ marker: "I.", gloss: "(no <i>gen. plur.</i>), n., <i>the mouth</i>: quam tibi ex ore orationem dedi" }] }] },
  ] } }, { lemma: "os", morph: "NOUN" })).toBe("the mouth");

  // opus: the work's entry opens with a label and the town's with a tidy sense, so Wiktionary speaks before the town.
  const lewisShort = [
    { head: "ŏpus", sections: [{ classes: ["NOUN"], senses: [{ marker: "I.", gloss: "Lit." }, { marker: "A.", gloss: "<i>work</i>, <i>labor</i>: opus facere" }] }] },
    { head: "Ŏpūs", sections: [{ classes: ["PROPN"], senses: [{ marker: "I.", gloss: "<i>a town of Locris</i>, <i>in Greece</i>, Liv. 28, 7" }] }] },
  ];
  const opus: DictHit = { entries: {
    "lewis-short": lewisShort,
    wikt: [
      { head: "opus", sections: [{ classes: ["NOUN"], senses: [{ gloss: "work, labor, accomplishment" }] }] },
      { head: "Opūs", sections: [{ classes: ["PROPN"], senses: [{ gloss: "the capital city of the Locri" }] }] },
    ],
  } };
  expect(briefGlossFor(latin, opus, { lemma: "opus", morph: "NOUN" })).toBe("work, labor, accomplishment");
  // Alone, the work's later sense still comes before the town.
  expect(briefGlossFor(latin, { entries: { "lewis-short": lewisShort } }, { lemma: "opus", morph: "NOUN" })).toBe("work, labor");
  // The town is still the proper noun's entry.
  expect(briefGlossFor(latin, { entries: { "lewis-short": lewisShort } }, { lemma: "Opus", morph: "PROPN" })).toBe("a town of Locris, in Greece");
});

test("briefGlossFor reads one Lewis & Short article before its others: the first that states a meaning", () => {
  const latin = { ...pack, glosses: undefined };
  // Moyses: the headword's own entry only sends the reader to Moses, whose entry the record also holds.
  expect(briefGlossFor(latin, { entries: {
    "lewis-short": [
      { head: "Moyses", sections: [{ senses: [{ marker: "I.", gloss: "v. Moses." }] }] },
      { head: "Mōses", sections: [{ classes: ["PROPN"], senses: [{ marker: "I.", gloss: "(in Vulg. nom. semper Moyses), = Μωσῆς, <i>Moses</i>: Juv. 14, 102" }] }] },
    ],
  } }, { lemma: "Moyses", morph: "PROPN" })).toBe("Moses");
  // magis: the adverb's entry only refers to magnus, and the platter is a noun, so Wiktionary's adverb comes before it.
  expect(briefGlossFor(latin, { entries: {
    "lewis-short": [
      { head: "magis", sections: [{ classes: ["ADV"], senses: [{ marker: "I.", gloss: "adv., v. magnus <i>fin.</i>" }] }] },
      { head: "măgis", sections: [{ classes: ["NOUN"], senses: [{ marker: "I.", gloss: "<i>A dish</i>, <i>platter</i>, <i>plate</i>, Varr. L. L. 5, § 120" }] }] },
    ],
    wikt: [{ head: "magis", sections: [{ classes: ["ADV"], senses: [{ gloss: "more, to a greater extent" }] }] }],
  } }, { lemma: "magis", morph: "ADV" })).toBe("more, to a greater extent");
  // an: the tagger's adverb is the dictionary's conjunction, and the suffix has no class: the lemma's own entry stays first.
  expect(briefGlossFor(latin, { entries: {
    "lewis-short": [
      { head: "-ăn", sections: [{ senses: [{ marker: "I.", gloss: "This word appears in forsan, forsitan" }] }] },
      { head: "ăn", sections: [{ classes: ["CCONJ", "SCONJ"], senses: [{ marker: "I.", gloss: "<i>conj.</i>, <i>or</i>, <i>or whether</i>: it introduces the second part of a question" }] }] },
    ],
  } }, { lemma: "an", morph: "ADV" })).toBe("or, or whether");
});

test("briefGlossFor skips a Greek cross-reference and a grammar label, as the Words list does", () => {
  // ἐρίζω: Autenrieth only sends the reader to ἐριδαίνω.
  expect(briefGlossFor(greek, { entries: {
    autenrieth: [{ head: "ἐρίζω", sections: [{ senses: [{ gloss: "= ἐριδαίνω, θ 225, Il. 5.172." }] }] }],
    "middle-liddell": [{ head: "ἐρίζω", sections: [{ senses: [{ marker: "I.", gloss: "<i>to strive, wrangle, quarrel</i>, τινί <i>with</i> one, Hom." }] }] }],
  } })).toBe("to strive, wrangle, quarrel");
  // ᾍδης: LSJ opens with the genitive's ending in italics.
  expect(briefGlossFor(greek, { entries: { lsj: [{ head: "Ἅιδης", sections: [{ senses: [
    { marker: "A.", gloss: "<i>ao</i>" },
    { marker: "2.", gloss: "<i>place of departed spirits</i>, first in Il. 23.244" },
  ] }] }] } })).toBe("place of departed spirits");
  expect(briefGlossFor(greek, { entries: { autenrieth: [{ head: "Πηληιάδης", sections: [{ senses: [{ gloss: "see Πηλείδης." }] }] }] } })).toBe("");
  // Autenrieth prints the translation with its full stop inside the italics.
  expect(briefGlossFor(greek, { entries: { autenrieth: [{ head: "κριός", sections: [{ senses: [{ gloss: "<i>ram.</i> (Od.)" }] }] }] } })).toBe("ram");
});

test("briefGlossFor never offers a page number or a dictionary's own abbreviations as the gloss", () => {
  // Kriemhilt: Wright's entry is a page number of the Primer; Wiktionary's name entry is the meaning.
  const kriemhilt = { head: "Kriemhilt", sections: [{ senses: [{ gloss: "54." }] }] };
  expect(briefGlossFor(middleHighGerman, { entries: { wright: [kriemhilt] } }, { lemma: "Kriemhilt" })).toBe("");
  expect(briefGlossFor(middleHighGerman, { entries: {
    wright: [kriemhilt],
    wikt: [{ head: "Kriemhilt", sections: [{ classes: ["PROPN"], senses: [{ gloss: "a female given name" }] }] }],
  } }, { lemma: "Kriemhilt" })).toBe("a female given name");
  // Wright prints plain glosses and labels them in italics with its own abbreviations ("cj.", "av.").
  expect(briefGlossFor(middleHighGerman, { entries: { wright: [{ head: "aber", sections: [{ senses: [{ gloss: "and <i>cj.</i> again, once more, but" }] }] }] } }))
    .toBe("again, once more, but");
  expect(briefGlossFor(middleHighGerman, { entries: { wright: [{ head: "wint", sections: [{ senses: [{ gloss: "wind." }] }] }] } })).toBe("wind");
  // A number is the meaning of a numeral only.
  const thousand: DictHit = { entries: { bdb: [{ head: "אֶלֶף", sections: [{ senses: [{ gloss: "1,000" }] }] }] } };
  expect(briefGlossFor(hebrew, thousand, { morph: "NUM" })).toBe("1,000");
  expect(briefGlossFor(hebrew, thousand, { morph: "NOUN" })).toBe("");
});

test("a checked gloss that names no works holds in every work, for its own class only", () => {
  const hit: DictHit = { entries: {
    glossary: [{ head: "ὅς", sections: [{ classes: ["PRON"], senses: [{ gloss: "who, which" }] }] }],
    "middle-liddell": [{ head: "ὅς", sections: [{ senses: [{ gloss: "<i>his</i>" }] }] }],
  } };
  expect(briefGlossFor(greek, hit, { lemma: "ὅς", morph: "PRON", work: "iliad-1" })).toBe("who, which");
  expect(briefGlossFor(greek, hit, { lemma: "ὅς", morph: "DET", work: "iliad-1" })).toBe("his");
  hit.entries.glossary![0]!.works = ["odyssey-1"];
  expect(briefGlossFor(greek, hit, { lemma: "ὅς", morph: "PRON", work: "iliad-1" })).toBe("his");
});

test("briefGlossFor takes the language's own gloss of a word in its class before any dictionary", () => {
  const latinish = { ...pack, glosses: { "vel CCONJ": "or" } };
  const hit: DictHit = { entries: { wikt: [{ head: "vel", sections: [{ senses: [{ gloss: "even" }] }] }] } };
  expect(briefGlossFor(latinish, hit, { lemma: "vel", morph: "CCONJ" })).toBe("or");
  expect(briefGlossFor(latinish, hit, { lemma: "vel", morph: "ADV" })).toBe("even");
});

test("a dictionary written for some collections speaks elsewhere only for a word no other dictionary has", () => {
  const scoped = {
    ...pack,
    dictionaries: pack.dictionaries.map((d) => (d.id === "frieze" ? { ...d, collections: ["vergil"] } : { ...d, collections: undefined })),
  };
  const frieze = [{ head: "ratiō", sections: [{ senses: [{ gloss: "a plan (Vergil)" }] }] }];
  const both: DictHit = { entries: { frieze, wikt: [{ head: "ratio", sections: [{ senses: [{ gloss: "reason" }] }] }] } };
  expect(briefGlossFor(scoped, both, { lemma: "ratio", collection: "cicero" })).toBe("reason");
  expect(dictionaryHtmlFor(scoped, both, { lemma: "ratio", collection: "cicero" })).not.toContain("a plan (Vergil)");
  expect(dictionaryHtmlFor(scoped, both, { lemma: "ratio", collection: "vergil" })).toContain("a plan (Vergil)");
  expect(briefGlossFor(scoped, { entries: { frieze } }, { lemma: "ratio", collection: "cicero" })).toBe("a plan (Vergil)");
});

test("briefGlossFor and dictionaryHtmlFor rank Persian glossary, Wiktionary, POS fits, and alef-madda", () => {
  // Reading glossary leads when present, followed by Wiktionary, then Steingass (matching Arabic).
  expect(briefGlossFor({ ...persian, glosses: undefined }, {
    entries: {
      steingass: [{ head: "دار", sections: [{ text: "A house, dwelling." }] }],
      wikt: [{ head: "دار", sections: [{ classes: ["NOUN"], senses: [{ gloss: "tree" }] }] }],
      glossary: [{ head: "دار", sections: [{ senses: [{ gloss: "gallows" }] }] }],
    },
  }, { lemma: "دار", morph: "NOUN" })).toBe("gallows");

  // POS-fitting article wins over an earlier unrelated homograph or affix article.
  expect(briefGlossFor(persian, {
    entries: {
      steingass: [
        { head: "آز", sections: [{ text: "Desire, love, passion." }] },
        { head: "از", sections: [{ text: "From; of." }] },
      ],
      wikt: [
        { head: "آز", sections: [{ classes: ["NOUN"], senses: [{ gloss: "greed, avidity" }] }] },
        { head: "از", sections: [{ classes: ["ADP"], senses: [{ gloss: "of, from" }] }] },
      ],
    },
  }, { lemma: "از", morph: "ADP" })).toBe("of, from");

  // POS match beats literal vowel-mark equality (نَه ADV "not" over نه NUM "nine").
  expect(briefGlossFor(persian, {
    entries: {
      wikt: [
        { head: "نَه", sections: [{ classes: ["ADV"], senses: [{ gloss: "not" }] }] },
        { head: "نه", sections: [{ classes: ["NUM"], senses: [{ gloss: "nine" }] }] },
      ],
    },
  }, { lemma: "نه", morph: "ADV" })).toBe("not");

  // When POS ties (or is absent, as in Steingass), Persian matches آ vs. ا spelling.
  expect(briefGlossFor(persian, {
    entries: {
      wikt: [
        { head: "آبرو", sections: [{ classes: ["NOUN"], senses: [{ gloss: "face" }] }] },
        { head: "ابرو", sections: [{ classes: ["NOUN"], senses: [{ gloss: "eyebrow" }] }] },
      ],
    },
  }, { lemma: "ابرو", morph: "NOUN" })).toBe("eyebrow");

  expect(briefGlossFor(persian, {
    entries: {
      steingass: [
        { head: "آگر", sections: [{ text: "The buttocks." }] },
        { head: "اگر", sections: [{ text: "If; although." }] },
      ],
    },
  }, { lemma: "اگر", morph: "SCONJ" })).toBe("If; although");

  // Same-POS tie without a literal match preserves source order for other scripts (e.g., Latin macrons).
  expect(briefGlossFor(pack, {
    entries: {
      wikt: [
        { head: "dē", sections: [{ classes: ["ADP"], senses: [{ gloss: "of; concerning" }] }] },
        { head: "de", sections: [{ classes: ["ADP"], senses: [{ gloss: "on this side" }] }] },
      ],
    },
  }, { lemma: "de", morph: "ADP" })).toBe("of; concerning");

  // Persian compound parts prefer Wiktionary when present, fall back to Steingass, and skip corpus-only titles.
  const html = dictionaryHtmlFor(persian, { entries: {}, parts: ["تیره", "بیکلاه", "ناشناس"] }, {
    parts: new Map<string, DictHit>([
      ["تیره", { entries: { wikt: [{ head: "تیره", sections: [{ senses: [{ gloss: "dark; dim" }] }] }] } }],
      ["بیکلاه", { entries: { steingass: [{ head: "بی", sections: [{ text: "Without." }] }] } }],
    ]),
  });
  expect(html).toContain('<p class="compound-part"><b lang="fa" dir="rtl">تیره</b> — dark; dim</p>');
  expect(html).toContain('<details class="compound-part"><summary><b lang="fa" dir="rtl">بیکلاه</b></summary>');
  expect(html).toContain("No Wiktionary entry found.");
});

test("entriesHtml folds mismatched-class sibling articles while leaving unclassed articles open", () => {
  const biHtml = dictionaryHtmlFor(arabic, {
    entries: {
      wikt: [
        { head: "بِـ", sections: [{ label: "<i>preposition</i> ", classes: ["ADP"], senses: [{ gloss: "with, by" }] }] },
        { head: "بَاب", sections: [{ label: "<i>noun</i> ", classes: ["NOUN"], senses: [{ gloss: "door, gate" }] }] },
      ],
    },
  }, { lemma: "بِ", morph: "ADP" });
  expect(biHtml).toContain('<article class="dict-article"><b class="entry-headword" lang="ar" dir="rtl" data-entry-ui>بِـ</b>');
  expect(biHtml).toContain(
    '<details class="dict-article other-homograph"><summary data-entry-ui><b lang="ar" dir="rtl">بَاب</b> <i>noun</i> <span class="homograph-gloss">door, gate</span></summary>',
  );

  // Fitting sibling precedes a collapsed non-matching sibling (e.g. Persian از ADP before آز NOUN).
  const azHtml = dictionaryHtmlFor(persian, {
    entries: {
      wikt: [
        { head: "آز", sections: [{ label: "<i>noun</i> ", classes: ["NOUN"], senses: [{ gloss: "greed, avidity" }] }] },
        { head: "از", sections: [{ label: "<i>preposition</i> ", classes: ["ADP"], senses: [{ gloss: "of, from" }] }] },
      ],
    },
  }, { lemma: "از", morph: "ADP" });
  const azPos = azHtml.indexOf('<article class="dict-article"><b class="entry-headword" lang="fa" dir="rtl" data-entry-ui>از</b>');
  const foldedPos = azHtml.indexOf('<details class="dict-article other-homograph">');
  expect(azPos).toBeGreaterThan(-1);
  expect(foldedPos).toBeGreaterThan(azPos);

  // Unclassed articles (e.g. Steingass or Lewis & Short tōtus beside classed tŏtus) never collapse.
  const totusHtml = dictionaryHtmlFor(pack, {
    entries: {
      "lewis-short": [
        { head: "tōtus", sections: [{ text: "<i>all, whole</i>" }] },
        { head: "tŏtus", sections: [{ classes: ["ADJ", "DET"], text: "<i>so many</i>" }] },
      ],
    },
  }, { lemma: "totus", morph: "DET" });
  expect(totusHtml).not.toContain("other-homograph");
  expect(totusHtml).toContain("tōtus");
  expect(totusHtml).toContain("tŏtus");
});
