// The Confessions from Knöll's text (CSEL 33, 1896, via csel-dev) beside Pusey's English. The edition's sections are the
// paragraphs a citation names (8.12.29), numbered through a book, and its "altchapter" milestones the chapters. Its
// footnotes name the passages Augustine quotes by the printed line they stand on; those become the English's notes.
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { join } from "node:path";
import { align } from "../lib/align";
import { outlineOf, readHeadings, type Passage, type WorkText } from "../lib/passage";

export const BOOKS = 13;

/** Knöll's abbreviations of the books of the Bible, as scanned, to the Vulgate's. */
const SCRIPTURE: Readonly<Record<string, string>> = {
  "Gen": "Gen", "Ex": "Ex", "Deut": "Deut", "Iob": "Job", "Hiob": "Job", "lob": "Job", "Ps": "Ps", "PB": "Ps", "Pa": "Ps", "Prou": "Prov",
  "Eccle": "Eccles", "Cant": "Cant", "Sap": "Wis", "Eccli": "Ecclus", "Es": "Is", "Esai": "Is", "Ier": "Jer", "Ierem": "Jer",
  "Ezech": "Ezech", "Dan": "Dan", "Os": "Os", "Ioel": "Joel", "Tob": "Tob", "Iudith": "Jdt", "Matth": "Mt", "Marc": "Mk", "Luc": "Lk",
  "Io": "Jn", "Iao": "Jas", "Act": "Acts", "Rom": "Rom", "Eom": "Rom", "Rora": "Rom", "I Cor": "1 Cor", "1 Cor": "1 Cor",
  "II Cor": "2 Cor", "Gal": "Gal", "CoL": "Col", "Col": "Col", "Eph": "Eph", "Phil": "Phil", "Philipp": "Phil", "I Thess": "1 Thess",
  "I Tim": "1 Tim", "II Tim": "2 Tim", "Tit": "Tit", "Hebr": "Heb", "Iac": "Jas", "I Petro": "1 Pet", "I Petr": "1 Pet", "I Io": "1 Jn",
  "Apoc": "Apoc",
};

/** Classical works the library holds. */
const CLASSICS: Readonly<Record<string, string>> = { "Verg. Aen": "Aen.", "Verg. Ecl": "Ecl.", "Verg. Georg": "G.", "Sall. Cat": "Sall. Cat." };

const ROMAN: Readonly<Record<string, number>> = { I: 1, V: 5, X: 10, L: 50 };
const unroman = (text: string): number =>
  [...text].reduce((sum, c, i) => sum + (ROMAN[c]! < (ROMAN[text[i + 1] ?? ""] ?? 0) ? -ROMAN[c]! : ROMAN[c]!), 0);

interface Reference {
  /** The printed line the quotation stands on. */
  line: number;
  cite: string;
  compare: boolean;
}

/** The references of a page's footnote: "2] Ps. 144, 3. 4] cf. II Cor. 4, 10." */
function references(note: string): Reference[] {
  const out: Reference[] = [];
  for (const [, line, body] of note.matchAll(/(\d+)[\]J]\s*(.*?)(?=\s\d+[\]J]|$)/gu)) {
    let compare = false;
    let book = "";
    // Further places follow "et" or "sq.", which names no new book.
    for (const piece of body!.split(/\s+et\s+|;\s*/u)) {
      const classic = /^(cf\.\s*)?(Verg\. (?:Aen|Ecl|Georg)|Sall\. Cat)\.?,?\s*([IVXL]+)?[,.]?\s*(\d+)/u.exec(piece);
      if (classic) {
        const [, cf, work, roman, number] = classic;
        out.push({ line: Number(line), compare: cf !== undefined, cite: `${CLASSICS[work!]} ${roman ? `${unroman(roman)}.` : ""}${number}` });
        continue;
      }
      const match = /^(cf\.\s*|of\.\s*'?)?((?:I{1,2}|1)?\s*[A-Za-z]+)?\.?\s*(\d+)\s*,\s*(\d+)/u.exec(piece.trim());
      if (!match) continue;
      const [, cf, name, chapter, verse] = match;
      compare = cf !== undefined || compare;
      if (name) {
        book = SCRIPTURE[name.replace(/^([I1]+)\s*/u, "$1 ").trim()] ?? "";
      }
      if (book) out.push({ line: Number(line), compare, cite: `Vulg. ${book} ${chapter}.${verse}` });
    }
  }
  return out;
}

