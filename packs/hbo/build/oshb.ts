// Reads one book of the Open Scriptures Hebrew Bible (morphhb, wlc/<Book>.xml): the Westminster Leningrad Codex as OSIS
// with a lemma and a morphology code per written word. The parser throws on anything it does not account for.
//
//   <w lemma="c/7225" morph="HC/Ncfsa">וְ/בְרֵאשִׁית</w>   text, lemma and morph are split into morphemes by "/"
//   <seg type="x-maqqef">־</seg>                              the maqqef joins two words without a space
//   <w type="x-ketiv">…</w><note type="variant"><rdg type="x-qere"><w>…</w></rdg></note>   ketiv written, qere read
//   <seg type="x-reversednun">׆</seg>                        the inverted nun (Num 10:35–36, Ps 107)
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";

export interface OshbWord {
  /** The written word with "/" between its morphemes; never normalized. */
  text: string;
  /** Lemma parts joined by "/": prefix letters, then the Strong's number with the project's augmentation ("1254 a"). */
  lemma: string;
  /** Language letter, then one code per morpheme, joined by "/". */
  morph: string;
  /** The ketiv (as written) of a word read as its qere: the text of the ketiv, "/" removed. */
  ketiv?: string;
  /** A ketiv without a qere: written, not read. */
  read?: false;
  /** A qere without a ketiv: read, not written. */
  written?: false;
}

/** A written word, or punctuation the manuscript sets between words. */
export type OshbItem =
  | { kind: "word"; word: OshbWord; space: boolean }
  | { kind: "seg"; type: OshbSeg; text: string; space: boolean };

export type OshbSeg = "maqqef" | "sof-pasuq" | "paseq" | "pe" | "samekh" | "reversednun";
type NoSpace<T> = T extends unknown ? Omit<T, "space"> : never;
const SEGS: ReadonlySet<string> = new Set<OshbSeg>(["maqqef", "sof-pasuq", "paseq", "pe", "samekh", "reversednun"]);

export interface OshbVerse {
  chapter: number;
  verse: number;
  items: OshbItem[];
}

const children = (node: Node): Node[] => Array.from(node.childNodes as unknown as ArrayLike<Node>);
const isElement = (node: Node): node is Element => node.nodeType === 1;

function word(el: Element, where: string): OshbWord {
  const text = el.textContent;
  const lemma = el.getAttribute("lemma");
  const morph = el.getAttribute("morph");
  if (!text || !lemma || !morph) throw new Error(`OSHB word without text, lemma or morphology at ${where}`);
  if (text.split("/").length !== morph.split("/").length) throw new Error(`OSHB ${where}: ${text} and ${morph} differ in morphemes`);
  return { text, lemma, morph };
}

/**
 * The verses of the given chapters (all when `chapters` is not given). Notes about differences from BHS (`n=` letters),
 * alternative accentuations and the editors' word divisions are skipped. A ketiv word, or several joined by a ketiv
 * maqqef, is replaced by the qere's words, the first of which carries the ketiv text. A ketiv without a qere (written,
 * not read) stays as written and is marked `read: false`; a qere without a ketiv (read, not written) is marked
 * `written: false`.
 */
