import { describe, expect, test } from "bun:test";
import { corpusDir } from "../../scripts/core/outputs";
import { READERS, type ReaderId } from "../sites/registry";
import type { ReaderSite } from "../sites/types";
import {
  citeKey, citeSpan, formatCite, formatSectionCite, isBareCite, lookupCite, resolveCite as resolveWork, type CiteWork,
} from "./cite";

const stanza = [{ name: "Stanza" }];
const works: CiteWork[] = [
  { slug: "voluspa", abbr: "Vsp", levels: stanza },
  { slug: "havamal", abbr: "Háv", levels: stanza },
  { slug: "helgakvida-hundingsbana-i", abbr: "HH", levels: stanza },
  { slug: "helgakvida-hjorvardssonar", abbr: "HHv", levels: stanza },
  { slug: "gylfaginning", abbr: "Gylf", levels: [{ name: "Chapter", list: true }] },
  { slug: "bhagavad-gita-1", abbr: "BhG 1", levels: [{ name: "Verse" }] },
  { slug: "bhagavad-gita-12", abbr: "BhG 12", levels: [{ name: "Verse" }] },
  { slug: "aeneid-1", abbr: "Aen. 1", levels: [{ name: "Book" }, { name: "Line" }] },
  { slug: "oddrunargratr", abbr: "Od", levels: stanza },
  { slug: "odyssey-1", abbr: "Od. 1", levels: [{ name: "Book" }, { name: "Line" }] },
];
const work = (slug: string) => works.find((w) => w.slug === slug)!;
const resolveCite = (input: string, list: readonly CiteWork[]) => {
  const found = resolveWork(input, list);
  return found && { slug: found.work.slug, cite: found.cite };
};

describe("formatCite", () => {
  test("joins a plain abbreviation and a row with a space", () => {
    expect(formatCite(work("voluspa"), "45")).toBe("Vsp 45");
    expect(formatCite(work("helgakvida-hjorvardssonar"), "5p2")).toBe("HHv 5p2");
  });
  test("continues an abbreviation that names a division with a dot", () => {
    expect(formatCite(work("bhagavad-gita-12"), "47")).toBe("BhG 12.47");
  });
  test("does not repeat the division the abbreviation names", () => {
    expect(formatCite(work("aeneid-1"), "1.742")).toBe("Aen. 1.742");
  });
  test("continues a lettered section with a dot", () => {
    const mencius = { slug: "mencius-1a", abbr: "Men. 1A", levels: [{ name: "Chapter" }, { name: "Paragraph" }] };
    expect(formatCite(mencius, "7.1")).toBe("Men. 1A.7.1");
  });
});

describe("formatSectionCite", () => {
  test("names a slug-cited section by its heading after the abbreviation", () => {
    expect(formatSectionCite({ abbr: "Urf. 1" }, "Leben und Kosmos")).toBe("Urf. 1 · Leben und Kosmos");
  });
});

