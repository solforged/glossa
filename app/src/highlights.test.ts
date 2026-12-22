import { describe, expect, test } from "bun:test";
import { pack as araPack } from "../../packs/ara/index";
import { pack as grcPack } from "../../packs/grc/index";
import { pack as itaPack } from "../../packs/ita/index";
import { pack as latPack } from "../../packs/lat/index";
import { pack as lzhPack } from "../../packs/lzh/index";
import { extractSpanExcerpt, rowLastLineCite, UNIT_SEP, type SpanExcerptRow } from "../../src/lib/pack-codec";
import {
  analyzeSpanStructure,
  formatSpanCite,
  nextHighlightReviewState,
  normalizeTags,
  notesMarkdown,
  parseTagsJson,
  tokenInSpan,
  type SpanTokenInput,
} from "./highlights";
import type { SpanBreakdownData } from "./protocol";
import { renderSpanBreakdownBody, renderWordPanelBody } from "./render";
import { summarizeReviewScope, VOCAB_KNOWN, VOCAB_LEARNING } from "./study";

function makeRow(cite: string, srcText: string, layoutJson: string | null = null, continues = false): SpanExcerptRow {
  const tokens: SpanExcerptRow["tokens"] = [];
  for (const m of srcText.matchAll(/[\p{L}\p{M}]+/gu)) {
    (tokens as { start: number; length: number; analyses: number[]; flags: number }[]).push({
      start: m.index!,
      length: m[0].length,
      analyses: [1],
      flags: 0,
    });
  }
  return { cite, srcText, layoutJson, continues, tokens };
}

describe("rowLastLineCite", () => {
  test("ends at the last numbered line of a verse row and is the row's own citation when no unit numbers its lines", () => {
    const iliadRow = JSON.stringify([[1, 32, undefined, 1]]);
    expect(rowLastLineCite("1.1", iliadRow)).toBe("1.32");
    expect(rowLastLineCite("1.33", JSON.stringify([[1, 35, undefined, 33]]))).toBe("1.67");
    expect(rowLastLineCite("7", JSON.stringify([[1, 4, undefined, 7]]))).toBe("10");
    expect(rowLastLineCite("1.1", JSON.stringify([[2, 1, "I"], [1, 3, undefined, 1], [0, 2]]))).toBe("1.3");
    expect(rowLastLineCite("1270a", JSON.stringify([[1, 2, undefined, 1273]]))).toBe("1270a");
    expect(rowLastLineCite("1.1", JSON.stringify([[0, 5]]))).toBe("1.1");
    expect(rowLastLineCite("1.1", null)).toBe("1.1");
  });
});

describe("extractSpanExcerpt", () => {
  test("extracts a single-row phrase with trimmed context and single citation", () => {
    const row = makeRow("1.1", "Gallia est omnis divisa in partes tres, quarum unam incolunt Belgae.");
    const ex = extractSpanExcerpt([row], 4, 6, 18);
    expect(ex).toEqual({
      cite: "1.1",
      before: "… est omnis divisa ",
      match: "in partes tres",
      after: ", quarum unam …",
    });
  });

  test("extracts a multi-line stichic span with line citation range", () => {
    const layout = JSON.stringify([[1, null, null, 1]]);
    const row = makeRow("1.1", "Arma virumque cano,\nTroiae qui primus ab oris", layout);
    const ex = extractSpanExcerpt([row], 2, 5);
    expect(ex).toEqual({
      cite: "1.1",
      endCite: "1.2",
      before: "Arma virumque ",
      match: "cano,\nTroiae qui primus",
      after: " ab oris",
    });
  });

  test("bridges consecutive rows and respects prose continuation", () => {
    const r1 = makeRow("24.1", "In quella parte del giovanetto anno");
    const r2 = makeRow("24.4", "che ’l sole i crin sotto l’Aquario tempra", null, false);
    const verse = extractSpanExcerpt([r1, r2], 4, 3);
    expect(verse).toEqual({
      cite: "24.1",
      endCite: "24.4",
      before: "In quella parte del ",
      match: "giovanetto anno\nche ’l sole i",
      after: " crin sotto l’Aquario tempra",
    });

    const p1 = makeRow("1", "First clause here");
    const p2 = makeRow("2", "continues into second", null, true);
    const prose = extractSpanExcerpt([p1, p2], 1, 1);
    expect(prose?.match).toBe("clause here continues into");

    const withUnit = makeRow("1", `Head${UNIT_SEP}Body text`);
    expect(extractSpanExcerpt([withUnit], 0, 1)?.match).toBe("Head\nBody");
  });

  test("returns null for out-of-range or inverted single-row token indices", () => {
    const row = makeRow("1.1", "Arma virumque cano");
    expect(extractSpanExcerpt([row], 2, 1)).toBeNull();
    expect(extractSpanExcerpt([row], 0, 9)).toBeNull();
    expect(extractSpanExcerpt([], 0, 0)).toBeNull();
  });
});

