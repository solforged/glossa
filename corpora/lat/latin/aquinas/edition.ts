// The mirror pairs its Latin and English by table row. Retain the pairing (including one-sided rows),
// rather than trying to align sentences in editions that divide their paragraphs differently.
import { load } from "cheerio";
import { inline } from "../../../../scripts/core/html";
import { mend } from "./mend";
import { PROLOGUE } from "./prologue";
import { GENTILES_BOOKS, SHORT_WORKS, THEOLOGY_PARTS } from "./site";

export interface Passage {
  id: string;
  kind: "head" | "prose";
  la: string;
  en: string;
  /** The part of an article the paragraph is, shown beside it. */
  label?: string;
  /** What the contents list for a heading (Work.outline). */
  contents?: { num: string; text: string; depth?: number };
}
const head = (id: string, la: string, en: string): Passage => ({ id, kind: "head", la, en });
const prose = (id: string, la: string, en: string): Passage => ({ id, kind: "prose", la, en });
const text = (node: Parameters<typeof inline>[0]) => inline(node).replace(/\s+/gu, " ");

/** The ordinals a question's prologue counts its points by, in order. */
const ORDINALS = ["primo", "secundo", "tertio", "quarto", "quinto", "sexto", "septimo", "octavo", "nono", "decimo",
  "undecimo", "duodecimo", "tertiodecimo|decimotertio", "quartodecimo|decimoquarto", "quintodecimo|decimoquinto",
  "sextodecimo|decimosexto"];
const ORDINAL = new RegExp(`\\b(${ORDINALS.join("|")})\\b,?\\s*`, "giu");

/**
 * The Latin subjects of a question's articles, by article, as its prologue lists them ("Tertio, an Deus sit"). The list
 * of articles ends the prologue, so a later item of a number replaces an earlier one.
 */
function articleSubjects(paragraphs: readonly string[]): Map<number, string> {
  const subjects = new Map<number, string>();
  for (const paragraph of paragraphs) {
    const marks = [...paragraph.matchAll(ORDINAL)];
    marks.forEach((mark, i) => {
      const n = ORDINALS.findIndex((ordinal) => ordinal.split("|").includes(mark[1]!.toLowerCase())) + 1;
      const item = paragraph.slice(mark.index + mark[0].length, marks[i + 1]?.index).replace(/[\s.;:,]+$/u, "");
      if (item) subjects.set(n, item.charAt(0).toUpperCase() + item.slice(1));
    });
  }
  return subjects;
}

/** Words the English edition's capitals hide the capital of. */
const PROPER = /\b(god|christ|holy ghost|father|son|gift|gospel|paradise|(?:old|new) law|(?<=ghost—)love)\b/gu;
/** A question heading in capitals as a sentence: "THE EXISTENCE OF GOD" → "The existence of God". */
const sentence = (title: string): string => {
  const lower = title.toLowerCase().replace(PROPER, (word) => word.replace(/\b\p{L}/gu, (letter) => letter.toUpperCase()));
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};
/** The one question whose heading the mirror lacks. */
const UNTITLED: Readonly<Record<string, string>> = { "FS101": "Of the ceremonial precepts in themselves" };

/** The part of an article a paragraph begins, by its English, or by its Latin where the English does not say. */
function partLabel(la: string, en: string): string | undefined {
  const objection = /^Objection (\d+)/u.exec(en);
  if (objection) return `Objection ${objection[1]}`;
  if (/^On the contrary/u.test(en) || /^Sed contra\b/u.test(la)) return "On the contrary";
  if (/^I answer that/u.test(en) || /^Respondeo\b/u.test(la)) return "Answer";
  const reply = /^Reply to (?:the )?Objections? (\d+(?:(?:,| and) \d+)*)/u.exec(en);
  return reply ? `Reply to ${reply[1]}` : undefined;
}

