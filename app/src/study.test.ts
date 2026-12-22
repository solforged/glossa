import { Database } from "bun:sqlite";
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
  availableParadigmKinds,
  blankAnswerForms,
  buildFtsQuery,
  buildParadigmDrill,
  checkParadigmAnswer,
  computeWorkCoverage,
  createGrammarMatcher,
  foldGloss,
  formatInterval,
  formatSessionDuration,
  grammarDimension,
  grammarFeatureLabel,
  isRtlLang,
  packGrammarFeatureLabel,
  grammarFeaturesOf,
  highlightSnippet,
  inflectionSignature,
  matchesTextQuery,
  mergeVocabStatusAfterReview,
  morphDrillTier,
  morphFillsTable,
  mulberry32,
  nextSyncTimestamp,
  nextVocabStatus,
  paradigmDrillTier,
  pickMorphDistractors,
  formatTimeUntil,
  newCardDueAt,
  planBulkVocabChanges,
  rankPassagesIPlusOne,
  requeueReviewCard,
  resolveCardSegment,
  scheduleReview,
  selectFocusGrammarFeatures,
  scriptLangForText,
  summarizeReviewScope,
  toCsv,
  truncateAtWord,
  VOCAB_KNOWN,
  VOCAB_LEARNING,
  VOCAB_NEW,
  vocabCycleHint,
  vocabFocusAdmits,
  wordClassOptions,
  type NewItemIntro,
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
    // Even an Easy first review stays Learning: Known needs three weeks' stability.
    expect(r4.status).toBe(VOCAB_LEARNING);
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

    // Lapsing a mature card caps stability at 3 days instead of weeks out; short cards keep the 6h floor.
    const matureLapse = scheduleReview({ stability: 100, difficulty: 4, dueAt: now, updatedAt: now - 100 * 86_400_000, status: VOCAB_KNOWN }, 1, now);
    expect(matureLapse.stability).toBe(3);
    expect(matureLapse.intervalDays).toBe(3);
    const shortLapse = scheduleReview({ stability: 0.5, difficulty: 5, dueAt: now, updatedAt: now - 43_200_000, status: VOCAB_LEARNING }, 1, now);
    expect(shortLapse.stability).toBe(0.25);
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

  test("mergeVocabStatusAfterReview promotes upward without demoting Known lemmas", () => {
    // Drilling an archaic form of a Known lemma (e.g. veggiendo -> vedere) never demotes it.
    expect(mergeVocabStatusAfterReview(VOCAB_KNOWN, VOCAB_LEARNING)).toBe(VOCAB_KNOWN);
    // New and Learning lemmas still graduate upward as card stability grows.
    expect(mergeVocabStatusAfterReview(VOCAB_NEW, VOCAB_LEARNING)).toBe(VOCAB_LEARNING);
    expect(mergeVocabStatusAfterReview(VOCAB_LEARNING, VOCAB_KNOWN)).toBe(VOCAB_KNOWN);
  });
});

describe("i+1 passage ranking", () => {
  test("cold start prioritizes common-vocabulary starter passages", () => {
    const rows = [
      { rowId: 1, workId: 1, ord: 0, cite: "1", lemmasBlob: encodeIdList([1, 2]) },
      { rowId: 2, workId: 1, ord: 1, cite: "2", lemmasBlob: encodeIdList([500, 600, 700, 800, 900]) },
      { rowId: 3, workId: 1, ord: 2, cite: "3", lemmasBlob: encodeIdList([1, 3, 5, 8, 12]) },
    ];
    expect(rankPassagesIPlusOne(rows, new Set()).map((r) => r.rowId)).toEqual([3, 2]);
  });

  test("surfaces 1–3 unknown-word passages ahead of 0-unknown and hard passages", () => {
    const known = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const rows = [
      { rowId: 1, workId: 1, ord: 0, cite: "1", lemmasBlob: encodeIdList([1, 2, 8, 9, 10]) },
      { rowId: 2, workId: 1, ord: 1, cite: "2", lemmasBlob: encodeIdList([1, 2, 3, 4, 5, 6, 7, 20]) },
      { rowId: 3, workId: 1, ord: 2, cite: "3", lemmasBlob: encodeIdList([1, 2, 20, 21, 22, 23, 24]) },
      { rowId: 4, workId: 1, ord: 3, cite: "4", lemmasBlob: encodeIdList([1, 2, 3, 4, 20, 21]) },
    ];
    const ranked = rankPassagesIPlusOne(rows, known);
    expect(ranked.map((r) => r.rowId)).toEqual([2, 4, 1, 3]);
    expect(ranked[0]!.unknownIds).toEqual([20]);
  });

  test("recommends a recurring formula once, at its first occurrence, variants included", () => {
    const formula = encodeIdList([1, 2, 3, 4, 5, 6]);
    const rows = [
      { rowId: 1, workId: 1, ord: 0, cite: "1", lemmasBlob: formula },
      { rowId: 2, workId: 1, ord: 1, cite: "2", lemmasBlob: encodeIdList([1, 2, 3, 7, 8]) },
      { rowId: 3, workId: 2, ord: 0, cite: "1", lemmasBlob: formula },
      { rowId: 4, workId: 3, ord: 0, cite: "2.2", lemmasBlob: encodeIdList([1, 2, 3, 4, 5, 9]) },
      { rowId: 5, workId: 2, ord: 1, cite: "7.8", lemmasBlob: encodeIdList([1, 2, 3, 4, 5, 6, 10]) },
    ];
    expect(rankPassagesIPlusOne(rows, new Set()).map((r) => r.rowId)).toEqual([1, 2]);
  });
});

describe("daily cap on new items", () => {
  // Local noon, so a whole day either side stays on the same calendar dates in any time zone.
  const noon = new Date(2026, 11, 19, 12).getTime();
  const day = (offset: number, hour = 9) => new Date(2026, 11, 19 + offset, hour).getTime();
  const intros = (count: number, at: number, reviewed = false): NewItemIntro[] =>
    Array.from({ length: count }, () => ({ introducedAt: at, reviewed }));

  test("an item enters review now while fewer than 20 have been introduced today", () => {
    expect(newCardDueAt(noon, intros(19, day(0)))).toBe(noon);
  });

  test("reviewing a new item today does not free its slot", () => {
    const today = [...intros(12, day(0)), ...intros(8, day(0, 8), true)];
    expect(newCardDueAt(noon, today)).toBe(day(1, 0));
  });

  test("the 21st item today starts on the first later day with room", () => {
    expect(newCardDueAt(noon, intros(20, day(0)))).toBe(day(1, 0));
    expect(newCardDueAt(noon, [...intros(20, day(0), true), ...intros(20, day(1, 0))])).toBe(day(2, 0));
  });

  test("an item held back to a day takes that day's room, reviewed or not", () => {
    const nextNoon = day(1, 12);
    const heldBack = intros(5, day(1, 0), true);
    expect(newCardDueAt(nextNoon, [...heldBack, ...intros(14, nextNoon)])).toBe(nextNoon);
    expect(newCardDueAt(nextNoon, [...heldBack, ...intros(15, nextNoon)])).toBe(day(2, 0));
  });

  test("overdue unreviewed items count for today; reviewed ones from earlier days do not", () => {
    expect(newCardDueAt(noon, [...intros(15, day(-3)), ...intros(5, day(0))])).toBe(day(1, 0));
    expect(newCardDueAt(noon, [...intros(15, day(-3), true), ...intros(5, day(0))])).toBe(noon);
  });
});

