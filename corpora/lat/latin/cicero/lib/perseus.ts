// Parses Perseus canonical-latinLit EpiDoc TEI of Latin prose numbered by sections: Cicero's Latin of Falconer (De
// Senectute, De Amicitia) and Clark (In Catilinam) and the English of Falconer and Yonge, and Gummere's Latin of
// Seneca's letters. Perseus marks the sections either as divisions (<div subtype="section">) or, in Falconer's De
// Senectute, as milestones inside his paragraphs. A section's text becomes paragraphs: prose, or the lines of a verse
// quotation; a dialogue's paragraph may open a speaker's turn (<label>FANNIUS.</label>, or "CATO." at the start of
// Falconer's English paragraph).
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { betaToUnicode } from "../../../../../packs/grc/build/beta";
import { tidy } from "../../common";

export interface Paragraph {
  kind: "prose" | "verse";
  /** The speaker whose turn this paragraph opens, as the reader names them ("Fannius"). */
  speaker?: string;
  /** Prose: the paragraph's text; verse: its lines. Whitespace collapsed. */
  lines: string[];
  /** The notes in this paragraph, as plain text (translations only; the Latin's are its critical apparatus). */
  notes: string[];
}

export interface Section {
  n: string;
  paragraphs: Paragraph[];
  /** The section opens with an indented <p>, a paragraph of the edition (Gummere's Seneca marks them). */
  indented?: true;
}

export interface CiceroText {
  sections: Section[];
  /** Paragraphs before the first section that a translator added (Yonge's "Argument"). */
  intro: string[];
}

export interface ParseOptions {
  /** The division to read, in a file of several: a speech of In Catilinam, a letter of Seneca's. */
  division?: { subtype: string; n: string };
  /** Keep notes (a translation's) rather than drop them (an edition's apparatus). */
  notes: boolean;
  /** For messages. */
  what: string;
}

const children = (node: Node): Node[] => Array.from(node.childNodes as unknown as ArrayLike<Node>);
const elements = (node: Node): Element[] => children(node).filter((child): child is Element => child.nodeType === 1);
const squash = (text: string): string => tidy(text.replace(/\s+/gu, " ")).trim();

/** Elements whose text runs on as it stands. */
const INLINE = new Set(["reg", "q", "emph", "hi", "foreign", "name", "persName", "placeName", "surname", "title", "gloss",
  "num", "date", "said", "cit", "quote", "abbr", "choice", "corr"]);
/**
 * Elements dropped with their content: page breaks, references, the expansion beside an abbreviation, the misprint
 * beside its correction, headings.
 */
const DROPPED = new Set(["pb", "bibl", "expan", "sic", "head", "app", "rdg"]);

/** "FANNIUS." → "Fannius". */
const speakerName = (label: string): string => {
  const name = squash(label).replace(/\.$/u, "");
  return name.charAt(0) + name.slice(1).toLowerCase();
};

