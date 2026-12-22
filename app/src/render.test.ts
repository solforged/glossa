import { describe, expect, it } from "bun:test";
import { pack as araPack } from "../../packs/ara/index";
import { pack as fasPack } from "../../packs/fas/index";
import { pack as grcPack } from "../../packs/grc/index";
import { pack as lzhPack } from "../../packs/lzh/index";
import type { DictHit } from "../../src/lib/dict";
import type { PackedSiteMeta } from "../../src/lib/pack-codec";
import type { Paradigm } from "../../src/lib/paradigm";
import type { AnalysisSummary, DecodedRow } from "./protocol";
import {
  applyReadingAid,
  formatDueDate,
  formatReadingHtml,
  isRowVocalized,
  originalTokenText,
  renderGrammarActionLinks,
  renderLemmaReadingHtml,
  renderOutlineItems,
  renderRowHtml,
  renderRowTranslation,
  renderWordPanelBody,
  resolveTokenAid,
  sectionLabel,
} from "./render";
import { VOCAB_LEARNING, VOCAB_NEW } from "./study";

const BASE_SITE: PackedSiteMeta = {
  id: "test",
  name: "Test",
  shortName: "Test",
  eyebrow: "",
  lede: "",
  credits: "",
  corpus: "",
  searchHint: "",
  searchPlaceholder: "",
  countNote: "",
  collections: [],
  groups: [],
  sides: [
    { id: "src", role: "source", label: "Source" },
    { id: "en", role: "translation", label: "English", lang: "en" },
  ],
  sourceNotes: { e: "", a: "", w: "", n: "" },
};

const analysis = (overrides: Partial<AnalysisSummary> & Pick<AnalysisSummary, "id" | "lemma">): AnalysisSummary => ({
  lemmaId: overrides.id,
  homograph: "",
  morph: "NOUN",
  src: "e",
  seg: null,
  count: 1,
  ...overrides,
});

describe("aligned row pair indexing", () => {
  it("stamps sequential --pair indices on 1-to-1 stanza/prose aligned rows", () => {
    const row: DecodedRow = {
      id: 1,
      ord: 0,
      cite: "1",
      continues: false,
      sourceUnits: [{ kind: "stanza", lines: [[["子", [1]], ["曰", [2]]], [["有", [3]]]] }],
      translationSides: [[{ kind: "prose", lines: ["The Master said."] }, { kind: "prose", lines: ["Is it not pleasant?"] }]],
    };
    const html = renderRowHtml(row, BASE_SITE, lzhPack, ["src", "en"], {}, {}, false, {
      levels: [],
      sources: {},
    });
    expect(html).toContain('class="row aligned"');
    expect(html).toContain('style="--pairs: 2"');
    expect(html).toContain('<div class="l" style="--pair:1">');
    expect(html).toContain('<div class="l" style="--pair:2">');
    expect(html).toContain('<p class="prose" style="--pair:1">The Master said.</p>');
    expect(html).toContain('<p class="prose" style="--pair:2">Is it not pleasant?</p>');
  });
});

describe("section rows cited by a slug", () => {
  const head = (cite: string, text: string): DecodedRow => ({
    id: 1,
    ord: 0,
    cite,
    continues: false,
    sourceUnits: [{ kind: "head", lines: [[["Prolog", [1]], " ", text]] }],
    translationSides: [[{ kind: "head", lines: ["Prologue in Heaven"] }]],
  });

  it("names the section by its heading in the gutter and keeps the full label in the title", () => {
    const row = head("prolog", "im Himmel");
    expect(sectionLabel(row)).toBe("Prolog im Himmel");
    const html = renderRowHtml(row, BASE_SITE, lzhPack, ["src"], {}, {}, false, { levels: [], sources: {} });
    expect(html).toContain('<a class="cite is-label" href="#" data-cite-copy="prolog" title="Copy link to Prolog im Himmel">Prolog im Himmel</a>');
    expect(html).toContain('data-cite-label="Prolog im Himmel"');
  });

  it("falls back to the translation heading and leaves numbered rows alone", () => {
    expect(sectionLabel({ ...head("h-1", ""), sourceUnits: [] })).toBe("Prologue in Heaven");
    expect(sectionLabel(head("1.742", "x"))).toBeUndefined();
    expect(sectionLabel(head("t", "x"))).toBeUndefined();
    const html = renderRowHtml(head("1.742", "x"), BASE_SITE, lzhPack, ["src"], {}, {}, false, { levels: [], sources: {} });
    expect(html).toContain('<a class="cite" href="#" data-cite-copy="1.742" title="Copy link to passage 1.742">1.742</a>');
  });
});