describe("resolveCite", () => {
  test("reads each reader's notation", () => {
    expect(resolveCite("Vsp 45", works)).toEqual({ slug: "voluspa", cite: "45" });
    expect(resolveCite("BhG 12.47", works)).toEqual({ slug: "bhagavad-gita-12", cite: "47" });
    expect(resolveCite("Aen. 1.157", works)).toEqual({ slug: "aeneid-1", cite: "1.157" });
  });
  test("accepts spaces, colons and commas as separators and ignores case and accents", () => {
    expect(resolveCite("aen 1 157", works)).toEqual({ slug: "aeneid-1", cite: "1.157" });
    expect(resolveCite("bhg 12:47", works)).toEqual({ slug: "bhagavad-gita-12", cite: "47" });
    expect(resolveCite("hav 77", works)).toEqual({ slug: "havamal", cite: "77" });
  });
  test("prefers the longest abbreviation at a word boundary", () => {
    expect(resolveCite("HHv 3", works)).toEqual({ slug: "helgakvida-hjorvardssonar", cite: "3" });
    expect(resolveCite("HH 3", works)).toEqual({ slug: "helgakvida-hundingsbana-i", cite: "3" });
    expect(resolveCite("BhG 12 3", works)).toEqual({ slug: "bhagavad-gita-12", cite: "3" });
    expect(resolveCite("BhG 1 3", works)).toEqual({ slug: "bhagavad-gita-1", cite: "3" });
  });
  test("keeps a full citation that repeats the abbreviation's division", () => {
    expect(resolveCite("Aen. 1 1.157", works)).toEqual({ slug: "aeneid-1", cite: "1.157" });
  });
  test("passes over a work whose levels cannot hold the citation", () => {
    expect(resolveCite("Od 5", works)).toEqual({ slug: "oddrunargratr", cite: "5" });
    expect(resolveCite("Od 1.33", works)).toEqual({ slug: "odyssey-1", cite: "1.33" });
    expect(resolveCite("Od 1", works)).toEqual({ slug: "odyssey-1", cite: "" });
    expect(resolveCite("Vsp 4.5", works)).toBeUndefined();
  });
  test("names the whole work when no row follows", () => {
    expect(resolveCite("Gylf", works)).toEqual({ slug: "gylfaginning", cite: "" });
  });
  test("names no work for bare numbers, words or a partial abbreviation", () => {
    expect(resolveCite("45", works)).toBeUndefined();
    expect(resolveCite("hammer", works)).toBeUndefined();
    expect(resolveCite("Vs 45", works)).toBeUndefined();
  });
});

describe("an abbreviation that names several divisions", () => {
  const paragraph = [{ name: "Paragraph" }];
  const muq: CiteWork[] = [
    { slug: "preface", abbr: "Muq. Pr.", levels: paragraph },
    { slug: "book-one", abbr: "Muq. 1.0", levels: paragraph },
    { slug: "discussion-1", abbr: "Muq. 1.1", levels: paragraph },
    { slug: "discussion-2", abbr: "Muq. 1.2", levels: paragraph },
  ];
  test("continues the dotted number with a dot", () => {
    expect(formatCite(muq[2]!, "14")).toBe("Muq. 1.1.14");
    expect(formatCite(muq[1]!, "4")).toBe("Muq. 1.0.4");
    expect(formatCite(muq[0]!, "3")).toBe("Muq. Pr. 3");
  });
  test("reads the printed form, with any separator", () => {
    expect(resolveCite("Muq. 1.1.14", muq)).toEqual({ slug: "discussion-1", cite: "14" });
    expect(resolveCite("muq 1 2 5", muq)).toEqual({ slug: "discussion-2", cite: "5" });
    expect(resolveCite("Muq. 1.0.4", muq)).toEqual({ slug: "book-one", cite: "4" });
    expect(resolveCite("Muq. Pr. 3", muq)).toEqual({ slug: "preface", cite: "3" });
  });
  test("names the whole work when no row follows, and no work for a row it cannot hold", () => {
    expect(resolveCite("Muq. 1.2", muq)).toEqual({ slug: "discussion-2", cite: "" });
    expect(resolveCite("Muq. 1.1.14.2", muq)).toBeUndefined();
    expect(resolveCite("Muq. 1.3.1", muq)).toBeUndefined();
  });
});