/** Read cells in document order. Some tables use a spanning cell to continue one side of the previous pair. */
function tablePairs($: ReturnType<typeof load>, table: ReturnType<ReturnType<typeof load>>): [string, string][] {
  const pairs: [string, string][] = [];
  for (const row of table.find("tr").toArray()) {
    const cells = $(row).children("td").toArray();
    if (cells.length === 0) continue;
    const [la = "", en = ""] = cells.map(text);
    if (!la && !en) continue;
    if (cells.length === 1 && cells[0]!.attribs.colspan === "2" && pairs.length) {
      // ST I q. 2: the English continuation of the question's first paragraph spans both columns.
      if (!la.startsWith("In treating of God there will be a threefold division")) {
        throw new Error(`Unexpected spanning cell: ${la.slice(0, 80)}`);
      }
      const previous = pairs.at(-1)!;
      previous[1] += ` ${la}`;
    } else if (cells.length >= 2 && cells.slice(2).every((cell) => !text(cell))) pairs.push([la, en]);
    else throw new Error(`Unexpected Aquinas table row: ${la.slice(0, 80)}`);
  }
  return pairs;
}

/**
 * The third objection to ST I-II q. 96 a. 4, which the mirror lacks: opposite its English it prints the "Sed contra" a
 * second time. The Leonine text, as the Corpus Thomisticum gives it.
 */
const FS96_4_3 = "Praeterea, leges humanae frequenter ingerunt calumniam et iniuriam hominibus; secundum illud Isaiae X, " +
  "vae qui condunt leges iniquas, et scribentes iniustitias scripserunt, ut opprimerent in iudicio pauperes, et vim " +
  "facerent causae humilium populi mei. Sed licitum est unicuique oppressionem et violentiam evitare. Ergo leges " +
  "humanae non imponunt necessitatem homini quantum ad conscientiam. ";

/** Sets right what a question's table pairs wrongly, or leaves in English. */
function mendPairs(pairs: [string, string][], code: string, question: number, article: number): void {
  if (code === "FS" && question === 90 && article === 0) {
    // The English lists the question's four points apart, opposite empty cells; the Latin runs them on.
    const at = pairs.findIndex(([la]) => la.startsWith("Circa primum quaeruntur quatuor."));
    const parts = pairs[at]?.[0].trim().split(/\s+(?=(?:Primo|Secundo|Tertio|Quarto),)/u);
    if (parts?.length !== 5 || parts.some((_, i) => i > 0 && pairs[at + i]?.[0] !== "")) throw new Error("ST I-II q. 90: unexpected list of points");
    parts.forEach((part, i) => pairs[at + i]![0] = part);
  }
  if (code === "FS" && question === 96 && article === 4) {
    const third = pairs.find(([, en]) => en.startsWith("Objection 3:"));
    if (!third?.[0].startsWith("Sed contra")) throw new Error("ST I-II q. 96 a. 4: expected the repeated Sed contra");
    third[0] = FS96_4_3;
  }
  // The reply to the tenth objection of I-II q. 102 a. 6, which Nicolai supplied: the mirror's Latin is a remark in English.
  for (const pair of pairs) if (pair[0].trim() === "—not in Leonine—") pair[0] = "[…]";
}