describe("formatReadingHtml and lemma reading transliteration", () => {
  it("wraps Arabic root runs with lang and dir=rtl", () => {
    expect(formatReadingHtml("root ع.ب.د", araPack, true)).toBe('root <span lang="ar" dir="rtl">ع.ب.د</span>');
    expect(formatReadingHtml("xué (MC haewk)", lzhPack, false)).toBe("xué (MC haewk)");
  });

  it("combines Arabic lemma transliteration with formatted root metadata", () => {
    const hit: DictHit = { entries: {}, reading: "root ع.ب.د" };
    const html = renderLemmaReadingHtml(araPack, "عَبْد", hit, true);
    expect(html).toContain('<span class="translit" dir="ltr">ʿabd</span>');
    expect(html).toContain('root <span lang="ar" dir="rtl">ع.ب.د</span>');
  });

  it("omits transliteration for unvocalized Arabic lemmas", () => {
    expect(renderLemmaReadingHtml(araPack, "كتاب", undefined, true)).toBe("");
  });

  it("extracts Steingass Persian reading preferring the alif-madda-preserving match", () => {
    const hit: DictHit = {
      entries: {
        steingass: [
          { head: "آگر", sections: [{ grammar: "<i>āgar, āgir</i>", text: "First." }] },
          { head: "اگر", sections: [{ grammar: "<i>agar</i>", text: "If." }] },
        ],
      },
    };
    expect(fasPack.readingAid?.extractReading?.(hit, "اگر")).toBe("agar");
    expect(fasPack.readingAid?.extractReading?.(hit, "آگر")).toBe("āgar, āgir");
    expect(renderLemmaReadingHtml(fasPack, "اگر", hit, true)).toBe('<span class="reading translit" dir="ltr">agar</span>');
  });

  it("prefers exact-madda match when Steingass uses tāʾ marbūṭa or falls back when absent", () => {
    const asuda: DictHit = {
      entries: {
        steingass: [
          { head: "آسودة", sections: [{ grammar: "<i>āsūda</i>", text: "At rest." }] },
          { head: "اسوده", sections: [{ grammar: "<i>usūda</i>", text: "Other." }] },
        ],
      },
    };
    expect(fasPack.readingAid?.extractReading?.(asuda, "آسوده")).toBe("āsūda");
    const awardan: DictHit = {
      entries: {
        steingass: [{ head: "اوردن", sections: [{ grammar: "<i>āwardan</i>", text: "To bring." }] }],
      },
    };
    expect(fasPack.readingAid?.extractReading?.(awardan, "آوردن")).toBe("āwardan");
  });

  it("keeps the fitting gloss, collection, and saved notes with the right homograph", () => {
    const html = renderWordPanelBody({
      readerId: "persian",
      collectionId: "poems",
      workSlug: "ghazal",
      cite: "4",
      tokIdx: 0,
      word: "از",
      site: BASE_SITE,
      pack: fasPack,
      analyses: [
        analysis({ id: 1, lemma: "از", homograph: "1", morph: "ADP", src: "a" }),
        analysis({ id: 2, lemma: "از", homograph: "2", morph: "ADP", src: "a" }),
      ],
      dicts: {
        "از": { entries: { wikt: [
          { head: "آز", sections: [{ classes: ["NOUN"], senses: [{ gloss: "greed" }] }] },
          { head: "از", sections: [{ classes: ["ADP"], senses: [{ gloss: "of, from" }] }] },
        ] } },
      },
      partDicts: {},
      paradigms: {},
      vocab: {},
      cards: [{
        id: 81, lang: "fa", lemma: "از", homograph: "2", corpusId: "persian", workSlug: "ghazal", cite: "4", tokIdx: 0,
        kind: "word", morphUd: "ADP", userNote: "first <note>\nsecond", dueAt: 1, stability: null, difficulty: null,
        reviewedAt: null, createdAt: 1, quote: null, placed: true,
      }],
    });
    const [first, second] = html.split('<div class="an"').slice(1);
    expect(first).toContain('<span class="wp-gloss" lang="en">of, from</span>');
    expect(first).toContain('class="dict-article other-homograph"');
    expect(first).not.toContain("Edit note");
    expect(second).toContain('#/persian/lemma/2?collection=poems');
    expect(second).toContain("Edit note");
    expect(second).toContain("first &lt;note&gt;…");
    expect(second).not.toContain("<note>");
  });

  it("renders Arabic segment and sandhi-strip transliteration in the word panel", () => {
    const html = renderWordPanelBody({
      readerId: "arabic",
      workSlug: "book-one",
      cite: "1",
      tokIdx: 0,
      word: "والحضر",
      site: BASE_SITE,
      pack: araPack,
      analyses: [
        analysis({ id: 1, lemma: "وَ", morph: "CCONJ", seg: "وَ" }),
        analysis({ id: 2, lemma: "حَضَر", morph: "NOUN", seg: "الحَضَرِ" }),
      ],
      dicts: { "حَضَر": { entries: {}, reading: "root ح.ض.ر" } },
      partDicts: {},
      paradigms: {},
      vocab: {},
      cards: [],
    });
    expect(html).toContain('<span class="sandhi-translit" dir="ltr">wa + al-ḥaḍari</span>');
    expect(html).toContain('al-ḥaḍari');
    expect(html).toContain('root <span lang="ar" dir="rtl">ح.ض.ر</span>');
  });
});