export function parseOshb(xml: string, book: string, chapters?: ReadonlySet<number>): OshbVerse[] {
  const doc = new DOMParser().parseFromString(xml.replace(/^\uFEFF/u, ""), "text/xml");
  const verses: OshbVerse[] = [];
  for (const el of Array.from(doc.getElementsByTagName("verse") as unknown as ArrayLike<Element>)) {
    const id = el.getAttribute("osisID")!;
    const match = /^(\w+)\.(\d+)\.(\d+)$/u.exec(id);
    if (!match || match[1] !== book) throw new Error(`Unexpected OSHB verse id ${id}`);
    const chapter = Number(match[2]);
    if (chapters && !chapters.has(chapter)) continue;
    const items: OshbItem[] = [];
    let space = false;
    let ketiv: OshbWord[] = [];
    let ketivText = "";
    /** Whether a space precedes the ketiv. */
    let spaceBefore = false;
    const add = (item: NoSpace<OshbItem>) => {
      items.push({ ...item, space } as OshbItem);
      space = false;
    };
    const read = (nodes: Node[], inQere: boolean) => {
      for (const node of nodes) {
        if (node.nodeType === 3) {
          if (node.nodeValue!.trim()) throw new Error(`OSHB ${id}: text outside a word: ${node.nodeValue}`);
          space = true;
          continue;
        }
        if (!isElement(node)) continue;
        switch (node.tagName) {
          case "w": {
            const w = word(node, id);
            const type = node.getAttribute("type");
            if (type === "x-ketiv" && !inQere) {
              // Ketiv words read as one qere are joined by a ketiv maqqef, a space or nothing (two words written as one).
              if (!ketiv.length) spaceBefore = space;
              else if (space && !ketivText.endsWith("־")) ketivText += " ";
              space = false;
              ketiv.push(w);
              ketivText += w.text.replaceAll("/", "");
            } else {
              if (type) throw new Error(`OSHB ${id}: unknown word type ${type}`);
              if (ketiv.length && !inQere) throw new Error(`OSHB ${id}: ketiv ${ketivText} has no qere`);
              add({ kind: "word", word: w });
            }
            break;
          }
          case "seg": {
            const type = node.getAttribute("type")?.replace(/^x-/u, "") ?? "";
            if (node.getAttribute("subType") === "x-ketiv" && type === "maqqef" && ketiv.length && !inQere) {
              ketivText += node.textContent!;
              break;
            }
            if (!SEGS.has(type) || node.getAttribute("subType")) throw new Error(`OSHB ${id}: unknown seg ${type}`);
            if (ketiv.length && !inQere) throw new Error(`OSHB ${id}: ${type} inside the ketiv ${ketivText}`);
            add({ kind: "seg", type: type as OshbSeg, text: node.textContent! });
            break;
          }
          case "note": {
            const type = node.getAttribute("type");
            if (type === "alternative" || type === "exegesis") break;
            if (type !== "variant") {
              // Editorial remarks on differences from BHS (n="c", "p", "1" …) and the KJV verse number.
              if (!node.getAttribute("n") && !/^KJV:/u.test(node.textContent!)) throw new Error(`OSHB ${id}: unknown note`);
              break;
            }
            if (inQere) throw new Error(`OSHB ${id}: a variant inside a qere`);
            const elements = children(node).filter(isElement);
            const readings = elements.filter((child) => child.tagName === "rdg");
            const qere = readings.length === 1 && readings[0]!.getAttribute("type") === "x-qere" ? readings[0]! : undefined;
            if (!qere) throw new Error(`OSHB ${id}: a variant note without a qere`);
            const catchWord = elements.find((child) => child.tagName === "catchWord")?.textContent;
            if (!ketiv.length) {
              // Read, not written.
              if (catchWord !== undefined) throw new Error(`OSHB ${id}: a qere without a ketiv names one`);
              const first = items.length;
              read(children(qere), true);
              for (const item of items.slice(first)) if (item.kind === "word") item.word.written = false;
              break;
            }
            if (catchWord?.replaceAll("/", "") !== ketivText) throw new Error(`OSHB ${id}: ketiv ${ketivText} differs from the note's ${catchWord}`);
            const first = items.length;
            space = spaceBefore;
            read(children(qere), true);
            const words = items.slice(first).filter((item) => item.kind === "word");
            if (!words.length) {
              // Written, not read: the ketiv stays.
              if (items.length !== first || ketiv.length > 1) throw new Error(`OSHB ${id}: an unread ketiv of several words`);
              add({ kind: "word", word: { ...ketiv[0]!, read: false } });
            } else words[0]!.word.ketiv = ketivText;
            ketiv = [];
            ketivText = "";
            break;
          }
          default:
            throw new Error(`OSHB ${id}: unknown element ${node.tagName}`);
        }
      }
    };
    read(children(el), false);
    if (ketiv.length) throw new Error(`OSHB ${id}: ketiv ${ketivText} has no qere`);
    verses.push({ chapter, verse: Number(match[3]), items });
  }
  return verses;
}