describe("highlight tag, citation, and lifecycle helpers", () => {
  test("normalizeTags trims, strips #, deduplicates, lowercases, and sorts", () => {
    expect(normalizeTags(" #Ablative Absolute, idiom , ablative   absolute , , #Word Order ")).toEqual([
      "ablative absolute",
      "idiom",
      "word order",
    ]);
    expect(parseTagsJson('["#Idioms", "idioms", "syntax"]')).toEqual(["idioms", "syntax"]);
    expect(parseTagsJson("not json")).toEqual([]);
  });

  test("formatSpanCite collapses shared prefixes and abbreviations (space- and dot-joined)", () => {
    const dante = { slug: "inferno", abbr: "Inf.", levels: [{ name: "Canto" }, { name: "Line" }] };
    expect(formatSpanCite(dante, "24.1", "24.4")).toBe("Inf. 24.1–4");
    expect(formatSpanCite(dante, "24.1", "24.1")).toBe("Inf. 24.1");
    expect(formatSpanCite(dante, "24.150", "25.3")).toBe("Inf. 24.150–25.3");

    const vergil = { slug: "aeneid-1", abbr: "Aen. 1", levels: [{ name: "Line" }] };
    expect(formatSpanCite(vergil, "10", "15")).toBe("Aen. 1.10–15");

    const muq = { slug: "muq-1-2", abbr: "Muq. 1.2", levels: [{ name: "Section" }] };
    expect(formatSpanCite(muq, "1", "3")).toBe("Muq. 1.2.1–3");
  });

  test("tokenInSpan checks inclusive single-row and multi-row membership", () => {
    const span = { startOrd: 2, startTok: 3, endOrd: 4, endTok: 1 };
    expect(tokenInSpan(2, 2, span)).toBe(false);
    expect(tokenInSpan(2, 3, span)).toBe(true);
    expect(tokenInSpan(3, 0, span)).toBe(true);
    expect(tokenInSpan(4, 1, span)).toBe(true);
    expect(tokenInSpan(4, 2, span)).toBe(false);
  });

  test("nextHighlightReviewState promotes active highlights to mastered at Known stability only", () => {
    expect(nextHighlightReviewState("active", VOCAB_LEARNING)).toBe("active");
    expect(nextHighlightReviewState("active", VOCAB_KNOWN)).toBe("mastered");
    expect(nextHighlightReviewState("paused", VOCAB_KNOWN)).toBe("paused");
    expect(nextHighlightReviewState("mastered", VOCAB_LEARNING)).toBe("mastered");
  });
});