export function theologyQuestion(html: string, code: string, question: number): Passage[] {
  const $ = load(html);
  const pages = $("table[cellpadding]").toArray();
  const result: Passage[] = [];
  // The fifth- and sixth-day questions have a single table containing their sole article.
  const single = code === "FP" && (question === 71 || question === 72);
  if (pages.length < (single ? 1 : 2)) throw new Error(`${code} q. ${question}: missing article tables`);
  let subjects = new Map<number, string>();
  pages.forEach((element, index) => {
    const article = single ? 1 : index;
    const table = $(element);
    const id = `${question}.${article}`;
    const expected = index === 0 ? `${code}Q${question}OUTP1` : `${code}Q${question}A${article}THEP1`;
    // A repeated number (I q. 114) and missing/stale anchors (I–II qq. 101–102) in the mirror.
    const broken = code === "FS" && (question === 101 || (question === 102 && article <= 3));
    const anchor = expected === "FPQ114A5THEP1" ? "FPQ114A4THEP1" : expected;
    if (!broken && table.prevAll("a[name]").first().attr("name") !== anchor) throw new Error(`Expected ${expected}`);
    const pairs = tablePairs($, table);
    if (article && !pairs.some(([la, en]) => la && en)) throw new Error(`${expected}: no parallel text`);
    mendPairs(pairs, code, question, article);
    const heading = table.prevUntil(broken ? "table" : `a[name=${anchor}]`, "h3").first().get(0);
    const fallback = index === 0 ? `Quaestio ${question}` : `Articulus ${article}`;
    const inTable = table.find("tr").first().find("h3").length;
    // A treatise's heading and the question's are one <h3> with line breaks between them, kept as lines; the mirror
    // also prints its own code for the part ("FIRST PART (FP: Questions 1-119)").
    const [laTitle, printed] = inTable ? pairs.shift()! : [fallback, heading ? inline(heading) : ""];
    const enTitle = printed.replace(/ \((?:FP|FS|SS|TP): [^)]*\)/u, "").replace(/\n{2,}/gu, "\n");
    if (index === 0) {
      // The heading's last line is the question's ("THE EXISTENCE OF GOD (THREE ARTICLES)"), after its treatise's.
      const lines = enTitle.split("\n");
      // Its article count goes; q. 1 has the part and treatise on the same line.
      const last = (lines.pop() ?? "").replace(/\s*\([A-Z]+ ARTICLES?\)$/u, "");
      const [, treatise, title] = /^(.*\)\s+)?(.*)$/u.exec(last)!;
      const subject = title ? sentence(title) : UNTITLED[`${code}${question}`];
      if (!subject) throw new Error(`${expected}: no title`);
      const before = [...lines, ...treatise ? [treatise.trim()] : []];
      result.push({
        ...head(`${id}.0`, laTitle || fallback, [...before, `Q. ${question}: ${subject}`].join("\n")),
        contents: { num: String(question), text: subject },
      });
      subjects = articleSubjects(pairs.map(([la]) => la));
    } else {
      const subject = subjects.get(article);
      // The mirror numbers one title ("1 Whether the nature…").
      const title = enTitle.replace(/\n+/gu, " ").replace(/^\d+\s+/u, "").trim();
      if (!title) throw new Error(`${expected}: no title`);
      result.push({
        ...head(`${id}.0`, `${laTitle || fallback}${subject ? `: ${subject}` : ""}`, `Q. ${question}, art. ${article}: ${title}`),
        contents: { num: String(article), text: title, depth: 1 },
      });
    }
    // These English answers (and one reply) span two cells opposite a single Latin paragraph.
    const splitAnswer = code === "FP" && ["19.8", "34.1", "35.2", "37.1"].includes(id);
    const splitReply = code === "FP" && id === "42.1";
    for (let i = 0; i < pairs.length; i++) {
      const [la, en] = pairs[i]!;
      if (splitAnswer && !la && en.startsWith("I answer that,")) {
        const continuation = pairs[i + 1];
        if (!continuation?.[0].startsWith("Respondeo dicendum")) throw new Error(`ST I ${id}: missing Latin answer`);
        continuation[1] = `${en} ${continuation[1]}`;
      } else if (splitReply && !la && en.startsWith("But verbs signify equality")) {
        const reply = result.at(-1)!;
        if (!reply.la.startsWith("Ad tertium dicendum")) throw new Error(`ST I ${id}: missing Latin reply`);
        reply.en += ` ${en}`;
      } else {
        const label = article ? partLabel(la, en) : undefined;
        result.push({ ...prose(`${id}.${i + 1}`, la, en), ...label && { label } });
      }
    }
  });
  return result;
}

