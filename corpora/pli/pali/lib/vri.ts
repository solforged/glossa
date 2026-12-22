// The Vipassana Research Institute's romanized Tipiṭaka XML (Chaṭṭha Saṅgāyana edition), UTF-16.

/** A paragraph: its rendering class (the XML's `rend`), its number where it opens one, and its text. */
export interface Para {
  rend: string;
  n?: string;
  text: string;
}

/** A file's paragraphs and headings in order, without page marks, variant readings or markup. */
export function paragraphs(xml: ArrayBuffer): Para[] {
  const text = new TextDecoder("utf-16le").decode(xml)
    .replace(/<pb [^>]*\/>/gu, "")
    .replace(/\s*<note>.*?<\/note>/gsu, "");
  const out: Para[] = [];
  for (const [, , rend, n, body] of text.matchAll(/<(p|head|trailer) rend="(\w+)"(?: n="([^"]*)")?[^>]*>(.*?)<\/\1>/gsu)) {
    // Double quotation marks are written as two single ones.
    const clean = body!.replace(/<[^>]+>/gu, "").replace(/\s+/gu, " ").trim()
      .replace(/‘‘/gu, "“").replace(/’’/gu, "”").replace(/ ([;,.?!”’])/gu, "$1");
    out.push({ rend: rend!, ...(n !== undefined && { n }), text: clean });
  }
  return out;
}

export interface Verse {
  n: number;
  /** Each stanza's lines. */
  stanzas: string[][];
}

export interface Chapter {
  n: number;
  /** Pali title, e.g. "Yamakavaggo". */
  title: string;
  verses: Verse[];
}

/** The Dhammapada's chapters and verses; the closing summaries of contents are left out. */
export function dhammapada(xml: ArrayBuffer): Chapter[] {
  const chapters: Chapter[] = [];
  let verse: Verse | undefined;
  for (const { rend, n, text } of paragraphs(xml)) {
    if (rend === "chapter") {
      const [, num, title] = /^(\d+)\. (.+)$/u.exec(text)!;
      chapters.push({ n: Number(num), title: title!, verses: [] });
      verse = undefined;
    } else if (rend === "hangnum") {
      verse = { n: Number(n), stanzas: [] };
      chapters.at(-1)!.verses.push(verse);
    } else if (rend === "gatha1") {
      verse?.stanzas.push([text]);
    } else if (rend.startsWith("gatha")) {
      verse?.stanzas.at(-1)!.push(text);
    } else if (rend === "bodytext") {
      verse = undefined;
    }
  }
  return chapters;
}

/** A word of the text: letters, with the closing quotation mark that sandhi can leave inside one ("kata”nti"). */
export const WORD = /[\p{L}\p{M}]+(?:[’”][\p{L}\p{M}]+)*/gu;

/** The paragraphs under a sutta's subhead, to the next heading, without their numbers. */
function section(xml: ArrayBuffer, subhead: string): Para[] {
  const all = paragraphs(xml);
  const at = all.findIndex((p) => p.rend === "subhead" && p.text === subhead);
  if (at < 0) throw new Error(`No sutta "${subhead}"`);
  const end = all.findIndex((p, i) => i > at && ["subhead", "title", "chapter", "centre"].includes(p.rend));
  return all.slice(at + 1, end < 0 ? undefined : end);
}

/** A prose sutta's text in one string, without the number that opens it and the count that closes it ("Paṭhamaṃ."). */
export function prose(xml: ArrayBuffer, subhead: string): string {
  return section(xml, subhead).filter((p) => p.rend === "bodytext").map((p) => p.text.replace(/^\d+\. /u, "")).join(" ")
    .replace(/ (?:Paṭhamaṃ|Chaṭṭhaṃ)\.$/u, "");
}

/** A verse sutta's verses, each a list of its lines, in the order of the text. */
export function verseSutta(xml: ArrayBuffer, subhead: string): string[][] {
  const out: string[][] = [];
  for (const { rend, text } of section(xml, subhead)) {
    if (rend === "gatha1") out.push([text]);
    else if (rend.startsWith("gatha")) out.at(-1)!.push(text);
  }
  return out;
}