/** Misreadings of the scan that run through the text: stray marks, line numbers and the figure 0 for O. */
const SCAN: readonly (readonly [RegExp, string])[] = [
  [/\\'/gu, ""], [/\b0(?= \p{Ll})/gu, "O"], [/(?<=[.?!])s (?=o )/gu, " "], [/ ?\d+(?=[\s,.;:?!]|$)/gu, ""], [/ [•■*∗](?= )/gu, ""],
  [/ \.(?= \p{Ll})/gu, ""], [/([.!?]) ?[.,]+(?=$)/gu, "$1"], [/,\./gu, ","],
  [/(?<=\p{Ll})-[.,]? (?=\p{Ll})/gu, ""],
  [/ +(?=[?!:;])/gu, ""], [/,[,;]*([,;])/gu, "$1"], [/(?<!\.)\.\.(?!\.)/gu, "."], [/\.,(?= \p{Ll})/gu, ","],
  [/ " (?=et )/gu, "\" "], [/ - /gu, " — "],
];

/** Corrections of single words the scan misread: "section<TAB>as scanned<TAB>as printed". */
async function corrections(): Promise<Map<string, [string, string][]>> {
  const out = new Map<string, [string, string][]>();
  for (const line of (await Bun.file(join(import.meta.dir, "corrections.tsv")).text()).split("\n")) {
    if (!line || line.startsWith("#")) continue;
    const [id, from, to] = line.split("\t") as [string, string, string];
    out.set(id, [...out.get(id) ?? [], [from, to]]);
  }
  return out;
}

interface Section {
  chapter: number;
  n: number;
  text: string;
  /** "page:line" of each printed line it stands on. */
  lines: Set<string>;
}

/** The text's sections by book, and each page's footnote references. */
function sections(xml: string): { books: Section[][]; pages: Map<number, Reference[]> } {
  const root = new DOMParser().parseFromString(xml, "text/xml").documentElement!;
  const books: Section[][] = [];
  const pages = new Map<number, Reference[]>();
  let page = 1;
  /** The text runs of the page so far with the printed line they stand on, counted from the page's first. */
  let runs: { section: Section; line: number }[] = [];
  let line = 1;
  /** A printed line number minus the count: the page's "lb n" give it. */
  let offset = 0;
  let section: Section | undefined;
  let chapter = 0;
  const endPage = () => {
    for (const run of runs) run.section.lines.add(`${page}:${run.line + offset}`);
    runs = [];
    line = 1;
    offset = 0;
    page++;
  };
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      if (!section) return;
      section.text += node.nodeValue;
      if (node.nodeValue!.trim()) runs.push({ section, line });
      return;
    }
    if (node.nodeType !== 1) return;
    const element = node as Element;
    const tag = element.localName;
    if (tag === "note") {
      if (element.getAttribute("rend") !== "script") {
        const found = references((element.textContent ?? "").replace(/\s+/gu, " ").trim());
        if (found.length) pages.set(page, [...pages.get(page) ?? [], ...found]);
      }
      return;
    }
    if (tag === "pb") return endPage();
    if (tag === "lb") {
      const n = element.getAttribute("n");
      if (n) offset = Number(n) - line;
      line++;
      if (section) section.text = /-\s*$/u.test(section.text) ? section.text.replace(/-\s*$/u, "-\u0001") : `${section.text} `;
      return;
    }
    if (tag === "milestone" && element.getAttribute("unit") === "altchapter") {
      chapter = Number(element.getAttribute("n"));
      if (section && !section.text.trim()) section.chapter = chapter;
      return;
    }
    const subtype = element.getAttribute("subtype");
    if (subtype === "book") {
      books.push([]);
      chapter = 1;
    }
    if (subtype === "section") {
      section = { chapter, n: Number(element.getAttribute("n")), text: "", lines: new Set() };
      books.at(-1)!.push(section);
    }
    for (let child = element.firstChild; child; child = child.nextSibling) walk(child);
    if (subtype === "section") section = undefined;
    else if (section && tag === "p") section.text += " ";
  };
  walk(root);
  endPage();
  for (const s of books.flat()) s.text = s.text.replace(/-\u0001\s*/gu, "").replace(/\s+/gu, " ").trim();
  return { books, pages };
}

/** Pusey's paragraphs by book. */
function pusey(text: string): string[][] {
  if (!text.includes("out of the hogshed")) throw new Error("Pusey's \"hogshed\" is gone; remove the repair");
  const body = text.replace(/\r/gu, "").replace("out of the hogshed", "out of the hogshead");
  const parts = body.slice(body.indexOf("*** START"), body.indexOf("*** END")).split(/\nBOOK [IVX]+\n/u).slice(1);
  if (parts.length !== BOOKS) throw new Error(`Pusey has ${parts.length} books`);
  return parts.map((part) => part.split(/\n\s*\n/u)
    .map((p) => p.replace(/_/gu, "").replace(/--/gu, "—").replace(/\s+/gu, " ").trim())
    .filter((p) => p && !/^GRATIAS TIBI DOMINE$/u.test(p)));
}

/**
 * Chapters the alignment would open inside a row, each by its first section with the words of Pusey that begin it: the
 * row is cut there.
 */
