// Parses a pinned Russian Wikisource page (raw wikitext) into headings and numbered paragraphs, with the author's
// <ref> footnotes lifted out of the text.
//
// The page's first heading is the work's title; later headings become heading rows. Anything before the title (the
// {{Отексте}} header and the edition line) and from a «КОММЕНТАРИИ» heading or {{примечания}} on (the modern
// editors' commentary and its <sup> call numbers, which this reader does not carry) is dropped. Markup the parser does
// not know stops the build rather than leaking into the text.

export interface WikiFootnote {
  /** Offset in the paragraph's text just after the word the note is called from. */
  at: number;
  text: string;
}

export type WikiBlock =
  | { kind: "head"; text: string }
  | { kind: "par"; n: number; text: string; notes: WikiFootnote[] };

export interface WikiText {
  title: string;
  blocks: WikiBlock[];
}

const ROMAN: readonly (readonly [number, string])[] = [
  [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

export function roman(n: number): string {
  let out = "";
  for (const [value, numeral] of ROMAN) {
    while (n >= value) {
      out += numeral;
      n -= value;
    }
  }
  return out;
}

const NOTE = "\uE000";

/** Cleans inline wikitext: emphasis, line breaks, {{roman}}, editors' <sup> calls, typographic spaces. */
export function cleanInline(raw: string, where: string): string {
  const out = raw
    .replace(/<sup>\d+<\/sup>/gu, "")
    .replace(/<br\s*\/?>/gu, " ")
    .replace(/\{\{roman\|(\d+)\}\}/gu, (_, n: string) => roman(Number(n)))
    .replace(/'''|''/gu, "")
    .replace(/[\u00a0\u2007\u2009\u202f]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
  const unknown = /<[^>]*>|\{\{|\}\}|\[\[|\]\]|'''|''/u.exec(out);
  if (unknown) throw new Error(`${where}: unexpected markup ${JSON.stringify(unknown[0])} in ${JSON.stringify(out.slice(0, 80))}`);
  return out;
}

/** A paragraph's text and footnotes: each <ref> is cut out and remembered at its offset in the cleaned text. */
export function cleanParagraph(raw: string, where: string): { text: string; notes: WikiFootnote[] } {
  const bodies: string[] = [];
  const marked = raw.replace(/<ref>([\s\S]*?)<\/ref>/gu, (_, body: string) => {
    bodies.push(cleanInline(body, `${where} footnote`));
    return NOTE;
  });
  // A note call never takes a space before it: "оттенком<ref>…</ref>." reads "оттенком.".
  const cleaned = cleanInline(marked, where).replace(new RegExp(`\\s+${NOTE}`, "gu"), NOTE);
  const notes: WikiFootnote[] = [];
  let text = "";
  for (const ch of cleaned) {
    if (ch === NOTE) notes.push({ at: text.length, text: bodies[notes.length]! });
    else text += ch;
  }
  if (notes.length !== bodies.length) throw new Error(`${where}: lost a footnote`);
  return { text: text.trim(), notes };
}

/**
 * Parses the page. `fixes` are exact corrections of transcription slips ([wrong, right]); each must match the
 * paragraph or footnote text it corrects exactly once in the page, so a fix cannot outlive the slip it repairs.
 */
export function parseWikisource(raw: string, fixes: readonly (readonly [string, string])[] = []): WikiText {
  let body = raw.replace(/^\s*\{\{Отексте[\s\S]*?\n\}\}(?:__TOC__)?/u, "");
  if (body === raw) throw new Error("no {{Отексте}} header");
  body = body.replace(/^\s*=+\s*КОММЕНТАРИИ\s*=+\s*$[\s\S]*/mu, "");
  body = body.replace(/^\s*\{\{примечания[\s\S]*/mu, "");
  body = body.replace(/^\[\[Категория:[^\n]*$/gmu, "");
  // Headings stand alone even without blank lines around them.
  body = body.replace(/^(=+[^=\n].*?=+)\s*$/gmu, "\n\n$1\n\n");
  // Typographic spaces read as plain ones, in the text and in the fixes.
  body = body.replace(/[\u00a0\u2007\u2009\u202f]/gu, " ");

  for (const [wrong, right] of fixes) {
    const count = body.split(wrong).length - 1;
    if (count !== 1) throw new Error(`fix ${JSON.stringify(wrong)} → ${JSON.stringify(right)} matches ${count} times`);
    body = body.replace(wrong, right);
  }

  let title: string | undefined;
  const blocks: WikiBlock[] = [];
  let n = 0;
  for (const chunk of body.split(/\n\s*\n/u)) {
    const trimmed = chunk.trim();
    if (!trimmed) continue;
    const heading = /^(=+)\s*(.+?)\s*\1$/u.exec(trimmed);
    if (heading) {
      const text = cleanInline(heading[2]!, "heading");
      if (title === undefined) title = text;
      else blocks.push({ kind: "head", text });
      continue;
    }
    if (title === undefined) continue; // The edition line and other front matter before the title.
    const { text, notes } = cleanParagraph(trimmed.replace(/\n/gu, " "), `paragraph ${n + 1}`);
    if (!text) continue;
    blocks.push({ kind: "par", n: ++n, text, notes });
  }
  if (title === undefined) throw new Error("no title heading");
  if (!n) throw new Error("no paragraphs");
  return { title, blocks };
}

/** The paragraphs alone, as the tagger and the CoNLL-U check read them. */
export const paragraphsOf = (text: WikiText): { n: number; text: string }[] =>
  text.blocks.flatMap((b) => b.kind === "par" ? [{ n: b.n, text: b.text }] : []);
