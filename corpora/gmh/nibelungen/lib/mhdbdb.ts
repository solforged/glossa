// Reads MHDBDB's TEI of the Nibelungenlied (manuscript B, Bartsch and de Boor's text) and the lexicon its words
// point to. The TEI is machine-written and regular: <lg type="stanza" n> holds four <l n>, which hold <w> words with
// an xml:id and, for all but a few thousand pronouns and particles, a lemmaRef into the lexicon; <pc> punctuation
// joined to the word on its left or right; <hi rend="initial"> around a stanza's first word; and a few <caesura/>.
// The text is in lower case throughout.

export interface MhdbdbWord {
  kind: "w";
  id: string;
  form: string;
  /** Lexicon id ("lemma_7643"), absent when MHDBDB leaves the word unlemmatized. */
  lemmaRef?: string;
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

/** The stanzas in order; stops on any element inside a line other than those above. */
export function parseStanzas(tei: string): MhdbdbStanza[] {
  const stanzas: MhdbdbStanza[] = [];
  for (const [, n, body] of tei.matchAll(/<lg type="stanza" n="(\d+)">([\s\S]*?)<\/lg>/gu)) {
    const lines: MhdbdbStanza["lines"] = [];
    for (const [, l, content] of body!.matchAll(/<l n="(\d+)">([\s\S]*?)<\/l>/gu)) {
      if (Number(l) !== lines.length + 1) throw new Error(`Stanza ${n}: line ${l} out of order`);
      const line: MhdbdbStanza["lines"][number] = [];
      const rest = content!.replace(/<\/?hi\b[^>]*>|<caesura\/>|\s+/gu, (m) => (m.trim() ? "" : " "));
      for (const [element, tag, attrs, text] of rest.matchAll(/<(\w+)([^>]*)>([^<]*)<\/\1>|<[^>]*>/gu)) {
        if (tag === "w") {
          const id = /xml:id="([^"]+)"/u.exec(attrs!)?.[1];
          if (!id) throw new Error(`Stanza ${n}: a word without an id`);
          const lemmaRef = /lemmaRef="lexicon\.xml#(lemma_\d+)"/u.exec(attrs!)?.[1];
          line.push({ kind: "w", id, form: unescape(text!), ...(lemmaRef ? { lemmaRef } : {}) });
        } else if (tag === "pc") {
          const join = /join="(left|right)"/u.exec(attrs!)?.[1] as "left" | "right" | undefined;
          if (!join) throw new Error(`Stanza ${n}: punctuation without a join`);
          line.push({ kind: "pc", text: unescape(text!), join });
        } else throw new Error(`Stanza ${n}: unexpected ${element}`);
      }
      if (rest.replace(/<(\w+)[^>]*>[^<]*<\/\1>|<[^>]*>/gu, "").trim()) throw new Error(`Stanza ${n}: text outside words`);
      lines.push(line);
    }
    stanzas.push({ n: Number(n), lines });
  }
  return stanzas;
}

/** Lexicon id → lemma as MHDBDB writes it (â, æ, ʒ; names capitalized). */
export function parseLexicon(xml: string): Map<string, string> {
  const lemmas = new Map<string, string>();
  for (const [, id, orth] of xml.matchAll(/<entry xml:id="(lemma_\d+)">\s*<form type="lemma">\s*<orth>([^<]*)<\/orth>/gu)) {
    lemmas.set(id!, unescape(orth!));
  }
  return lemmas;
}