describe("what review has ahead", () => {
  const now = new Date(2026, 11, 19, 12).getTime();
  const at = (days: number, hour: number, min = 0) => new Date(2026, 11, 19 + days, hour, min).getTime();
  const row = (over: { dueAt: number | null; unreviewed?: boolean; inReview?: boolean }) =>
    ({ lang: "la", corpusId: "latin", kind: "word" as const, inReview: true, ...over });

  test("the next due time is the first item reviewed before; cap-held new items are counted apart", () => {
    const summary = summarizeReviewScope([
      row({ dueAt: now - 1000 }),
      row({ dueAt: at(0, 15) }),
      row({ dueAt: at(2, 9) }),
      row({ dueAt: at(1, 0), unreviewed: true }),
      row({ dueAt: at(1, 0), unreviewed: true }),
      row({ dueAt: at(2, 0), unreviewed: true }),
    ], now);
    expect(summary.dueCount).toBe(1);
    expect(summary.nextDueAt).toBe(at(0, 15));
    expect(summary.heldNew).toBe(3);
    expect(summary.heldNewAt).toBe(at(1, 0));
  });

  test("Known words out of review and items outside the filter are not ahead", () => {
    const summary = summarizeReviewScope([
      row({ dueAt: at(1, 0), unreviewed: true, inReview: false }),
      { ...row({ dueAt: at(0, 14) }), kind: "form" as const },
    ], now, { kind: "word" });
    expect(summary.nextDueAt).toBeNull();
    expect(summary.heldNew).toBe(0);
    expect(summary.heldNewAt).toBeNull();
  });

  test("formatTimeUntil names minutes, hours, tomorrow, then days", () => {
    expect(formatTimeUntil(now + 20_000, now)).toBe("in under a minute");
    expect(formatTimeUntil(now + 40 * 60_000, now)).toBe("in 40 min");
    expect(formatTimeUntil(now + 3 * 3_600_000, now)).toBe("in 3 h");
    expect(formatTimeUntil(at(1, 9), now)).toBe("in 21 h");
    expect(formatTimeUntil(at(1, 14), now)).toBe("tomorrow");
    expect(formatTimeUntil(at(5, 9), now)).toBe("in 5 days");
  });
});

describe("FTS5 query builder & snippet highlighter", () => {
  test("escapes FTS5 operators, supports phrases, asks for beginnings only with *, and splits CJK", () => {
    const q1 = buildFtsQuery('NOT "principe nuovo" virtù', itaPack.searchKey, itaPack.searchContext, "src");
    expect(q1.ftsQuery).toBe('src:"not" AND src:"principe nuovo" AND src:"virtu"');
    const starred = buildFtsQuery('virt* "principe nuo"* princ', itaPack.searchKey, itaPack.searchContext, "src");
    expect(starred.ftsQuery).toBe('src:"virt"* AND src:"principe nuo"* AND src:"princ"');
    expect(starred.typed.map((t) => t.raw)).toEqual(["virt", "principe nuo", "princ"]);

    const q2 = buildFtsQuery("學而", lzhPack.searchKey, lzhPack.searchContext, "src");
    expect(q2.ftsQuery).toBe('src:"學 而"');

    const q3 = buildFtsQuery("عُمران", araPack.searchKey, araPack.searchContext);
    expect(q3.ftsQuery).toBe('"عمران"');
  });

  test("matches terms across columns when one term needs different source and translation folds", () => {
    using db = new Database(":memory:");
    db.exec(`CREATE VIRTUAL TABLE rows_fts USING fts5(src, tr, content='');
      INSERT INTO rows_fts(src, tr) VALUES ('loue', 'song'), ('loue', 'other'), ('other', 'love song'), ('other', 'song');`);
    const query = buildFtsQuery("love song", latPack.searchKey, latPack.searchContext);
    expect(db.query("SELECT rowid FROM rows_fts WHERE rows_fts MATCH ? ORDER BY rowid").values(query.ftsQuery))
      .toEqual([[1], [3]]);
  });

  test("preserves unfolded English translation terms in Latin, Italian, and Old Norse queries", () => {
    // Latin folds v->u and j->i on src, but English translations stay unfolded.
    const latTr = buildFtsQuery("love Juno", latPack.searchKey, latPack.searchContext, "tr");
    expect(latTr.ftsQuery).toBe('tr:"love" AND tr:"juno"');
    expect(latTr.trTerms).toEqual(["love", "juno"]);

    const latBoth = buildFtsQuery("love", latPack.searchKey, latPack.searchContext);
    expect(latBoth.ftsQuery).toBe('(src:"loue" OR tr:"love")');
    expect(latBoth.terms).toEqual(["loue"]);
    expect(latBoth.trTerms).toEqual(["love"]);

    // Apostrophes and hyphens remain intact for unicode61 phrase matching on tr.
    const itaTr = buildFtsQuery("God's grace", itaPack.searchKey, itaPack.searchContext, "tr");
    expect(itaTr.ftsQuery).toBe('tr:"god\'s" AND tr:"grace"');
    const nonTr = buildFtsQuery("well-known", nonPack.searchKey, nonPack.searchContext, "tr");
    expect(nonTr.ftsQuery).toBe('tr:"well-known"');

    // Translation snippet highlighting folds as a translation (matching "love", not "loue").
    const trHtml = highlightSnippet("Fierce Juno's love for naïve Carthage.", latTr.typed);
    expect(trHtml).toContain("<mark>Juno</mark>");
    expect(trHtml).toContain("<mark>love</mark>");
  });

  test("marks whole source words, with the accents typed and any left out", () => {
    const text = "La virtù, la virtu, e le virtuose opere.";
    const marked = (query: string) => highlightSnippet(text, buildFtsQuery(query, itaPack.searchKey).typed, itaPack);
    expect(marked("virtu")).toBe("La <mark>virtù</mark>, la <mark>virtu</mark>, e le virtuose opere.");
    expect(marked("virtù")).toBe("La <mark>virtù</mark>, la virtu, e le virtuose opere.");
    expect(marked("virtu*")).toContain("<mark>virtuose</mark>");
  });
});

