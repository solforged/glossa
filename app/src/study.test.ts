import { describe, expect, test } from "bun:test";
import { pack as angPack } from "../../packs/ang/index";
import { pack as araPack } from "../../packs/ara/index";
import { pack as grcPack } from "../../packs/grc/index";
import { pack as hboPack } from "../../packs/hbo/index";
import { pack as itaPack } from "../../packs/ita/index";
import { pack as latPack } from "../../packs/lat/index";
import { pack as lzhPack } from "../../packs/lzh/index";
import { pack as nonPack } from "../../packs/non/index";
import { pack as sanPack } from "../../packs/san/index";
import { encodeIdList, type PackedSiteMeta } from "../../src/lib/pack-codec";
import type { Paradigm } from "../../src/lib/paradigm";
import type { AnalysisSummary, DecodedRow } from "./protocol";
import { renderRowHtml, renderWordPanelBody } from "./render";
import {
  buildFtsQuery,
  buildParadigmDrill,
  checkParadigmAnswer,
  computeWorkCoverage,
  formatInterval,
  highlightSnippet,
  inflectionSignature,
  mergeVocabStatusAfterReview,
  morphDrillTier,
  mulberry32,
  paradigmDrillTier,
  pickMorphDistractors,
  planBulkVocabChanges,
  rankPassagesIPlusOne,
  scheduleReview,
  VOCAB_FAMILIAR,
  VOCAB_KNOWN,
  VOCAB_LEARNING,
  VOCAB_NEW,
  type ReviewState,
  type VocabStatus,
} from "./study";

describe("spaced repetition scheduler", () => {
  const fresh: ReviewState = { stability: null, difficulty: null, dueAt: null, updatedAt: null, status: VOCAB_NEW };

  test("initial review intervals are strictly ordered by rating", () => {
    const now = 1_700_000_000_000;
    const r1 = scheduleReview(fresh, 1, now);
    const r2 = scheduleReview(fresh, 2, now);
    const r3 = scheduleReview(fresh, 3, now);
    const r4 = scheduleReview(fresh, 4, now);
    expect(r1.intervalDays).toBeLessThan(r2.intervalDays);
    expect(r2.intervalDays).toBeLessThan(r3.intervalDays);
    expect(r3.intervalDays).toBeLessThan(r4.intervalDays);
    expect(r1.status).toBe(VOCAB_LEARNING);
    expect(r4.status).toBe(VOCAB_FAMILIAR);
    expect(r3.dueAt).toBeGreaterThan(now);
  });

  test("repeated Good reviews promote to Known and Again lapses back to Learning", () => {
    let now = 1_700_000_000_000;
    let state: ReviewState = { ...fresh };
    for (let i = 0; i < 5; i++) {
      const reviewedAt = now;
      const next = scheduleReview(state, 3, reviewedAt);
      expect(next.stability).toBeGreaterThan(state.stability ?? 0);
      now = next.dueAt;
      state = { stability: next.stability, difficulty: next.difficulty, dueAt: next.dueAt, updatedAt: reviewedAt, status: next.status };
    }
    expect(state.status).toBe(VOCAB_KNOWN);
    expect(state.stability!).toBeGreaterThanOrEqual(21);

    const lapsed = scheduleReview(state, 1, now + 86_400_000);
    expect(lapsed.status).toBe(VOCAB_LEARNING);
    expect(lapsed.stability).toBeLessThan(state.stability!);
    expect(lapsed.difficulty).toBeGreaterThan(state.difficulty!);
  });

  test("early same-day cramming (Practice saved) does not inflate stability or promote to Known", () => {
    const t0 = 1_700_000_000_000;
    const first = scheduleReview(fresh, 3, t0);
    let state: ReviewState = {
      stability: first.stability,
      difficulty: first.difficulty,
      dueAt: first.dueAt,
      updatedAt: t0,
      status: first.status,
    };
    // Press Good 5 times one minute apart right after reviewing.
    for (let i = 1; i <= 5; i++) {
      const now = t0 + i * 60_000;
      const next = scheduleReview(state, 3, now);
      state = { stability: next.stability, difficulty: next.difficulty, dueAt: next.dueAt, updatedAt: now, status: next.status };
    }
    expect(state.stability!).toBeLessThan(first.stability + 0.1);
    expect(state.status).toBe(VOCAB_LEARNING);
  });

  test("formatInterval formats hours, days, months, and years", () => {
    expect(formatInterval(0.25)).toBe("6h");
    expect(formatInterval(3)).toBe("3d");
    expect(formatInterval(45)).toBe("1.5mo");
    expect(formatInterval(400)).toBe("1.1y");
  });

  test("mergeVocabStatusAfterReview promotes upward without demoting Familiar or Known lemmas", () => {
    // Drilling an archaic form of a Known lemma (e.g. veggiendo -> vedere) never demotes it.
    expect(mergeVocabStatusAfterReview(VOCAB_KNOWN, VOCAB_LEARNING)).toBe(VOCAB_KNOWN);
    expect(mergeVocabStatusAfterReview(VOCAB_KNOWN, VOCAB_FAMILIAR)).toBe(VOCAB_KNOWN);
    expect(mergeVocabStatusAfterReview(VOCAB_FAMILIAR, VOCAB_LEARNING)).toBe(VOCAB_FAMILIAR);
    // Learning/Familiar lemmas still graduate upward as card stability grows.
    expect(mergeVocabStatusAfterReview(VOCAB_NEW, VOCAB_LEARNING)).toBe(VOCAB_LEARNING);
    expect(mergeVocabStatusAfterReview(VOCAB_LEARNING, VOCAB_FAMILIAR)).toBe(VOCAB_FAMILIAR);
    expect(mergeVocabStatusAfterReview(VOCAB_FAMILIAR, VOCAB_KNOWN)).toBe(VOCAB_KNOWN);
  });
});