describe("analyzeSpanStructure", () => {
  test("detects Latin clause roles, case groups, and hyperbaton agreement across separated words", () => {
    // "magno cum periculo hostium urbs capta est"
    const tokens: SpanTokenInput[] = [
      { cite: "1", tokIdx: 0, surface: "magno", analyses: [{ lemmaId: 1, lemma: "magnus", homograph: "", morph: "ADJ Case=Abl|Gender=Neut|Number=Sing", src: "e", seg: null, gloss: "great" }] },
      { cite: "1", tokIdx: 1, surface: "cum", analyses: [{ lemmaId: 2, lemma: "cum", homograph: "", morph: "ADP", src: "e", seg: null, gloss: "with" }] },
      { cite: "1", tokIdx: 2, surface: "periculo", analyses: [{ lemmaId: 3, lemma: "periculum", homograph: "", morph: "NOUN Case=Abl|Gender=Neut|Number=Sing", src: "e", seg: null, gloss: "danger" }] },
      { cite: "1", tokIdx: 3, surface: "urbs", analyses: [{ lemmaId: 4, lemma: "urbs", homograph: "", morph: "NOUN Case=Nom|Gender=Fem|Number=Sing", src: "e", seg: null, gloss: "city" }] },
      { cite: "1", tokIdx: 4, surface: "capta", analyses: [{ lemmaId: 5, lemma: "capio", homograph: "", morph: "VERB Aspect=Perf|Case=Nom|Gender=Fem|Number=Sing|VerbForm=Part|Voice=Pass", src: "e", seg: null, gloss: "capture" }] },
      { cite: "1", tokIdx: 5, surface: "est", analyses: [{ lemmaId: 6, lemma: "sum", homograph: "", morph: "AUX Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin", src: "e", seg: null, gloss: "be" }] },
    ];
    const analysis = analyzeSpanStructure(tokens, (m) => latPack.describeMorph(m));
    expect(analysis.tokens.map((t) => t.role)).toEqual(["nominal", "connector", "nominal", "nominal", "verbal", "predicate"]);
    // magno (0) agrees with periculo (2) across cum (1)
    expect(analysis.tokens[0]!.agreeWith).toEqual([2]);
    expect(analysis.tokens[2]!.agreeWith).toEqual([0]);
    // urbs (3) agrees with participle capta (4)
    expect(analysis.tokens[3]!.agreeWith).toEqual([4]);
    expect(analysis.tokens[4]!.agreeWith).toEqual([3]);
    expect(analysis.roles.map((r) => r.role)).toEqual(["predicate", "verbal", "connector"]);
    expect(analysis.caseGroups.map((g) => g.code)).toEqual(["Nom", "Abl"]);
    expect(analysis.caseGroups[1]!.tokenIndices).toEqual([0, 2]);
  });

  test("groups segmented Arabic proclitic + noun cleanly and tracks Greek ambiguity count", () => {
    const araTokens: SpanTokenInput[] = [
      {
        cite: "1", tokIdx: 0, surface: "والحضر",
        analyses: [
          { lemmaId: 1, lemma: "وَ", homograph: "", morph: "CCONJ", src: "e", seg: "وَ", gloss: "and" },
          { lemmaId: 2, lemma: "حَضَر", homograph: "", morph: "NOUN Case=Gen|Definite=Def|Number=Sing", src: "e", seg: "الحَضَرِ", gloss: "sedentary life" },
        ],
      },
    ];
    const ara = analyzeSpanStructure(araTokens, (m) => araPack.describeMorph(m));
    expect(ara.tokens[0]!.parts).toHaveLength(2);
    expect(ara.tokens[0]!.role).toBe("nominal");
    expect(ara.tokens[0]!.cases).toEqual(["Gen"]);

    const grcTokens: SpanTokenInput[] = [
      {
        cite: "1", tokIdx: 0, surface: "λόγου",
        analyses: [
          { lemmaId: 1, lemma: "λόγος", homograph: "", morph: "NOUN Case=Gen|Gender=Masc|Number=Sing", src: "a", seg: null, gloss: "word" },
          { lemmaId: 2, lemma: "λέγω", homograph: "", morph: "VERB Mood=Imp|Number=Sing|Person=2|Tense=Pres|Voice=Mid", src: "w", seg: null, gloss: "say" },
        ],
      },
    ];
    const grc = analyzeSpanStructure(grcTokens, (m) => grcPack.describeMorph(m));
    expect(grc.tokens[0]!.parts).toHaveLength(1);
    expect(grc.tokens[0]!.altCount).toBe(1);
  });

  test("links gender+number modifiers in caseless Italian and omits case groups in uninflected Chinese", () => {
    const itaTokens: SpanTokenInput[] = [
      { cite: "1", tokIdx: 0, surface: "le", analyses: [{ lemmaId: 1, lemma: "il", homograph: "", morph: "DET Gender=Fem|Number=Plur", src: "e", seg: null, gloss: "the" }] },
      { cite: "1", tokIdx: 1, surface: "alte", analyses: [{ lemmaId: 2, lemma: "alto", homograph: "", morph: "ADJ Gender=Fem|Number=Plur", src: "e", seg: null, gloss: "high" }] },
      { cite: "1", tokIdx: 2, surface: "mura", analyses: [{ lemmaId: 3, lemma: "muro", homograph: "", morph: "NOUN Gender=Fem|Number=Plur", src: "e", seg: null, gloss: "wall" }] },
    ];
    const ita = analyzeSpanStructure(itaTokens, (m) => itaPack.describeMorph(m));
    expect(ita.caseGroups).toEqual([]);
    expect(ita.tokens[2]!.agreeWith).toEqual([0, 1]);

    const lzhTokens: SpanTokenInput[] = [
      { cite: "1", tokIdx: 0, surface: "學", analyses: [{ lemmaId: 1, lemma: "學", homograph: "", morph: "VERB", src: "e", seg: null, gloss: "learn" }] },
      { cite: "1", tokIdx: 1, surface: "而", analyses: [{ lemmaId: 2, lemma: "而", homograph: "", morph: "CCONJ", src: "e", seg: null, gloss: "and" }] },
      { cite: "1", tokIdx: 2, surface: "時", analyses: [{ lemmaId: 3, lemma: "時", homograph: "", morph: "ADV", src: "e", seg: null, gloss: "constantly" }] },
    ];
    const lzh = analyzeSpanStructure(lzhTokens, (m) => lzhPack.describeMorph(m));
    expect(lzh.caseGroups).toEqual([]);
    expect(lzh.roles.map((r) => r.role)).toEqual(["predicate", "connector"]);
    expect(lzh.tokens.every((t) => t.agreeWith.length === 0)).toBe(true);
  });
});