describe("web shell pure HTML renderers", () => {
  const site: PackedSiteMeta = {
    id: "italian",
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
  const PROSE = { levels: [{ name: "Chapter" }], paragraphMarks: true, sources: {} } as const;
  const UNLISTED = { levels: [{ name: "Line" }], sources: {} };
  const LISTED = { levels: [{ name: "Chapter", list: true }], sources: {} };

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
    expect(renderRowHtml({ ...row, continues: true }, site, itaPack, ["it", "en"], analyses, {}, false, PROSE)).toContain('class="row continues"');
    expect(renderRowHtml(row, site, itaPack, ["it"], analyses, {}, false, UNLISTED)).toContain('<section class="row" ');
    expect(html).toContain('data-t="0"');
    expect(html).toContain('data-context-gloss="all &quot;together&quot;">Tutti');
    expect(html.match(/data-context-gloss=/g)).toHaveLength(1);
    expect(html).toContain('data-s="1"');
    expect(html).toContain('data-s="3"');
    expect(html).toContain('class="bm-btn is-saved"');
    expect(html).toContain("All states.");
  });

  test("renderRowHtml renders speaker cues above numbered verse on both source and translation sides", () => {
    const row: DecodedRow = {
      id: 2,
      ord: 1,
      cite: "354",
      continues: false,
      sourceUnits: [{ kind: "stanza", firstLine: 354, speaker: "Faust", lines: [[["Habe", [1]], " nun, ach!"], [["Philosophie", [2]]]] }],
      translationSides: [[{ kind: "stanza", stichic: true, speaker: "Faust", lines: ["I’ve studied now Philosophy", "And Jurisprudence, Medicine,—"] }]],
    };
    const html = renderRowHtml(row, site, itaPack, ["it", "en"], {}, {}, false, UNLISTED);
    expect(html).toContain('<div class="stanza stichic"><span class="speaker">Faust</span><div class="l" data-n="354">');
    expect(html).toContain('<div class="stanza stichic"><span class="speaker">Faust</span><div class="l">I’ve studied now Philosophy</div>');
    expect(html).toContain('<div class="l" data-n="355"><span class="lnum" aria-hidden="true">355</span>');
  });

  test("renderWordPanelBody includes the head line's parse and status dot, and dictionary HTML", () => {
    const html = renderWordPanelBody({
      readerId: "italian",
      workSlug: "principe",
      cite: "1.1",
      tokIdx: 0,
      cards: [],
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
    });
    expect(html).toContain("stato");
    expect(html).toContain("looked up 2×");
    expect(html).toContain('class="an-dot" data-cycle-status="1"');
    expect(html).toContain('data-morph="NOUN Gender=Masc|Number=Plur"');
    expect(html).toContain("state, polity");
    expect(html).toContain("Save word");
    expect(html).toContain("Save form");
    expect(html).not.toContain("wp-note-row");
    expect(html.startsWith('<p lang="en"><strong>In context:</strong> political &lt;entities&gt;</p>')).toBe(true);

    // When a word card is already saved at this token alongside another passage of the same lemma,
    // render toggle metadata (`data-card-id`, `data-other-cards`, `aria-pressed="true"`). A form card
    // at the same token is its own toggle and does not count as one of the word's cards.
    const savedHtml = renderWordPanelBody({
      readerId: "italian",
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
        { id: 42, lang: "it", lemma: "stato", homograph: "", corpusId: "italian", workSlug: "principe", cite: "1.1", tokIdx: 0, kind: "word", morphUd: null, userNote: null, dueAt: 1, stability: null, difficulty: null, reviewedAt: null, createdAt: 1, quote: null, placed: true },
        { id: 43, lang: "it", lemma: "stato", homograph: "", corpusId: "italian", workSlug: "principe", cite: "2.3", tokIdx: 4, kind: "word", morphUd: null, userNote: null, dueAt: 1, stability: null, difficulty: null, reviewedAt: null, createdAt: 2, quote: null, placed: true },
        { id: 44, lang: "it", lemma: "stato", homograph: "", corpusId: "italian", workSlug: "principe", cite: "1.1", tokIdx: 0, kind: "form", morphUd: "NOUN Gender=Masc|Number=Plur", userNote: null, dueAt: 1, stability: null, difficulty: null, reviewedAt: null, createdAt: 3, quote: null, placed: true },
      ],
    });
    expect(savedHtml).toContain('data-save-card="word" data-card-id="42" data-other-cards="1"');
    expect(savedHtml).toContain('data-save-card="form" data-card-id="44" data-other-cards="0"');
    expect(savedHtml).toContain('data-wp-note-card="42"');
    expect(savedHtml).toContain("Add word note");
    expect(savedHtml).toContain("Add form note");
    expect(savedHtml).toContain("✓ Word saved");
    expect(savedHtml).toContain("✓ Form saved");

    const badgedHtml = renderWordPanelBody({
      readerId: "italian",
      workSlug: "principe",
      cite: "1.1",
      tokIdx: 0,
      cards: [],
      word: "stati",
      site,
      pack: itaPack,
      analyses: [
        { id: 1, lemmaId: 5, lemma: "stato", homograph: "", morph: "NOUN Gender=Masc|Number=Plur", src: "e", seg: null, count: 120 },
      ],
      dicts: {},
      partDicts: {},
      paradigms: {},
      vocab: {},
      sourceNotes: { e: '<span class="badge">machine-tagged</span>' },
    });
    expect(badgedHtml).toContain('<span class="badge">machine-tagged</span>');
    expect(html).not.toContain("machine-tagged");
  });

  test("renderWordPanelBody offers an uninflected language no form card and no parsing or form-search links", () => {
    const html = renderWordPanelBody({
      readerId: "chinese",
      workSlug: "daojing",
      cite: "1.1",
      tokIdx: 0,
      cards: [],
      word: "天",
      site,
      pack: lzhPack,
      analyses: [
        { id: 1, lemmaId: 7, lemma: "天", homograph: "", morph: "NOUN Case=Loc|Gloss=heaven", src: "e", seg: null, count: 30 },
      ],
      dicts: {},
      partDicts: {},
      paradigms: {},
      vocab: {},
      grammar: {},
    });
    expect(html).toContain("Save word");
    expect(html).toContain('class="gchips"');
    expect(html).not.toContain("Save form");
    expect(html).not.toContain("Drill parsing");
    expect(html).not.toContain("/forms?");
  });

  test("renderWordPanelBody renders multi-paragraph Toynbee names with clickable Commedia citations", () => {
    const danteSite: PackedSiteMeta = {
      ...site,
      id: "italian",
      sides: [
        { id: "it", role: "source", label: "Italian" },
        { id: "en", role: "translation", label: "English", lang: "en" },
      ],
    };
    const html = renderWordPanelBody({
      readerId: "italian",
      workSlug: "inferno-5",
      cite: "5.116",
      tokIdx: 0,
      cards: [],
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
    });
    expect(html).toContain('class="dict-article name-entry"');
    expect(html).not.toContain('<p class="name-gloss">');
    expect(html).toContain('<a class="cite-ref" href="#/italian/read/inferno-5?cite=5.116">Inf. 5.116</a>');
    expect(html).toContain('<a class="cite-ref" href="#/italian/read/purgatorio-12?cite=12.49">Purg. 12.49–51</a>');
    expect(html).toContain('<a class="cite-ref" href="#/italian/read/paradiso-16?cite=16.112">Par. 16.112–14</a>');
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
      cards: [],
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
    });
    expect(html).toContain("paradigm-details");
    expect(html).toContain("Declension");
    expect(html).toContain("dags");
    expect(html).toContain("is-current");
  });

  test("Sanskrit display script conversion, Devanagari default, and searchContext work in browser-safe pack", () => {
    expect(sanPack.defaultScript).toBe("deva");
    expect(sanPack.scripts?.[0]?.convert("dharmakṣetre kurukṣetre")).toBe("धर्मक्षेत्रे कुरुक्षेत्रे");
    expect(sanPack.scripts?.[0]?.convert("agnim īḻe purohitaṃ")).toBe("अग्निम् ईळे पुरोहितं");
    const q = buildFtsQuery("saṃjaya", sanPack.searchKey, sanPack.searchContext, "src");
    const q2 = buildFtsQuery("sañjaya", sanPack.searchKey, sanPack.searchContext, "src");
    expect(q.ftsQuery).toBe(q2.ftsQuery);
  });

  test("renderWordPanelBody renders Sanskrit sandhi strip, IAST transliteration, and lang-tagged dictionary headwords", () => {
    const sanSite: PackedSiteMeta = {
      ...site,
      id: "sanskrit",
      sides: [
        { id: "sa", role: "source", label: "Sanskrit" },
        { id: "en", role: "translation", label: "English", lang: "en" },
      ],
    };
    const html = renderWordPanelBody({
      readerId: "sanskrit",
      workSlug: "mandala-1",
      cite: "1.1.1",
      tokIdx: 0,
      cards: [],
      word: "ratnadhātamam",
      site: sanSite,
      pack: sanPack,
      analyses: [
        { id: 1, lemmaId: 10, lemma: "ratna", homograph: "", morph: "NOUN Case=Cpd|Gender=Neut", src: "e", seg: "ratna", count: 42 },
        { id: 2, lemmaId: 11, lemma: "dhātama", homograph: "", morph: "ADJ Case=Acc|Gender=Masc|Number=Sing", src: "e", seg: "dhātamam", count: 5 },
      ],
      dicts: {
        ratna: { entries: { dcs: [{ head: "ratna", sections: [{ grammar: "n.", senses: [{ gloss: "treasure, jewel" }] }] }] } },
        dhātama: { entries: { dcs: [{ head: "dhātama", sections: [{ grammar: "adj.", senses: [{ gloss: "bestowing most richly" }] }] }] } },
      },
      partDicts: {},
      paradigms: {},
      vocab: {},
      showTranslit: true,
    });
    expect(html).toContain('class="sandhi-strip"');
    expect(html).toContain('<span lang="sa-Latn">ratna</span><span class="sandhi-plus" aria-hidden="true"> + </span><span lang="sa-Latn">dhātamam</span>');
    expect(html).toContain('<span class="sandhi-translit">ratna + dhātamam</span>');
    expect(html).toContain('<span class="reading translit">ratna</span>');
    expect(html).toContain('<b class="entry-headword" lang="sa-Latn" data-entry-ui>ratna</b>');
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

    // The chapter number shows once, on the source side: the translation's matching "1" heading is dropped whole.
    const bothHeads: DecodedRow = { ...genRow, translationSides: [[{ kind: "head", label: "1", lines: [] }, { kind: "prose", lines: ["In the beginning"] }]] };
    expect(renderRowHtml(bothHeads, hboSite, hboPack, ["hbo", "en"], {}, {}, false, LISTED).match(/class="chap"/g)).toHaveLength(1);
    expect(renderRowHtml(bothHeads, hboSite, hboPack, ["hbo", "en"], {}, {}, false, LISTED)).not.toContain('<h3 class="rubric"></h3>');

    // Without the source column, the translation keeps its chapter number.
    expect(renderRowHtml(bothHeads, hboSite, hboPack, ["en"], {}, {}, false, LISTED)).toContain('<span class="chap">1</span>');

    // A titled hymn keeps its title but not the number (Rigveda 1.32.1: "32" / "32 Indra").
    const hymn: DecodedRow = { ...genRow, cite: "32.1", sourceUnits: [{ kind: "head", label: "32", lines: [] }], translationSides: [[{ kind: "head", label: "32", lines: ["Indra"] }]] };
    const hymnHtml = renderRowHtml(hymn, hboSite, hboPack, ["hbo", "en"], {}, {}, false, LISTED);
    expect(hymnHtml.match(/class="chap"/g)).toHaveLength(1);
    expect(hymnHtml).toContain('<h3 class="rubric">Indra</h3>');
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
    const bellows = { ...UNLISTED, sources: { en: "Henry Adams Bellows (1923)" } };
    const dupHtml = renderRowHtml(dupStanza, nonSite, nonPack, ["non", "en"], {}, {}, false, bellows);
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
    const shiftedHtml = renderRowHtml(shifted, nonSite, nonPack, ["non", "en"], {}, {}, false, bellows);
    expect(shiftedHtml).toContain('<span class="slabel">15</span>');
    expect(shiftedHtml).toContain('<span class="slabel">16</span>');
    expect(shiftedHtml).toContain('<span class="slabel">Bellows 16</span>');
    const brodeur = { ...UNLISTED, sources: { en: "Arthur Gilchrist Brodeur (1916)" } };
    expect(renderRowHtml(shifted, nonSite, nonPack, ["non", "en"], {}, {}, false, brodeur)).toContain("Brodeur 16");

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

    // A chapter heading numbered like its row (Gylfaginning 1, Bellows's "I") leaves the number to the gutter.
    const chapter: DecodedRow = { ...dupStanza, sourceUnits: [{ kind: "head", label: "1", lines: [[["Frá", [1]]]] }], translationSides: [[{ kind: "head", label: "I", lines: [] }, { kind: "prose", lines: ["King Gylfi"] }]] };
    const chapterHtml = renderRowHtml(chapter, nonSite, nonPack, ["non", "en"], {}, {}, false, LISTED);
    expect(chapterHtml).not.toContain('class="chap"');
    expect(chapterHtml).not.toContain('<h3 class="rubric"></h3>');

    // Two source lines beside two translated paragraphs (Analects 2.5) share grid rows; a third paragraph does not pair.
    const paired: DecodedRow = { ...dupStanza, cite: "5", sourceUnits: [{ kind: "stanza", label: "5", lines: [["a"], ["b"]] }], translationSides: [[{ kind: "prose", lines: ["1. A"] }, { kind: "prose", lines: ["2. B"] }]] };
    expect(renderRowHtml(paired, nonSite, nonPack, ["non", "en"], {}, {}, false, UNLISTED)).toContain('class="row aligned" data-cite="5" data-ord="0" style="--pairs: 2"');
    const unpaired: DecodedRow = { ...paired, translationSides: [[...paired.translationSides[0]!, { kind: "prose", lines: ["3. C"] }]] };
    expect(renderRowHtml(unpaired, nonSite, nonPack, ["non", "en"], {}, {}, false, UNLISTED)).not.toContain("aligned");

    // A translator's heading with nothing on the source side is marked so Source mode can hide it.
    const titleOnly: DecodedRow = { ...dupStanza, cite: "t", sourceUnits: [], translationSides: [[{ kind: "head", lines: ["GYLFAGINNING"] }]] };
    const titleHtml = renderRowHtml(titleOnly, nonSite, nonPack, ["non", "en"], {}, {}, false, UNLISTED);
    expect(titleHtml).toContain('class="row no-source"');
    expect(titleHtml).toContain(">Title</a>");
    expect(titleHtml).not.toContain(">t</a>");
    expect(titleHtml).not.toContain("data-mark-known");
  });
});