describe("i+1 passage ranking", () => {
  test("cold start prioritizes common-vocabulary starter passages", () => {
    const rows = [
      { rowId: 1, workId: 1, ord: 0, cite: "1", lemmasBlob: encodeIdList([1, 2]) }, // too short (<4)
      { rowId: 2, workId: 1, ord: 1, cite: "2", lemmasBlob: encodeIdList([500, 600, 700, 800, 900]) },
      { rowId: 3, workId: 1, ord: 2, cite: "3", lemmasBlob: encodeIdList([1, 3, 5, 8, 12]) },
    ];
    const ranked = rankPassagesIPlusOne(rows, new Set());
    expect(ranked.map((r) => r.rowId)).toEqual([3, 2]);
  });

  test("surfaces 1–3 unknown-word passages ahead of 0-unknown and hard passages", () => {
    const known = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const rows = [
      { rowId: 1, workId: 1, ord: 0, cite: "1", lemmasBlob: encodeIdList([1, 2, 3, 4, 5]) }, // 0 unknown (fluent)
      { rowId: 2, workId: 1, ord: 1, cite: "2", lemmasBlob: encodeIdList([1, 2, 3, 4, 5, 6, 7, 20]) }, // 1 unknown (87.5% -> best i+1!)
      { rowId: 3, workId: 1, ord: 2, cite: "3", lemmasBlob: encodeIdList([1, 2, 20, 21, 22, 23, 24]) }, // 5 unknown (hard)
      { rowId: 4, workId: 1, ord: 3, cite: "4", lemmasBlob: encodeIdList([1, 2, 3, 4, 20, 21]) }, // 2 unknown (66.7% -> i+1)
    ];
    const ranked = rankPassagesIPlusOne(rows, known);
    expect(ranked.map((r) => r.rowId)).toEqual([2, 4, 1, 3]);
    expect(ranked[0]!.unknownIds).toEqual([20]);
  });
});

describe("FTS5 query builder & snippet highlighter", () => {
  test("escapes FTS5 operators, supports phrases, prefix matching, and CJK splitting", () => {
    const q1 = buildFtsQuery('NOT "principe nuovo" virtù', itaPack.searchKey, itaPack.searchContext, "src");
    expect(q1.ftsQuery).toBe('src:"not" src:"principe nuovo" src:"virtu"*');

    const q2 = buildFtsQuery("學而", lzhPack.searchKey, lzhPack.searchContext, "src");
    expect(q2.ftsQuery).toBe('src:"學 而"');

    const q3 = buildFtsQuery("عُمران", araPack.searchKey, araPack.searchContext);
    expect(q3.ftsQuery).toBe('"عمران"*');
  });

  test("preserves unfolded English translation terms in Latin, Italian, and Old Norse queries", () => {
    // Latin folds v->u and j->i on src, but English translations stay unfolded.
    const latTr = buildFtsQuery("love Juno", latPack.searchKey, latPack.searchContext, "tr");
    expect(latTr.ftsQuery).toBe('tr:"love" tr:"juno"*');
    expect(latTr.trTerms).toEqual(["love", "juno"]);

    const latBoth = buildFtsQuery("love", latPack.searchKey, latPack.searchContext);
    expect(latBoth.ftsQuery).toBe('(src:"loue"* OR tr:"love"*)');
    expect(latBoth.terms).toEqual(["loue"]);
    expect(latBoth.trTerms).toEqual(["love"]);

    // Apostrophes and hyphens remain intact for unicode61 phrase matching on tr without trailing *.
    const itaTr = buildFtsQuery("God's grace", itaPack.searchKey, itaPack.searchContext, "tr");
    expect(itaTr.ftsQuery).toBe('tr:"god\'s" tr:"grace"*');
    const nonTr = buildFtsQuery("well-known", nonPack.searchKey, nonPack.searchContext, "tr");
    expect(nonTr.ftsQuery).toBe('tr:"well-known"');

    // Translation snippet highlighting uses trTerms (matching "love", not "loue") and handles accents.
    const trHtml = highlightSnippet("Fierce Juno's love for naïve Carthage.", latTr.trTerms);
    expect(trHtml).toContain("<mark>Juno</mark>");
    expect(trHtml).toContain("<mark>love</mark>");
  });

  test("highlights folded source matches with <mark>", () => {
    const html = highlightSnippet("E quanta virtù si trovi nel principe nuovo.", ["virtu", "principe"], itaPack);
    expect(html).toContain("<mark>virtù</mark>");
    expect(html).toContain("<mark>principe</mark>");
  });
});

