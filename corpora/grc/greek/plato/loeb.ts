// Perseus numbers its outer divisions by page. The finer Stephanus milestones, even those inside a speech
// or a quotation, are what GLAUx cites. One section may finish one letter and open the next.
import type { Element, Node } from "@xmldom/xmldom";
import type { Translation } from "../../../../scripts/core/translation";
import { children, isElement, marked, noteHtml, quotationMarks, workDiv } from "../lib/prose";
import { BREAK, tidyEnglish } from "../lib/english";

const section = (id: string) => `<milestone unit="section" n="${id}"/>`;
const supplement = "<note>Glossa: the bracketed text is supplied from the Greek (AI-assisted draft), not part of the Perseus English.</note>";

/** Corrections to the pinned TEI. Match the printed wording so an edition change can't silently move a cut. */
function corrected(xml: string, work: string): string {
  const amend = (before: string, after: string) => {
    if (!xml.includes(before)) throw new Error(`${work}: cannot locate ${before}`);
    xml = xml.replace(before, after);
  };
  switch (work) {
    case "republic": // Perseus gives Achilles' lines at 386c (Od. 11.489–491) to Aeschylus, whose fragment is at 383b.
      amend('who have perished,</l></quote> <bibl n="Aesch. Fr. 350" default="false">Aesch. Frag. 350</bibl>',
        'who have perished,</l></quote> <bibl n="Hom. Od. 11.489" default="false">Hom. Od. 11.489-491</bibl>');
      break;
    case "symposium": // Pausanias's speech runs straight from 181a to 181c without a milestone.
      amend("Aphrodite is in very truth popular", `Aphrodite ${section("181b")}is in very truth popular`);
      break;
    case "protagoras":
      amend("with slowness, slowly ?", `with slowness, ${section("332c")}slowly?${supplement}<milestone unit="para"/>[He said yes.]`);
      amend('each single opposite has but one opposite, <milestone unit="section" n="332d"/> not many?',
        'each single opposite has but one opposite, not many?');
      amend("Come now, I said, let us reckon up", `${section("332d")}Come now, I said, let us reckon up`);
      amend('<milestone unit="section" n="353a"/> what on earth', 'what on earth');
      amend('which they call <q type="emph">being overcome by pleasure,', `which they call ${section("353a")}<q type="emph">being overcome by pleasure,`);
      break;
    case "hippias-major": // The first of two successive 302e milestones belongs to 302d.
      amend('n="302e"/> does not that which makes them', 'n="302d"/> does not that which makes them');
      amend("The cause, then, is not the cause", `${supplement}[Then what comes into being is one thing, and what creates it another?]</p></said>
        <said who="#Hippias"><p>[Yes.]</p></said><said who="#Socrates"><p>The cause, then, is not the cause`);
      break;
    case "meno": // The boy's cue was transcribed inside Socrates' turn.
      amend("BOY. Yes.", '</p></said><said who="#Meno’s Boy"><p>Yes.');
      break;
    case "cratylus":
      amend('<milestone n="391c" unit="section" resp="Stephanus"/>', `${section("391c")}${supplement}[to whom your brother Callias has paid a great deal of money and so passes for a wise man. Since you have no control over your inheritance, you must keep after your brother and beg him to teach you what he learned from Protagoras about correctness in such matters.]</said></p>
        <p><said who="#Hermogenes">[It would be a strange request, Socrates, if I, who reject the Truth]`);
      amend('<milestone n="398d" unit="section" resp="Stephanus"/>', `</said></p>
        <p><said who="#Socrates">${supplement}[Don’t you know that heroes are demigods?]</said></p>
        <p><said who="#Hermogenes">[What of it?]${section("398d")}`);
      break;
    case "alcibiades-1":
      amend('<milestone unit="section" resp="Stephanus" n="133b"/>', "");
      amend("it will not see itself.", `it will not see itself.${section("133b")}`);
      // Burnet's supplement at 133c is in GLAUx, not in Lamb's translation.
      amend("And self-knowledge we admitted", `${supplement}[Well then, just as mirrors are clearer, purer and brighter than the mirror in the eye, isn’t God purer and brighter than the best part of our soul?]</said></p>
        <p><said who="#Alcibiades">[It seems so, Socrates.]</said></p>
        <p><said who="#Socrates">[Then by looking at God we would use the finest mirror, and among human things by looking at the virtue of the soul. That is how we would best see and know ourselves.]</said></p>
        <p><said who="#Alcibiades">[Yes.]</said></p><p><said who="#Socrates">And self-knowledge we admitted`);
      break;
    case "critias":
      amend("the habit and figure of the goddess indicate", `the habit and figure of the goddess${supplement} [—for as women and men alike practiced the arts of war, the people of those days followed that custom in dedicating an armed image of the goddess—] indicate`);
      break;
  }
  return xml;
}

