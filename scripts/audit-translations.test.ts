import { describe, expect, test } from "bun:test";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { tomeNumbers } from "../corpora/fra/french-history/sources";
import {
  alphaWords,
  auditFrenchHistory,
  auditMarkdownTranslation,
  auditZhanguoce,
  checkAlignmentItalianCoverage,
  checkDoubleQuotes,
  checkEnglishText,
  findFrenchCitationAbbrev,
  findProsePunctuationIssues,
  firstWordDiff,
  GERMAN_ABBREV_RE,
  isValidTektologyNonRowNoteKey,
  normalizeWords,
  readMuqaddimahConlluArabic,
  removeWordSubsequence,
  runAudit,
  stripFarneworthWikitext,
  unlicensedHedges,
  verifyMuqaddimahNoteQuotes,
} from "./audit-translations";

describe("audit-translations helpers", () => {
  test("normalizeWords folds smart punctuation, dashes, footnote refs, and italics", () => {
    expect(normalizeWords("“He’s _not_ here,”—she said[12].")).toEqual(["he's", "not", "here", "she", "said"]);
  });

  test("firstWordDiff reports exact divergence and length mismatches", () => {
    expect(firstWordDiff(["a", "b", "c"], ["a", "b", "c"])).toBeNull();
    const diff = firstWordDiff(["a", "b", "c"], ["a", "x", "c"]);
    expect(diff?.index).toBe(1);
    expect(diff?.expected).toBe("b");
    expect(diff?.actual).toBe("x");
    expect(firstWordDiff(["a", "b"], ["a"])?.actual).toBe("<EOF>");
  });

  test("removeWordSubsequence removes an exact token span once", () => {
    const tokens = ["one", "two", "three", "two", "three"];
    expect(removeWordSubsequence(tokens, ["two", "three"])).toBe(true);
    expect(tokens).toEqual(["one", "two", "three"]);
    expect(removeWordSubsequence(tokens, ["missing"])).toBe(false);
  });

  test("checkEnglishText aggregates ratio, script, punctuation, abbreviation, quote, and hedge checks", () => {
    const errors: string[] = [];
    checkEnglishText("row#1", "It's “delve t. IV عربي", errors, {
      source: "un deux trois quatre cinq",
      lang: "fr",
      forbidScript: { re: /\p{Script=Arabic}/u, label: "Arabic" },
      findAbbrev: findFrenchCitationAbbrev,
      checkQuotes: true,
      ratio: { minWords: 5, min: 1.5, max: 3.0 },
    });
    expect(errors.some((e) => e.includes("word-ratio outlier en/fr"))).toBe(true);
    expect(errors.some((e) => e.includes("Arabic left in English"))).toBe(true);
    expect(errors.some((e) => e.includes("straight ASCII apostrophe"))).toBe(true);
    expect(errors.some((e) => e.includes('untranslated citation abbreviation "t. IV"'))).toBe(true);
    expect(errors.some((e) => e.includes("unclosed “"))).toBe(true);
    expect(errors.some((e) => e.includes('marker "delve"'))).toBe(true);

    // Providing source for ratio without lang must not defeat allowSourceDependentHedges.
    const ratioOnly: string[] = [];
    checkEnglishText("row#2", "A so-called rule.", ratioOnly, {
      source: "one two",
      allowSourceDependentHedges: true,
      ratio: { minWords: 25, min: 0.7, max: 2.5 },
    });
    expect(ratioOnly).toEqual([]);
  });

  test("stripFarneworthWikitext preserves 1775 {{SIC}} spellings, joins cross-page hws/hwe, and counts primary refs", () => {
    const p1 = "<noinclude>Header</noinclude>{{di|S}}{{uc|ince}} he {{SIC|shoud|should}} command<ref name=\"a\">Note 1</ref> {{hws|Sea|Sea-commanders}}<noinclude>com-</noinclude>";
    const p2 = "<noinclude>Header 2</noinclude>{{hwe|commanders|Sea-commanders}} well.<ref follow=\"a\">continued</ref>";
    const { text, refCount } = stripFarneworthWikitext([p1, p2]);
    expect(refCount).toBe(1);
    expect(normalizeWords(text)).toEqual(["since", "he", "shoud", "command", "sea", "commanders", "well"]);
  });

  test("verifyMuqaddimahNoteQuotes catches misquoted printed Arabic in notes", () => {
    const arabic = readMuqaddimahConlluArabic("# newpar id = row.1\n# sent_id = row.1.1\n# text = منها أن هؤلاء البهاليل\n");
    const ok = verifyMuqaddimahNoteQuotes(
      new Map([["row.1", ["The edition prints منها أن هؤلاء البهاليل; translated as printed."]]]),
      arabic,
    );
    expect(ok).toEqual([]);

    const bad = verifyMuqaddimahNoteQuotes(
      new Map([["row.1", ["The edition prints ومنها أن هؤلاء البهاليل; translated as printed."]]]),
      arabic,
    );
    expect(bad.length).toBe(1);
  });

  test("alphaWords ignores spaced punctuation and digits", () => {
    expect(alphaWords("A — B / C (1887) — Über")).toBe(4);
  });

  test("unlicensedHedges licenses literal source cognates and catches unlicensed hedges", () => {
    expect(unlicensedHedges("the so-called law", "так называемый закон", "ru")).toEqual([]);
    expect(unlicensedHedges("the so-called law", "этот закон", "ru")).toEqual(["so-called"]);
    expect(unlicensedHedges("sog. interplay and problematic tapestry", "Das sog. Zusammenspiel einer problematischen Gobelin-Kunst", "de")).toEqual([]);
    expect(unlicensedHedges("lust is supposedly a special case", "Herrschsucht sei ein Spezialfall", "de")).toEqual(["supposedly"]);
    expect(unlicensedHedges("the Bayeux Tapestry", "la tapisserie de Bayeux", "fr")).toEqual([]);
    expect(unlicensedHedges("restoring the interplay", "rétablir l'action réciproque", "fr")).toEqual(["interplay"]);
  });

  test("checkDoubleQuotes allows multi-paragraph continuation quotes and catches imbalances", () => {
    expect(checkDoubleQuotes(["He said: “First paragraph.", "“Second paragraph.”"])).toBeNull();
    expect(checkDoubleQuotes(["He said: “First.", "Second.”"])).toBeNull();
    expect(checkDoubleQuotes(["Stray close.”"])).toContain("unmatched closing");
    expect(checkDoubleQuotes(["“Never closed."])).toContain("unclosed");
  });

  test("findProsePunctuationIssues catches straight quotes, straight apostrophes, and guillemets", () => {
    expect(findProsePunctuationIssues("“King’s ‘order’” — clean.")).toEqual([]);
    expect(findProsePunctuationIssues('He said "hi"')).toEqual(["straight ASCII double quote in English"]);
    expect(findProsePunctuationIssues("the king's order")).toEqual(["straight ASCII apostrophe in English"]);
    expect(findProsePunctuationIssues("«quoted»")).toEqual(["raw guillemet in English"]);
  });

  test("citation abbreviation guards catch French and German leaks while keeping Latin and names", () => {
    expect(findFrenchCitationAbbrev("Michelet (t. VII, p. 12)")).toBe("t. VII");
    expect(findFrenchCitationAbbrev("Pausan., liv. X, chap. III")).toBe("liv. X");
    expect(findFrenchCitationAbbrev("Sidon., l. I, Épist. III")).toBe("Épist.");
    expect(findFrenchCitationAbbrev("See tome IV of this history.")).toBe("tome IV");
    expect(findFrenchCitationAbbrev("See tomes II and III.")).toBe("tomes II");
    expect(findFrenchCitationAbbrev("Tome 12, p. 4")).toBe("Tome 12");
    expect(findFrenchCitationAbbrev("Epist. Innoc. III (Éd. Baluze, II, 762)")).toBe("Éd.");
    expect(findFrenchCitationAbbrev("Champagne, VI, n° 84")).toBe("n°");
    expect(findFrenchCitationAbbrev("Cod. Theod., l. X, t. XXXI")).toBeNull();
    expect(findFrenchCitationAbbrev("Perrens, Ét. Marcel, p. 251")).toBeNull();
    expect(findFrenchCitationAbbrev("See vol. IV, ed. Baluze, no. 84.")).toBeNull();

    expect(GERMAN_ABBREV_RE.test("Cäsar und der Senat S. 3")).toBe(true);
    expect(GERMAN_ABBREV_RE.test("vgl. Livy 41, 10, 5 fg.")).toBe(true);
    expect(GERMAN_ABBREV_RE.test("horses, baggage, u. s. w.")).toBe(true);
    expect(GERMAN_ABBREV_RE.test("horses, u.s.w.")).toBe(true);
    expect(GERMAN_ABBREV_RE.test("Zingerle, Sitten usw. des Tiroler volkes")).toBe(false);
    expect(GERMAN_ABBREV_RE.test("Cäsar und der Senat p. 3, etc.")).toBe(false);
  });

  test("checkAlignmentItalianCoverage enforces Italian coverage and 1-0 allowlists", () => {
    const clean = checkAlignmentItalianCoverage({
      label: "Prince 13",
      expectedItIds: ["5.1", "5.2", "5.3"],
      alignRows: [
        ["1", "5.1", "2.9", "1-1"],
        ["2", "5.2", "2.10", "1-1"],
        ["3", "5.3", "2.11", "1-1"],
      ],
    });
    expect(clean).toEqual([]);

    const unallowlisted = checkAlignmentItalianCoverage({
      label: "Prince 13",
      expectedItIds: ["5.2", "5.3"],
      alignRows: [
        ["1", "5.2", "2.10", "1-1"],
        ["2", "5.3", "", "1-0"],
      ],
    });
    expect(unallowlisted).toEqual(["Prince 13: unexpected 1-0 Italian-only alignment bead for 5.3"]);

    const allowlisted = checkAlignmentItalianCoverage({
      label: "Discorsi 3-10",
      expectedItIds: ["disc-3-10-2-12", "disc-3-10-2-13"],
      alignRows: [
        ["1", "disc-3-10-2-12", "E3-10-2-12", "1-1"],
        ["2", "disc-3-10-2-13", "", "1-0"],
      ],
      allowedOneZeroIds: new Set(["disc-3-10-2-13"]),
    });
    expect(allowlisted).toEqual([]);

    const staleAndMissing = checkAlignmentItalianCoverage({
      label: "Arte 1-3",
      expectedItIds: ["1-3-1-1", "1-3-1-2"],
      alignRows: [["1", "1-3-1-1", "E1-3-1", "1-1"]],
      allowedOneZeroIds: new Set(["1-3-1-1"]),
    });
    expect(staleAndMissing.some((e) => e.includes("missing from alignment"))).toBe(true);
    expect(staleAndMissing.some((e) => e.includes("stale 1-0 allowlist"))).toBe(true);
  });

  test("isValidTektologyNonRowNoteKey rejects bogus row keys and editorial notes", () => {
    const rows = new Set(["tektology-4:60"]);
    expect(isValidTektologyNonRowNoteKey("n1", rows)).toBe(true);
    expect(isValidTektologyNonRowNoteKey("n_82", rows)).toBe(true);
    expect(isValidTektologyNonRowNoteKey("tektology-2-par94", rows)).toBe(true);
    expect(isValidTektologyNonRowNoteKey("tektology-4-note60", rows)).toBe(true);
    expect(isValidTektologyNonRowNoteKey("n_114", rows)).toBe(false); // editorial note
    expect(isValidTektologyNonRowNoteKey("n58", rows)).toBe(false); // editorial note
    expect(isValidTektologyNonRowNoteKey("nonexistent:999", rows)).toBe(false);
    expect(isValidTektologyNonRowNoteKey("tektology-4-note999", rows)).toBe(false);
    expect(isValidTektologyNonRowNoteKey("tektology-99-par1", rows)).toBe(false);
  });

  test("auditMarkdownTranslation checks quote balance, malformed headings, note refs, punctuation, and hedges", () => {
    const ok = auditMarkdownTranslation(
      "Introductory note on *epos*.\n\n## 1\n\n**Thyrsis.** “Begin, dear Muses.”[1]\n\n> [1] A pastoral refrain.\n",
      "clean.en.md",
    );
    expect(ok.errors).toEqual([]);
    expect(ok.rows).toBe(1);
    expect(ok.notes).toBe(1);

    const unclosedQuote = auditMarkdownTranslation(
      "## 64\n\n**Thyrsis.** Begin, dear Muses: “Where were you?\n\n## 70\n\n**Thyrsis.** Begin again, dear Muses: “For Daphnis wept.”\n",
      "idyll.en.md",
    );
    expect(unclosedQuote.errors.some((e) => e.includes("unclosed “"))).toBe(true);

    const malformed = auditMarkdownTranslation("# Bad title\n\n## 1\n\nClean.\n", "bad.en.md");
    expect(malformed.errors.some((e) => e.includes("malformed heading"))).toBe(true);

    const emptyNote = auditMarkdownTranslation("## 1\n\nClean.\n\n>\n", "bad.en.md");
    expect(emptyNote.errors.some((e) => e.includes("empty note line"))).toBe(true);

    const proseAndRefs = auditMarkdownTranslation(
      "## 1\n\nStraight 'apostrophe' and delve[1].\n\n> [2] Unused note.\n",
      "bad.en.md",
    );
    expect(proseAndRefs.errors.some((e) => e.includes("straight ASCII apostrophe"))).toBe(true);
    expect(proseAndRefs.errors.some((e) => e.includes('marker "delve"'))).toBe(true);
    expect(proseAndRefs.errors.some((e) => e.includes("dangling note reference [1]"))).toBe(true);
    expect(proseAndRefs.errors.some((e) => e.includes("unused note definition [2]"))).toBe(true);
  });

  test("auditFrenchHistory and auditZhanguoce honor strictCache and never report unqualified pass when cache is absent", () => {
    const missingDir = join(tmpdir(), `glossa-missing-cache-${Date.now()}`);
    const tomes = tomeNumbers.length;
    const frRelaxed = auditFrenchHistory(false, { cacheDir: missingDir });
    expect(frRelaxed.status).not.toBe("pass");
    expect(frRelaxed.detail).toContain(`${tomes}/${tomes} tomes skipped`);
    expect(frRelaxed.errors.some((e) => e.includes("Missing cached French HTML"))).toBe(false);

    const frStrict = auditFrenchHistory(true, { cacheDir: missingDir });
    expect(frStrict.status).toBe("fail");
    expect(frStrict.errors.some((e) => e.includes(`Missing cached French HTML for ${tomes}/${tomes} tomes`))).toBe(true);

    const zgcRelaxed = auditZhanguoce(false, { kyotoPath: join(missingDir, "kyoto.conllu") });
    expect(zgcRelaxed.status).toBe("skip");
    expect(zgcRelaxed.errors).toEqual([]);
    expect(zgcRelaxed.detail).toContain("1/1 Kyoto UD cache skipped");

    const zgcStrict = auditZhanguoce(true, { kyotoPath: join(missingDir, "kyoto.conllu") });
    expect(zgcStrict.status).toBe("fail");
    expect(zgcStrict.errors.some((e) => e.includes("Zhanguoce: missing"))).toBe(true);
  });
});

describe("repository translation invariants", () => {
  test("vendored English and all AI-translated corpora invariants pass", async () => {
    const results = await runAudit();
    expect(results.length).toBe(21);
    for (const r of results) {
      expect(r.errors, `${r.name}: ${r.errors.join("; ")}`).toEqual([]);
      expect(r.status).not.toBe("fail");
    }
  });
});