describe("span breakdown and enclosing-highlight renderers", () => {
  const sampleBreakdown: SpanBreakdownData = {
    excerpt: { cite: "1.1", before: "", match: "magno cum periculo", after: "" },
    translation: "with great danger",
    tokens: [
      { cite: "1.1", tokIdx: 0, surface: "magno", analyses: [{ lemmaId: 1, lemma: "magnus", homograph: "", morph: "ADJ Case=Abl|Gender=Neut|Number=Sing", src: "e" as const, seg: null, gloss: "great" }] },
      { cite: "1.1", tokIdx: 1, surface: "cum", analyses: [{ lemmaId: 2, lemma: "cum", homograph: "", morph: "ADP", src: "e" as const, seg: null, gloss: "with" }] },
      { cite: "1.1", tokIdx: 2, surface: "periculo", analyses: [{ lemmaId: 3, lemma: "periculum", homograph: "", morph: "NOUN Case=Abl|Gender=Neut|Number=Sing", src: "e" as const, seg: null, gloss: "danger" }] },
    ],
    vocabStatuses: { 1: VOCAB_KNOWN, 3: VOCAB_LEARNING },
    startOrd: 0,
    endOrd: 0,
  };

  test("renderSpanBreakdownBody renders ephemeral Inspect, saved highlight controls, veiled translation, and compact review mode", () => {
    const ephemeral = renderSpanBreakdownBody({
      readerId: "latin",
      pack: latPack,
      breakdown: sampleBreakdown,
      highlight: null,
      bounds: { canExpandStart: true, canShrink: true, canExpandEnd: true },
      veilTranslation: true,
      interactiveWords: true,
    });
    expect(ephemeral).toContain("data-hl-save>Save phrase</button>");
    expect(ephemeral).toContain('<input type="checkbox" data-hl-add-review checked> Add to review');
    expect(ephemeral).toContain("data-hl-discard");
    expect(ephemeral).toContain('data-span-nudge="start-prev"');
    expect(ephemeral).toContain('data-sp-filter-case="Abl"');
    expect(ephemeral).toContain('data-sp-agree="2"');
    expect(ephemeral).toContain('<details class="row-tr sp-tr-box">');
    expect(ephemeral).toContain('data-sp-inspect="0"');

    const saved = renderSpanBreakdownBody({
      readerId: "latin",
      pack: latPack,
      breakdown: sampleBreakdown,
      highlight: {
        id: "hl-1",
        lang: "la",
        corpusId: "latin",
        workSlug: "caesar",
        startCite: "1.1",
        startTok: 0,
        endCite: "1.1",
        endTok: 2,
        note: "hyperbaton with cum",
        tags: ["ablative", "word order"],
        reviewState: "paused",
        dueAt: null,
        stability: null,
        difficulty: null,
        reviewedAt: null,
        createdAt: 100,
        quote: null,
        placed: true,
        side: null,
      },
      knownTags: ["ablative", "idiom", "word order"],
    });
    expect(saved).toContain("Review paused");
    expect(saved).toContain("Resume review");
    expect(saved).toContain("hyperbaton with cum");
    expect(saved).toContain('data-hl-tag-rm="ablative"');
    expect(saved).toContain('<option value="idiom"></option>');
    expect(saved).not.toContain('<option value="ablative"></option>');

    const compact = renderSpanBreakdownBody({
      readerId: "latin",
      pack: latPack,
      breakdown: sampleBreakdown,
      highlight: null,
      breakdownOnly: true,
    });
    expect(compact).toContain("sp-panel-compact");
    expect(compact).not.toContain("data-hl-save");
    expect(compact).not.toContain("with great danger");

    const rtlHtml = renderSpanBreakdownBody({
      readerId: "muqaddimah",
      pack: araPack,
      breakdown: {
        excerpt: { cite: "1", before: "", match: "في العمران", after: "" },
        translation: "on civilization",
        tokens: [
          { cite: "1", tokIdx: 0, surface: "في", analyses: [{ lemmaId: 1, lemma: "فِي", homograph: "", morph: "ADP", src: "e", seg: null, gloss: "in" }] },
          { cite: "1", tokIdx: 1, surface: "العمران", analyses: [{ lemmaId: 2, lemma: "عُمْرَان", homograph: "", morph: "NOUN Case=Gen|Definite=Def|Number=Sing", src: "e", seg: null, gloss: "civilization" }] },
        ],
        vocabStatuses: {},
        startOrd: 0,
        endOrd: 0,
      },
      highlight: null,
      bounds: { canExpandStart: true, canShrink: true, canExpandEnd: true },
    });
    // In RTL, End sits on the left (its "+ word" extends via end-next) and Start sits on the right (its "+ word" extends via start-prev).
    expect(rtlHtml.indexOf('data-span-nudge="end-next"')).toBeLessThan(rtlHtml.indexOf('data-span-nudge="start-prev"'));
    expect(rtlHtml).toContain('data-span-nudge="end-next" title="Include next word" aria-label="End: include next word">+ word</button>');
    expect(rtlHtml).toContain('data-span-nudge="start-prev" title="Include previous word" aria-label="Start: include previous word">+ word</button>');
  });

  test("a draft phrase's Add to review checkbox follows the requested state and every nudge button has a name", () => {
    const html = renderSpanBreakdownBody({
      readerId: "latin",
      pack: latPack,
      breakdown: sampleBreakdown,
      highlight: null,
      bounds: { canExpandStart: true, canShrink: true, canExpandEnd: true },
      addToReview: false,
    });
    expect(html).toContain("<input type=\"checkbox\" data-hl-add-review> Add to review");
    const nudges = [...html.matchAll(/<button[^>]*data-span-nudge="[^"]+"[^>]*>/g)].map((m) => m[0]);
    expect(nudges).toHaveLength(4);
    for (const tag of nudges) expect(tag).toMatch(/aria-label="(Start|End): [^"]+"/);
  });

  test("renderWordPanelBody emits enclosing highlight jumps and Expand to phrase when enabled", () => {
    const html = renderWordPanelBody({
      readerId: "latin",
      workSlug: "caesar",
      cite: "1.1",
      tokIdx: 0,
      word: "magno",
      site: {
        id: "latin", name: "Latin", shortName: "Latin", eyebrow: "", lede: "", credits: "", corpus: "",
        searchHint: "", searchPlaceholder: "", countNote: "",
        sides: [{ id: "la", role: "source", label: "Latin" }],
        collections: [{ id: "all", title: "All" }], groups: [], sourceNotes: {},
      },
      pack: latPack,
      analyses: [{ id: 1, lemmaId: 1, lemma: "magnus", homograph: "", morph: "ADJ Case=Abl|Gender=Neut|Number=Sing", src: "e", seg: null, count: 10 }],
      dicts: {},
      partDicts: {},
      paradigms: {},
      vocab: {},
      cards: [],
      enclosingHighlights: [{ id: "hl-1", preview: "magno cum periculo" }],
      canExpandPhrase: true,
    });
    expect(html).toContain('data-open-highlight="hl-1"');
    expect(html).toContain("magno cum periculo");
    expect(html).toContain("data-expand-phrase");
  });

  test("summarizeReviewScope integrates highlights, tags, and word/form cards", () => {
    const now = 1_700_000_000_000;
    const rows = [
      { lang: "la", corpusId: "latin", kind: "word" as const, dueAt: now - 10, inReview: true },
      { lang: "la", corpusId: "latin", kind: "form" as const, dueAt: now + 10_000, inReview: true },
      { lang: "la", corpusId: "latin", kind: "highlight" as const, dueAt: now - 5, inReview: true, tags: ["ablative", "idiom"] },
      { lang: "la", corpusId: "latin", kind: "highlight" as const, dueAt: now - 1, inReview: false, tags: ["idiom"] },
    ];
    const all = summarizeReviewScope(rows, now);
    expect(all.availableKinds).toEqual(["word", "form", "highlight"]);
    expect(all.availableTags).toEqual([
      { tag: "idiom", due: 1, total: 2 },
      { tag: "ablative", due: 1, total: 1 },
    ]);
    expect(all.totalSaved).toBe(4);
    expect(all.dueCount).toBe(2);

    const hlOnly = summarizeReviewScope(rows, now, { kind: "highlight" });
    expect(hlOnly.totalSaved).toBe(2);
    expect(hlOnly.dueCount).toBe(1);

    const byTag = summarizeReviewScope(rows, now, { kind: "highlight", tag: "ablative" });
    expect(byTag.totalSaved).toBe(1);
    expect(byTag.dueCount).toBe(1);
  });
});

describe("notes as Markdown", () => {
  test("quotes every line of a passage over its linked citation, with one heading per work", () => {
    const note = { heading: "Iliad · Greek", quote: null as string | null, note: null as string | null, tags: [] as string[] };
    expect(notesMarkdown([
      { ...note, quote: "μῆνιν ἄειδε θεὰ\nΠηληϊάδεω", cite: "Il. 1.1", url: "u1", note: "the first word", tags: ["epic", "anger"] },
      { ...note, cite: "Il. 1.5 (bookmark)", url: "u2" },
    ])).toBe(
      "# Notes\n\n## Iliad · Greek\n"
      + "\n> μῆνιν ἄειδε θεὰ\n> Πηληϊάδεω\n>\n> — [Il. 1.1](u1)\n\nthe first word\n\nTags: epic, anger\n"
      + "\n> — [Il. 1.5 (bookmark)](u2)\n",
    );
  });
});