describe("web shell pure HTML renderers", () => {
  const site: PackedSiteMeta = {
    id: "machiavelli",
    name: "Machiavelli",
    shortName: "Machiavelli",
    eyebrow: "Test",
    lede: "",
    credits: "",
    corpus: "Machiavelli",
    searchHint: "",
    searchPlaceholder: "",
    countNote: "",
    sides: [
      { id: "it", role: "source", label: "Italian" },
      { id: "en", role: "translation", label: "English", lang: "en" },
    ],
    collections: [{ id: "all", title: "All" }],
    groups: ["All"],
    sourceNotes: {},
  };
  /** A work's rows as renderRowHtml needs them: listed in the outline or not, with paragraph marks or not. */
  const PROSE = { levels: [{ name: "Chapter" }], paragraphMarks: true } as const;
  const UNLISTED = { levels: [{ name: "Line" }] };
  const LISTED = { levels: [{ name: "Chapter", list: true }] };

  test("renderRowHtml emits vocab status attributes, token indices, and bookmark button", () => {
    const row: DecodedRow = {
      id: 1,
      ord: 0,
      cite: "1.1",
      continues: false,
      sourceUnits: [{ kind: "prose", lines: [[["Tutti", [1], 0, 'all "together"'], " ", ["li", [2]], " stati."]] }],
      translationSides: [[{ kind: "prose", lines: ["All states."] }]],
    };
    const analyses: Record<number, AnalysisSummary> = {
      1: { id: 1, lemmaId: 10, lemma: "tutto", homograph: "", morph: "DET Gender=Masc|Number=Plur", src: "e", seg: null, count: 50 },
      2: { id: 2, lemmaId: 1, lemma: "il", homograph: "", morph: "DET Gender=Masc|Number=Plur", src: "e", seg: null, count: 900 },
    };
    const html = renderRowHtml(row, site, itaPack, ["it", "en"], analyses, { 1: VOCAB_KNOWN, 10: VOCAB_LEARNING }, true, PROSE);
    expect(html).toContain('class="row para"');
    expect(renderRowHtml(row, site, itaPack, ["it"], analyses, {}, false, UNLISTED)).toContain('<section class="row" ');
    expect(html).toContain('data-t="0"');
    expect(html).toContain('data-context-gloss="all &quot;together&quot;">Tutti');
    expect(html.match(/data-context-gloss=/g)).toHaveLength(1);
    expect(html).toContain('data-s="1"');
    expect(html).toContain('data-s="3"');
    expect(html).toContain('class="bm-btn is-saved"');
    expect(html).toContain("All states.");
  });

  test("renderWordPanelBody includes morphology, vocab pills, save button, and dictionary HTML", () => {
    const html = renderWordPanelBody({
      readerId: "machiavelli",
      workSlug: "principe",
      cite: "1.1",
      tokIdx: 0,
      word: "stati",
      contextGloss: "political <entities>",
      site,
      pack: itaPack,
      analyses: [
        { id: 1, lemmaId: 5, lemma: "stato", homograph: "", morph: "NOUN Gender=Masc|Number=Plur", src: "e", seg: null, count: 120 },
      ],
      dicts: {
        stato: {
          entries: {
            [itaPack.dictionaries.find((d) => d.style !== "names")!.id]: [
              { head: "stato", sections: [{ senses: [{ marker: "1)", gloss: "state, polity" }] }] },
            ],
          },
        },
      },
      partDicts: {},
      paradigms: {},
      vocab: {
        "stato\0": { lang: "it", lemma: "stato", homograph: "", status: VOCAB_LEARNING, lookups: 2, dueAt: null, stability: null, difficulty: null, updatedAt: 1 },
      },
      cards: [],
    });
    expect(html).toContain("stato");
    expect(html).toContain("looked up 2×");
    expect(html).toContain('data-set-status="3"');
    expect(html).toContain("Save passage");
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain("state, polity");
    expect(html.startsWith('<p lang="en"><strong>In context:</strong> political &lt;entities&gt;</p>')).toBe(true);

    // When a card is already saved at this token alongside another passage of the same lemma,
    // render toggle metadata (`data-card-id`, `data-other-cards`, `aria-pressed="true"`).
    const savedHtml = renderWordPanelBody({
      readerId: "machiavelli",
      workSlug: "principe",
      cite: "1.1",
      tokIdx: 0,
      word: "stati",
      site,
      pack: itaPack,
      analyses: [
        { id: 1, lemmaId: 5, lemma: "stato", homograph: "", morph: "NOUN Gender=Masc|Number=Plur", src: "e", seg: null, count: 120 },
      ],
      dicts: {},
      partDicts: {},
      paradigms: {},
      vocab: {
        "stato\0": { lang: "it", lemma: "stato", homograph: "", status: VOCAB_KNOWN, lookups: 1, dueAt: null, stability: null, difficulty: null, updatedAt: 1 },
      },
      cards: [
        { id: 42, lang: "it", lemma: "stato", homograph: "", corpusId: "machiavelli", workSlug: "principe", cite: "1.1", tokIdx: 0, morphUd: null, userNote: null, dueAt: 1, stability: null, difficulty: null, reviewedAt: null, createdAt: 1 },
        { id: 43, lang: "it", lemma: "stato", homograph: "", corpusId: "machiavelli", workSlug: "principe", cite: "2.3", tokIdx: 4, morphUd: null, userNote: null, dueAt: 1, stability: null, difficulty: null, reviewedAt: null, createdAt: 2 },
      ],
    });
    expect(savedHtml).toContain('data-card-id="42"');
    expect(savedHtml).toContain('data-other-cards="1"');
    expect(savedHtml).toContain('aria-pressed="true"');
    expect(savedHtml).toContain("✓ Saved");
  });

  test("renderWordPanelBody renders multi-paragraph Toynbee names with clickable Commedia citations", () => {
    const danteSite: PackedSiteMeta = {
      ...site,
      id: "dante",
      sides: [
        { id: "it", role: "source", label: "Italian" },
        { id: "en", role: "translation", label: "English", lang: "en" },
      ],
    };
    const html = renderWordPanelBody({
      readerId: "dante",
      workSlug: "inferno-5",
      cite: "5.115",
      tokIdx: 0,
      word: "Francesca",
      site: danteSite,
      pack: itaPack,
      analyses: [
        { id: 1, lemmaId: 7, lemma: "Francesca", homograph: "", morph: "PROPN", src: "e", seg: null, count: 1 },
      ],
      dicts: {
        Francesca: {
          entries: {
            toynbee: [{
              head: "Francesca",
              sections: [{ senses: [{ gloss: "<p>Daughter of Guido da Polenta, Inf. 5.116; cf. Purg. 12.49–51 and Par. 16.112–14.</p><p>Second paragraph.</p>" }] }],
              works: ["inferno-5"],
            }],
          },
        },
      },
      partDicts: {},
      paradigms: {},
      vocab: {},
      cards: [],
    });
    expect(html).toContain('class="dict-article name-entry"');
    expect(html).not.toContain('<p class="name-gloss">');
    expect(html).toContain('<a class="cite-ref" href="#/dante/read/inferno-5?cite=5.116">Inf. 5.116</a>');
    expect(html).toContain('<a class="cite-ref" href="#/dante/read/purgatorio-12?cite=12.49">Purg. 12.49–51</a>');
    expect(html).toContain('<a class="cite-ref" href="#/dante/read/paradiso-16?cite=16.112">Par. 16.112–14</a>');
    expect(html).toContain("<p>Second paragraph.</p>");
  });

  test("renderWordPanelBody renders Old Norse paradigm tables with highlighted cell", () => {
    const nonSite: PackedSiteMeta = {
      ...site,
      id: "edda",
      sides: [{ id: "non", role: "source", label: "Old Norse" }],
    };
    const html = renderWordPanelBody({
      readerId: "edda",
      workSlug: "voluspa",
      cite: "1",
      tokIdx: 0,
      word: "dags",
      site: nonSite,
      pack: nonPack,
      analyses: [
        { id: 1, lemmaId: 1, lemma: "dagr", homograph: "", morph: "NOUN Case=Gen|Definite=Ind|Gender=Masc|Number=Sing", src: "e", seg: null, count: 14 },
      ],
      dicts: { dagr: null },
      partDicts: {},
      paradigms: {
        dagr: [{
          lemma: "dagr",
          kind: "noun",
          label: "strong a-stem",
          cells: { "Nom.Sing.Ind": ["dagr"], "Gen.Sing.Ind": ["dags"], "Dat.Sing.Ind": ["degi"], "Acc.Sing.Ind": ["dag"] },
          attested: { "Gen.Sing.Ind": { dags: 4 } },
          source: "wiktionary",
        }],
      },
      vocab: {},
      cards: [],
    });
    expect(html).toContain("paradigm-details");
    expect(html).toContain("Declension");
    expect(html).toContain("dags");
    expect(html).toContain("is-current");
  });

  test("Sanskrit display script conversion and searchContext work in browser-safe pack", () => {
    expect(sanPack.scripts?.[0]?.convert("dharmakṣetre kurukṣetre")).toBe("धर्मक्षेत्रे कुरुक्षेत्रे");
    const q = buildFtsQuery("saṃjaya", sanPack.searchKey, sanPack.searchContext, "src");
    const q2 = buildFtsQuery("sañjaya", sanPack.searchKey, sanPack.searchContext, "src");
    expect(q.ftsQuery).toBe(q2.ftsQuery);
  });

  test("renderRowHtml handles Genesis empty-line chapter headings and single-side untranslated works", () => {
    const hboSite: PackedSiteMeta = {
      ...site,
      id: "genesis",
      sides: [
        { id: "hbo", role: "source", label: "Hebrew" },
        { id: "en", role: "translation", label: "English", lang: "en" },
      ],
    };
    const genRow: DecodedRow = {
      id: 1,
      ord: 0,
      cite: "1.1",
      continues: false,
      sourceUnits: [
        { kind: "head", label: "1", lines: [] },
        { kind: "prose", lines: [[["בְּרֵאשִׁית", [1]]]] },
      ],
      translationSides: [[{ kind: "prose", lines: ["In the beginning"] }]],
    };
    const html = renderRowHtml(genRow, hboSite, hboPack, ["hbo", "en"], {}, {}, false, LISTED);
    expect(html).toContain('<span class="chap">1</span>');
    expect(html).toContain('lang="hbo"');
    expect(html).toContain('dir="ltr"');

    // Untranslated work (like Háttatal) with activeSideIds = ["hbo"] omits translation column cleanly.
    const single = renderRowHtml(genRow, hboSite, hboPack, ["hbo"], {}, {}, false, LISTED);
    expect(single).not.toContain('class="col translation"');
  });

  test("renderRowHtml suppresses redundant stanza labels and colliding first-line numbers", () => {
    const nonSite: PackedSiteMeta = {
      ...site,
      id: "edda",
      sides: [
        { id: "non", role: "source", label: "Old Norse" },
        { id: "en", role: "translation", label: "English", lang: "en" },
      ],
    };

    // Single stanza matching row.cite (Völuspá 1) omits redundant .slabel on both sides.
    const dupStanza: DecodedRow = {
      id: 1,
      ord: 0,
      cite: "1",
      continues: false,
      sourceUnits: [{ kind: "stanza", label: "1", lines: [[["Hljóðs", [1]]]] }],
      translationSides: [[{ kind: "stanza", label: "1", lines: ["Hearing I ask"] }]],
    };
    const dupHtml = renderRowHtml(dupStanza, nonSite, nonPack, ["non", "en"], {}, {}, false, UNLISTED);
    expect(dupHtml).not.toContain('class="slabel"');

    // Trailing verse number matching row.cite (Genesis 1.2 -> label "2") is also suppressed.
    const verseDup: DecodedRow = { ...dupStanza, cite: "1.2", sourceUnits: [{ kind: "stanza", label: "2", lines: [["x"]] }], translationSides: [[]] };
    expect(renderRowHtml(verseDup, nonSite, nonPack, ["non"], {}, {}, false, UNLISTED)).not.toContain('class="slabel"');

    // Distinct translation stanza number (Atlakviða 15 vs Bellows 16) and multi-stanza rows keep .slabel.
    const shifted: DecodedRow = {
      id: 2,
      ord: 1,
      cite: "15",
      continues: false,
      sourceUnits: [
        { kind: "stanza", label: "15", lines: [["a"]] },
        { kind: "stanza", label: "16", lines: [["b"]] },
      ],
      translationSides: [[{ kind: "stanza", label: "16", lines: ["translated"] }]],
    };
    const shiftedHtml = renderRowHtml(shifted, nonSite, nonPack, ["non", "en"], {}, {}, false, UNLISTED);
    expect(shiftedHtml).toContain('<span class="slabel">15</span>');
    expect(shiftedHtml).toContain('<span class="slabel">16</span>');

    // Stichic tercet starting on a multiple of 5 that matches row.cite (Inf. 5.115) omits duplicate .lnum 115,
    // while mid-tercet multiples of 5 (Inf. 5.109 -> 110) remain visible.
    const tercet115: DecodedRow = {
      id: 3,
      ord: 2,
      cite: "5.115",
      continues: false,
      sourceUnits: [{ kind: "stanza", firstLine: 115, lines: [["a"], ["b"], ["c"]] }],
      translationSides: [[]],
    };
    expect(renderRowHtml(tercet115, site, itaPack, ["it"], {}, {}, false, UNLISTED)).not.toContain('class="lnum"');

    const tercet109: DecodedRow = {
      id: 4,
      ord: 3,
      cite: "5.109",
      continues: false,
      sourceUnits: [{ kind: "stanza", firstLine: 109, lines: [["a"], ["b"], ["c"]] }],
      translationSides: [[]],
    };
    expect(renderRowHtml(tercet109, site, itaPack, ["it"], {}, {}, false, UNLISTED)).toContain('<span class="lnum" aria-hidden="true">110</span>');
  });
});

