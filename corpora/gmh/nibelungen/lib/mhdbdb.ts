// Reads MHDBDB's TEI of the Nibelungenlied (manuscript B, Bartsch and de Boor's text) and of Parzival (Leitzmann's
// text), and the lexicon their words point to. The TEI is machine-written and regular: <lg type="stanza" n> holds four
// <l n>, Parzival's <div subtype="dreissiger" n> thirty, with a <milestone unit="book" n> where a book begins; the
// lines hold <w> words with an xml:id and, for all but the pronouns and particles MHDBDB leaves alone, a lemmaRef into
// the lexicon and its word classes; <pc> punctuation joined to the word on its left or right; <hi rend="initial">
// around a first word; and a few <caesura/>. The text is in lower case throughout.

export interface MhdbdbWord {
  kind: "w";
  id: string;
  form: string;
  /** Lexicon id ("lemma_7643"), absent when MHDBDB leaves the word unlemmatized. */
  lemmaRef?: string;
  /** MHDBDB's word classes of the lemma as it stands here, space-separated ("NOM ADJ"); absent with the lemma. */
  pos?: string;
}

export interface MhdbdbPunctuation {
  kind: "pc";
  /** "<" and ">" open and close direct speech. */
  text: string;
  join: "left" | "right";
}

export interface MhdbdbStanza {
  n: number;
  lines: (MhdbdbWord | MhdbdbPunctuation)[][];
}

const unescape = (text: string): string =>
  text.replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&quot;/gu, '"').replace(/&apos;/gu, "'").replace(/&amp;/gu, "&");

export type MhdbdbLine = (MhdbdbWord | MhdbdbPunctuation)[];

/** A line's words and punctuation; stops on any element other than those above. */
function parseLine(where: string, content: string): MhdbdbLine {
  const line: MhdbdbLine = [];
  const rest = content.replace(/<\/?hi\b[^>]*>|<caesura\/>|\s+/gu, (m) => (m.trim() ? "" : " "));
  for (const [element, tag, attrs, text] of rest.matchAll(/<(\w+)([^>]*)>([^<]*)<\/\1>|<[^>]*>/gu)) {
    if (tag === "w") {
      const id = /xml:id="([^"]+)"/u.exec(attrs!)?.[1];
      if (!id) throw new Error(`${where}: a word without an id`);
      const lemmaRef = /lemmaRef="lexicon\.xml#(lemma_\d+)"/u.exec(attrs!)?.[1];
      const pos = / pos="([^"]*)"/u.exec(attrs!)?.[1];
      line.push({ kind: "w", id, form: unescape(text!), ...(lemmaRef ? { lemmaRef } : {}), ...(pos ? { pos } : {}) });
    } else if (tag === "pc") {
      const join = /join="(left|right)"/u.exec(attrs!)?.[1] as "left" | "right" | undefined;
      if (!join) throw new Error(`${where}: punctuation without a join`);
      line.push({ kind: "pc", text: unescape(text!), join });
    } else throw new Error(`${where}: unexpected ${element}`);
  }
  if (rest.replace(/<(\w+)[^>]*>[^<]*<\/\1>|<[^>]*>/gu, "").trim()) throw new Error(`${where}: text outside words`);
  return line;
}

/** The stanzas in order. */
export function parseStanzas(tei: string): MhdbdbStanza[] {
  const stanzas: MhdbdbStanza[] = [];
  for (const [, n, body] of tei.matchAll(/<lg type="stanza" n="(\d+)">([\s\S]*?)<\/lg>/gu)) {
    const lines: MhdbdbStanza["lines"] = [];
    for (const [, l, content] of body!.matchAll(/<l n="(\d+)">([\s\S]*?)<\/l>/gu)) {
      if (Number(l) !== lines.length + 1) throw new Error(`Stanza ${n}: line ${l} out of order`);
      lines.push(parseLine(`Stanza ${n}`, content!));
    }
    stanzas.push({ n: Number(n), lines });
  }
  return stanzas;
}

/** A line of Parzival, cited by its section of thirty and its number within it. */
export interface ParzivalLine {
  book: number;
  section: number;
  n: number;
  items: MhdbdbLine;
}

const ROMAN: Readonly<Record<string, number>> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7 };

/** The lines of Parzival's first `books` books. */
export function parseParzival(tei: string, books: number): ParzivalLine[] {
  const lines: ParzivalLine[] = [];
  let book = 0;
  for (const [, section, body] of tei.matchAll(/<div type="chapter" subtype="dreissiger" n="(\d+)">([\s\S]*?)<\/div>/gu)) {
    for (const [, opens, n, content] of body!.matchAll(/<milestone unit="book" n="(\w+)"\/>|<l n="(\d+)">([\s\S]*?)<\/l>/gu)) {
      if (opens !== undefined) {
        book++;
        if (book > books) return lines;
        if (ROMAN[opens] !== book) throw new Error(`Parzival: book ${opens} where ${book} was expected`);
        continue;
      }
      lines.push({ book, section: Number(section), n: Number(n), items: parseLine(`Parzival ${section},${n}`, content!) });
    }
  }
  throw new Error(`Parzival: fewer than ${books + 1} books`);
}

/** Lexicon id → lemma as MHDBDB writes it (â, æ, ʒ; names capitalized). */
export function parseLexicon(xml: string): Map<string, string> {
  const lemmas = new Map<string, string>();
  for (const [, id, orth] of xml.matchAll(/<entry xml:id="(lemma_\d+)">\s*<form type="lemma">\s*<orth>([^<]*)<\/orth>/gu)) {
    lemmas.set(id!, unescape(orth!));
  }
  return lemmas;
}