export function gentilesChapters(html: string, book: number): Passage[] {
  // Book I, ch. 37: the mirror's Latin title is missing and its chapter label is malformed.
  const $ = load(html.replace('<a name="37" id="37">p align=center&gt; <b>Chapter 37</b></a>',
    '<a name="37" id="37">Caput 37</a><td>Chapter 37'));
  const result: Passage[] = [];
  for (const element of $("table[cellpadding]").toArray()) {
    const table = $(element);
    const first = table.find("tr").first();
    const chapter = /\bCaput (\d+)/iu.exec(first.text())?.[1] ?? first.find("a[name]").attr("name") ??
      /^(\d+)$/u.exec(table.prevAll("a[name]").first().attr("name") ?? "")?.[1];
    if (!chapter) throw new Error(`SCG ${book}: missing chapter number near ${first.text().trim().slice(0, 100)}`);
    const pairs = tablePairs($, table);
    // In II.14, II.29, and II.81 only the anchor is in the first row; the body starts immediately after it.
    const caption = first.text().trim() ? pairs.shift() : undefined;
    const titles = caption && [caption[0].replace(/^Caput \d+\.?\s*/iu, ""), caption[1].replace(/^Chapter \d+\.?\s*/iu, "")];
    const [laTitle, enTitle] = titles ? (titles.some(Boolean) ? titles : pairs.shift() ?? []) : [];
    if (!pairs.length) throw new Error(`SCG ${book}.${chapter}: incomplete chapter`);
    if (book === 1 && chapter === "61") {
      const [first, second] = pairs;
      const split = /^(Hoc autem ostenso, .*?\.) (Veritas enim .*)$/u.exec(second?.[0] ?? "");
      if (!first || first[0] || !second || !split) throw new Error("SCG 1.61: expected split opening paragraph");
      first[0] = split[1]!;
      second[0] = split[2]!;
    }
    let current = chapter;
    let para = 0;
    result.push(head(`${book}.${current}.0`, laTitle || `Caput ${current}`, enTitle || `Chapter ${current}`));
    for (const [la, en] of pairs) {
      const merged = /\[Chapter (\d+)\]\s*/u.exec(en);
      if (merged && merged[1] !== current) {
        current = merged[1]!;
        para = 0;
        result.push(head(`${book}.${current}.0`, `Caput ${current}`, `Chapter ${current}`));
      }
      result.push(prose(`${book}.${current}.${++para}`, la, merged ? en.replace(merged[0], "") : en));
    }
  }
  return result;
}

export function shortWork(html: string, slug: string): Passage[] {
  const $ = load(html);
  const pairs = tablePairs($, $("table[cellpadding]").first());
  const out: Passage[] = [];
  let chapter = 0;
  let paragraph = 0;
  for (const [la, en] of pairs) {
    // The mirror heads a part's first paragraph in that paragraph's own cell.
    const [heading, title, number] = /^(Prooemium|Caput (\d+)) /u.exec(la) ?? [];
    if (number) {
      if (+number !== ++chapter) throw new Error(`${slug}: unexpected chapter ${number}`);
      paragraph = 0;
    }
    if (title) out.push(head(`${chapter}.0`, title, number ? `Chapter ${number}` : "Prologue"));
    out.push(prose(`${chapter}.${++paragraph}`, la.slice(heading?.length), en));
  }
  if (chapter !== 6) throw new Error(`${slug}: expected six chapters, got ${chapter}`);
  return out;
}

export function readEdition(read: (name: string) => string): Map<string, Passage[]> {
  const edition = new Map<string, Passage[]>();
  for (const { code, first, last, slug } of THEOLOGY_PARTS) {
    const rows: Passage[] = code === "FP" ? PROLOGUE.map((passage, i) => i ? passage : { ...passage, contents: { num: "", text: "Prologue" } }) : [];
    for (let q = first; q <= last; q++) {
      rows.push(...theologyQuestion(read(`summa/${code}/${code}${String(q).padStart(3, "0")}.html`), code, q));
    }
    edition.set(slug, rows);
  }
  for (const { book, files, chapters } of GENTILES_BOOKS) {
    const rows = files.flatMap((file) => gentilesChapters(read(`ContraGentiles${file}.htm`), book));
    if (book === 2) {
      // The mirror duplicates the opening of ch. 5 opposite the English conclusion of ch. 4.
      const next = rows.findIndex((row) => row.id === "2.5.0");
      const duplicate = rows[next - 1];
      if (!duplicate?.la.startsWith("Erit autem hic prosecutionis ordo") || duplicate.la !== rows[next + 1]?.la) {
        throw new Error("SCG 2.4–5: expected duplicate Latin paragraph");
      }
      duplicate.la = "";
    }
    const numbers = rows.filter((r) => r.kind === "head").map((r) => Number(r.id.split(".")[1]));
    if (numbers.length !== chapters || numbers.some((n, i) => n !== i + 1)) {
      throw new Error(`SCG ${book}: expected chapters 1–${chapters} in order, got ${numbers.join(", ")}`);
    }
    edition.set(`summa-contra-gentiles-${book}`, rows);
  }
  for (const { file, slug } of SHORT_WORKS) edition.set(slug, shortWork(read(file), slug));
  mend(edition);
  return edition;
}