describe("per-work vocabulary coverage", () => {
  test("computes unique-lemma, token-weighted, and passage-readiness stats per work", () => {
    const postings = [
      // Work 1: 100 running tokens across 4 lemmas (lemmas 1 & 2 known/familiar cover 85/100 tokens)
      { workId: 1, lemmaId: 1, count: 60 },
      { workId: 1, lemmaId: 2, count: 25 },
      { workId: 1, lemmaId: 3, count: 10 },
      { workId: 1, lemmaId: 4, count: 5 },
      // Work 2: empty/unfamiliar work
      { workId: 2, lemmaId: 4, count: 8 },
    ];
    const rows = [
      { workId: 1, lemmasBlob: encodeIdList([1, 2]) }, // <4 lemmas: ineligible
      { workId: 1, lemmasBlob: encodeIdList([1, 2, 5, 6]) }, // 0 unknown (5 & 6 known): fluent
      { workId: 1, lemmasBlob: encodeIdList([1, 2, 3, 5]) }, // 1 unknown (lemma 3 learning): i+1
      { workId: 1, lemmasBlob: encodeIdList([3, 4, 7, 8, 9]) }, // 5 unknown: hard
    ];
    const statusById = new Map<number, VocabStatus>([
      [1, VOCAB_KNOWN],
      [2, VOCAB_FAMILIAR],
      [3, VOCAB_LEARNING],
      [5, VOCAB_KNOWN],
      [6, VOCAB_FAMILIAR],
    ]);

    const stats = computeWorkCoverage([1, 2, 3], postings, rows, statusById);
    expect(stats).toHaveLength(3);

    const w1 = stats[0]!;
    expect(w1.uniqueLemmas).toBe(4);
    expect(w1.knownUnique).toBe(1);
    expect(w1.familiarUnique).toBe(1);
    expect(w1.learningUnique).toBe(1);
    expect(w1.totalTokens).toBe(100);
    expect(w1.knownTokens).toBe(85);
    expect(w1.tokenCoverage).toBeCloseTo(0.85, 5);
    expect(w1.lemmaCoverage).toBeCloseTo(0.5, 5);
    expect(w1.eligibleRows).toBe(3);
    expect(w1.fluentRows).toBe(1);
    expect(w1.iPlusOneRows).toBe(1);

    // Work 3 has no postings or rows: zero coverage, no NaN.
    const w3 = stats[2]!;
    expect(w3.tokenCoverage).toBe(0);
    expect(w3.lemmaCoverage).toBe(0);
    expect(w3.eligibleRows).toBe(0);
  });
});

