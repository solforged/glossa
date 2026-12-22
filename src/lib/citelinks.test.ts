import { describe, expect, test } from "bun:test";
import { citeSpan, type CiteWork } from "./cite";
import { findCitations, htmlText, resolveCitation, type CiteStyle, findPrinted, noteCitations } from "./citelinks";

/** Each citation as "the words → abbreviation locator". */
const read = (text: string, style: CiteStyle, own?: string) =>
  findCitations(text, style, own).map((c) => `${text.slice(c.start, c.end)} → ${c.stem} ${c.locator}`);

describe("LSJ", () => {
  test("reads a list of lines and carries a shorter number into the same book", () => {
    expect(read("fut. ἄξω Il. 1.139, etc.: imper. Il. 23.50, 111: A. Ag. 16, 330", "lsj")).toEqual([
      "Il. 1.139 → Il. 1.139", "Il. 23.50 → Il. 23.50", "111 → Il. 23.111", "A. Ag. 16 → Aesch. Ag. 16", "330 → Aesch. Ag. 330",
    ]);
  });

  test("follows id. to another work of the same author and ib. to the same work", () => {
    expect(read("Pl. R. 368e, Id. Lg. 666d, ib. 670a; Hdt. 1.2, Id. 3.4.", "lsj")).toEqual([
      "Pl. R. 368e → Pl. Resp. 368e", "Id. Lg. 666d → Pl. Leg. 666d", "ib. 670a → Pl. Leg. 670a",
      "Hdt. 1.2 → Hdt. 1.2", "Id. 3.4 → Hdt. 3.4",
    ]);
  });

  test("drops ib. and id. once something else has been cited", () => {
    expect(read("Il. 1.5, Cratin. 305, ib. 3.6", "lsj")).toEqual(["Il. 1.5 → Il. 1.5"]);
    expect(read("S. OT 1, S. Fr. 135, ib. 5", "lsj")).toEqual(["S. OT 1 → Soph. OT 1"]);
    // An author alone does not say which of his works "id. 5" means.
    expect(read("E. Med. 4, Id. 5", "lsj")).toEqual(["E. Med. 4 → Eur. Med. 4"]);
  });

  test("leaves another author's work of the same name, and scholia, as text", () => {
    expect(read("Nic. Th. 8.66, Ar. Th. 2, Thphr. Od. 4.1, Sch. Il. 1.5, A. Th. 12", "lsj")).toEqual([]);
    expect(read("Th. 8.66", "lsj")).toEqual(["Th. 8.66 → Thuc. 8.66"]);
  });

  test("does not take a sense number or a grammatical count for another line", () => {
    expect(read("A. Ag. 16; 2 metaph.; Il. 1.5, 2 pl.", "lsj")).toEqual(["A. Ag. 16 → Aesch. Ag. 16", "Il. 1.5 → Il. 1.5"]);
  });
});

describe("Lewis & Short", () => {
  test("keeps the section of Cicero's chapter and section", () => {
    expect(read("Cic. Sen. 23, 84; Cic. Cat. 1, 5, 10; id. Lael. 5, 17", "lewis")).toEqual([
      "Cic. Sen. 23, 84 → Sen. 84", "Cic. Cat. 1, 5, 10 → Cat. 1.10", "id. Lael. 5, 17 → Amic. 17",
    ]);
  });

  test("continues a comma-written citation only with another full one", () => {
    expect(read("Ov. M. 1, 193; 4, 10; 5, 484; Verg. A. 3, 91, 7", "lewis")).toEqual([
      "Ov. M. 1, 193 → Ov. Met. 1.193", "4, 10 → Ov. Met. 4.10", "5, 484 → Ov. Met. 5.484", "Verg. A. 3, 91 → Aen. 3.91",
    ]);
  });

  test("reads id. ib. chains and leaves a work it does not know", () => {
    expect(read("Cic. Fin. 1, 11, 37: augeri, id. ib. 1, 11, 38; Caes. B. G. 1, 1, 2: id. ib. 1, 2, 3", "lewis")).toEqual([
      "Caes. B. G. 1, 1, 2 → Caes. BGall. 1.1.2", "id. ib. 1, 2, 3 → Caes. BGall. 1.2.3",
    ]);
  });

  test("takes a title after id. as the same author's, never as another author's bare one", () => {
    // "Cat." alone is Catullus; here it is Cicero's speeches.
    expect(read("Cic. Tusc. 1, 29, 71; id. Cat. 2, 13, 28; Cat. 64, 1", "lewis")).toEqual([
      "id. Cat. 2, 13, 28 → Cat. 2.28", "Cat. 64, 1 → Catull. 64.1",
    ]);
    expect(read("Plin. 5, 1; id. Cat. 2, 13", "lewis")).toEqual([]);
  });
});

