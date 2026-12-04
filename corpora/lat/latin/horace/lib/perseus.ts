// Parses Perseus canonical-latinLit EpiDoc TEI of Horace's Odes: Shorey and Laing's Latin (perseus-lat2) and John
// Conington's English (perseus-eng2). Both divide the text into books and poems and number each poem's lines from 1.
// The Latin groups a poem's lines into stanzas (<lg>) unless the poem is stichic; Conington's English groups them
// into his own stanzas, or into the turns of a dialogue (<sp>, Odes 3.9).
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";

export interface PoemLine {
  n: number;
  /** The line's text, whitespace collapsed; names and emphasis are plain text. */
  text: string;
}

export interface Stanza {
  lines: PoemLine[];
  /** The speaker of a dialogue's turn. */
  speaker?: string;
}

export interface Poem {
  book: number;
  n: number;
  /** The metre Perseus names, e.g. "Alcaic Strophe". */
  meter: string;
  /** The poem's stanzas in order; a stichic poem is one stanza. */
  stanzas: Stanza[];
}

const children = (node: Node): Node[] => Array.from(node.childNodes as unknown as ArrayLike<Node>);
const elements = (node: Node): Element[] => children(node).filter((child): child is Element => child.nodeType === 1);
const text = (node: Node): string => (node.textContent ?? "").replace(/\s+/gu, " ").trim();

function line(l: Element, expected: number, where: string): PoemLine {
  if (l.localName !== "l") throw new Error(`${where}: unexpected <${l.localName}>`);
  const n = Number(l.getAttribute("n"));
  if (n !== expected) throw new Error(`${where}: line ${l.getAttribute("n")} where ${expected} was expected`);
  const inner = elements(l).filter((child) => !["placeName", "name", "emph"].includes(child.localName!));
  if (inner.length) throw new Error(`${where}: unexpected <${inner[0]!.localName}> in line ${n}`);
  return { n, text: text(l) };
}

/** Every poem of the Odes, in order; throws on markup the reader does not expect. */
export function parseOdes(xml: string): Poem[] {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const edition = Array.from(doc.getElementsByTagName("div") as unknown as ArrayLike<Element>)
    .filter((div) => div.getAttribute("type") === "edition" || div.getAttribute("type") === "translation");
  if (edition.length !== 1) throw new Error(`Expected one Perseus edition or translation div, found ${edition.length}`);
  const poems: Poem[] = [];
  for (const [b, bookDiv] of elements(edition[0]!).entries()) {
    if (bookDiv.getAttribute("subtype") !== "book" || bookDiv.getAttribute("n") !== String(b + 1)) {
      throw new Error(`Unexpected Perseus division ${bookDiv.getAttribute("subtype")} ${bookDiv.getAttribute("n")}`);
    }
    for (const poemDiv of elements(bookDiv)) {
      const n = Number(poemDiv.getAttribute("n"));
      const where = `Odes ${b + 1}.${poemDiv.getAttribute("n")}`;
      if (poemDiv.getAttribute("subtype") !== "poem" || !Number.isInteger(n)) throw new Error(`${where}: not a poem`);
      const stanzas: Stanza[] = [];
      let next = 1;
      let stichic = false;
      for (const part of elements(poemDiv)) {
        if (part.localName === "l") {
          // A stichic poem: its lines stand in the poem's division.
          if (stanzas.length && !stichic) throw new Error(`${where}: lines outside a stanza`);
          if (!stichic) stanzas.push({ lines: [] });
          stichic = true;
          stanzas[0]!.lines.push(line(part, next++, where));
          continue;
        }
        if (stichic) throw new Error(`${where}: a stanza after lines outside one`);
        if (part.localName !== "lg" && part.localName !== "sp") throw new Error(`${where}: unexpected <${part.localName}>`);
        const stanza: Stanza = { lines: [] };
        for (const child of elements(part)) {
          if (part.localName === "sp" && child.localName === "speaker" && !stanza.speaker && !stanza.lines.length) {
            stanza.speaker = text(child);
            continue;
          }
          stanza.lines.push(line(child, next++, where));
        }
        if (!stanza.lines.length) throw new Error(`${where}: an empty stanza`);
        stanzas.push(stanza);
      }
      // Numbers skip the poems a translator left out, but never run backwards.
      if (poems.some((p) => p.book === b + 1 && p.n >= n)) throw new Error(`${where}: out of order`);
      if (!stanzas.length) throw new Error(`${where}: no lines`);
      poems.push({ book: b + 1, n, meter: poemDiv.getAttribute("met") ?? "", stanzas });
    }
  }
  return poems;
}