describe("resolveTokenAid", () => {
  it("vocalizes and transliterates Arabic via segments and skips unvocalized tokens", () => {
    const segs = [
      analysis({ id: 1, lemma: "وَ", morph: "CCONJ", seg: "وَ" }),
      analysis({ id: 2, lemma: "عُمْران", seg: "العُمْرانِ" }),
    ];
    expect(resolveTokenAid("والعمران", segs, araPack, "off")).toEqual({ base: "والعمران" });
    expect(resolveTokenAid("والعمران", segs, araPack, "vowels")).toEqual({ base: "وَالعُمْرانِ" });
    expect(resolveTokenAid("والعمران", segs, araPack, "translit")).toEqual({ base: "وَالعُمْرانِ", ruby: "wa-l-ʿumrāni" });
    expect(resolveTokenAid("الكتاب", [], araPack, "translit")).toEqual({ base: "الكتاب" });
  });

  it("transliterates vocalized Persian and skips unvocalized content words or punctuation", () => {
    expect(resolveTokenAid("اَفگَنَد", [], fasPack, "translit")).toEqual({ base: "اَفگَنَد", ruby: "afganad" });
    expect(resolveTokenAid("کتاب", [], fasPack, "translit")).toEqual({ base: "کتاب" });
    expect(resolveTokenAid("،", [], fasPack, "translit")).toEqual({ base: "،" });
  });

  it("uses Classical Chinese analysis reading for pinyin ruby", () => {
    const an = [analysis({ id: 1, lemma: "學", morph: "VERB", reading: "xué" })];
    expect(resolveTokenAid("學", an, lzhPack, "translit")).toEqual({ base: "學", ruby: "xué" });
    expect(resolveTokenAid("學", [analysis({ id: 2, lemma: "學" })], lzhPack, "translit")).toEqual({ base: "學" });
  });
});

