// Gregory of Tours's Histories, books II to IV, from Krusch and Levison's text (MGH, openMGH's TEI) beside Dalton's
// English (dalton-N.txt, a chapter at "## N", "## 0" the prologue). The books are cited by chapter, numbered as the MGH
// numbers them (Dalton prints that number in brackets where his own differs); a long chapter is cut into rows where
// sentences of the two match.
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { join } from "node:path";
import { zipMember } from "../../../../scripts/core/zip";
import { align, sentences } from "../lib/align";
import { outlineOf, readHeadings, reopen, tidyLatin, type Passage, type WorkText } from "../lib/passage";

/** Each book's chapters and the words that open and close it in the edition. */
const BOOKS = [
  { book: 2, chapters: 43, open: "INCIPIT LIBER SECUNDUS.", close: "EXPLICIT LIBER SECUNDUS." },
  { book: 3, chapters: 37, open: "IN CHRISTI NOMEN INCIPIT LIBER TERTIUS.", close: "EXPLICIT LIBER TERTIUS." },
  { book: 4, chapters: 51, open: "INCIPIT LIBER QUARTUS FELICITER.", close: "EXPLICIT LIBER QUARTUS." },
] as const;

/** Rows whose English the alignment opens in the wrong place, each with the words it opens on. */
const OPENS: Readonly<Record<string, string>> = {
  "2.3.9": "If I return, God, my brethren, shall fulfil",
  "2.10.8": "And once more He saith by the mouth of Isaiah",
  "2.10.9": "They are their own witnesses",
  "2.20.2": "He poured out calumnies against Eucherius",
  "2.27.2": "Syagrius did not seek delay",
  "2.32.8": "for he could tell lively tales",
  "2.34.5": "Thou fearest the people",
  "2.34.6": "Wherefore it is better",
  "2.34.7": "The blessed Avitus was",
  "2.34.8": "He wrote a book of Homilies",
  "2.36.2": "But the man of God",
  "3.14.4": "But Munderic with his men repulsed the",
  "3.15.17": "‘For this very night I saw two doves fly up",
  "4.14.3": "let us not advance upon them, lest haply we",
  "4.14.4": "But they would not be satisfied. A third",
  "4.14.5": "The right is not on our side",
  "4.28.5": "The king made mourning for her death; but",
  "4.48.3": "At this many among them were moved by the",
  "4.51.4": "And when he came to the royal villa",
  "4.51.5": "There, too, fell his chamberlain",
};

/** Misreadings of the MGH's scan: [as scanned, as printed]. */
const SCAN: readonly (readonly [string, string])[] = [
  ["B 1. In eo anno fulgor", "51. In eo anno fulgor"], ["für in nocte", "fur in nocte"], ["möllem", "mollem"], ["mereretuι", "mereretur"],
  ["aliut1", "aliut"],
  // Words the edition's own text runs together or misspells.
  ["vocemmagnam", "vocem magnam"], ["sepulturamconpone", "sepulturam conpone"], ["denuntiatcum", "denuntiat cum"],
  ["pulsatusfebre", "pulsatus febre"], ["agerempublicum", "agerem publicum"], ["martyresac", "martyres ac"],
  ["ministeriiornamenta", "ministerii ornamenta"], ["reciperenon", "recipere non"], ["sedtotum", "sed totum"],
  ["plangeamodo", "plange amodo"], ["manupropria", "manu propria"], ["mundomigravit", "mundo migravit"],
  ["quiaeum", "quia eum"], ["occursumeius", "occursum eius"], ["simevivo", "semivivo"],
  ["patriseius", "patris eius"], ["delatusest", "delatus est"], ["domibusin", "domibus in"],
  ["stragesde", "strages de"], ["feruntin", "ferunt in"], ["legatusad", "legatus ad"], ["utunum", "ut unum"],
  ["quihas", "qui has"], ["praesentiamarcessire", "praesentiam arcessire"], ["adductumiurare", "adductum iurare"],
  ["foeduscum", "foedus cum"], ["misitquequi", "misitque qui"], ["veroeius", "vero eius"], ["niteretui", "niteretur"],
  ["propalaretui", "propalaretur"], ["reddebebatur", "reddebatur"], ["scciarents", "sociarent"],
  ["oceulere", "occulere"], ["conruens, nbn", "conruens, non"],
  ["neccohortandumgregem", "nec cohortandum gregem"], ["infirmitateP", "infirmitate"], ["regiasP", "regias"],
  ["etAdovariodiscedendi", "et Adovario discedendi"],
  ["grandecontumeliapatriaerestitutisunt", "grande contumelia patriae restituti sunt"],
  ["ordenadomum", "ordena domum"], ["lentiaminamunda", "lentiamina munda"],
  ["vertutemambigitur", "vertutem ambigitur"], ["eclesiisopibusqueac", "eclesiis opibusque ac"],
  ["maedificavit", "medificavit"], ["lniustum", "Iniustum"], ["quodBelsuarius", "quod Belsuarius"],
  ["heresiPelagiana", "heresi Pelagiana"], ["mini hanc potestatem", "mihi hanc potestatem"],
  ["manum buam", "manum tuam"], ["etv primum", "et primum"],
];

