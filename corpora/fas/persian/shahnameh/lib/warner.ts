// Reads the vendored transcription of Warner's English (data/warner/sohrab.txt, format in data/warner/FORMAT.md): the
// prose Argument and Note, then the numbered sections, each a run of verse paragraphs. Strict: a line the format does not
// explain throws, as does a page out of order, a footnote mark without its note or a note without its mark.

/** A verse paragraph of a section: lines as printed, with the marks of the format taken out. */
export interface WarnerParagraph {
  /** "<section>.<k>", k counted from 1 within the section: "5.3". */
  key: string;
  section: number;
  lines: string[];
  /** Footnote keys ("120.1") marked in the paragraph, in order. */
  notes: string[];
  /** The printed page the paragraph starts on. */
  page: number;
}

export interface WarnerSection {
  n: number;
  title: string;
  paragraphs: WarnerParagraph[];
}

export interface Warner {
  /** The prose introduction: "Argument" and "Note", each a list of paragraphs (footnote marks kept as [^key]). */
  intro: { heading: string; paragraphs: string[] }[];
  sections: WarnerSection[];
  /** Footnote key → text. */
  notes: Map<string, string>;
}

const NOTE_MARK = /\[\^(\d+\.\d+)\]/gu;
const NOTE_LINE = /^\[\^(\d+\.\d+)\]: (.+)$/u;
const MARGIN = /^\{[VC]\. \d+\} /u;

export function parseWarner(source: string): Warner {
  const intro: Warner["intro"] = [];
  const sections: WarnerSection[] = [];
  const notes = new Map<string, string>();
  const marked = new Set<string>();
  let page = 0;
  let paragraph: string[] | undefined;
  let paragraphPage = 0;

  const close = () => {
    if (!paragraph) return;
    const section = sections.at(-1);
    if (section) {
      const lines = paragraph.map((line) => line.replace(NOTE_MARK, ""));
      section.paragraphs.push({
        key: `${section.n}.${section.paragraphs.length + 1}`,
        section: section.n,
        lines,
        notes: paragraph.flatMap((line) => [...line.matchAll(NOTE_MARK)].map((match) => match[1]!)),
        page: paragraphPage,
      });
    } else {
      const block = intro.at(-1);
      if (!block) throw new Error("warner: text before # Argument");
      // A prose paragraph is one line, or two where a page mark (@p) falls inside it.
      block.paragraphs.push(paragraph.join(" "));
    }
    paragraph = undefined;
  };

  source.split("\n").forEach((raw, index) => {
    const where = `warner line ${index + 1}`;
    if (raw !== raw.trimEnd() || /^\s/u.test(raw)) throw new Error(`${where}: stray spaces`);
    const pageMark = /^@p (\d+)$/u.exec(raw);
    if (pageMark) {
      const next = Number(pageMark[1]);
      if (page && next !== page + 1) throw new Error(`${where}: page ${next} after ${page}`);
      page = next;
      return;
    }
    if (!raw) {
      close();
      return;
    }
    const heading = /^# (Argument|Note)$/u.exec(raw);
    if (heading) {
      close();
      if (sections.length) throw new Error(`${where}: ${raw} after the sections began`);
      intro.push({ heading: heading[1]!, paragraphs: [] });
      return;
    }
    // A heading is "§ 5 The Birth of Suhráb"; the Note's paragraphs on single sections open "§ 8." and are prose.
    const section = /^§ (\d+) (\S.*)$/u.exec(raw);
    if (section) {
      close();
      const n = Number(section[1]);
      if (n !== sections.length + 1) throw new Error(`${where}: § ${n} after § ${sections.length}`);
      sections.push({ n, title: section[2]!, paragraphs: [] });
      return;
    }
    const note = NOTE_LINE.exec(raw);
    if (note) {
      if (!paragraph) throw new Error(`${where}: a footnote outside a paragraph`);
      if (notes.has(note[1]!)) throw new Error(`${where}: footnote ${note[1]} twice`);
      notes.set(note[1]!, note[2]!);
      return;
    }
    const line = raw.replace(MARGIN, "");
    if (/[{}]|\[\^?|@/u.test(line.replace(NOTE_MARK, ""))) throw new Error(`${where}: an unknown mark in ${JSON.stringify(raw)}`);
    for (const match of line.matchAll(NOTE_MARK)) {
      if (marked.has(match[1]!)) throw new Error(`${where}: footnote mark ${match[1]} twice`);
      marked.add(match[1]!);
    }
    if (!paragraph) {
      paragraph = [];
      paragraphPage = page;
    }
    paragraph.push(line);
  });
  close();
  for (const key of marked) if (!notes.has(key)) throw new Error(`warner: footnote ${key} is marked but has no note`);
  for (const key of notes.keys()) if (!marked.has(key)) throw new Error(`warner: footnote ${key} has no mark`);
  if (!sections.length) throw new Error("warner: no sections");
  return { intro, sections, notes };
}