describe("applyReadingAid DOM round-trip", () => {
  it("replaces with <ruby><rb><rt dir=ltr aria-hidden=true> and restores original plain text", () => {
    type FakeEl = {
      nodeType: number;
      tagName: string;
      className: string;
      dataset: Record<string, string>;
      dir: string;
      attrs: Record<string, string>;
      text: string;
      parent: FakeEl | null;
      children: FakeEl[];
      readonly previousSibling: FakeEl | null;
      readonly firstElementChild: FakeEl | null;
      readonly lastElementChild: FakeEl | null;
      readonly childNodes: FakeEl[];
      readonly classList: { contains(c: string): boolean };
      textContent: string;
      setAttribute(k: string, v: string): void;
      append(...nodes: FakeEl[]): void;
      before(node: FakeEl): void;
      remove(): void;
      replaceChildren(...nodes: FakeEl[]): void;
      querySelectorAll(sel: string): FakeEl[];
    };
    const makeEl = (tag: string, text = "", dataset: Record<string, string> = {}, className = ""): FakeEl => {
      const el: FakeEl = {
        nodeType: 1,
        tagName: tag.toUpperCase(),
        className,
        dataset,
        dir: "",
        attrs: {},
        text,
        parent: null,
        children: [],
        get previousSibling() {
          if (!el.parent) return null;
          const idx = el.parent.children.indexOf(el);
          return idx > 0 ? el.parent.children[idx - 1]! : null;
        },
        get firstElementChild() { return el.children[0] ?? null; },
        get lastElementChild() { return el.children.at(-1) ?? null; },
        get childNodes() { return el.children; },
        classList: { contains: (c) => el.className.split(/\s+/).includes(c) },
        get textContent() { return el.children.length ? el.children.map((c) => c.textContent).join("") : el.text; },
        set textContent(v: string) { el.children = []; el.text = v; },
        setAttribute(k, v) { el.attrs[k] = v; },
        append(...nodes) { for (const n of nodes) { n.parent = el; el.children.push(n); } },
        before(node) {
          if (!el.parent) return;
          node.parent = el.parent;
          const idx = el.parent.children.indexOf(el);
          if (idx >= 0) el.parent.children.splice(idx, 0, node);
        },
        remove() {
          if (!el.parent) return;
          const idx = el.parent.children.indexOf(el);
          if (idx >= 0) el.parent.children.splice(idx, 1);
          el.parent = null;
        },
        replaceChildren(...nodes) { el.children = []; el.text = ""; el.append(...nodes); },
        querySelectorAll(sel) {
          const out: FakeEl[] = [];
          const walk = (n: FakeEl) => {
            if (sel === "wbr.ruby-wbr" && n.tagName === "WBR" && n.classList.contains("ruby-wbr")) out.push(n);
            else if (sel.includes(".w[data-a]") && n.classList.contains("w") && "a" in n.dataset) out.push(n);
            for (const c of n.children) walk(c);
          };
          walk(el);
          return out;
        },
      };
      return el;
    };
    const prevDoc = globalThis.document;
    (globalThis as unknown as { document: { createElement: (t: string) => FakeEl } }).document = {
      createElement: (t: string) => makeEl(t),
    };
    try {
      const word = makeEl("span", "والعمران", { a: "1 2" }, "w");
      const plain = makeEl("span", "مجهول", { a: "" }, "w");
      const scope = makeEl("div");
      const space = { ...makeEl("#text", " "), nodeType: 3 };
      scope.append(word, space, plain);
      const analyses = {
        1: analysis({ id: 1, lemma: "وَ", morph: "CCONJ", seg: "وَ" }),
        2: analysis({ id: 2, lemma: "عُمْران", seg: "العُمْرانِ" }),
      };

      applyReadingAid(scope as unknown as Element, araPack, "vowels", analyses);
      expect(word.textContent).toBe("وَالعُمْرانِ");
      expect(word.firstElementChild).toBeNull();
      expect(originalTokenText(word as unknown as Element)).toBe("والعمران");

      applyReadingAid(scope as unknown as Element, araPack, "translit", analyses);
      expect(word.firstElementChild?.tagName).toBe("RUBY");
      expect(word.firstElementChild?.firstElementChild?.tagName).toBe("RB");
      expect(word.firstElementChild?.firstElementChild?.textContent).toBe("وَالعُمْرانِ");
      expect(word.firstElementChild?.lastElementChild?.tagName).toBe("RT");
      expect(word.firstElementChild?.lastElementChild?.textContent).toBe("wa-l-ʿumrāni");
      expect(word.firstElementChild?.lastElementChild?.dir).toBe("ltr");
      expect(word.firstElementChild?.lastElementChild?.attrs["aria-hidden"]).toBe("true");
      expect(plain.firstElementChild).toBeNull();
      expect(plain.textContent).toBe("مجهول");
      expect(scope.children.filter((c) => c.tagName === "WBR").length).toBe(0);

      applyReadingAid(scope as unknown as Element, araPack, "off", analyses);
      expect(word.firstElementChild).toBeNull();
      expect(word.textContent).toBe("والعمران");

      // Adjacent whitespace-less CJK .w tokens get a single <wbr class="ruby-wbr"> between them, removed on off.
      const cjkScope = makeEl("div");
      const c1 = makeEl("span", "子", { a: "10" }, "w");
      const c2 = makeEl("span", "曰", { a: "11" }, "w");
      const c3 = makeEl("span", "。", {}, "");
      cjkScope.append(c1, c2, c3);
      const cjkAn = {
        10: analysis({ id: 10, lemma: "子", reading: "zǐ" }),
        11: analysis({ id: 11, lemma: "曰", reading: "yuē" }),
      };
      applyReadingAid(cjkScope as unknown as Element, lzhPack, "translit", cjkAn);
      applyReadingAid(cjkScope as unknown as Element, lzhPack, "translit", cjkAn);
      expect(cjkScope.children.map((c) => c.tagName)).toEqual(["SPAN", "WBR", "SPAN", "SPAN"]);
      applyReadingAid(cjkScope as unknown as Element, lzhPack, "off", cjkAn);
      expect(cjkScope.children.map((c) => c.tagName)).toEqual(["SPAN", "SPAN", "SPAN"]);

      // Unvocalized Persian/Arabic passages skip inline ruby so function/long-vowel words do not leak scattered glosses.
      const unvocScope = makeEl("div");
      const fasWords = ["و", "در", "بیت", "دار", "قصّه"].map((t, i) => makeEl("span", t, { a: String(i) }, "w"));
      for (const fw of fasWords) unvocScope.append(fw);
      expect(applyReadingAid(unvocScope as unknown as Element, fasPack, "translit", {})).toBe(0);
      expect(fasWords.every((fw) => fw.firstElementChild === null)).toBe(true);
      expect(isRowVocalized(unvocScope as unknown as Element, fasPack, {})).toBe(false);
      expect(isRowVocalized(scope as unknown as Element, araPack, analyses)).toBe(true);
      expect(isRowVocalized(cjkScope as unknown as Element, lzhPack, cjkAn)).toBe(true);
    } finally {
      (globalThis as unknown as { document: Document }).document = prevDoc;
    }
  });
});