/** The edition's running text: line and page breaks as spaces, a word broken over a line joined again. */
function editionText(xml: string): string {
  const body = new DOMParser().parseFromString(xml, "text/xml").getElementsByTagName("body")[0]!;
  let out = "";
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      out += node.nodeValue;
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = (node as Element).localName;
    if (tag === "lb" || tag === "pb") {
      out += " ";
      return;
    }
    for (let child = node.firstChild; child; child = child.nextSibling) walk(child);
    // The first half of a word over two lines ("in-" + "cultu") ends with a hyphen.
    if (tag === "w" && out.endsWith("-")) out = `${out.slice(0, -1)}\u0001`;
  };
  walk(body);
  let text = out.replace(/\u0001\s*/gu, "").replace(/\s+/gu, " ");
  for (const [from, to] of SCAN) {
    if (!text.includes(from)) throw new Error(`Gregory: the edition has no "${from}" to correct`);
    text = text.replace(from, to);
  }
  return text;
}

/** A book's prologue ("" where it has none) and chapters, each chapter's number standing before its first sentence. */
function latinChapters(text: string, { book, chapters, open, close }: (typeof BOOKS)[number]): string[] {
  const start = text.indexOf(open);
  const end = text.indexOf(close);
  if (start < 0 || end < start) throw new Error(`Gregory: book ${book} is not where its openings say`);
  let rest = text.slice(start + open.length, end).trim();
  const out: string[] = [];
  for (let n = 1; n <= chapters; n++) {
    const mark = new RegExp(`(?:^|(?<=[.!?'"\\]] ))${n} ?[.,] ?(?=['"\\[]*\\p{Lu})`, "u").exec(rest);
    if (!mark) throw new Error(`Gregory: book ${book} has no chapter ${n}`);
    out.push(rest.slice(0, mark.index).trim());
    rest = rest.slice(mark.index + mark[0].length);
  }
  out.push(rest.trim());
  return out;
}

/** Dalton's chapters by number, each its paragraphs run together. */
async function daltonChapters(book: number): Promise<Map<number, string>> {
  const text = await Bun.file(join(import.meta.dir, `../data/gregory/dalton-${book}.txt`)).text();
  const parts = text.split(/^## (\d+)\n/mu);
  const out = new Map<number, string>();
  for (let i = 1; i < parts.length; i += 2) out.set(Number(parts[i]), parts[i + 1]!.replace(/\s+/gu, " ").trim());
  return out;
}

/** Latin sentences, at a full stop or a question before a capital; initials and numbers end none. */
function latinSentences(text: string): string[] {
  const out: string[] = [];
  for (const piece of text.split(/(?<=[.!?]['"\]]?) (?=['"\[]*\p{Lu})/u)) {
    const last = out.at(-1);
    if (last !== undefined && /(?:^|\s)(?:\p{Lu}|[IVXL]+)\.$/u.test(last)) out[out.length - 1] = `${last} ${piece}`;
    else out.push(piece);
  }
  return out;
}

export async function gregory(zip: Uint8Array): Promise<WorkText[]> {
  const text = editionText(new TextDecoder("utf-8", { fatal: true }).decode(zipMember(zip, "bsb00000747.xml")));
  const headings = await readHeadings(join(import.meta.dir, "headings.tsv"));
  const works: WorkText[] = [];
  for (const spec of BOOKS) {
    const { book } = spec;
    const latin = latinChapters(text, spec);
    const english = await daltonChapters(book);
    const passages: Passage[] = [];
    for (const [n, la] of latin.entries()) {
      const en = english.get(n);
      if (!la && !en) continue;
      if (!la || !en) throw new Error(`Gregory ${book}.${n}: ${la ? "Dalton" : "the Latin"} lacks the chapter`);
      const units = latinSentences(la);
      const facing = sentences(en);
      const groups = align(units, facing, { maxLatin: 8, maxEnglish: 12, minWords: 60, capitalSentences: true });
      let s = 0;
      let e = 0;
      for (const [r, [a, b]] of groups.entries()) {
        passages.push({
          id: `${book}.${n || "pr"}.${r + 1}`,
          ...(r ? { continues: true as const } : {}),
          la: tidyLatin(units.slice(s, s += a).join(" ")),
          en: [facing.slice(e, e += b).join(" ")],
        });
      }
    }
    reopen(passages, OPENS);
    works.push({ slug: `histories-${book}`, passages, outline: outlineOf(passages, headings, book) });
  }
  return works;
}