describe("per-work vocabulary coverage", () => {
  test("computes unique-lemma, token-weighted, and passage-readiness stats per work", () => {
    const postings = [
      // Work 1: 100 running tokens across 4 lemmas (lemmas 1 & 2 known cover 85/100 tokens)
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
      [2, VOCAB_KNOWN],
      [3, VOCAB_LEARNING],
      [5, VOCAB_KNOWN],
      [6, VOCAB_KNOWN],
    ]);

    const stats = computeWorkCoverage([1, 2, 3], postings, rows, statusById);
    expect(stats).toHaveLength(3);

    const w1 = stats[0]!;
    expect(w1.uniqueLemmas).toBe(4);
    expect(w1.knownUnique).toBe(2);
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

  test("never offers a second right answer: supersets of the answer are dropped, not just ranked last", () => {
    // "wearð": the generic "3rd person singular past" is also true of the specific "… past indicative".
    const wearth = "VERB Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin";
    const superset = "VERB Number=Sing|Person=3|Tense=Past|VerbForm=Fin";
    const others = [
      "VERB Mood=Ind|Number=Plur|Person=3|Tense=Past|VerbForm=Fin",
      "VERB Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin",
      "VERB Mood=Sub|Number=Sing|Person=3|Tense=Past|VerbForm=Fin",
      "VERB Mood=Ind|Number=Sing|Person=2|Tense=Past|VerbForm=Fin",
    ];
    const labelOf = (ud: string) => angPack.describeMorph(ud).form;
    expect(labelOf(wearth)).toBe("3rd person singular past indicative");
    expect(labelOf(superset)).toBe("3rd person singular past");
    // Asking for more distractors than exist forces every candidate that survives the check into the choices.
    for (const seed of [1, 2, 3, 4, 5]) {
      const choices = pickMorphDistractors(wearth, [{ ud: superset, sameLemma: true }, ...others.map((ud) => ({ ud }))], {
        count: 6,
        rng: mulberry32(seed),
        labelOf,
      });
      expect(choices.map((c) => c.morph).sort()).toEqual([wearth, ...others].sort());
    }

    // A pronoun parsed only as "3rd person" (ROM-24): every richer person-3 reading fits it, other persons do not.
    const person3 = "PRON Person=3|PronType=Prs";
    const wrong = ["PRON Number=Sing|Person=2|PronType=Prs", "PRON Person=1|PronType=Prs"];
    const fits = ["PRON Number=Sing|Person=3|PronType=Prs", "PRON Case=Acc|Number=Plur|Person=3|PronType=Prs"];
    const pronounChoices = pickMorphDistractors(person3, [...fits, ...wrong].map((ud) => ({ ud })), { count: 6 });
    expect(pronounChoices.map((c) => c.morph).sort()).toEqual([person3, ...wrong].sort());

    // A participle still contrasts with a finite form although a finite VerbForm is left out of signatures.
    const finite = "VERB Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin";
    const participle = "VERB Number=Sing|Tense=Pres|VerbForm=Part";
    expect(pickMorphDistractors(finite, [{ ud: participle }], { count: 3 }).map((c) => c.morph).sort())
      .toEqual([finite, participle].sort());
  });

  test("leaves out a case the language's tables never print (Old English vocative) but keeps classes without tables", () => {
    const nominative = "NOUN Case=Nom|Gender=Masc|Number=Sing";
    const vocative = "NOUN Case=Voc|Gender=Masc|Number=Sing";
    const pool = [vocative, "NOUN Case=Gen|Gender=Masc|Number=Sing", "NOUN Case=Dat|Gender=Masc|Number=Sing"].map((ud) => ({ ud }));
    const accept = (ud: string) => morphFillsTable(angPack.tables, ud, "Scyld");
    expect(pickMorphDistractors(nominative, pool, { count: 5 }).map((c) => c.morph)).toContain(vocative);
    const choices = pickMorphDistractors(nominative, pool, { count: 5, accept });
    expect(choices).toHaveLength(3);
    expect(choices.map((c) => c.morph)).not.toContain(vocative);
    expect(morphFillsTable(angPack.tables, "ADV Degree=Cmp")).toBe(true);
    expect(morphFillsTable(undefined, vocative)).toBe(true);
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

  test("never blanks a cell that accepts the lemma the prompt header prints", () => {
    // |nsi is attested and would rank first, but the header names "dagr": blanking it would give the answer away.
    const withLemma = buildParadigmDrill(dagr, { maxTargets: 3, rng: mulberry32(7), shownLemma: "Dagr" });
    expect(withLemma.length).toBeGreaterThan(0);
    for (const t of withLemma) {
      expect(t.cellKey).not.toBe("|nsi");
      expect(checkParadigmAnswer("dagr", t.acceptedForms)).toBe(false);
    }
    expect(withLemma.map((t) => t.cellKey)).toContain("|gsi");
    expect(buildParadigmDrill(dagr, { maxTargets: 3, rng: mulberry32(7) }).map((t) => t.cellKey)).toContain("|nsi");

    // A paradigm whose every cell accepts the lemma has no cell to blank.
    const syncretic: Paradigm = {
      lemma: "dagr",
      kind: "noun",
      cells: { "|nsi": ["dagr", "dagrr"], "|vsi": ["dagr"] },
      attested: {},
      source: "wiktionary",
    };
    expect(buildParadigmDrill(syncretic).length).toBeGreaterThan(0);
    expect(buildParadigmDrill(syncretic, { shownLemma: "dagr" })).toEqual([]);
  });

  test("does not accept another cell's form that an edition filed under this cell", () => {
    const tithemi: Paradigm = {
      lemma: "τίθημι",
      kind: "verb",
      cells: {
        "act|aor_ind_3sg": ["ἔθηκε", "ἔθηκεν"],
        "epic:act|aor_ind_3sg": ["θῆκε"],
        "act|aor_ind_3pl": ["ἔθεσαν", "ἔθηκαν"],
        "epic:act|aor_ind_3pl": ["θέσαν"],
      },
      // θέσαν is the 3rd plural, tagged 3rd singular in the treebank; θῆκε is the Epic spelling of this very cell.
      attested: { "act|aor_ind_3sg": { "ἔθηκε": 71, "θῆκε": 50, "θῆκʼ": 9, "θέσαν": 1 } },
      source: "wiktionary",
    };
    const targets = buildParadigmDrill(tithemi, { maxTargets: 4, rng: mulberry32(3), fold: grcPack.fold });
    const sg = targets.find((t) => t.cellKey === "act|aor_ind_3sg")!;
    for (const form of ["ἔθηκε", "ἔθηκεν", "θῆκε", "θῆκʼ"]) expect(sg.acceptedForms).toContain(form);
    expect(sg.acceptedForms).not.toContain("θέσαν");
    expect(sg.attestedCount).toBe(130);
    expect(checkParadigmAnswer("θέσαν", sg.acceptedForms, grcPack.fold)).toBe(false);
  });

  test("blanks every copy of an answer's forms in a cell or its tooltip and nothing else", () => {
    const fold = grcPack.fold;
    const nominative = ["λέγων"];
    // The participle summary row prints the same form as the declined table's nominative.
    expect(blankAnswerForms("λέγων", nominative, fold)).toBe("_____");
    expect(blankAnswerForms("λέγων / λέγοντος", nominative, fold)).toBe("_____ / λέγοντος");
    expect(blankAnswerForms("λέγων\nattested 3× in these texts: λέγων, λέγοντος", nominative, fold))
      .toBe("_____\nattested 3× in these texts: _____, λέγοντος");
    // Whole forms only: a longer form that contains the answer stays, and so does a differently accented spelling.
    expect(blankAnswerForms("λέγοντες / λεγων", nominative, fold)).toBe("λέγοντες / λεγων");
    // Spellings the pack folds together are one form, and neighbouring blanks collapse.
    expect(blankAnswerForms("il / lo / l’ / sul", ["il", "lo", "l'"], itaPack.fold)).toBe("_____ / sul");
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

    // The Vocabulary filter keeps only its cohort (tiers only order it), so Known with no known words is empty.
    const statuses: VocabStatus[] = [VOCAB_NEW, VOCAB_LEARNING, VOCAB_KNOWN];
    expect(statuses.filter((s) => vocabFocusAdmits(s, "known"))).toEqual([VOCAB_KNOWN]);
    expect(statuses.filter((s) => vocabFocusAdmits(s, "learning"))).toEqual([VOCAB_NEW, VOCAB_LEARNING]);
    expect(statuses.filter((s) => vocabFocusAdmits(s, "all"))).toHaveLength(3);
    expect(statuses.filter((s) => vocabFocusAdmits(s, "frequent"))).toHaveLength(3);
  });
});

describe("bulk vocabulary status planning", () => {
  test("onlyNew preserves Learning words while promoting untouched New words and supports exact Undo", () => {
    const state = new Map<number, VocabStatus>([
      [1, VOCAB_NEW],
      [2, VOCAB_LEARNING],
      [3, VOCAB_LEARNING],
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

    // Explicit overwrite (onlyNew = false) updates Learning words too, skipping already-Known.
    const forced = planBulkVocabChanges(
      [2, 3, 4].map((lemmaId) => ({ lemmaId, status: VOCAB_KNOWN })),
      get,
      false,
    );
    expect(forced).toEqual([
      { lemmaId: 2, prevStatus: VOCAB_LEARNING, status: VOCAB_KNOWN },
      { lemmaId: 3, prevStatus: VOCAB_LEARNING, status: VOCAB_KNOWN },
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
      { lemmaId: 3, prevStatus: VOCAB_KNOWN, status: VOCAB_LEARNING },
    ]);
  });
});

describe("status control cycle", () => {
  test("a word without cards cycles New, Learning, Known", () => {
    expect(nextVocabStatus(VOCAB_NEW)).toBe(VOCAB_LEARNING);
    expect(nextVocabStatus(VOCAB_LEARNING)).toBe(VOCAB_KNOWN);
    expect(nextVocabStatus(VOCAB_KNOWN)).toBe(VOCAB_NEW);
    expect(vocabCycleHint(VOCAB_KNOWN, false)).toBe("Click to mark it New");
  });

  test("a word with review cards alternates Learning and Known and never offers New", () => {
    expect(nextVocabStatus(VOCAB_LEARNING, true)).toBe(VOCAB_KNOWN);
    expect(nextVocabStatus(VOCAB_KNOWN, true)).toBe(VOCAB_LEARNING);
    // A New word that already has cards (older data) moves into review instead of staying New.
    expect(nextVocabStatus(VOCAB_NEW, true)).toBe(VOCAB_LEARNING);
    expect(vocabCycleHint(VOCAB_KNOWN, true)).toBe("Click to mark it Learning");
  });
});

describe("grammar feature tracking", () => {
  const aoristOpt = "VERB Mood=Opt|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Mid";
  const imperfect = "VERB Aspect=Imp|Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin|Voice=Act";
  const aoristPart = "VERB Case=Nom|Gender=Masc|Number=Sing|Tense=Past|VerbForm=Part|Voice=Mid,Pass";
  const label = (key: string) => grammarFeatureLabel(key, (m) => grcPack.describeMorph(m));

  test("a Greek tense key carries its aspect, so the aorist never matches the imperfect", () => {
    const aorist = grammarFeaturesOf(aoristOpt).find((k) => k.includes("Tense"))!;
    expect(label(aorist)).toBe("aorist");
    const isAorist = createGrammarMatcher([aorist]);
    expect(isAorist(aoristOpt)).toBe(true);
    expect(isAorist(aoristPart)).toBe(true);
    expect(isAorist(imperfect)).toBe(false);
  });

  test("tracking the optative marks optatives of any verb and nothing else", () => {
    const isOptative = createGrammarMatcher(["Mood=Opt"]);
    expect(label("Mood=Opt")).toBe("optative");
    expect(isOptative(aoristOpt)).toBe(true);
    expect(isOptative("VERB Mood=Opt|Number=Plur|Person=1|Tense=Pres|VerbForm=Fin|Voice=Act")).toBe(true);
    expect(isOptative(imperfect)).toBe(false);
    expect(isOptative("NOUN Case=Dat|Gender=Fem|Number=Plur")).toBe(false);
  });

  test("a form the edition leaves ambiguous counts for each of its readings", () => {
    expect(createGrammarMatcher(["Voice=Mid"])(aoristPart)).toBe(true);
    expect(createGrammarMatcher(["Voice=Pass"])(aoristPart)).toBe(true);
    expect(createGrammarMatcher(["Voice=Act"])(aoristPart)).toBe(false);
  });

  test("a search for several features requires all of them", () => {
    const aoristParticiple = createGrammarMatcher(["Aspect=|Tense=Past", "VerbForm=Part"], true);
    expect(aoristParticiple(aoristPart)).toBe(true);
    expect(aoristParticiple(aoristOpt)).toBe(false);
  });

  test("a noun's own gender and unmarked values are not offered as grammar to learn", () => {
    expect(grammarFeaturesOf("NOUN Case=Dat|Gender=Fem|Number=Plur")).toEqual(["Case=Dat", "Number=Plur"]);
    expect(grammarFeaturesOf(aoristOpt)).not.toContain("VerbForm=Fin");
    // Old Norse leaves the active voice unsaid, so there is nothing to label.
    expect(grammarFeatureLabel("Voice=Act", (m) => nonPack.describeMorph(m))).toBe("");
  });

  test("a noun's state is grammar to learn, labelled as a noun's; an article's and an adjective's are not", () => {
    const construct = "NOUN Case=Gen|Definite=Cons|Gender=Masc|Number=Sing";
    expect(grammarFeaturesOf(construct)).toContain("Definite=Cons");
    expect(grammarFeatureLabel("Definite=Cons", (m) => araPack.describeMorph(m))).toBe("construct state");
    expect(grammarFeatureLabel("Definite=Cons", (m) => hboPack.describeMorph(m))).toBe("construct");
    expect(grammarFeatureLabel("Definite=Def", (m) => nonPack.describeMorph(m))).toBe("with suffixed article");
    expect(grammarFeaturesOf("DET Definite=Def|PronType=Art")).toEqual([]);
    expect(grammarFeaturesOf("ADJ Case=Gen|Definite=Cons|Gender=Masc|Number=Sing")).not.toContain("Definite=Cons");
  });

  test("Hebrew Number feature labels omit unmarked nominal absolute state", () => {
    const hboLabel = (key: string) => grammarFeatureLabel(key, (m) => hboPack.describeMorph(m));
    expect(hboLabel("Number=Sing")).toBe("singular");
    expect(hboLabel("Number=Plur")).toBe("plural");
    expect(hboLabel("Number=Dual")).toBe("dual");
    expect(hboPack.describeMorph("NOUN Number=Sing").form).toBe("singular absolute");
  });

  test("Hebrew infinitive and participle feature keys match their state labels without contradiction", () => {
    const infAbs = "VERB HebBinyan=PAAL|VerbForm=Inf";
    const infCons = "VERB Definite=Cons|HebBinyan=HIFIL|VerbForm=Inf";
    const partAbs = "VERB Gender=Masc|HebBinyan=PAAL|Number=Sing|VerbForm=Part|Voice=Act";
    const partCons = "VERB Definite=Cons|Gender=Masc|HebBinyan=PAAL|Number=Sing|VerbForm=Part|Voice=Act";
    const hboLabel = (key: string) => packGrammarFeatureLabel(key, (m) => hboPack.describeMorph(m));

    expect(grammarFeaturesOf(infAbs)).toContain("Definite=|VerbForm=Inf");
    expect(grammarFeaturesOf(infCons)).toContain("Definite=Cons|VerbForm=Inf");
    expect(grammarFeaturesOf(infCons)).not.toContain("Definite=Cons");
    expect(grammarFeaturesOf(partAbs)).toContain("VerbForm=Part");
    expect(grammarFeaturesOf(partCons)).toContain("Definite=Cons");
    expect(grammarDimension("Definite=|VerbForm=Inf")).toBe("VerbForm");
    expect(grammarDimension("Definite=Cons|VerbForm=Inf")).toBe("VerbForm");

    expect(hboLabel("Definite=|VerbForm=Inf")).toBe("infinitive absolute");
    expect(hboLabel("Definite=Cons|VerbForm=Inf")).toBe("infinitive construct");
    expect(hboLabel("VerbForm=Inf")).toBe("infinitive");
    expect(hboLabel("VerbForm=Part")).toBe("participle");
    expect(hboLabel("Definite=Cons")).toBe("construct");

    const isInfAbs = createGrammarMatcher(["Definite=|VerbForm=Inf"]);
    const isInfCons = createGrammarMatcher(["Definite=Cons|VerbForm=Inf"]);
    const isPart = createGrammarMatcher(["VerbForm=Part"]);
    expect(isInfAbs(infAbs)).toBe(true);
    expect(isInfAbs(infCons)).toBe(false);
    expect(isInfCons(infCons)).toBe(true);
    expect(isInfCons(infAbs)).toBe(false);
    expect(isPart(partAbs)).toBe(true);
    expect(isPart(partCons)).toBe(true);
    // Non-Hebrew infinitives keep their plain VerbForm=Inf key.
    expect(grammarFeaturesOf("VERB Tense=Pres|VerbForm=Inf|Voice=Act")).toContain("VerbForm=Inf");
  });

  test("features the pack cannot label are dropped from the highlight menu, not shown as raw keys", () => {
    const unlabelled = () => { throw new Error("no label"); };
    expect(packGrammarFeatureLabel("Mood=Des", unlabelled)).toBe(null);
    expect(grammarFeatureLabel("Mood=Des", unlabelled)).toBe("Mood Des");
  });
});

describe("CSV export", () => {
  test("quotes fields holding commas, quotes or line breaks and leaves the rest bare", () => {
    expect(toCsv([
      ["Front", "Back"],
      ["μῆνιν <b>ἄειδε</b>", "sing, goddess"],
      ['he said "no"', "line one\nline two"],
      ['<div dir="rtl"><b>بِسْمِ</b></div>', "name"],
    ])).toBe('Front,Back\r\nμῆνιν <b>ἄειδε</b>,"sing, goddess"\r\n"he said ""no""","line one\nline two"\r\n"<div dir=""rtl""><b>بِسْمِ</b></div>",name\r\n');
  });
});

describe("review queue, truncation, paradigm kinds, and script tags", () => {
  test("requeueReviewCard inserts lapsed card offset ahead or at queue end", () => {
    expect(requeueReviewCard(["a", "b", "c", "d", "e"], 0, 3)).toEqual(["a", "b", "c", "d", "a", "e"]);
    expect(requeueReviewCard(["a", "b"], 0, 3, "a2")).toEqual(["a", "b", "a2"]);
    expect(requeueReviewCard(["a"], 0, 3)).toEqual(["a", "a"]);
  });

  test("truncateAtWord caps line count and snaps character limit to whitespace", () => {
    expect(truncateAtWord("short line", 280, 3)).toEqual({ text: "short line", truncated: false });
    expect(truncateAtWord("one\ntwo\nthree\nfour", 280, 3)).toEqual({ text: "one\ntwo\nthree", truncated: true });
    expect(truncateAtWord("Sing, goddess, the wrath of Achilles", 22, 3)).toEqual({ text: "Sing, goddess, the", truncated: true });
    // Giant unspaced token still truncates cleanly at maxChars.
    expect(truncateAtWord("a".repeat(30), 20)).toEqual({ text: "a".repeat(20), truncated: true });
  });

  test("availableParadigmKinds exposes only kinds each pack actually declares", () => {
    expect(availableParadigmKinds(grcPack.tables)).toEqual(["noun", "verb", "adj"]);
    expect(availableParadigmKinds(latPack.tables)).toEqual(["noun", "verb", "adj"]);
    expect(availableParadigmKinds(itaPack.tables)).toEqual(["noun", "verb", "adj"]);
    expect(availableParadigmKinds(angPack.tables)).toEqual(["noun", "verb", "adj", "personal"]);
    expect(availableParadigmKinds(nonPack.tables)).toEqual(["noun", "verb", "adj", "personal", "pron"]);
    expect(availableParadigmKinds(undefined)).toEqual([]);
  });

  test("scriptLangForText and isRtlLang tag non-Latin scripts without altering Latin titles", () => {
    expect(scriptLangForText("道經 Dàojīng", "lzh-Hant")).toBe("lzh-Hant");
    expect(scriptLangForText("مقدمة المؤلف", "ar")).toBe("ar");
    expect(scriptLangForText("التفهیم", "fa")).toBe("fa");
    expect(scriptLangForText("ישוע בן סירא", "grc")).toBe("hbo");
    expect(scriptLangForText("कालिदास", "sa-Latn")).toBe("sa-Deva");
    expect(scriptLangForText("Лекция I", "ru")).toBe("ru");
    expect(scriptLangForText("Оть Матѳеа", "cu")).toBe("cu");
    expect(scriptLangForText("Maṇḍala I", "sa-Latn")).toBe("");
    expect(scriptLangForText("Matthew", "got")).toBe("");
    expect(isRtlLang("ar")).toBe(true);
    expect(isRtlLang("fa")).toBe(true);
    expect(isRtlLang("hbo")).toBe(true);
    expect(isRtlLang("he-IL")).toBe(true);
    expect(isRtlLang("lzh-Hant")).toBe(false);
    expect(isRtlLang("")).toBe(false);
    expect(isRtlLang(undefined)).toBe(false);
  });

  test("nextSyncTimestamp stays strictly above prior timestamps and watermarks", () => {
    expect(nextSyncTimestamp(1000, 1000)).toBe(1001);
    expect(nextSyncTimestamp(900, 1000, 1200)).toBe(1201);
    expect(nextSyncTimestamp(2000, 1000, null, undefined)).toBe(2000);
    expect(nextSyncTimestamp(500)).toBe(500);
  });

  test("formatSessionDuration formats sub-minute, minute, and hour spans", () => {
    expect(formatSessionDuration(0)).toBe("< 1 min");
    expect(formatSessionDuration(59_999)).toBe("< 1 min");
    expect(formatSessionDuration(60_000)).toBe("1 min");
    expect(formatSessionDuration(240_000)).toBe("4 min");
    expect(formatSessionDuration(3_600_000)).toBe("1h");
    expect(formatSessionDuration(4_320_000)).toBe("1h 12m");
  });

  test("resolveCardSegment identifies matching proclitic segment and ignores candidate analyses", () => {
    const arabic = [
      { lemma: "وَ", homograph: "", morph: "CCONJ", src: "e", seg: "وَ" },
      { lemma: "حَضَر", homograph: "", morph: "NOUN Case=Gen", src: "e", seg: "الحَضَرِ" },
    ];
    expect(resolveCardSegment(arabic, { lemma: "حَضَر", homograph: "", morphUd: "NOUN Case=Gen" }))
      .toEqual({ seg: "الحَضَرِ", isCompound: true });
    expect(resolveCardSegment(arabic, { lemma: "حَضَر", homograph: "", morphUd: "NOUN Case=Nom" }))
      .toEqual({ seg: "الحَضَرِ", isCompound: true });
    expect(resolveCardSegment([{ lemma: "كتاب", homograph: "", morph: "NOUN", src: "e", seg: "كِتابٌ" }], { lemma: "كتاب", homograph: "", morphUd: null }))
      .toEqual({ seg: "كِتابٌ", isCompound: false });
    const candidates = [
      { lemma: "a", homograph: "", morph: "NOUN", src: "a", seg: "x" },
      { lemma: "b", homograph: "", morph: "VERB", src: "w", seg: "y" },
    ];
    expect(resolveCardSegment(candidates, { lemma: "a", homograph: "", morphUd: null }))
      .toEqual({ seg: "x", isCompound: false });
  });

  test("summarizeReviewScope builds sorted reader facets, available kinds, and filtered counts", () => {
    const rows = [
      { lang: "grc", corpusId: "greek", kind: "word" as const, dueAt: 100, inReview: true },
      { lang: "grc", corpusId: "greek", kind: "form" as const, dueAt: 900, inReview: true },
      { lang: "grc", corpusId: "greek-bible", kind: "word" as const, dueAt: null, inReview: true },
      { lang: "grc", corpusId: "greek-bible", kind: "word" as const, dueAt: 200, inReview: true },
      { lang: "ar", corpusId: "arabic", kind: "word" as const, dueAt: 950, inReview: true },
    ];
    const all = summarizeReviewScope(rows, 500);
    expect(all.facets).toEqual([
      { lang: "grc", corpusId: "greek-bible", due: 2, total: 2 },
      { lang: "grc", corpusId: "greek", due: 1, total: 2 },
      { lang: "ar", corpusId: "arabic", due: 0, total: 1 },
    ]);
    expect(all.availableKinds).toEqual(["word", "form"]);
    expect(all.totalSaved).toBe(5);
    expect(all.dueCount).toBe(3);

    const greekForms = summarizeReviewScope(rows, 500, { corpusId: "greek", kind: "form" });
    expect(greekForms.availableKinds).toEqual(["word", "form"]);
    expect(greekForms.totalSaved).toBe(1);
    expect(greekForms.dueCount).toBe(0);

    const bible = summarizeReviewScope(rows, 500, { corpusId: "greek-bible" });
    expect(bible.availableKinds).toEqual(["word"]);
    expect(bible.totalSaved).toBe(2);
    expect(bible.dueCount).toBe(2);
  });

  test("Known words remain available for practice without inflating due counts or hiding form cards", () => {
    const summary = summarizeReviewScope([
      { lang: "grc", corpusId: "greek", kind: "word", dueAt: 100, inReview: false },
      { lang: "grc", corpusId: "greek", kind: "form", dueAt: 100, inReview: true },
    ], 200, { kind: "word" });
    expect(summary.facets).toEqual([{ lang: "grc", corpusId: "greek", due: 1, total: 2 }]);
    expect(summary.availableKinds).toEqual(["word", "form"]);
    expect(summary.totalSaved).toBe(1);
    expect(summary.dueCount).toBe(0);
  });

  test("foldGloss folds diacritics and Latin ligatures for gloss matching", () => {
    expect(foldGloss("Kṛṣṇa")).toBe("krsna");
    expect(foldGloss("Śiva")).toBe("siva");
    expect(foldGloss("artha")).toBe("artha");
    expect(foldGloss("résumé")).toBe("resume");
    expect(foldGloss("café")).toBe("cafe");
    expect(foldGloss("Æneas")).toBe("aeneas");
    expect(foldGloss("Aeneas")).toBe("aeneas");
    expect(foldGloss("Œdipus")).toBe("oedipus");
    expect(foldGloss("bù · not")).toBe("bu · not");
  });

  test("matchesTextQuery does not match everything when a punctuation-only query folds to an empty searchKey", () => {
    expect(lzhPack.searchKey("---")).toBe("");
    expect(matchesTextQuery("", lzhPack.searchKey, ["學", "xué · learn"])).toBe(true);
    expect(matchesTextQuery("---", lzhPack.searchKey, ["學", "xué · learn"])).toBe(false);
    expect(matchesTextQuery("\u0301", lzhPack.searchKey, ["學", "xué · learn"])).toBe(false);
    expect(matchesTextQuery("---", lzhPack.searchKey, ["學", "xué · learn", "see --- note"])).toBe(true);
    expect(matchesTextQuery("xue", lzhPack.searchKey, ["學", "xué · learn"])).toBe(true);
    expect(matchesTextQuery("krsna", sanPack.searchKey, ["अर्जुन", "Arjuna, friend of Kṛṣṇa"])).toBe(true);
    expect(matchesTextQuery("aeneas", latPack.searchKey, ["Aeneas", "Æneas, Trojan hero"])).toBe(true);
  });
});

describe("grammar focus selection and allowedCells paradigm cloze filtering", () => {
  test("selectFocusGrammarFeatures follows Learning chips and otherwise picks the most distinctive feature", () => {
    const optVerb = [
      { key: "Aspect=|Tense=Past", label: "aorist" },
      { key: "Mood=Opt", label: "optative" },
      { key: "Person=3", label: "3rd person" },
    ];
    expect(selectFocusGrammarFeatures(optVerb, {}).map((c) => c.key)).toEqual(["Mood=Opt"]);
    expect(selectFocusGrammarFeatures(optVerb, { "Aspect=|Tense=Past": VOCAB_LEARNING }).map((c) => c.key)).toEqual(["Aspect=|Tense=Past"]);

    const perfInd = [
      { key: "Aspect=Perf|Tense=Past", label: "perfect" },
      { key: "Mood=Ind", label: "indicative" },
      { key: "Voice=Act", label: "active" },
    ];
    expect(selectFocusGrammarFeatures(perfInd, {}).map((c) => c.key)).toEqual(["Aspect=Perf|Tense=Past"]);
  });

  test("buildParadigmDrill restricts targets to allowedCells (including epic: keys) while drawing distractors from the full paradigm", () => {
    const p: Paradigm = {
      lemma: "λύω",
      kind: "verb",
      cells: {
        "act|pres_ind_1sg": ["λύω"],
        "act|pres_ind_3sg": ["λύει"],
        "act|pres_opt_3sg": ["λύοι"],
        "epic:act|aor_opt_3sg": ["λύσειε"],
      },
      attested: {},
      source: "wiktionary",
    };
    const targets = buildParadigmDrill(p, {
      maxTargets: 3,
      distractorCount: 2,
      rng: mulberry32(7),
      allowedCells: new Set(["act|pres_opt_3sg", "act|aor_opt_3sg"]),
      fold: grcPack.fold,
    });
    expect(targets.map((t) => t.cellKey).sort()).toEqual(["act|pres_opt_3sg", "epic:act|aor_opt_3sg"]);
    for (const t of targets) expect(t.distractors.length).toBe(2);

    expect(buildParadigmDrill(p, {
      allowedCells: new Set(["act|fut_opt_3sg"]),
      fold: grcPack.fold,
    })).toEqual([]);
  });
});

describe("word class options", () => {
  const word = (pack: { describeMorph: (m: string) => { pos: string } }, morph: string) => ({
    upos: morph.split(" ")[0]!,
    label: pack.describeMorph(morph).pos,
  });

  test("offers only the classes the words have, in a fixed order, with the article apart from the pronouns", () => {
    const options = wordClassOptions([
      word(grcPack, "ADV"),
      word(grcPack, "NOUN Case=Nom|Gender=Masc|Number=Sing"),
      word(grcPack, "DET Case=Nom|Gender=Masc|Number=Sing|PronType=Art"),
      word(grcPack, "AUX Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin"),
      word(grcPack, "VERB Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin"),
    ]);
    expect(options.map((o) => o.label)).toEqual(["Verbs", "Nouns", "Adverbs", "Articles"]);
    expect(options[0]!.upos).toEqual(["VERB", "AUX"]);
    expect(options.every((o) => !o.upos.includes("PRON"))).toBe(true);
  });

  test("names determiners that are not all articles by the plainer class", () => {
    const options = wordClassOptions([
      { upos: "DET", label: "definite article" },
      { upos: "DET", label: "demonstrative determiner" },
    ]);
    expect(options.map((o) => o.label)).toEqual(["Articles and determiners"]);
    expect(wordClassOptions([{ upos: "DET", label: "demonstrative determiner" }]).map((o) => o.label)).toEqual(["Determiners"]);
  });

  test("a language that has no words has no classes", () => {
    expect(wordClassOptions([])).toEqual([]);
  });
});