describe("word panel Form card and reactive grammar links", () => {
  const dokeoPara: Paradigm = {
    lemma: "δοκέω",
    kind: "verb",
    cells: {
      "act|pres_ind_1sg": ["δοκέω", "δοκῶ"],
      "act|pres_ind_3sg": ["δοκεῖ"],
      "act|pres_opt_3sg": ["δοκοίη"],
      "act|fut_ind_1sg": ["δόξω"],
    },
    attested: { "act|pres_opt_3sg": { "δοκοίη": 2 } },
    source: "wiktionary",
  };

  it("places the Form card above dictionaries, collapses by default, auto-opens on Learning grammar, and avoids duplicate bottom blocks", () => {
    const baseInput = {
      readerId: "greek",
      collectionId: "plato",
      workSlug: "euthyphro",
      cite: "2b",
      tokIdx: 4,
      word: "δοκοίη",
      site: BASE_SITE,
      pack: grcPack,
      analyses: [
        analysis({ id: 1, lemma: "δοκέω", morph: "VERB Mood=Opt|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act" }),
      ],
      dicts: { "δοκέω": { entries: { lsj: [{ head: "δοκέω", sections: [{ senses: [{ gloss: "seem" }] }] }] } } },
      partDicts: {},
      paradigms: { "δοκέω": [dokeoPara] },
      vocab: {},
      cards: [],
    };

    const closed = renderWordPanelBody({ ...baseInput, grammar: {} });
    expect(closed).toContain('<details class="form-card"><summary>');
    expect(closed).toContain('data-toggle-form-card');
    expect(closed.indexOf('<details class="form-card"')).toBeLessThan(closed.indexOf('<div class="dict">'));
    expect(closed).toContain("Indicative vs. Optative");
    expect(closed).toContain("Full conjugation");
    expect(closed).toContain("#/greek/forms?f=Mood%3DOpt&work=euthyphro");
    expect(closed).toContain("#/words/grc/study?tab=parsing&ed=greek&g=Mood%3DOpt");
    expect(closed).toContain("#/words/grc/study?tab=paradigms&ed=greek&g=Mood%3DOpt");
    // Only one gchips block (inside the Form card) and no duplicate bottom block.
    expect(closed.match(/class="gchips"/g)?.length).toBe(1);

    const autoOpen = renderWordPanelBody({ ...baseInput, grammar: { "Mood=Opt": VOCAB_LEARNING } });
    expect(autoOpen).toContain('<details class="form-card" open>');
  });

  it("renders reactive Find and Drill links on non-Greek inflected packs without tables", () => {
    const html = renderWordPanelBody({
      readerId: "arabic",
      workSlug: "muqaddimah",
      cite: "1",
      tokIdx: 0,
      word: "كتب",
      site: BASE_SITE,
      pack: araPack,
      analyses: [
        analysis({ id: 1, lemma: "كَتَبَ", morph: "VERB Aspect=Perf|Gender=Masc|Mood=Ind|Number=Sing|Person=3|VerbForm=Fin|Voice=Act" }),
      ],
      dicts: {},
      partDicts: {},
      paradigms: {},
      vocab: {},
      cards: [],
      grammar: {},
    });
    expect(html).not.toContain('class="form-card"');
    expect(html).toContain("#/arabic/forms?f=Aspect%3DPerf&work=muqaddimah");
    expect(html).toContain("#/words/ara/study?tab=parsing&ed=arabic&g=Aspect%3DPerf");
    expect(html).not.toContain("tab=paradigms");
  });

  it("updates Find/Drill link targets to follow whichever chips are marked Learning", () => {
    const chips = [
      { key: "Aspect=|Tense=Past", label: "aorist" },
      { key: "Mood=Opt", label: "optative" },
      { key: "Voice=Act", label: "active" },
    ];
    const untouched = renderGrammarActionLinks(chips, {}, { readerId: "greek", packId: "grc", workSlug: "euthyphro", hasTables: true });
    expect(untouched).toContain("Find optative");
    const learningBoth = renderGrammarActionLinks(
      chips,
      { "Aspect=|Tense=Past": VOCAB_LEARNING, "Mood=Opt": VOCAB_LEARNING, "Voice=Act": VOCAB_NEW },
      { readerId: "greek", packId: "grc", workSlug: "euthyphro", hasTables: true },
    );
    expect(learningBoth).toContain("Find aorist + optative");
    expect(learningBoth).toContain("f=Aspect%3D%7CTense%3DPast&f=Mood%3DOpt&work=euthyphro");
  });
});