/** A named <said> is a speaker's turn; the speeches quoted by a narrator are embedded in his turn. */
function quoted(el: Element): boolean {
  return el.localName === "q" || el.localName === "quote" ||
    (el.localName === "said" && (!el.getAttribute("who") || el.getAttribute("direct") === "false"));
}

function readBook(root: Element, slug: string): Translation {
  const marks = quotationMarks(root, quoted);
  const rows: Translation["rows"] = [];
  let text = "";
  let speaker: string | undefined;
  let speaking: string | undefined;
  const current = () => {
    const row = rows.at(-1);
    if (!row) throw new Error(`${slug}: text before the first Stephanus section`);
    return row;
  };
  const paragraph = () => {
    let value = tidyEnglish(marked(text));
    // The mark of a quotation whose first paragraph opens next goes with that paragraph.
    const opening = /[“‘]*$/u.exec(value)![0];
    value = value.slice(0, value.length - opening.length).trimEnd();
    if (!value && opening) return;
    text = opening;
    if (!value) return;
    current().paragraphs.push(speaker ? { text: value, speaker } : { text: value });
    speaker = undefined;
  };
  const walk = (node: Node): void => {
    if (node.nodeType === 3) {
      text += node.nodeValue;
      return;
    }
    if (!isElement(node)) return;
    if (quoted(node)) {
      const { open, close, continued } = marks(node);
      if (!continued) text += open;
      children(node).forEach(walk);
      text += close;
      return;
    }
    switch (node.localName) {
      case "head": case "label": case "del": return;
      case "div":
        if (node.getAttribute("subtype") === "letter") {
          paragraph();
          speaker = `Letter ${node.getAttribute("n")}`;
        }
        break;
      case "milestone": {
        const unit = node.getAttribute("unit");
        text += BREAK;
        if (unit === "para") paragraph();
        if (unit !== "section") return;
        const id = node.getAttribute("n");
        if (id === "imbedded dialogue") return; // Theaetetus 143d
        if (!id || !/^\d+[a-e]$/u.test(id)) throw new Error(`${slug}: invalid Stephanus section ${id}`);
        paragraph();
        if (rows.at(-1)?.id !== id) rows.push({ id, paragraphs: [], notes: [] });
        return;
      }
      case "said": {
        paragraph();
        const name = node.getAttribute("who")!.replace(/^#/u, "").replaceAll(" #", " and ").replace("'", "’")
          .replace("Σωκράτης", "Socrates").replace("Ἀθηναῖος", "Athenian").replace("Cephalos", "Cephalus");
        if (name !== speaking) speaker = name;
        speaking = name;
        break;
      }
      case "p": paragraph(); break;
      case "l": text += " "; break;
      case "gap": text += "…"; return;
      case "note": case "bibl": {
        const note = noteHtml(node, marks, slug);
        text += BREAK;
        if (note) current().notes.push(note); // Meno 81b has an empty bibliographic tag after the verse.
        return;
      }
      case "cit": case "placeName": case "title": case "foreign": case "gloss": case "term": case "emph": case "hi":
        text += BREAK; // set against the words around it with no space
        children(node).forEach(walk);
        text += BREAK;
        return;
      case "date": case "name": case "corr": case "add": case "supplied": break;
      default: throw new Error(`${slug}: unexpected translation element ${node.localName}`);
    }
    children(node).forEach(walk);
  };
  children(root).forEach(walk);
  paragraph();
  for (const row of rows) if (!row.paragraphs.length) throw new Error(`${slug} ${row.id}: no English`);
  return { rows, intro: [] };
}

/** The Republic and Laws each occupy one file but are read a book at a time. */
export function parseLoeb(xml: string, work: string): Map<string, Translation> {
  const root = workDiv(corrected(xml, work), undefined, work);
  const books = children(root).filter(isElement).filter((el) => el.getAttribute("subtype") === "book");
  if (!books.length) return new Map([[work, readBook(root, work)]]);
  return new Map(books.map((book) => {
    const slug = `${work}-${book.getAttribute("n")}`;
    return [slug, readBook(book, slug)];
  }));
}
