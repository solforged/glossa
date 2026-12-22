// The lined texts of data/. moignet.txt (tools/moignet.py): "# n" opens a laisse, a verse is its number, a tab and its
// words, and "~" is a row of dots for a lacuna. aucassin.txt (tools/roques.py): the title after "= ", then "# n verse"
// or "# n prose" and its heading opens a section; a verse is as above, and each line of prose is a paragraph.

export interface Verse {
  /** Its number, "" for a row of dots, "3389-3390" for two verses printed as one. */
  label: string;
  text: string;
}

export interface Laisse {
  n: number;
  verses: Verse[];
}

const DOTS = ". . . . . . . . . . . . . . . .";

export function parseText(source: string): Laisse[] {
  const laisses: Laisse[] = [];
  for (const line of source.split("\n")) {
    if (!line) continue;
    if (line.startsWith("# ")) {
      laisses.push({ n: Number(line.slice(2)), verses: [] });
      continue;
    }
    const laisse = laisses.at(-1);
    if (!laisse) throw new Error(`moignet.txt: a verse before the first laisse: ${line}`);
    if (line === "~") {
      laisse.verses.push({ label: "", text: DOTS });
      continue;
    }
    const [label, text] = line.split("\t");
    if (!text || !/^\d+(?:-\d+)?$/u.test(label!)) throw new Error(`moignet.txt: not a verse: ${line}`);
    laisse.verses.push({ label: label!, text });
  }
  return laisses;
}

export interface Section {
  n: number;
  /** "OR SE CANTE.": the edition's heading, none for the first. */
  heading: string;
  verse: boolean;
  /** A verse section's lines, numbered from 1, or a prose section's paragraphs. */
  lines: string[];
}

export function parseSections(source: string): { title: string; sections: Section[] } {
  const [first, ...rest] = source.split("\n").filter(Boolean);
  if (!first?.startsWith("= ")) throw new Error("aucassin.txt: no title");
  const sections: Section[] = [];
  for (const line of rest) {
    const opening = /^# (\d+) (verse|prose) ?(.*)$/u.exec(line);
    if (opening) {
      sections.push({ n: Number(opening[1]), verse: opening[2] === "verse", heading: opening[3]!, lines: [] });
      continue;
    }
    const section = sections.at(-1);
    if (!section) throw new Error(`aucassin.txt: text before the first section: ${line}`);
    if (!section.verse) {
      section.lines.push(line);
      continue;
    }
    const [label, text] = line.split("\t");
    if (!text || Number(label) !== section.lines.length + 1) throw new Error(`aucassin.txt: not the next verse: ${line}`);
    section.lines.push(text);
  }
  return { title: first.slice(2), sections };
}
