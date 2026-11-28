// The glossary of Joseph Wright's A Middle High German Primer (2nd ed., 1917), as Project Gutenberg transcribes it
// (ebook 22636), structured as word-panel articles. An entry starts two spaces in with its headwords in braces,
// then its grammar and glosses:
//
//   {ane} ({an}), _prep. c. dat._ or _acc._ on, by, in; of;
//       along with; until, 9.6;
//     {an dën līp}, by (their) life, on the penalty of (their) life;
//
// A line six spaces in carries on the line before; one four spaces in is a phrase or a further sense. Braces mark
// Middle High German and underscores italics; both print in italics. The numbers after a gloss are paragraphs of the
// Primer's grammar, which the reader does not have, and are dropped.
import type { Article, Sense } from "../../../src/lib/dict";

export interface WrightEntry {
  /** The headwords as printed, the first shown: "ane", "an". Parenthesized letters are optional: "aht(e)". */
  heads: string[];
  article: Article;
}

/** Wright's markup as HTML, escaped: {word} and _italics_ in italics. */
const html = (text: string): string =>
  text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;")
    .replace(/\{([^}]*)\}/gu, "<i>$1</i>").replace(/_([^_]+)_/gu, "<i>$1</i>").replace(/\s+/gu, " ").trim();

/** The Primer's paragraph numbers at the end of a gloss or before its semicolon: ", 9.6", ", 31, 2", ", 68, note 2". */
const REFERENCES = /(?:,\s*\d+(?:\.\d+)?)+(?:,?\s*note\s+\d+)?(?=\s*(?:[;.]\s*)?$|\s*;)/gu;

/** The groups of an entry's first line before its gloss: parentheses (balanced), italic abbreviations, a verb class. */
function grammarPrefix(rest: string): [string[], string] {
  const pieces: string[] = [];
  for (;;) {
    rest = rest.replace(/^[\s,]+/u, "");
    if (rest.startsWith("(")) {
      let depth = 0;
      let end = 0;
      for (; end < rest.length; end++) {
        if (rest[end] === "(") depth++;
        else if (rest[end] === ")" && --depth === 0) break;
      }
      pieces.push(rest.slice(0, end + 1));
      rest = rest.slice(end + 1);
      continue;
    }
    const piece = /^(?:_[^_]+_|(?:I|II|III|IV|V|VI|VII)\b)/u.exec(rest)?.[0];
    if (!piece) return [pieces, rest];
    pieces.push(piece);
    rest = rest.slice(piece.length);
  }
}

/** Every spelling a headword's optional letters allow: kün(n)egin → künnegin, künegin. */
export function spellings(head: string): string[] {
  const match = /\(([^()]*)\)/u.exec(head);
  if (!match) return [head];
  const before = head.slice(0, match.index);
  const after = head.slice(match.index + match[0].length);
  return [...spellings(`${before}${match[1]}${after}`), ...spellings(`${before}${after}`)];
}

/** The glossary's entries, from the Primer's text (the glossary runs from "GLOSSARY" to the rule of asterisks after it). */
export function parseWright(text: string): WrightEntry[] {
  const lines = text.replace(/\r/gu, "").split("\n");
  const start = lines.indexOf("GLOSSARY");
  if (start < 0) throw new Error("Wright: no GLOSSARY");
  const end = lines.findIndex((line, i) => i > start && /^\s+\*\s+\*/u.test(line));
  if (end < 0) throw new Error("Wright: the glossary does not end");
  const firstLetter = lines.findIndex((line, i) => i > start && line === "  A");

  // Entries as lists of lines: the first line, then each phrase or sense line with its continuations joined. Letter
  // headings ("  A", "H.", "V (F)") and cross-references between letters ("For {c} see {k}.") are skipped; one
  // continuation line is transcribed without its indent (suln: "ought), shall").
  const groups: string[][] = [];
  for (const line of lines.slice(firstLetter + 1, end)) {
    if (!line.trim() || /^ *[A-Z](?:\.| \([A-Z]\))?$/u.test(line) || /^ {2}For \{/u.test(line)) continue;
    const indent = /^ */u.exec(line)![0].length;
    const group = groups.at(-1);
    if (indent === 2 && line[2] === "{") groups.push([line.trim()]);
    else if (!group) throw new Error(`Wright: a line outside an entry: ${line}`);
    else if (indent === 4) group.push(line.trim());
    else if (indent >= 6 || indent === 0) group[group.length - 1] += ` ${line.trim()}`;
    else throw new Error(`Wright: unexpected line: ${line}`);
  }

  return groups.map(([first, ...more]) => {
    const headList = /^\{[^}]+\}(?:,\s*\{[^}]+\})*/u.exec(first!)![0];
    const heads = [...headList.matchAll(/\{([^}]+)\}/gu)].map((m) => m[1]!);
    const [grammar, rest] = grammarPrefix(first!.slice(headList.length));
    // Variant spellings in the first parentheses are headwords too: {alsō} ({alse}, {als}).
    const variants = /^\((\{[^}]+\}(?:,\s*\{[^}]+\})*)\)$/u.exec(grammar[0] ?? "")?.[1];
    if (variants) heads.push(...[...variants.matchAll(/\{([^}]+)\}/gu)].map((m) => m[1]!).filter((h) => !h.startsWith("-")));
    // Each gloss without its paragraph numbers and closing semicolon.
    const senses: Sense[] = [rest, ...more].map((text) => html(text.replace(REFERENCES, "").replace(/[;,]\s*$/u, "")))
      .filter(Boolean).map((text) => ({ gloss: text }));
    const notes = grammar.length ? html(grammar.join(" ")) : "";
    return {
      heads,
      article: { head: heads[0]!, sections: [{ ...(notes ? { grammar: notes } : {}), senses }] },
    };
  });
}