describe("in-context morphology parsing drills", () => {
  test("filters non-inflected, ambiguous, compound, and token-metadata morphs", () => {
    expect(inflectionSignature("ADP AdpType=Prep")).toBeNull();
    expect(inflectionSignature("ADV Degree=Pos")).toBeNull();
    expect(inflectionSignature("ADV Degree=Cmp")?.key).toBe("ADV|Degree=Cmp");
    expect(inflectionSignature("NOUN Case=Acc,Dat|Number=Sing")).toBeNull();
    expect(inflectionSignature("NOUN Case=Cpd")).toBeNull();
    expect(inflectionSignature("DET Definite=Def|PronType=Art")).toBeNull();
    expect(inflectionSignature("NOUN Gender=Masc|Ketiv=ארץ|Number=Sing")).toBeNull();
    expect(inflectionSignature("VERB Gloss=study|Xpos=動詞-行為-動作")).toBeNull();
    expect(inflectionSignature("NOUN Case=Acc|InflClass=IndEurO|Number=Sing")?.key)
      .toBe(inflectionSignature("NOUN Case=Acc|InflClass=IndEurA|Number=Sing")?.key);
    expect(inflectionSignature("NOUN Case=Gen|Gender=Masc|Number=Plur")?.key)
      .toBe(inflectionSignature("NOUN Case=Gen|Gender=Fem|Number=Plur")?.key);
    expect(inflectionSignature("VERB Aspect=Prosp|Case=Gen|Degree=Pos|Deponent=Yes|InflClass=LatA|Number=Sing|VerbForm=Ger|Voice=Pass")?.key)
      .toBe(inflectionSignature("VERB Aspect=Prosp|Case=Gen|Degree=Pos|InflClass=LatI|Number=Sing|VerbForm=Ger|Voice=Pass")?.key);
  });

  test("picks minimal-pair distractors with distinct, valid pack labels across inflected languages", () => {
    const cases: {
      name: string;
      pack: { describeMorph: (ud: string) => { pos: string; form: string } };
      target: string;
      pool: { ud: string; sameLemma?: boolean }[];
    }[] = [
      {
        name: "Latin verb (dedups InflClass, prefers same-lemma finite forms)",
        pack: latPack,
        target: "VERB Aspect=Imp|InflClass=LatX|Mood=Ind|Number=Sing|Person=1|Tense=Pres|VerbForm=Fin|Voice=Act",
        pool: [
          { ud: "VERB Aspect=Imp|InflClass=LatA|Mood=Ind|Number=Sing|Person=1|Tense=Pres|VerbForm=Fin|Voice=Act" }, // duplicate sig!
          { ud: "VERB Aspect=Imp|InflClass=LatX|Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin|Voice=Act", sameLemma: true },
          { ud: "VERB Aspect=Perf|InflClass=LatX|Mood=Ind|Number=Sing|Person=1|Tense=Past|VerbForm=Fin|Voice=Act", sameLemma: true },
          { ud: "VERB Aspect=Imp|InflClass=LatX|Mood=Sub|Number=Sing|Person=1|Tense=Pres|VerbForm=Fin|Voice=Act" },
          { ud: "VERB Aspect=Perf|Case=Nom|Gender=Masc|InflClass=LatX|Number=Sing|VerbForm=Part|Voice=Pass" }, // participle: penalized
        ],
      },
      {
        name: "Greek noun (dedups Gender on NOUN)",
        pack: grcPack,
        target: "NOUN Case=Acc|Gender=Fem|Number=Sing",
        pool: [
          { ud: "NOUN Case=Acc|Gender=Masc|Number=Sing" }, // duplicate sig!
          { ud: "NOUN Case=Nom|Gender=Fem|Number=Sing", sameLemma: true },
          { ud: "NOUN Case=Gen|Gender=Fem|Number=Sing", sameLemma: true },
          { ud: "NOUN Case=Dat|Gender=Fem|Number=Sing" },
          { ud: "NOUN Case=Acc|Gender=Fem|Number=Plur" },
        ],
      },
      {
        name: "Hebrew verb (binyan & aspect/person)",
        pack: hboPack,
        target: "VERB Aspect=Perf|Gender=Masc|HebBinyan=PAAL|Number=Sing|Person=3|VerbForm=Fin",
        pool: [
          { ud: "VERB Aspect=Perf|Gender=Fem|HebBinyan=PAAL|Number=Sing|Person=3|VerbForm=Fin", sameLemma: true },
          { ud: "VERB Aspect=Imp|Gender=Masc|HebBinyan=PAAL|Number=Sing|Person=3|VerbForm=Fin", sameLemma: true },
          { ud: "VERB Gender=Masc|HebBinyan=PAAL|HebConj=Wayyiqtol|Number=Sing|Person=3|VerbForm=Fin" },
          { ud: "VERB Aspect=Perf|Gender=Masc|HebBinyan=PIEL|Number=Sing|Person=3|VerbForm=Fin" },
        ],
      },
      {
        name: "Arabic verb (dedups Polarity, contrasts mood/aspect/person)",
        pack: araPack,
        target: "VERB Aspect=Imp|Gender=Masc|Mood=Ind|Number=Sing|Person=3|VerbForm=Fin|Voice=Act",
        pool: [
          { ud: "VERB Aspect=Imp|Gender=Masc|Mood=Ind|Number=Sing|Person=3|Polarity=Neg|VerbForm=Fin|Voice=Act" }, // duplicate sig!
          { ud: "VERB Aspect=Imp|Gender=Masc|Mood=Sub|Number=Sing|Person=3|VerbForm=Fin|Voice=Act", sameLemma: true },
          { ud: "VERB Aspect=Imp|Gender=Masc|Mood=Jus|Number=Sing|Person=3|VerbForm=Fin|Voice=Act" },
          { ud: "VERB Aspect=Perf|Gender=Masc|Number=Sing|Person=3|VerbForm=Fin|Voice=Act" },
        ],
      },
      {
        name: "Old Norse / Old English / Sanskrit / Italian",
        pack: nonPack,
        target: "NOUN Case=Gen|Definite=Ind|Gender=Masc|Number=Sing",
        pool: [
          { ud: "NOUN Case=Nom|Definite=Ind|Gender=Masc|Number=Sing", sameLemma: true },
          { ud: "NOUN Case=Dat|Definite=Ind|Gender=Masc|Number=Sing", sameLemma: true },
          { ud: "NOUN Case=Acc|Definite=Ind|Gender=Masc|Number=Sing" },
          { ud: "NOUN Case=Gen|Definite=Def|Gender=Masc|Number=Sing" },
        ],
      },
      {
        name: "Italian verb (labelOf dedups unmarked Voice=Act and skips empty labels)",
        pack: itaPack,
        target: "VERB Aspect=Perf|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act",
        pool: [
          { ud: "VERB Aspect=Perf|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin" }, // same rendered label!
          { ud: "VERB Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act", sameLemma: true },
          { ud: "VERB Aspect=Perf|Mood=Ind|Number=Sing|Person=2|Tense=Past|VerbForm=Fin|Voice=Act", sameLemma: true },
          { ud: "VERB Aspect=Perf|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Pass" },
        ],
      },
    ];

    for (const c of cases) {
      const choices = pickMorphDistractors(c.target, c.pool, {
        count: 3,
        rng: mulberry32(42),
        labelOf: (ud) => c.pack.describeMorph(ud).form,
      });
      expect(choices.length).toBe(4);
      expect(choices.filter((ch) => ch.correct)).toHaveLength(1);
      const renderedForms = choices.map((ch) => c.pack.describeMorph(ch.morph).form);
      // Every rendered label must be non-empty and pairwise distinct.
      for (const f of renderedForms) expect(f.length).toBeGreaterThan(0);
      expect(new Set(renderedForms).size).toBe(choices.length);
    }

    // Empty-form targets (Italian possessive pronoun with no gender/number) are skipped when labelOf is provided.
    expect(pickMorphDistractors(
      "PRON Person=2|Poss=Yes|PronType=Prs",
      [{ ud: "PRON Number=Sing|Person=2|PronType=Prs" }],
      { labelOf: (ud) => itaPack.describeMorph(ud).form },
    )).toEqual([]);

    // Spot-check Old English, Sanskrit, Italian, and Classical Chinese signature handling.
    expect(angPack.describeMorph("ADJ Case=Dat|Degree=Pos|Gender=Masc|Number=Sing|Strength=Strong").form).toContain("dative");
    expect(inflectionSignature("ADJ Case=Dat|Degree=Pos|Gender=Masc|Number=Sing|Strength=Strong")?.key)
      .toBe("ADJ|Case=Dat|Gender=Masc|Number=Sing|Strength=Strong");
    expect(sanPack.describeMorph("NOUN Case=Loc|Gender=Neut|Number=Sing").form).toContain("locative");
    expect(itaPack.describeMorph("VERB Aspect=Perf|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin").form).toContain("past historic");
    expect(lzhPack.describeMorph("VERB Gloss=learn|Xpos=動詞-行為-態度").form).toContain("learn");
    expect(inflectionSignature("VERB Gloss=learn|Xpos=動詞-行為-態度")).toBeNull();
  });
});

