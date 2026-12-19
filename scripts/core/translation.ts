// The reader's own translations, kept in the repository as Markdown beside the collection they translate
// (corpora/<pack>/<reader>/<collection>/<work>.en.md). Each "## <row id>" heading opens a row of the work; the builds that
// read them (corpora/grc/greek/lib/glaux-text.ts and others) give each row the source text from its unit to the next
// heading's.

/** A paragraph of a translation, and the speaker whose turn it opens, in a dialogue or drama. */
export interface Paragraph {
  text: string;
  speaker?: string;
}

/** A translation: its introduction (HTML paragraphs) and its rows in order. */
export interface Translation {
  intro: string[];
  rows: { id: string; paragraphs: Paragraph[]; notes: string[] }[];
}

/** *emphasis* as <i>, in the HTML of an introduction or a note. */
const html = (text: string): string =>
  text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/\*([^*]+)\*/gu, "<i>$1</i>");

/**
 * Reads a translation in Markdown. Paragraphs before the first heading are the work's introduction. Each "## <id>"
 * heading opens a row; its paragraphs, parted by blank lines, are the English, in plain text, and a paragraph opening
 * "> " is the translator's note on the row; only the introduction and the notes may mark *emphasis*. A paragraph
 * opening with a name in bold and a full stop ("**Creon.** ") opens that speaker's turn. HTML comments (<!-- -->) are
 * for the reviewer only; one turns off the prose linter, as the paragraphs follow the source's, not the house style
 * for documents.
 */
export function parseTranslation(text: string, what: string): Translation {
  const out: Translation = { intro: [], rows: [] };
  const seen = new Set<string>();
  const stripped = text.replace(/<!--[\s\S]*?-->/gu, "");
  for (const [idx, line] of stripped.split("\n").entries()) {
    const trimmed = line.trim();
    if (trimmed.startsWith("#") && !/^## \S+$/u.test(trimmed)) {
      throw new Error(`${what}:${idx + 1}: malformed heading ${JSON.stringify(trimmed)}`);
    }
    if (trimmed === ">") {
      throw new Error(`${what}:${idx + 1}: empty note line`);
    }
  }
  for (const block of stripped.split(/\n\s*\n/u)) {
    const lines = block.trim().split("\n").filter(Boolean);
    let rest = lines;
    const heading = lines[0]?.match(/^## (\S+)$/u);
    if (heading) {
      const id = heading[1]!;
      if (seen.has(id)) throw new Error(`${what}: row ${id} twice`);
      seen.add(id);
      out.rows.push({ id, paragraphs: [], notes: [] });
      rest = lines.slice(1);
    }
    if (!rest.length) continue;
    const paragraph = rest.map((line) => line.trim()).join(" ");
    const row = out.rows.at(-1);
    if (paragraph.startsWith("> ")) {
      if (!row) throw new Error(`${what}: a note before the first row`);
      row.notes.push(html(paragraph.replace(/^> /u, "").replace(/ > /gu, " ")));
    } else if (row) {
      const cue = paragraph.match(/^\*\*([^*]+)\.\*\*\s+/u);
      const text = cue ? paragraph.slice(cue[0].length) : paragraph;
      // The English is plain text: the page would print *emphasis* with its asterisks.
      if (/\*[^*\s][^*]*\*/u.test(text)) throw new Error(`${what}: row ${row.id} marks emphasis, which only notes and the introduction can`);
      row.paragraphs.push(cue ? { text, speaker: cue[1]! } : { text });
    } else {
      out.intro.push(html(paragraph));
    }
  }
  for (const { id, paragraphs } of out.rows) if (!paragraphs.length) throw new Error(`${what}: row ${id} has no English`);
  return out;
}
