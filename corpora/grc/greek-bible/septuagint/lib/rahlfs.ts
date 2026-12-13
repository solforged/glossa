// Reads a book of Rahlfs's Septuagint as Greek Wikisource transcribes it (sources.ts): wikitext with a heading per
// chapter ("===3===", or "Πρόλογος"), the verse numbers as templates ("{{κ|3}}"), the page's title, header and table of
// contents as other templates, and the Psalms between <poem> tags. The words are what the build prints; their verses
// come from lxx-morph, whose words they are (lib/align.ts), so the page's verse numbers, which now and then skip or
// repeat, are dropped. A chapter's heading is kept with its words, for the books whose chapters the page orders
// otherwise than Rahlfs (alignment.ts ODES_ORDER).

export interface PrintedWord {
  /** The word with the punctuation printed against it, as the page has it: "θεός·", "Ἀπ’". */
  text: string;
  /** The heading the word stands under ("3"), "" before the first. */
  chapter: string;
}

/** The page's text with each misprint [wrong, right] corrected; throws unless each stands on the page exactly once. */
export function repairPage(text: string, repairs: readonly (readonly [string, string])[], page: string): string {
  for (const [wrong, right] of repairs) {
    const parts = text.split(wrong);
    if (parts.length !== 2) throw new Error(`Wikisource ${page}: "${wrong}" stands ${parts.length - 1} times, not once`);
    text = parts.join(right);
  }
  return text;
}

/** The text without its templates, which may nest ({{κέντρο|… {{!}} …}}). */
function withoutTemplates(text: string): string {
  let out = "";
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text.startsWith("{{", i)) {
      depth++;
      i++;
    } else if (depth && text.startsWith("}}", i)) {
      depth--;
      i++;
    } else if (!depth) {
      out += text[i];
    }
  }
  if (depth) throw new Error("Wikisource: a template is not closed");
  return out;
}

const HEADING = /^(=+)\s*([^=\n]*?)\s*\1\s*$/u;

/** The words of a page, in order, each under its heading. Throws on markup it does not expect. */
export function readRahlfs(wikitext: string): PrintedWord[] {
  const text = withoutTemplates(wikitext.replace(/\{\{κ\|[^}]*\}\}/gu, " "))
    .replace(/__NOTOC__/gu, "")
    .replace(/\[\[(?:Κατηγορία|[a-z]{2,3}):[^\]]*\]\]/gu, "")
    .replace(/<\/?poem>|<br\s*\/?>/gu, " ")
    .replace(/'''?/gu, "");
  if (/\[\[|\]\]|<[a-z]|\{\{|\}\}/u.test(text)) throw new Error(`Wikisource: unexpected markup near "${/\[\[|\]\]|<[a-z]|\{\{|\}\}/u.exec(text)![0]}"`);
  const words: PrintedWord[] = [];
  let chapter = "";
  for (const line of text.split("\n")) {
    const heading = HEADING.exec(line);
    if (heading) {
      chapter = heading[2]!;
      continue;
    }
    for (const word of line.split(/\s+/u)) if (word) words.push({ text: word.normalize("NFC"), chapter });
  }
  return words;
}