describe("a title in place of the abbreviation", () => {
  const bookLine = [{ name: "Book" }, { name: "Line" }];
  const chapterVerse = [{ name: "Chapter" }, { name: "Verse" }];
  const titled: CiteWork[] = [
    { slug: "voluspa", abbr: "Vsp", title: "Völuspá", levels: stanza },
    { slug: "iliad-1", abbr: "Il. 1", title: "Iliad, book 1", levels: bookLine },
    { slug: "iliad-12", abbr: "Il. 12", title: "Iliad, book 12", levels: bookLine },
    { slug: "inferno-4", abbr: "Inf. 4", title: "Inferno IV", levels: [{ name: "Canto" }, { name: "Line" }] },
    { slug: "odes-1-7", abbr: "Carm. 1.7", title: "Odes 1.7", levels: [{ name: "Book" }, { name: "Ode" }, { name: "Line" }] },
    { slug: "in-catilinam-2", abbr: "Cat. 2", title: "In Catilinam 2", levels: [{ name: "Section" }] },
    { slug: "analects-1", abbr: "An. 1", title: "學而 Xué ér", levels: [{ name: "Chapter" }] },
    { slug: "genesis", abbr: "Gen", title: "Genesis", levels: chapterVerse },
    { slug: "nt-mark", abbr: "Mark", title: "Mark", levels: chapterVerse },
    { slug: "gothic-mark", abbr: "Got. Mk", title: "Mark", levels: chapterVerse },
  ];
  test("reads the title as the abbreviation it stands for", () => {
    expect(resolveCite("Voluspa 45", titled)).toEqual({ slug: "voluspa", cite: "45" });
    expect(resolveCite("Genesis 1:1", titled)).toEqual({ slug: "genesis", cite: "1.1" });
    expect(resolveCite("Iliad 1.1", titled)).toEqual({ slug: "iliad-1", cite: "1.1" });
    expect(resolveCite("iliad 12 5", titled)).toEqual({ slug: "iliad-12", cite: "12.5" });
    expect(resolveCite("Iliad 1", titled)).toEqual({ slug: "iliad-1", cite: "" });
    expect(resolveCite("Inferno 4.10", titled)).toEqual({ slug: "inferno-4", cite: "4.10" });
    expect(resolveCite("Odes 1.7.3", titled)).toEqual({ slug: "odes-1-7", cite: "1.7.3" });
    expect(resolveCite("In Catilinam 2 5", titled)).toEqual({ slug: "in-catilinam-2", cite: "5" });
  });
  test("still reads the abbreviation", () => {
    expect(resolveCite("Il. 1.1", titled)).toEqual({ slug: "iliad-1", cite: "1.1" });
  });
  test("prefers an abbreviation to a title of the same length", () => {
    expect(resolveCite("Mark 1:1", titled)).toEqual({ slug: "nt-mark", cite: "1.1" });
    expect(resolveCite("Mark 1:1", titled.toReversed())).toEqual({ slug: "nt-mark", cite: "1.1" });
  });
  test("gives a numbered work no title prefix when the title does not end in its number", () => {
    expect(resolveCite("Xue er 3", titled)).toBeUndefined();
    expect(resolveCite("Iliad 2.1", titled)).toBeUndefined();
    expect(resolveCite("Inferno 5.1", titled)).toBeUndefined();
  });
});