describe("paradigm-cell cloze drills", () => {
  const dagr: Paradigm = {
    lemma: "dagr",
    kind: "noun",
    label: "strong a-stem",
    cells: {
      "|nsi": ["dagr"],
      "|asi": ["dag"],
      "|dsi": ["degi"],
      "|gsi": ["dags"],
      "|npi": ["dagar"],
      "|api": ["daga"],
      "|dpi": ["dǫgum"],
      "|gpi": ["daga"],
    },
    attested: {
      "|nsi": { dagr: 5 },
      "|gsi": { dags: 4 },
      "|dpi": { dögum: 2 },
    },
    source: "wiktionary",
  };

  test("selects attested cells with distinct answers and non-overlapping distractors", () => {
    const targets = buildParadigmDrill(dagr, { maxTargets: 3, distractorCount: 3, rng: mulberry32(7) });
    expect(targets).toHaveLength(3);
    // All 3 attested cells should be chosen ahead of unattested ones.
    expect(new Set(targets.map((t) => t.cellKey))).toEqual(new Set(["|nsi", "|gsi", "|dpi"]));
    const dpi = targets.find((t) => t.cellKey === "|dpi")!;
    expect(dpi.attestedCount).toBe(2);
    expect(dpi.acceptedForms).toContain("dǫgum");
    expect(dpi.acceptedForms).toContain("dögum");
    for (const t of targets) {
      expect(t.distractors.length).toBe(3);
      for (const d of t.distractors) {
        expect(t.acceptedForms.map((f) => f.toLowerCase())).not.toContain(d.toLowerCase());
      }
    }
  });

  test("grades typed answers using language pack fold and skips indeclinable paradigms", () => {
    expect(checkParadigmAnswer("  Dags ", ["dags"], nonPack.fold)).toBe(true);
    expect(checkParadigmAnswer("dögum", ["dǫgum", "dögum"], nonPack.fold)).toBe(true);
    expect(checkParadigmAnswer("dagr", ["dags"], nonPack.fold)).toBe(false);
    expect(checkParadigmAnswer("   ", ["dags"], nonPack.fold)).toBe(false);

    const indecl: Paradigm = {
      lemma: "andvana",
      kind: "adj",
      label: "indeclinable adjective",
      cells: { "str|nsm": ["andvana"] },
      attested: {},
      source: "wiktionary",
    };
    expect(buildParadigmDrill(indecl)).toEqual([]);
  });

  test("prioritizes cells matching learner-saved/looked-up variant spellings and ranks drill tiers by focus", () => {
    const vedere: Paradigm = {
      lemma: "vedere",
      kind: "verb",
      cells: {
        "|inf": ["vedere"],
        "|ger": ["vedendo", "veggendo"],
        "pres|1s": ["vedo", "veggo"],
        "pres|3s": ["vede"],
        "pres|3p": ["vedono", "veggono"],
      },
      attested: {
        "|inf": { vedere: 80 },
        "|ger": { veggiendo: 1 },
        "pres|1s": { veggo: 25 },
        "pres|3s": { vede: 120 },
        "pres|3p": { veggono: 40 },
      },
      source: "wiktionary",
    };

    // Despite `|ger` having only 1 attestation (and an archaic text-only spelling `veggiendo`),
    // passing `priorityForms: new Set(["veggiendo"])` puts `|ger` first.
    const targets = buildParadigmDrill(vedere, {
      maxTargets: 1,
      distractorCount: 3,
      rng: mulberry32(99),
      priorityForms: new Set(["veggiendo"]),
    });
    expect(targets).toHaveLength(1);
    expect(targets[0]!.cellKey).toBe("|ger");
    expect(targets[0]!.acceptedForms).toContain("veggiendo");

    // Parsing drill tiers: saved cards > recent lookups > random samples within the selected focus.
    expect(morphDrillTier(VOCAB_KNOWN, "known", "card")).toBeLessThan(morphDrillTier(VOCAB_KNOWN, "known", "lookup"));
    expect(morphDrillTier(VOCAB_KNOWN, "known", "lookup")).toBeLessThan(morphDrillTier(VOCAB_KNOWN, "known", "sample"));
    // Non-known saved cards do not overtake known words when filtering to Known words.
    expect(morphDrillTier(VOCAB_KNOWN, "known", "sample")).toBeLessThan(morphDrillTier(VOCAB_LEARNING, "known", "card"));
    // Known saved cards do not overtake learning words when filtering to Learning/new.
    expect(morphDrillTier(VOCAB_LEARNING, "learning", "sample")).toBeLessThan(morphDrillTier(VOCAB_KNOWN, "learning", "card"));

    // Paradigm drill tiers: Known words with saved cards lead Known focus; Frequent stays flat.
    expect(paradigmDrillTier(VOCAB_KNOWN, 1, "known", true, false))
      .toBeLessThan(paradigmDrillTier(VOCAB_KNOWN, 1, "known", false, true));
    expect(paradigmDrillTier(VOCAB_KNOWN, 1, "known", false, true))
      .toBeLessThan(paradigmDrillTier(VOCAB_KNOWN, 0, "known", false, false));
    expect(paradigmDrillTier(VOCAB_KNOWN, 5, "frequent", true, true)).toBe(0);
    expect(paradigmDrillTier(VOCAB_NEW, 0, "frequent", false, false)).toBe(0);
  });
});