/** The sections of a text, in order; throws on markup it does not expect. */
export function parseSections(xml: string, { division, notes: keepNotes, what }: ParseOptions): CiceroText {
  // Perseus writes the Greek of the translators' notes in Beta Code.
  const unicode = xml.replace(/(?<=<foreign xml:lang="greek">)[^<]+/gu, betaToUnicode);
  const doc = new DOMParser().parseFromString(unicode, "text/xml");
  const editions = Array.from(doc.getElementsByTagName("div") as unknown as ArrayLike<Element>)
    .filter((div) => div.getAttribute("type") === "edition" || div.getAttribute("type") === "translation");
  if (editions.length !== 1) throw new Error(`${what}: expected one Perseus edition or translation, found ${editions.length}`);
  let root = editions[0]!;
  if (division) {
    const divs = Array.from(root.getElementsByTagName("div") as unknown as ArrayLike<Element>)
      .filter((div) => div.getAttribute("subtype") === division.subtype && div.getAttribute("n") === division.n);
    if (divs.length !== 1) throw new Error(`${what}: no ${division.subtype} ${division.n}`);
    root = divs[0]!;
  }

  const sections: Section[] = [];
  const intro: string[] = [];
  let section: Section | undefined;
  let paragraph: Paragraph | undefined;
  let inIntro = false;
  let inDiv = false;
  let pendingSpeaker: string | undefined;

  const current = (): Paragraph => {
    if (!section) throw new Error(`${what}: text before the first section`);
    if (!paragraph) {
      section.paragraphs.push(paragraph = { kind: "prose", lines: [""], notes: [], ...(pendingSpeaker ? { speaker: pendingSpeaker } : {}) });
      pendingSpeaker = undefined;
    }
    return paragraph;
  };
  const write = (text: string) => {
    if (inIntro) {
      intro[intro.length - 1] += text;
      return;
    }
    if (!text.trim() && !paragraph) return;
    const p = current();
    p.lines[p.lines.length - 1] += text;
  };
  /** Ends the paragraph; one left empty (a speaker's label alone before a quotation) passes its speaker on. */
  const close = () => {
    if (paragraph && paragraph.kind === "prose" && !squash(paragraph.lines[0]!)) {
      section!.paragraphs.pop();
      if (paragraph.speaker) pendingSpeaker = paragraph.speaker;
    }
    paragraph = undefined;
  };
  const open = (n: string) => {
    close();
    if (sections.some((s) => s.n === n)) throw new Error(`${what}: section ${n} twice`);
    sections.push(section = { n, paragraphs: [] });
  };

  function visit(node: Node): void {
    if (node.nodeType === 3) return write(node.nodeValue ?? "");
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const name = el.localName ?? "";
    if (DROPPED.has(name)) return;
    if (name === "div") {
      const subtype = el.getAttribute("subtype");
      if (subtype === "section") {
        open(el.getAttribute("n") ?? "");
        inDiv = true;
        children(el).forEach(visit);
        close();
        inDiv = false;
      } else if (subtype === "commentary") {
        inIntro = true;
        for (const p of elements(el).filter((child) => child.localName === "p")) {
          intro.push("");
          children(p).forEach(visit);
        }
        inIntro = false;
      } else throw new Error(`${what}: unexpected division ${subtype}`);
      return;
    }
    if (name === "milestone") {
      // Falconer's English of De Senectute marks sections inside paragraphs; a section begun mid-paragraph carries it on.
      if (el.getAttribute("unit") !== "section" || inDiv) return;
      const carried = paragraph && paragraph.kind === "prose" && squash(paragraph.lines[0]!) ? undefined : paragraph;
      open(el.getAttribute("n") ?? "");
      if (carried) section!.paragraphs.push(paragraph = carried);
      return;
    }
    if (name === "p") {
      close();
      if (section && !section.paragraphs.length && /indent/u.test(el.getAttribute("rend") ?? "")) section.indented = true;
      children(el).forEach(visit);
      close();
      return;
    }
    if (name === "label") {
      current().speaker = speakerName(el.textContent ?? "");
      return;
    }
    // A passage the editor leaves out (Gummere's Seneca, quoting Vergil) is an ellipsis.
    if (name === "gap") return write(" … ");
    if (name === "note") {
      if (keepNotes && !inIntro) current().notes.push(squash(el.textContent ?? ""));
      // A note can stand in the space after a punctuation mark ("toga virilis,<note>…</note>had") or between two words
      // ("associates<note>…</note>no one").
      const before = paragraph?.lines.at(-1) ?? "";
      if (/[,;:.!?]$/u.test(before) || /\p{L}$/u.test(before) && /^\p{L}/u.test(el.nextSibling?.nodeValue ?? "")) write(" ");
      return;
    }
    // Words the editor supplies print in angle brackets, words he deletes in square ones.
    if (name === "add" || name === "del") {
      write(name === "add" ? "⟨" : "[");
      children(el).forEach(visit);
      return write(name === "add" ? "⟩" : "]");
    }
    if (name === "quote" && elements(el).some((child) => child.localName === "l")) {
      close();
      if (!section) throw new Error(`${what}: verse before the first section`);
      const verse: Paragraph = { kind: "verse", lines: [], notes: [], ...(pendingSpeaker ? { speaker: pendingSpeaker } : {}) };
      pendingSpeaker = undefined;
      // A line's text, its notes taken out.
      const lineText = (node: Node): string => {
        if (node.nodeType === 3) return node.nodeValue ?? "";
        const child = node as Element;
        if (node.nodeType !== 1 || DROPPED.has(child.localName ?? "")) return "";
        if (child.localName === "note") {
          if (keepNotes) verse.notes.push(squash(child.textContent ?? ""));
          return "";
        }
        if (child.localName === "gap") return " … ";
        if (!INLINE.has(child.localName ?? "") && child.localName !== "l") throw new Error(`${what}: <${child.localName}> in verse`);
        return children(child).map(lineText).join("");
      };
      for (const child of elements(el)) {
        if (child.localName === "l") verse.lines.push(squash(lineText(child)));
        else lineText(child);
      }
      section.paragraphs.push(verse);
      return;
    }
    if (!INLINE.has(name)) throw new Error(`${what}: unexpected <${name}>`);
    children(el).forEach(visit);
  }
  for (const child of children(root)) visit(child);
  close();

  for (const s of sections) {
    for (const p of s.paragraphs) {
      p.lines = p.lines.map(squash);
      // Falconer's English of De Senectute prints the speaker in the paragraph: "CATO. I will do so, Laelius".
      const named = /^([A-Z]{3,})\.\s+/u.exec(p.lines[0]!);
      if (p.kind === "prose" && !p.speaker && named) {
        p.speaker = speakerName(named[1]!);
        p.lines[0] = p.lines[0]!.slice(named[0].length);
      }
    }
    if (!s.paragraphs.length) throw new Error(`${what}: section ${s.n} is empty`);
  }
  return { sections, intro: intro.map(squash).filter(Boolean) };
}