describe("works that carry what they hold", () => {
  const chapterVerse = [{ name: "Chapter" }, { name: "Verse" }];
  const bookLine = [{ name: "Book" }, { name: "Line" }];
  const page = [{ name: "Page" }, { name: "Part" }];
  const held: CiteWork[] = [
    { slug: "amt", abbr: "StR I³", levels: page, span: ["1.1", "11.2"] },
    { slug: "magistratus", abbr: "StR I³", levels: page, span: ["12.1", "27.2"] },
    {
      slug: "mandala-1", abbr: "RV 1", levels: [{ name: "Hymn", belowAbbr: true }, { name: "Stanza" }],
      span: ["1.1", "191.16"],
    },
    { slug: "aeneid-1", abbr: "Aen. 1", levels: bookLine, span: ["1.1", "1.756"] },
    { slug: "aeneid-2", abbr: "Aen. 2", levels: bookLine, span: ["2.1", "2.804"] },
    { slug: "politics-1", abbr: "Arist. Pol. 1", levels: [{ name: "Book" }, { name: "Bekker page" }], span: ["1.1252a", "1.1260b"] },
    { slug: "politics-2", abbr: "Arist. Pol. 2", levels: [{ name: "Book" }, { name: "Bekker page" }], span: ["2.1260b", "2.1274b"] },
    { slug: "genesis", abbr: "Gen", levels: chapterVerse, span: ["1.1", "3.24", "1:31 25 24"] },
    { slug: "lxx-genesis", abbr: "LXX Gen", levels: chapterVerse, span: ["1.1", "3.24", "1:31 25 24"] },
    { slug: "psalms", abbr: "Ps", levels: chapterVerse, span: ["1.1", "150.6"] },
    { slug: "lxx-psalms", abbr: "LXX Ps", levels: chapterVerse, span: ["1.1", "151.7"] },
    { slug: "vulg-psalms", abbr: "Vulg. Ps", levels: chapterVerse, span: ["1.1", "150.6"] },
    { slug: "mark", abbr: "Mark", levels: chapterVerse, span: ["1.1", "4.41", "1:45 28 35 41"] },
    { slug: "got-mark", abbr: "Got. Mk", levels: chapterVerse, span: ["1.1", "4.41", "1:45 28 35 4:1-10,20-41"] },
  ];
  const targets = (input: string, current?: string) =>
    lookupCite(input, held, [], held.find((w) => w.slug === current)).targets.map((t) => `${t.work.slug} ${t.cite}`);

  test("picks the work sharing an abbreviation by the number", () => {
    expect(targets("StR I³ 12.1")).toEqual(["magistratus 12.1"]);
    expect(targets("StR I³ 5")).toEqual(["amt 5"]);
  });
  test("reads a number the rows leave out as the hymn, and prints it back", () => {
    expect(targets("RV 1.32")).toEqual(["mandala-1 32"]);
    expect(targets("RV 1.1.5")).toEqual(["mandala-1 1.5"]);
    expect(formatCite(held[2]!, "1.5")).toBe("RV 1.1.5");
  });
  test("offers no passage a work lacks", () => {
    expect(targets("Mark 4:99")).toEqual([]);
    expect(targets("Mark 17")).toEqual([]);
    expect(targets("Got. Mk 4:15")).toEqual([]);
    expect(targets("Mark 4:15")).toEqual(["mark 4.15"]);
    expect(lookupCite("Aen. 14.1", held).missing?.slug).toBe("aeneid-1");
    expect(targets("StR I³ 30.1")).toEqual([]);
  });
  test("finds a chapter that stands before its lettered ones, or after them", () => {
    const levels = [{ name: "Book" }, { name: "Chapter" }, { name: "Section" }];
    const polybius: CiteWork[] = [
      { slug: "polybius-12", abbr: "Polyb. 12", levels, span: ["12.28.1", "12.28b.10", "12.28:12 12.28b:10"] },
      { slug: "polybius-26", abbr: "Polyb. 26", levels, span: ["26.1a.1", "26.1.14", "26.1a:2 26.1:14"] },
    ];
    const cites = (input: string) => lookupCite(input, polybius).targets.map((t) => t.cite);
    expect(cites("Polyb. 12.28.11")).toEqual(["12.28.11"]);
    expect(cites("Polyb. 12.28.13")).toEqual([]);
    expect(cites("Polyb. 26.1.3")).toEqual(["26.1.3"]);
  });
  test("lists every version that numbers the passage alike", () => {
    expect(targets("Mk 4:35-41")).toEqual(["mark 4.35", "got-mark 4.35"]);
    expect(targets("Gen 2:3")).toEqual(["genesis 2.3", "lxx-genesis 2.3"]);
    expect(targets("Psalm 23")).toEqual(["psalms 23"]);
    expect(targets("LXX Ps 23")).toEqual(["lxx-psalms 23", "vulg-psalms 23"]);
  });
  test("reads other writings of a citation", () => {
    expect(targets("Vergil Aeneid IV 305")).toEqual([]);
    expect(targets("Verg. Aen. II 305")).toEqual(["aeneid-2 2.305"]);
    expect(targets("Aristotle, Pol. 1253a10")).toEqual(["politics-1 1.1253a"]);
    expect(targets("Ps23")).toEqual(["psalms 23"]);
    expect(targets("תהלים 23")).toEqual(["psalms 23"]);
  });
  test("leaves out the number only where the series runs on", () => {
    expect(targets("Pol. 1252a")).toEqual(["politics-1 1.1252a"]);
    expect(targets("Aen. 157")).toEqual([]);
  });
  test("reads bare numbers in the current work, then in the works beside it", () => {
    expect(targets("157", "aeneid-1")).toEqual(["aeneid-1 1.157"]);
    expect(targets("2.157", "aeneid-1")).toEqual(["aeneid-2 2.157"]);
    expect(targets("۲٫۱۵۷", "aeneid-1")).toEqual(["aeneid-2 2.157"]);
    expect(targets("32", "mandala-1")).toEqual(["mandala-1 32"]);
  });
});