describe("BDB", () => {
  test("continues verses and chapters within a book", () => {
    expect(read("Gn 24:5, 8 Ju 19:10 1 K 2:3 Ob 12", "bdb")).toEqual([
      "Gn 24:5 → Gen 24.5", "8 → Gen 24.8", "Ju 19:10 → Judg 19.10", "1 K 2:3 → 1 Kgs 2.3", "Ob 12 → Obad 1.12",
    ]);
  });
});

describe("notes", () => {
  test("reads French, German and English forms", () => {
    expect(read("Iliade, XXIII, 221; Il. Ψ 65; Plat. Rep. X p. 614 B; Tacite, Agric., 46.", "prose")).toEqual([
      "Iliade, XXIII, 221 → Il. XXIII.221", "Il. Ψ 65 → Il. Ψ.65", "Plat. Rep. X p. 614 B → Pl. Resp. X.614b",
      "Tacite, Agric., 46 → Tac. Agr. 46",
    ]);
  });

  test("takes a dialogue named alone only with a page letter, and not after another author", () => {
    expect(read("Cf. Laws 818 C and Protagoras 311 E; Laws 4; Cic. Rep. 614 B", "prose")).toEqual([
      "Laws 818 C → Pl. Leg. 818c", "Protagoras 311 E → Pl. Prt. 311e",
    ]);
  });

  test("leaves an edition's page alone", () => {
    expect(read("Strab. XVII p. 800", "prose")).toEqual([]);
  });

  test("reads Seneca's letters by number inside them", () => {
    expect(read("See on Ep. lix. 7, and Pliny, Ep. iii. 5.", "prose", "Sen. Ep.")).toEqual(["Ep. lix. 7 → Sen. Ep. lix.7"]);
  });

  test("markup is stripped with block elements kept apart", () => {
    expect(htmlText("<p><i>Il.</i> 1.1</p><p>Od.&#39;s</p>")).toBe("\nIl. 1.1\n\nOd.'s\n");
  });
});

describe("resolveCitation", () => {
  const work = (slug: string, abbr: string, levels: string[], cites: string[]): CiteWork => ({
    slug, abbr, title: abbr, english: abbr, levels: levels.map((name) => ({ name })), span: citeSpan(cites, levels.at(-1)!),
  });
  const works = [
    work("iliad-1", "Il. 1", ["Book", "Line"], ["1.1", "1.611"]),
    work("iliad-2", "Il. 2", ["Book", "Line"], ["2.1", "2.877"]),
  ];
  const resolve = (text: string) => findCitations(text, "lsj").map((c) => resolveCitation(c, works)).map((t) => t && `${t.work.slug} ${t.cite}`);

  test("names the book that holds the line, and nothing for a line or book that is not there", () => {
    expect(resolve("Il. 2.5, Il. 1.700, Il. 3.1")).toEqual(["iliad-2 2.5", undefined, undefined]);
  });

  test("with one book of several held, leaves a citation of another book alone", () => {
    const gaul = [work("gallic-war-1", "Caes. BGall. 1", ["Chapter", "Section"], ["1.1", "4.1", "54.1"])];
    const at = (text: string) => findCitations(text, "lewis").map((c) => resolveCitation(c, gaul)?.cite);
    expect(at("Caes. B. G. 1, 4, 2; 4, 12, 1")).toEqual(["4.2", undefined]);
  });
});

describe("the library's own printed forms", () => {
  const work = (slug: string, abbr: string, levels: string[], cites: string[]): CiteWork => ({
    slug, abbr, title: abbr, english: abbr, levels: levels.map((name) => ({ name })), span: citeSpan(cites, levels.at(-1)!),
  });
  const arabic = {
    id: "arabic",
    works: [work("muqaddima-6", "Muq. 1.6", ["Paragraph"], ["1", "73"]), work("tafhim-ar", "Taf.", ["Question"], ["1", "7"])],
  };
  const persian = { id: "persian", works: [work("tafhim", "Taf.", ["Question"], ["1", "7"])] };
  const library = [arabic, persian, { id: "greek", works: [work("iliad-1", "Il. 1", ["Book", "Line"], ["1.1", "1.611"])] }];

  test("reads each catalogue abbreviation, a shared one as the reader's own work and as nothing elsewhere", () => {
    const read = (here: string) => findPrinted("(Muq. 1.6.2; Taf. 3)", library, here).map((c) => `${c.reader} ${c.stem} ${c.locator}`);
    expect(read("persian")).toEqual(["arabic Muq. 1.6.2", "persian Taf. 3"]);
    expect(read("greek")).toEqual(["arabic Muq. 1.6.2"]);
    const [muq] = findPrinted("Muq. 1.6.2", library, "arabic");
    expect(resolveCitation(muq!, arabic.works)?.cite).toBe("2");
  });

  test("in a note, leaves the names its style knows to the style", () => {
    const read = noteCitations("See Il. 1.5 and Muq. 1.6.2.", "arabic", "muqaddima-6", library);
    expect(read.map((c) => `${c.stem} ${c.locator}`)).toEqual(["Il. 1.5", "Muq. 1.6.2"]);
  });
});
