// Parses Frederic G. Kenyon's English of the Constitution of the Athenians (Oxford, 1921) as English Wikisource
// transcribes it (sources.ts KENYON_REVISION): one page holding all 69 chapters ("====1. ...====") and 184 numbered
// footnotes ("==Footnotes=="). Wikisource preserves inline footnote numbers attached directly to the preceding word or
// punctuation (with two omitted in OCR, #39 in ch. 20 and #87 in ch. 33, and #55 fused onto "70055"); we strip them in
// strict sequential order 1..184 and attach each note's HTML to its chapter.
import type { Section } from "../lib/prose";
import { esc } from "../../../../scripts/core/html";


/** Straight quotes made curly; single quotes in Kenyon's prose are apostrophes or paired ‘…’. */
const curly = (text: string): string =>
  text.replace(/(^|[\s([—])"/gu, "$1“").replace(/"/gu, "”").replace(/(^|[\s([—])'/gu, "$1‘").replace(/'/gu, "’");

/** A footnote's plain text as HTML, tagging embedded Greek runs with lang="grc". */
function noteHtml(raw: string): string {
  return curly(esc(raw.replace(/\s+/gu, " ").trim())
    .replace(/'''([^]*?)'''/gu, "<b>$1</b>")
    .replace(/''([^]*?)''/gu, "<i>$1</i>"))
    .replace(/[\p{Script=Greek}][\p{Script=Greek}\p{M}’ʼ]*(?:[\s,.·;:]+[\p{Script=Greek}][\p{Script=Greek}\p{M}’ʼ]*)*/gu,
      (greek) => `<span lang="grc">${greek}</span>`);
}

interface ApiAnswer {
  query: { pages: { title: string; revisions: { slots: { main: { content: string } } }[] }[] };
}

/** Footnotes whose inline marker Wikisource's OCR omitted, mapped to the chapter they belong to. */
const UNMARKED_NOTES: Readonly<Record<number, number>> = {
  39: 20, // ‘drive out the pollution’ (Alcmeonidae)
  87: 33, // echo of Thucydides viii. 97
};

/** Parses all 69 chapters of Kenyon's translation from the MediaWiki API JSON response. */
export function parseKenyon(json: string, what: string): Section<string>[] {
  const page = (JSON.parse(json) as ApiAnswer).query.pages[0];
  const wiki = page?.revisions[0]?.slots.main.content;
  if (!wiki) throw new Error(`${what}: missing Wikisource content`);

  const bodyStart = wiki.indexOf("==Constitution of Athens==");
  const notesStart = wiki.indexOf("==Footnotes==");
  if (bodyStart < 0 || notesStart < bodyStart) throw new Error(`${what}: missing text or footnotes heading`);

  const catStart = wiki.indexOf("[[Category:", notesStart);
  const notesRaw = wiki.slice(notesStart + "==Footnotes==".length, catStart > 0 ? catStart : wiki.length).trim();
  const noteMap = new Map<number, string>();
  for (const m of notesRaw.matchAll(/^(\d+)\s+([^]*?)(?=\n\n\d+\s+|\s*$)/gmu)) {
    noteMap.set(Number(m[1]), noteHtml(m[2]!));
  }

  const body = wiki.slice(bodyStart, notesStart).replace("70055", "700\uE01555\uE016");
  const chapterMatches = [...body.matchAll(/^====\s*(\d+)\.\s*([^=\n]+?)\s*====$/gmu)];
  if (!chapterMatches.length) throw new Error(`${what}: no chapters found`);

  const out: Section<string>[] = [];
  let nextNote = 1;
  const maxNote = noteMap.size;

  for (let i = 0; i < chapterMatches.length; i++) {
    const match = chapterMatches[i]!;
    const chapNum = Number(match[1]);
    if (chapNum !== i + 1) throw new Error(`${what}: expected chapter ${i + 1}, got ${chapNum}`);
    const heading = curly(match[2]!.trim().replace("{b)", "(b)"));
    const contentStart = match.index! + match[0].length;
    const contentEnd = i + 1 < chapterMatches.length ? chapterMatches[i + 1]!.index! : body.length;
    const chunk = body.slice(contentStart, contentEnd).replace(/^===[^=\n]+===$/gmu, "");

    const chapterNotes: string[] = [];
    let cursor = 0;
    let cleaned = "";
    while (nextNote <= maxNote) {
      if (UNMARKED_NOTES[nextNote] !== undefined) {
        if (UNMARKED_NOTES[nextNote] !== chapNum) break;
        const html = noteMap.get(nextNote);
        if (html) chapterNotes.push(html);
        nextNote++;
        continue;
      }
      if (nextNote === 55) {
        const at = chunk.indexOf("\uE01555\uE016", cursor);
        if (at < 0) break;
        cleaned += chunk.slice(cursor, at);
        cursor = at + 4;
        const html = noteMap.get(nextNote);
        if (html) chapterNotes.push(html);
        nextNote++;
        continue;
      }
      const re = new RegExp(`(?<=[A-Za-z.,;:!?’'"\\])—–-])${nextNote}(?!\\d)`, "u");
      const m = re.exec(chunk.slice(cursor));
      if (!m) break;
      cleaned += chunk.slice(cursor, cursor + m.index);
      cursor += m.index + m[0].length;
      const html = noteMap.get(nextNote);
      if (html) chapterNotes.push(html);
      nextNote++;
    }
    cleaned += chunk.slice(cursor);

    const blocks = cleaned
      .split(/\n\s*\n/u)
      .map((p) => curly(p.replace(/''+/gu, "").replace(/\s+/gu, " ").trim()).replace(/\s+([,.;:!?])/gu, "$1"))
      .filter(Boolean)
      .map((text) => ({ kind: "prose" as const, text }));
    if (!blocks.length) throw new Error(`${what} ${chapNum}: empty chapter`);
    out.push({ chapter: String(chapNum), section: "1", paragraph: true, heading, blocks, notes: chapterNotes });
  }

  if (nextNote !== maxNote + 1) throw new Error(`${what}: stopped at footnote ${nextNote} of ${maxNote}`);
  return out;
}