describe("citations as readers write them", () => {
  const chapter = [{ name: "Chapter" }];
  const some: CiteWork[] = [
    { slug: "daojing", abbr: "Dao", title: "道經", english: "The Classic of the Way", levels: chapter, span: ["1", "37"] },
    { slug: "dejing", abbr: "De", title: "德經", english: "The Classic of Virtue", levels: chapter, span: ["38", "81"] },
    { slug: "agricola", abbr: "Tac. Agr.", title: "Agricola", levels: [{ name: "Chapter" }, { name: "Section" }] },
    { slug: "beowulf", abbr: "Beow.", title: "Beowulf", levels: [{ name: "Line" }] },
  ];
  const found = (input: string) => {
    const { targets, missing } = lookupCite(input, some);
    return missing ? `missing ${missing.slug}` : targets.map((t) => `${t.work.slug} ${t.cite}`).join(", ");
  };
  test("takes the chapter of a chapter and line where chapters are printed whole", () => {
    expect(found("Laozi 1.1")).toBe("daojing 1");
    expect(found("Laozi 40.2")).toBe("dejing 40");
  });
  test("reads a shortened title", () => {
    expect(found("Beo. 100")).toBe("beowulf 100");
  });
  test("tells an author's book that is not held from words it does not understand", () => {
    expect(found("Tac. Ann. 1.1")).toBe("missing agricola");
    expect(found("Tacitus on Germany")).toBe("");
    expect(found("love 1")).toBe("");
  });
});

describe("citeSpan", () => {
  test("lists each chapter's verses, with gaps, only for works of several chapters", () => {
    expect(citeSpan(["h-1", "1.1", "1.2", "2.1", "2.3", "5.2"], "Verse")).toEqual(["1.1", "5.2", "1:2 1-1,3-3 5:2-2"]);
    expect(citeSpan(["1.1", "1.2"], "Verse")).toEqual(["1.1", "1.2"]);
    expect(citeSpan(["1", "h2", "49"], "Paragraph")).toEqual(["1", "49"]);
  });
  test("ignores sections of chapters each printed as one row", () => {
    expect(citeSpan(["1.1", "2.1"], "Section")).toEqual(["1.1", "2.1"]);
    expect(citeSpan(["1.1", "1.4", "2.0"], "Section")).toEqual(["1.1", "2.0", "1:4 0"]);
  });
});

describe("isBareCite", () => {
  test("accepts numeric and page-prefixed in-work citations and rejects numbered book names", () => {
    for (const q of ["1.1", "2:1", "6.390", "26", "1698b", "12a", "5p2", "31.50a", "f013.1", "d284a.1", "1 1", "1, 1"]) {
      expect(isBareCite(q)).toBe(true);
    }
    for (const q of [
      "", "voluspa", "Gen 1:1", "1 Sam 3:1", "1Sam 3:1", "2 Kgs 5:1",
      "1 Cor 13:4", "2 Cor 5:17", "1 John 1:1", "2 Macc 7:1", "Äg. 2 f013.1",
    ]) {
      expect(isBareCite(q)).toBe(false);
    }
  });
});

