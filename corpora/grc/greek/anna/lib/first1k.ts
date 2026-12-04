// Parses First1KGreek's EpiDoc TEI of the Alexiad (Reifferscheid's text, tlg2703.tlg001.1st1K-grc2): a book's chapters,
// each its paragraphs as printed text. The transcription keeps the printed page: its lines (<lb>) and pages (<pb>), the
// book's running title (<head>), the editor's apparatus (<note type="footnote">) and the page numbers of the earlier
// editions in the margin (<note type="marginal">). Only the text is kept, with what the OCR made of the printed
// marks set right (printed()).
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";

export interface Chapter {
  /** The chapter's number. */
  n: string;
  /** Its paragraphs (<p>), as printed. */
  paragraphs: string[];
}

const children = (node: Node): Node[] => Array.from(node.childNodes as unknown as ArrayLike<Node>);
const isElement = (node: Node): node is Element => node.nodeType === 1;
const blank = (node: Node): boolean => node.nodeType === 8 || (node.nodeType === 3 && !/\S/u.test(node.nodeValue ?? ""));
/** What the text leaves out: the running title, the line and page breaks, the notes. */
const LEFT_OUT: Readonly<Record<string, true>> = { head: true, lb: true, pb: true, note: true };

/** The chapters of a book (<div subtype="book" n>: "praef" for the prologue, "1" to "15"), in order. */
export function parseFirst1K(xml: string, book: string): Chapter[] {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const div = Array.from(doc.getElementsByTagName("div") as unknown as ArrayLike<Element>)
    .find((d) => d.getAttribute("subtype") === "book" && d.getAttribute("n") === book);
  if (!div) throw new Error(`First1K: no book ${book}`);
  const chapters: Chapter[] = [];
  for (const node of children(div)) {
    if (blank(node) || (isElement(node) && LEFT_OUT[node.localName ?? ""])) continue;
    if (!isElement(node) || node.localName !== "div" || node.getAttribute("subtype") !== "chapter") {
      throw new Error(`First1K ${book}: unexpected ${isElement(node) ? `<${node.localName}>` : JSON.stringify(node.nodeValue)}`);
    }
    const n = node.getAttribute("n") ?? "";
    const where = `First1K ${book}.${n}`;
    const paragraphs = children(node).flatMap((c): string[] => {
      if (blank(c) || (isElement(c) && LEFT_OUT[c.localName ?? ""])) return [];
      if (!isElement(c) || c.localName !== "p") throw new Error(`${where}: unexpected ${isElement(c) ? `<${c.localName}>` : JSON.stringify(c.nodeValue)}`);
      return [printed(textOf(c, where))];
    });
    chapters.push({ n, paragraphs });
  }
  return chapters;
}

/** A paragraph's text: its lines, without the notes. A line or page break is a space; a note is one too, as a note in the margin stands between two words. */
function textOf(p: Element, where: string): string {
  return children(p).map((c) => {
    if (c.nodeType === 3) return c.nodeValue ?? "";
    if (c.nodeType === 8) return "";
    if (isElement(c) && LEFT_OUT[c.localName ?? ""]) return " ";
    throw new Error(`${where}: unexpected <${(c as Element).localName}>`);
  }).join("");
}

/** The combining breathing that a spacing one stands for. */
const BREATHING: Readonly<Record<string, string>> = { "᾿": "\u0313", "῾": "\u0314", "‘": "\u0314" };

/**
 * The printed text, from what the OCR read: a word broken at a line's end (with a hyphen, or ¬) joined; a breathing
 * set before a capital (῾Ρωμαίων, ‘Ρωμαίων) put on it, and an initial rho without one given its rough breathing; the
 * elision mark made one (ʼ, a letter, so the word keeps it); Reifferscheid's quotation marks („ … “) set as “ … ”, and
 * his asterisks for a lacuna as an ellipsis; spaces collapsed, none before punctuation.
 */
export function printed(text: string): string {
  return text.normalize("NFC")
    .replace(/(?<=\p{L}\p{M}*)[-¬]\s*(?=\p{L})/gu, "")
    .replace(/([᾿῾])(?=[ΑΕΗΙΟΥΩ])|([῾‘])(?=Ρ)/gu, (mark) => `\uE000${BREATHING[mark]}`)
    .replace(/\uE000(\p{M})(\p{L})/gu, (_, mark: string, letter: string) => `${letter}${mark}`.normalize("NFC"))
    .replace(/(?<![\p{L}\p{M}])([Ρρ])(?!\p{M})/gu, (rho: string) => `${rho}\u0314`.normalize("NFC"))
    .replace(/(?<=\p{L}\p{M}*)['’᾿\u1fbd]/gu, "ʼ")
    .replace(/„\s*/gu, "“")
    .replace(/(?<=\S)“/gu, "”")
    .replace(/\s*\*(?:\s*\*)*\s*/gu, " … ")
    .replace(/\s+/gu, " ")
    .replace(/ (?=[,.;·:])/gu, "")
    .trim();
}
