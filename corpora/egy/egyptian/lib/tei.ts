// Parses an AED-TEI text: its sentences (<s>) of words and lacunae under the papyrus line numbers (<lb>), and, from the
// files beside it, the German translation of each sentence (_st) and each word (_wt) and each word's hieroglyphs
// (_hiero).
import { DOMParser, type Element } from "@xmldom/xmldom";

const TEI = "http://www.tei-c.org/ns/1.0";
const XML_NS = "http://www.w3.org/XML/1998/namespace";

export interface TeiWord {
  id: string;
  /** AED lemma id. */
  lemma: string;
  feats: string[];
  /** The transliteration with the editor's brackets. */
  text: string;
  /** Wholly restored: nothing of the word is on the papyrus. */
  lost: boolean;
  /** The edition's German for the word. */
  de: string;
  /** Hieroglyphs in Unicode, or "" (none given). */
  hiero: string;
  /** The Gardiner codes of a writing Unicode cannot give ("F35-F35-F35-B56"), or "". */
  codes: string;
}

/** A sentence's content in order: words, lacunae, and the papyrus lines that begin among them. */
export type TeiItem = { kind: "word"; word: TeiWord } | { kind: "gap" } | { kind: "line"; line: string };

export interface TeiSentence {
  id: string;
  /** The papyrus line its first word or lacuna stands on ("22", or "Am.1" for the Amherst fragments). */
  line: string;
  items: TeiItem[];
  de: string;
}

const children = (el: Element): Element[] => Array.from(el.childNodes).filter((n): n is Element => n.nodeType === 1);

function body(xml: string): Element {
  // Some headers print a bare "&" between editors' names.
  const text = xml.replace(/&(?!amp;|lt;|gt;|quot;|apos;|#)/gu, "&amp;");
  const found = new DOMParser().parseFromString(text, "text/xml").getElementsByTagNameNS(TEI, "body")[0];
  if (!found) throw new Error("AED-TEI file has no <body>");
  return found;
}

/** An id without its "tla" prefix, from an xml:id or a "src:tla…" reference. */
const bare = (id: string): string => id.replace(/^(?:src:)?tla/u, "");

function elements(xml: string, tag: string): Map<string, Element> {
  return new Map(Array.from(body(xml).getElementsByTagNameNS(TEI, tag)).map((el) => [bare(el.getAttribute("corresp") ?? ""), el]));
}

/** The marks of the edition: [restored], (not written), ⟨omitted by the scribe⟩, {to be deleted}, ⸢damaged⸣. */
function bracketed(el: Element): string {
  let out = "";
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === 3) out += node.nodeValue;
    if (node.nodeType !== 1) continue;
    const child = node as Element;
    if (child.localName === "fs") continue;
    const inner = bracketed(child);
    switch (child.localName) {
      case "supplied": {
        const reason = child.getAttribute("reason");
        out += reason === "lost" ? `[${inner}]` : reason === "defective" ? `(${inner})` : `⟨${inner}⟩`;
        break;
      }
      case "surplus": out += `{${inner}}`; break;
      case "damage": out += `⸢${inner}⸣`; break;
      case "add":
      case "unclear": out += inner; break;
      default: throw new Error(`Unexpected element <${child.localName}> in a word`);
    }
  }
  return out;
}

/** A word's transliteration as the reader shows it: ".", not the database's ",", before endings. */
const display = (text: string): string => text.trim().replaceAll(",", ".").replace(/^___$/u, "[…]");

function hieroglyphs(el: Element | undefined): { hiero: string; codes: string } {
  if (!el) return { hiero: "", codes: "" };
  const note = el.getElementsByTagNameNS(TEI, "note")[0];
  if (note) {
    const codes = /^Keine Entsprechung in Unicode für (.+)$/u.exec(note.textContent!.trim())?.[1];
    if (!codes) throw new Error(`Unexpected hieroglyph note: ${note.textContent}`);
    return { hiero: "", codes: codes === "diese Graphien" ? "" : codes };
  }
  return { hiero: el.textContent!.trim(), codes: "" };
}

export interface TeiFiles {
  text: string;
  sentences: string;
  words: string;
  hiero: string;
}

export function parseAedTei(files: TeiFiles): TeiSentence[] {
  const sentenceDe = elements(files.sentences, "s");
  const wordDe = elements(files.words, "w");
  const hiero = elements(files.hiero, "w");
  let line = "";
  return Array.from(body(files.text).getElementsByTagNameNS(TEI, "s")).map((s) => {
    const id = bare(s.getAttributeNS(XML_NS, "id") ?? "");
    const items: TeiItem[] = [];
    let start = "";
    for (const el of children(s)) {
      if (el.localName === "lb") {
        line = el.getAttribute("n")!.replace(/^\[|\]$/gu, "");
        if (start) items.push({ kind: "line", line });
        continue;
      }
      start ||= line;
      if (el.localName === "gap") {
        items.push({ kind: "gap" });
        continue;
      }
      if (el.localName !== "w") throw new Error(`Unexpected element <${el.localName}> in sentence ${id}`);
      const wordId = bare(el.getAttributeNS(XML_NS, "id") ?? "");
      const lemma = /^tla:tla(\d+)$/u.exec(el.getAttribute("lemmaRef") ?? "")?.[1];
      const feats = el.getElementsByTagNameNS(TEI, "fs")[0]?.getAttribute("feats");
      if (!lemma || !feats) throw new Error(`Word ${wordId} of sentence ${id} lacks a lemma or features`);
      const text = display(bracketed(el));
      items.push({
        kind: "word",
        word: {
          id: wordId,
          lemma,
          feats: feats.split(" "),
          text,
          lost: /^=?\[[^\]]*\]$/u.test(text),
          de: wordDe.get(wordId)?.textContent?.trim() ?? "",
          ...hieroglyphs(hiero.get(wordId)),
        },
      });
    }
    return { id, line: start, items, de: sentenceDe.get(id)?.textContent?.trim() ?? "" };
    // A sentence of nothing but a line number is the database's placeholder.
  }).filter((sentence) => sentence.items.length > 0);
}