describe("cross-reader catalog citations", () => {
  test("resolves overlapping abbreviations across all registered readers by longest match", async () => {
    const allWorks: (CiteWork & { reader: ReaderId })[] = [];
    const byReader = new Map<ReaderId, (CiteWork & { reader: ReaderId })[]>();
    const seen = new Map<string, string>();
    for (const id of Object.keys(READERS) as ReaderId[]) {
      const { site } = (await import(`${corpusDir(id)}/site.ts`)) as { site: ReaderSite };
      const list: (CiteWork & { reader: ReaderId })[] = [];
      for (const w of site.works) {
        const key = citeKey(w.abbr);
        const other = seen.get(key);
        expect(other === undefined || other === id).toBe(true);
        seen.set(key, id);
        const entry = { reader: id, slug: w.slug, abbr: w.abbr, title: w.title, english: w.english, levels: w.levels };
        allWorks.push(entry);
        list.push(entry);
      }
      byReader.set(id, list);
    }
    expect(resolveWork("Od 1", allWorks)).toMatchObject({ work: { reader: "greek", slug: "odyssey-1" }, cite: "" });
    expect(resolveWork("Od 1.33", allWorks)).toMatchObject({ work: { reader: "greek", slug: "odyssey-1" }, cite: "1.33" });
    expect(resolveWork("Od 5", allWorks)).toMatchObject({ work: { reader: "greek", slug: "odyssey-5" }, cite: "" });
    expect(resolveWork("Od 30", allWorks)).toMatchObject({ work: { reader: "edda", slug: "oddrunargratr" }, cite: "30" });
    expect(resolveWork("Il. 6.390", allWorks)).toMatchObject({ work: { reader: "greek", slug: "iliad-6" }, cite: "6.390" });
    expect(resolveWork("Aen. 1.157", allWorks)).toMatchObject({ work: { reader: "latin", slug: "aeneid-1" }, cite: "1.157" });
    expect(resolveWork("Faust I 1700", allWorks)).toMatchObject({ work: { reader: "german", slug: "faust-1" }, cite: "1700" });
    expect(resolveWork("Vsp. 1", allWorks)).toMatchObject({ work: { reader: "edda", slug: "voluspa" }, cite: "1" });
    expect(resolveWork("voluspa", allWorks)).toMatchObject({ work: { reader: "edda", slug: "voluspa" }, cite: "" });
    expect(resolveWork("BhG 1.1", allWorks)).toMatchObject({ work: { reader: "sanskrit", slug: "bhagavad-gita-1" }, cite: "1" });
    expect(resolveWork("RV 1.1.1", allWorks)).toMatchObject({ work: { reader: "sanskrit", slug: "mandala-1" }, cite: "1.1" });
    expect(resolveWork("RV 10.129.1", allWorks)).toMatchObject({ work: { reader: "sanskrit", slug: "mandala-10" }, cite: "129.1" });
    expect(resolveWork("rv 3:62:10", allWorks)).toMatchObject({ work: { reader: "sanskrit", slug: "mandala-3" }, cite: "62.10" });
    expect(resolveWork("Kena 1.1", allWorks)).toMatchObject({ work: { reader: "sanskrit", slug: "kena" }, cite: "1.1" });
    expect(resolveWork("Kaṭha 1.3.3", allWorks)).toMatchObject({ work: { reader: "sanskrit", slug: "katha" }, cite: "1.3.3" });
    expect(resolveWork("Muṇḍ 3.1.1", allWorks)).toMatchObject({ work: { reader: "sanskrit", slug: "mundaka" }, cite: "3.1.1" });
    expect(resolveWork("ChU 6.8.7", allWorks)).toMatchObject({ work: { reader: "sanskrit", slug: "chandogya-6" }, cite: "8.7" });
    expect(resolveWork("An. 1.1", allWorks)).toMatchObject({ work: { reader: "chinese", slug: "analects-1" }, cite: "1" });
    expect(resolveWork("Muq. 1.2.19", allWorks)).toMatchObject({ work: { reader: "arabic", slug: "discussion-2" }, cite: "19" });
    expect(resolveWork("Iliad 1.1", allWorks)).toMatchObject({ work: { reader: "greek", slug: "iliad-1" }, cite: "1.1" });
    expect(resolveWork("Genesis 1:1", allWorks)).toMatchObject({ work: { slug: "genesis" }, cite: "1.1" });
    expect(resolveWork("Beowulf 26", allWorks)).toMatchObject({ work: { reader: "oldenglish", slug: "beowulf" }, cite: "26" });
    expect(resolveWork("Inferno 1.1", allWorks)).toMatchObject({ work: { reader: "italian", slug: "inferno-1" }, cite: "1.1" });
    expect(resolveWork("Hávamál 1", allWorks)).toMatchObject({ work: { reader: "edda", slug: "havamal" }, cite: "1" });

    // Explicit edition prefixes hit the requested Bible from anywhere.
    expect(resolveWork("LXX Gen 1:1", allWorks)).toMatchObject({ work: { reader: "greek-bible", slug: "genesis" }, cite: "1.1" });
    expect(resolveWork("Vulg. Mt 5.3", allWorks)).toMatchObject({ work: { reader: "vulgate", slug: "matthew" }, cite: "5.3" });
    expect(resolveWork("Vulg. Io 1:1", allWorks)).toMatchObject({ work: { reader: "vulgate", slug: "john" }, cite: "1.1" });
    expect(resolveWork("OCS Lk 1.1", allWorks)).toMatchObject({ work: { reader: "slavonic", slug: "luke" }, cite: "1.1" });
    expect(resolveWork("Got. Mk 1.1", allWorks)).toMatchObject({ work: { reader: "gothic", slug: "mark" }, cite: "1.1" });
    // Numbered Bible books (spaced or joined) resolve across readers without losing to bare numeric shortcuts.
    expect(resolveWork("1 Sam 3:1", allWorks)).toMatchObject({ work: { reader: "tanakh", slug: "1-samuel" }, cite: "3.1" });
    expect(resolveWork("1Sam 3:1", allWorks)).toMatchObject({ work: { reader: "tanakh", slug: "1-samuel" }, cite: "3.1" });
    expect(resolveWork("2 Kgs 5:1", allWorks)).toMatchObject({ work: { reader: "tanakh", slug: "2-kings" }, cite: "5.1" });
    expect(resolveWork("1 Cor 13:4", allWorks)).toMatchObject({ work: { reader: "greek-bible", slug: "1-corinthians" }, cite: "13.4" });
    expect(resolveWork("1 John 1:1", allWorks)).toMatchObject({ work: { reader: "greek-bible", slug: "1-john" }, cite: "1.1" });
    expect(resolveWork("2 Macc 7:1", allWorks)).toMatchObject({ work: { reader: "greek-bible", slug: "2-maccabees" }, cite: "7.1" });
    // Unprefixed abbreviations prefer exact abbr across all readers, but resolve locally inside prefixed Bible readers.
    expect(resolveWork("Gen 1:1", allWorks)).toMatchObject({ work: { reader: "tanakh", slug: "genesis" }, cite: "1.1" });
    expect(resolveWork("Matt 5:3", allWorks)).toMatchObject({ work: { reader: "greek-bible", slug: "matthew" }, cite: "5.3" });

    for (const [reader, cases] of [
      ["tanakh", [["Gen 1:1", "genesis"], ["Ps 23:1", "psalms"], ["1 Sam 3:1", "1-samuel"], ["1Sam 3:1", "1-samuel"]]],
      ["greek-bible", [["Gen 1:1", "genesis"], ["Gen. 1.1", "genesis"], ["Ps 23:1", "psalms"], ["Matt 5:3", "matthew"], ["Mt 5:3", "matthew"], ["John 1:1", "john"], ["Luke 1:1", "luke"], ["Mark 1:1", "mark"], ["Rom 1:1", "romans"], ["2 Macc 7:1", "2-maccabees"], ["1 Sam 3:1", "1-kingdoms"]]],
      ["vulgate", [["Gen 1:1", "genesis"], ["Ps 23:1", "psalms"], ["Matt 5:3", "matthew"], ["John 1:1", "john"], ["Io 1:1", "john"], ["Luke 1:1", "luke"], ["Mark 1:1", "mark"], ["Rom 1:1", "romans"], ["Exod 1:1", "exodus"], ["Isa 1:1", "isaiah"], ["Rev 1:1", "apocalypse"], ["1 Sam 3:1", "1-samuel"]]],
      ["slavonic", [["Matt 5:3", "matthew"], ["John 1:1", "john"], ["Luke 1:1", "luke"], ["Mark 1:1", "mark"]]],
      ["gothic", [["Matt 5:3", "matthew"], ["John 1:1", "john"], ["Luke 1:1", "luke"], ["Mark 1:1", "mark"], ["Rom 1:1", "romans"], ["2 Cor 5:17", "2-corinthians"]]],
    ] as [ReaderId, [string, string][]][]) {
      const localWorks = byReader.get(reader)!;
      for (const [q, slug] of cases) {
        expect(resolveWork(q, localWorks)).toMatchObject({ work: { reader, slug } });
      }
    }
  });
});