const CHAPTERS: Readonly<Record<string, string>> = {
  "1.4.4": "What art Thou then, my God?",
  "1.7.11": "Hear, O God. Alas, for man's sin!",
  "1.18.28": "But what marvel that I was thus",
  "6.13.23": "Continual effort was made",
  "7.18.24": "Then I sought a way of obtaining strength",
  "8.5.10": "But when that man of Thine, Simplicianus",
  "8.8.19": "Then in this great contention",
  "9.7.15": "Not long had the Church of Milan",
  "10.4.5": "But for what fruit would they hear this?",
  "10.14.21": "The same memory contains also",
  "10.20.29": "How then do I seek Thee, O Lord?",
  "10.36.58": "Shall we then account this also",
  "10.38.63": "I am poor and needy",
  "12.5.5": "Wherefore then may I not conceive",
  "13.12.13": "Proceed in thy confession",
  "13.30.45": "And I heard, O Lord my God",
  "13.37.52": "For then shalt Thou rest in us",
};

/** Rows whose English opens with a sentence that translates the row before, each with the words its own begins on. */
const OPENS: Readonly<Record<string, string>> = {
  "2.2.2": "but I kept not the measure of love",
  "4.7.12": "O foolish man that I then was",
};

/** A row's paragraphs of English, cut before `words`. */
function cut(paragraphs: readonly string[], words: string): [string[], string[]] {
  const at = paragraphs.findIndex((p) => p.includes(words));
  if (at < 0) throw new Error(`Pusey: no "${words}" in the row`);
  const from = paragraphs[at]!.indexOf(words);
  const head = paragraphs[at]!.slice(0, from).trim();
  return [[...paragraphs.slice(0, at), ...(head ? [head] : [])], [paragraphs[at]!.slice(from), ...paragraphs.slice(at + 1)]];
}

/** The note of a paragraph: what it quotes, then what it may be compared with. */
function note(found: readonly Reference[]): string | undefined {
  const list = (compare: boolean) => [...new Set(found.filter((r) => r.compare === compare).map((r) => r.cite))].join("; ");
  const quoted = list(false);
  const compared = list(true);
  const sentences = [quoted && `Quotes ${quoted}.`, compared && `Compare ${compared}.`].filter(Boolean);
  return sentences.length ? `<p>${sentences.join(" ")}</p>` : undefined;
}

export async function augustine(xml: string, english: string): Promise<WorkText[]> {
  const { books, pages } = sections(xml);
  if (books.length !== BOOKS) throw new Error(`Knöll has ${books.length} books`);
  const translation = pusey(english);
  const fixes = await corrections();
  for (const [b, list] of books.entries()) {
    for (const s of list) {
      const id = `${b + 1}.${s.n}`;
      for (const [from, to] of fixes.get(id) ?? []) {
        if (!s.text.includes(from)) throw new Error(`${id}: the text has no "${from}" to correct`);
        s.text = s.text.replace(from, to);
      }
      for (const [pattern, to] of SCAN) s.text = s.text.replace(pattern, to);
      s.text = s.text.trim();
      fixes.delete(id);
    }
  }
  if (fixes.size) throw new Error(`Corrections for no section: ${[...fixes.keys()].join(", ")}`);
  const headings = await readHeadings(join(import.meta.dir, "headings.tsv"));
  // A reference goes to the paragraph on its page and line; a line two paragraphs share goes to the later.
  const referred = new Map<Section, Reference[]>();
  const all = books.flat();
  for (const [page, refs] of pages) {
    for (const ref of refs) {
      const on = all.filter((s) => s.lines.has(`${page}:${ref.line}`)).at(-1) ?? all.find((s) => [...s.lines].some((l) => l.startsWith(`${page}:`)));
      if (on) referred.set(on, [...referred.get(on) ?? [], ref]);
    }
  }
  return books.map((list, b) => {
    const book = b + 1;
    const paragraphs = translation[b]!;
    const groups = align(list.map((s) => s.text), paragraphs, { maxLatin: 2, maxEnglish: 5 });
    const id = (section: Section) => `${book}.${section.chapter}.${section.n}`;
    let s = 0;
    let p = 0;
    const rows = groups.flatMap(([a, e]): [Section[], string[]][] => {
      const held = list.slice(s, s += a);
      const en = paragraphs.slice(p, p += e);
      const i = held.findIndex((h) => id(h) in CHAPTERS);
      if (i <= 0) return [[held, en]];
      const [before, after] = cut(en, CHAPTERS[id(held[i]!)]!);
      return [[held.slice(0, i), before], [held.slice(i), after]];
    });
    rows.forEach(([held, en], i) => {
      const words = OPENS[id(held[0]!)];
      if (words === undefined) return;
      const [before, after] = cut(en, words);
      rows[i - 1]![1].push(...before);
      rows[i] = [held, after];
    });
    let previous = 0;
    const passages = rows.map(([held, en]): Passage => {
      const first = held[0]!;
      const continues = first.chapter === previous;
      previous = first.chapter;
      const text = note(held.flatMap((h) => referred.get(h) ?? []));
      return {
        id: id(first), la: held.map((h) => h.text).join(" "), en,
        ...(held.length > 1 ? { holds: held.slice(1).map(id) } : {}),
        ...(continues ? { continues: true as const } : {}),
        ...(text ? { note: text } : {}),
      };
    });
    return { slug: `confessions-${book}`, passages, outline: outlineOf(passages, headings, book) };
  });
}