describe("word panel clicked reading", () => {
  it("highlights only the cells holding the written form when the analysis leaves a value open", () => {
    const current = (word: string, lemma: string, morph: string, kind: string, cells: Record<string, string[]>) => {
      const html = renderWordPanelBody({
        readerId: "greek-bible",
        collectionId: "septuagint",
        workSlug: "genesis",
        cite: "1.1",
        tokIdx: 0,
        word,
        site: BASE_SITE,
        pack: grcPack,
        analyses: [analysis({ id: 1, lemma, morph })],
        dicts: {},
        partDicts: {},
        paradigms: { [lemma]: [{ lemma, kind, cells, attested: {}, source: "wiktionary" }] },
        vocab: {},
        cards: [],
        grammar: {},
      });
      return [...new Set([...html.matchAll(/class="para-cell is-current[^"]*" data-cell="([^"]*)"/g)].map((m) => m[1]))];
    };

    expect(current("αὐτῆς", "αὐτός", "PRON Case=Gen|Number=Sing|PronType=Prs", "adj", {
      "pos|gsm": ["αὐτοῦ"],
      "pos|gsf": ["αὐτῆς"],
      "pos|gsn": ["αὐτοῦ"],
    })).toEqual(["pos|gsf"]);
    // The article a noun table prints does not hide the nominative.
    expect(current("κάμηλοι", "κάμηλος", "NOUN Case=Nom,Voc|Gender=Fem|Number=Plur", "noun", {
      "|np": ["αἱ κάμηλοι"],
      "|vp": ["κάμηλοι"],
    })).toEqual(["|np", "|vp"]);
  });
});

describe("formatDueDate", () => {
  const now = new Date(2026, 11, 21, 9).getTime();
  it("names the weekday, day and month, with the year only when it is not the current one", () => {
    expect(formatDueDate(new Date(2026, 11, 22, 0, 5).getTime(), now)).toBe("Tue 22 Dec");
    expect(formatDueDate(new Date(2027, 0, 3, 12).getTime(), now)).toBe("Sun 3 Jan 2027");
  });
});

describe("renderRowTranslation", () => {
  it("shows a line or two in place, with no disclosure", () => {
    const html = renderRowTranslation("In the beginning was the Word.", { cls: "sp-tr", ref: "Jn. 1.1" });
    expect(html).toBe('<p class="sp-tr">In the beginning was the Word.</p>');
  });

  it("puts a long passage behind a labeled disclosure with its units on separate lines and the cited passage named", () => {
    const text = `The wrath sing, goddess, of Peleus' son, Achilles. ${"Many woes. ".repeat(20)}\nWho then of the gods <b>brought</b> them?`;
    const html = renderRowTranslation(text, { cls: "passage-tr", ref: "Il. 1.1–32", id: "hl-tr-a", open: true });
    expect(html).toStartWith('<details class="row-tr passage-tr-box" id="hl-tr-a" open>');
    expect(html).toContain("<summary>Passage translation (<bdi>Il. 1.1–32</bdi>)</summary>");
    expect(html).toContain("Achilles. Many woes.");
    expect(html).toContain("<br>Who then of the gods &lt;b&gt;brought&lt;/b&gt; them?");
  });

  it("renders the stanza caesura as a line break and keeps even a short translation closed when asked", () => {
    const stanza = "There once grew up in Burgundy | a maid of noble birth,\nNor might there be a fairer | than she in all the earth:";
    const html = renderRowTranslation(stanza, { cls: "wb-tr-peek" });
    expect(html).not.toContain("|");
    expect(html).toContain("<summary>Passage translation</summary>");
    expect(html).toContain("There once grew up in Burgundy<br>a maid of noble birth,<br>Nor might there be a fairer<br>than she in all the earth:");
    const veiled = renderRowTranslation("Short.", { cls: "sp-tr", collapse: true });
    expect(veiled).toStartWith('<details class="row-tr sp-tr-box">');
  });
});

describe("reading rows as printed", () => {
  const annotated: DecodedRow = {
    id: 1,
    ord: 0,
    cite: "382.1",
    continues: false,
    sourceUnits: [{ kind: "prose", lines: [["Il s'évanouit d'effroi[5]."]] }],
    translationSides: [[
      // Page-wise numbering restarts inside the passage, and one note has no printed call.
      { kind: "prose", lines: ["Adule¹; regions² and the Persians¹, fright[5]."], notes: ["382-1", "382-2", "383-1", "michelet-5", "reader-2"] },
    ]],
  };
  const render = (ids: string[]) => renderRowHtml(annotated, BASE_SITE, lzhPack, ids, {}, {}, false, { levels: [], sources: {} });
  const calls = (html: string) => [...html.matchAll(/data-note="([^"]*)"(?: data-label="([^"]*)")?/g)].map((m) => [m[1], m[2]]);

  it("puts each note button at its printed call, in call order where a number repeats", () => {
    const html = render(["en"]);
    expect(calls(html)).toEqual([["382-1", "1"], ["382-2", "2"], ["383-1", "1"], ["michelet-5", "5"], ["reader-2", undefined]]);
    expect(html.replace(/<button[^>]*>[^<]*<\/button>/g, "*")).toContain("Adule*; regions* and the Persians*, fright*");
    // The note with no printed place stays on the line of the last word.
    expect(html).toContain('<span class="note-end">.<button class="note-btn" type="button" data-note="reader-2"></button></span>');
  });

  it("anchors the bracketed call of an original that prints it too", () => {
    const source = render(["src", "en"]).split('class="col translation"')[0]!;
    expect(calls(source)).toEqual([["michelet-5", "5"]]);
    expect(source).not.toContain("[5]");
  });

  it("keeps a space between the halves of a line in the translation", () => {
    const row: DecodedRow = {
      ...annotated,
      translationSides: [[{ kind: "stanza", lines: ["We of the Spear-Danes | in the days of yore"] }]],
    };
    const html = renderRowHtml(row, BASE_SITE, lzhPack, ["en"], {}, {}, false, { levels: [], sources: {} });
    expect(html.replace(/<[^>]+>/g, "")).toContain("We of the Spear-Danes in the days of yore");
  });
});

describe("renderOutlineItems", () => {
  const entry = (num: string, plain?: true) => ({ cite: num, ord: Number(num) || 0, num, text: num, ...(plain ? { plain } : {}) });
  const levels = [{ name: "Paragraph", list: true }];
  const links = (outline: ReturnType<typeof entry>[]) =>
    renderOutlineItems(outline, levels, (e, i) => `<a data-i="${i}">${e.text}</a>`);

  it("folds a run of paragraphs between headings into its range, keeping every entry and its index", () => {
    const html = links([{ ...entry("h"), num: "" }, entry("1", true), entry("2", true), { ...entry("h2"), num: "" }, entry("3", true)]);
    expect(html).toContain("1–2</span> 2 paragraphs</summary>");
    expect([...html.matchAll(/data-i="(\d)"/g)].map((m) => m[1])).toEqual(["0", "1", "2", "3", "4"]);
    expect(html.match(/<details>/g)).toHaveLength(1);
  });

  it("lists a work without headings flat", () => {
    expect(links([entry("1"), entry("2"), entry("3")])).not.toContain("<details>");
  });
});