describe("bulk vocabulary status planning", () => {
  test("onlyNew preserves Learning/Familiar words while promoting untouched New words and supports exact Undo", () => {
    const state = new Map<number, VocabStatus>([
      [1, VOCAB_NEW],
      [2, VOCAB_LEARNING],
      [3, VOCAB_FAMILIAR],
      [4, VOCAB_KNOWN],
    ]);
    const get = (id: number) => state.get(id) ?? VOCAB_NEW;

    // Sweep untouched words to Known: only lemma 1 (New) and lemma 5 (implicit New) change.
    const swept = planBulkVocabChanges(
      [1, 2, 3, 4, 5, 1].map((lemmaId) => ({ lemmaId, status: VOCAB_KNOWN })),
      get,
      true,
    );
    expect(swept).toEqual([
      { lemmaId: 1, prevStatus: VOCAB_NEW, status: VOCAB_KNOWN },
      { lemmaId: 5, prevStatus: VOCAB_NEW, status: VOCAB_KNOWN },
    ]);
    for (const c of swept) state.set(c.lemmaId, c.status);

    // Explicit overwrite (onlyNew = false) updates Learning & Familiar too, skipping already-Known.
    const forced = planBulkVocabChanges(
      [2, 3, 4].map((lemmaId) => ({ lemmaId, status: VOCAB_KNOWN })),
      get,
      false,
    );
    expect(forced).toEqual([
      { lemmaId: 2, prevStatus: VOCAB_LEARNING, status: VOCAB_KNOWN },
      { lemmaId: 3, prevStatus: VOCAB_FAMILIAR, status: VOCAB_KNOWN },
    ]);
    for (const c of forced) state.set(c.lemmaId, c.status);

    // Exact Undo restores previous statuses verbatim.
    const restored = planBulkVocabChanges(
      forced.map((c) => ({ lemmaId: c.lemmaId, status: c.prevStatus })),
      get,
      false,
    );
    expect(restored).toEqual([
      { lemmaId: 2, prevStatus: VOCAB_KNOWN, status: VOCAB_LEARNING },
      { lemmaId: 3, prevStatus: VOCAB_KNOWN, status: VOCAB_FAMILIAR },
    ]);
  });
});
